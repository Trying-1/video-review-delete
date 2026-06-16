const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const ffmpeg = require('fluent-ffmpeg');
const url = require('url');

// Enable auto-reload in development
try {
  require('electron-reload')(__dirname, {
    electron: require(path.join(__dirname, 'node_modules', 'electron'))
  });
} catch (e) {
  // Ignore if not installed
}

let win;
let streamServerPort = 0;

// Create streaming server for non-natively supported formats like MKV
const startStreamingServer = () => {
    const server = http.createServer((req, res) => {
        const query = url.parse(req.url, true).query;
        const filePath = query.path;

        if (!filePath || !fs.existsSync(filePath)) {
            res.writeHead(404);
            return res.end('File not found');
        }

        res.writeHead(200, {
            'Content-Type': 'video/mp4',
            'Connection': 'keep-alive',
            'Accept-Ranges': 'bytes'
        });

        // Use FFmpeg to remux into fragmented MP4
        // We try to copy codecs first for efficiency, but we can also transcode if needed
        ffmpeg(filePath)
            .format('mp4')
            .outputOptions([
                '-movflags frag_keyframe+empty_moov+default_base_moof', // Required for streaming
                '-preset ultrafast',
                '-tune zerolatency'
            ])
            .on('error', (err) => {
                console.error('Streaming error:', err.message);
                if (!res.writableEnded) {
                    res.end();
                }
            })
            .pipe(res, { end: true });
    });

    server.listen(0, '127.0.0.1', () => {
        streamServerPort = server.address().port;
        console.log(`Streaming server listening on http://127.0.0.1:${streamServerPort}`);
    });
};

function createWindow() {
    win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    win.loadFile('index.html');
}

app.whenReady().then(() => {
    startStreamingServer();
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

// IPC Handler to get streaming port
ipcMain.handle('get-stream-port', () => {
    return streamServerPort;
});

// Handle folder selection
ipcMain.handle('select-folder', async () => {
    const result = await dialog.showOpenDialog({
        properties: ['openDirectory']
    });
    return result.filePaths[0];
});

// Handle video file listing
ipcMain.handle('list-videos', async (event, folderPath) => {
    try {
        const files = fs.readdirSync(folderPath);
        return files.filter(file => {
            const ext = path.extname(file).toLowerCase();
            return ['.mp4', '.avi', '.mkv', '.mov', '.mp3', '.wav', '.m4a', '.ogg'].includes(ext);
        });
    } catch (error) {
        console.error('Error listing videos:', error);
        return [];
    }
});

// Handle video deletion (move to trash)
ipcMain.handle('move-to-trash', async (event, filePath) => {
    try {
        const trashDir = path.join(path.dirname(filePath), '.trash');
        if (!fs.existsSync(trashDir)) {
            fs.mkdirSync(trashDir);
        }
        const fileName = path.basename(filePath);
        const trashPath = path.join(trashDir, fileName);
        fs.renameSync(filePath, trashPath);
        return trashPath;
    } catch (error) {
        console.error('Error moving video to trash:', error);
        return null;
    }
});

// Handle undo (restore from trash)
ipcMain.handle('restore-from-trash', async (event, trashPath, originalPath) => {
    try {
        fs.renameSync(trashPath, originalPath);
        return true;
    } catch (error) {
        console.error('Error restoring video from trash:', error);
        return false;
    }
}); 