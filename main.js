const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Enable auto-reload in development
try {
  require('electron-reload')(__dirname, {
    electron: require(path.join(__dirname, 'node_modules', 'electron'))
  });
} catch (e) {
  // Ignore if not installed
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    win.loadFile('index.html');
}

app.whenReady().then(createWindow);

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
            return ['.mp4', '.avi', '.mkv', '.mov'].includes(ext);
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