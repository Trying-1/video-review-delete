const { ipcRenderer } = require('electron');
const path = require('path');

let currentFolder = '';
let currentVideo = '';
let videoList = [];
let videoDurations = new Map();

// Natural sort function
function naturalSort(a, b) {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

let streamPort = null;
(async () => {
    streamPort = await ipcRenderer.invoke('get-stream-port');
})();

// DOM Elements
const selectFolderBtn = document.getElementById('selectFolder');
const videoListElement = document.getElementById('videoList');
const videoCountElement = document.getElementById('videoCount');
const videoPlayer = document.getElementById('videoPlayer');
const deleteVideoBtn = document.getElementById('deleteVideo');
const playPauseBtn = document.getElementById('playPause');
const previousBtn = document.getElementById('previous');
const nextBtn = document.getElementById('next');
const muteBtn = document.getElementById('mute');
const volumeSlider = document.getElementById('volume');
const fullscreenBtn = document.getElementById('fullscreen');
const progressBar = document.querySelector('.progress');
const progressContainer = document.querySelector('.progress-bar');
const currentTimeDisplay = document.getElementById('currentTime');
const durationDisplay = document.getElementById('duration');
const undoControlBtn = document.getElementById('undoControlBtn');

// Add undo notification element
defaultUndoTimeout = 8000; // 8 seconds
let undoTimeoutId = null;
let lastDeleted = null;

// Create undo notification UI
defaultUndoNotification = document.createElement('div');
defaultUndoNotification.className = 'undo-notification';
defaultUndoNotification.style.display = 'none';
defaultUndoNotification.innerHTML = '<span>Video deleted.</span> <button id="undoDeleteBtn">Undo</button>';
document.body.appendChild(defaultUndoNotification);
const undoDeleteBtn = defaultUndoNotification.querySelector('#undoDeleteBtn');

undoDeleteBtn.addEventListener('click', async () => {
    if (lastDeleted) {
        const { trashPath, originalPath } = lastDeleted;
        const restored = await window.electronAPI ? window.electronAPI.restoreFromTrash(trashPath, originalPath) : ipcRenderer.invoke('restore-from-trash', trashPath, originalPath);
        if (restored) {
            videoList = await ipcRenderer.invoke('list-videos', currentFolder);
            updateVideoList();
            playVideo(originalPath.split(path.sep).pop());
            lastDeleted = null;
            defaultUndoNotification.style.display = 'none';
            clearTimeout(undoTimeoutId);
        }
    }
});

// Event Listeners
selectFolderBtn.addEventListener('click', async () => {
    currentFolder = await ipcRenderer.invoke('select-folder');
    if (currentFolder) {
        // Show loading state
        videoListElement.innerHTML = '<div class="loading">Loading videos...</div>';
        
        // Get video list and sort it
        videoList = await ipcRenderer.invoke('list-videos', currentFolder);
        videoList.sort(naturalSort);
        
        // Load all durations first
        await loadAllVideoDurations();
        
        // Then update the list with durations
        updateVideoList();
    }
});

deleteVideoBtn.addEventListener('click', async () => {
    if (currentVideo) {
        // Unload the video to release the file lock
        videoPlayer.pause();
        videoPlayer.removeAttribute('src');
        videoPlayer.load();

        // Wait 200ms to ensure file is released
        await new Promise(resolve => setTimeout(resolve, 200));

        const filePath = path.join(currentFolder, currentVideo);
        const currentIndex = videoList.indexOf(currentVideo);
        // Move to trash instead of deleting
        const trashPath = await ipcRenderer.invoke('move-to-trash', filePath);
        if (trashPath) {
            videoDurations.delete(currentVideo);
            // Refresh the video list from disk
            videoList = await ipcRenderer.invoke('list-videos', currentFolder);
            updateVideoList();
            // Determine which video to play next
            let nextToPlay = null;
            if (videoList.length > 0) {
                if (currentIndex < videoList.length) {
                    nextToPlay = videoList[currentIndex]; // Next video
                } else if (currentIndex - 1 >= 0) {
                    nextToPlay = videoList[currentIndex - 1]; // Previous video
                }
            }
            if (nextToPlay) {
                playVideo(nextToPlay);
            } else {
                videoPlayer.src = '';
                currentVideo = '';
                updateVideoCount();
            }
            // Store last deleted for undo
            lastDeleted = { trashPath, originalPath: filePath };
            updateUndoButtonState();
        }
    }
});

// Video Controls
playPauseBtn.addEventListener('click', () => {
    if (videoPlayer.paused) {
        videoPlayer.play();
        playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
    } else {
        videoPlayer.pause();
        playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
    }
});

previousBtn.addEventListener('click', () => {
    const currentIndex = videoList.indexOf(currentVideo);
    if (currentIndex > 0) {
        const previousVideo = videoList[currentIndex - 1];
        playVideo(previousVideo);
    }
});

nextBtn.addEventListener('click', () => {
    const currentIndex = videoList.indexOf(currentVideo);
    if (currentIndex < videoList.length - 1) {
        const nextVideo = videoList[currentIndex + 1];
        playVideo(nextVideo);
    }
});

muteBtn.addEventListener('click', () => {
    videoPlayer.muted = !videoPlayer.muted;
    muteBtn.innerHTML = videoPlayer.muted ? 
        '<i class="fas fa-volume-mute"></i>' : 
        '<i class="fas fa-volume-up"></i>';
});

volumeSlider.addEventListener('input', (e) => {
    videoPlayer.volume = e.target.value;
    if (videoPlayer.volume === 0) {
        muteBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
    } else {
        muteBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
    }
});

fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
        videoPlayer.requestFullscreen();
        fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
    } else {
        document.exitFullscreen();
        fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
    }
});

// Progress Bar
videoPlayer.addEventListener('timeupdate', () => {
    const percent = (videoPlayer.currentTime / videoPlayer.duration) * 100;
    progressBar.style.width = `${percent}%`;
    currentTimeDisplay.textContent = formatTime(videoPlayer.currentTime);
});

progressContainer.addEventListener('click', (e) => {
    const percent = (e.offsetX / progressContainer.offsetWidth);
    videoPlayer.currentTime = percent * videoPlayer.duration;
});

videoPlayer.addEventListener('loadedmetadata', () => {
    durationDisplay.textContent = formatTime(videoPlayer.duration);
    if (currentVideo) {
        videoDurations.set(currentVideo, videoPlayer.duration);
        updateVideoList(); // Update list to show duration
    }
});

videoPlayer.addEventListener('ended', () => {
    const currentIndex = videoList.indexOf(currentVideo);
    if (currentIndex < videoList.length - 1) {
        const nextVideo = videoList[currentIndex + 1];
        playVideo(nextVideo);
    }
});

// Helper Functions
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    seconds = Math.floor(seconds % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function updateVideoCount() {
    const currentIndex = videoList.indexOf(currentVideo);
    if (currentIndex !== -1) {
        videoCountElement.textContent = `Video ${currentIndex + 1} of ${videoList.length}`;
    } else {
        videoCountElement.textContent = '';
    }
}

function playVideo(video) {
    currentVideo = video;
    const videoPath = path.join(currentFolder, video);
    const ext = path.extname(video).toLowerCase();
    
    if (['.mkv', '.avi'].includes(ext) && streamPort) {
        videoPlayer.src = `http://127.0.0.1:${streamPort}/stream?path=${encodeURIComponent(videoPath)}`;
    } else {
        videoPlayer.src = videoPath;
    }
    
    videoPlayer.play();
    playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
    
    // Handle audio mode UI
    const videoContainer = document.querySelector('.video-container');
    const isAudio = ['.mp3', '.wav', '.m4a', '.ogg'].includes(ext);
    if (isAudio) {
        videoContainer.classList.add('audio-mode');
    } else {
        videoContainer.classList.remove('audio-mode');
    }
    
    // Update active state in video list
    const videoItems = videoListElement.getElementsByClassName('video-item');
    Array.from(videoItems).forEach(item => {
        item.classList.remove('active');
        if (item.textContent.includes(video)) {
            item.classList.add('active');
        }
    });
    
    updateVideoCount();
}

async function loadVideoDuration(video) {
    return new Promise((resolve) => {
        const tempVideo = document.createElement('video');
        tempVideo.preload = 'metadata';
        const videoPath = path.join(currentFolder, video);
        const ext = path.extname(video).toLowerCase();
        
        if (['.mkv', '.avi'].includes(ext) && streamPort) {
            tempVideo.src = `http://127.0.0.1:${streamPort}/stream?path=${encodeURIComponent(videoPath)}`;
        } else {
            tempVideo.src = videoPath;
        }
        
        tempVideo.onloadedmetadata = () => {
            videoDurations.set(video, tempVideo.duration);
            resolve();
        };
        
        tempVideo.onerror = () => {
            resolve(); // Resolve even on error to continue with other videos
        };
    });
}

async function loadAllVideoDurations() {
    const loadingPromises = videoList.map(video => loadVideoDuration(video));
    await Promise.all(loadingPromises);
}

function updateVideoList() {
    videoListElement.innerHTML = '';
    
    // Sort the list before displaying
    videoList.sort(naturalSort);
    
    videoList.forEach(video => {
        const videoItem = document.createElement('div');
        videoItem.className = 'video-item';
        if (video === currentVideo) {
            videoItem.classList.add('active');
        }

        const videoInfo = document.createElement('div');
        videoInfo.className = 'video-info';
        const ext = path.extname(video).toLowerCase();
        const isAudio = ['.mp3', '.wav', '.m4a', '.ogg'].includes(ext);
        const iconClass = isAudio ? 'fa-music' : 'fa-video';
        videoInfo.innerHTML = `<i class="fas ${iconClass}"></i>${video}`;
        
        const duration = document.createElement('span');
        duration.className = 'duration';
        const videoDuration = videoDurations.get(video);
        if (videoDuration) {
            duration.textContent = formatTime(videoDuration);
            // Add 'long' class if duration is more than 60 seconds
            if (videoDuration > 60) {
                duration.classList.add('long');
            }
        }

        videoItem.appendChild(videoInfo);
        videoItem.appendChild(duration);
        videoItem.addEventListener('click', () => playVideo(video));
        videoListElement.appendChild(videoItem);
    });
    
    updateVideoCount();
}

undoControlBtn.addEventListener('click', async () => {
    if (lastDeleted) {
        const { trashPath, originalPath } = lastDeleted;
        const restored = await ipcRenderer.invoke('restore-from-trash', trashPath, originalPath);
        if (restored) {
            videoList = await ipcRenderer.invoke('list-videos', currentFolder);
            updateVideoList();
            playVideo(originalPath.split(path.sep).pop());
            lastDeleted = null;
            updateUndoButtonState();
        }
    }
});

function updateUndoButtonState() {
    if (lastDeleted) {
        undoControlBtn.disabled = false;
    } else {
        undoControlBtn.disabled = true;
    }
}

// On startup, disable undo button
updateUndoButtonState(); 