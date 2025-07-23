# Video Player Application Documentation

## Overview
This is a desktop video player application built with Electron that allows users to browse, play, and manage video files. The application provides a clean and intuitive interface with features like video playback controls, playlist management, video duration tracking, and undo for deletions.

## Features
- Browse and select video folders
- Play video files with standard media controls
- Display video durations with highlighting for videos longer than 1 minute
- Natural sorting of video files (e.g., "Video 2" comes before "Video 10")
- Delete videos directly from the application
- **Undo delete**: Restore the last deleted video with a single click (icon next to delete)
- Fullscreen support
- Volume control with mute option
- Progress bar with seek functionality
- Video count display (e.g., "Video 1 of 10")
- **Auto next play**: Automatically plays the next video when one finishes
- **Auto-reload**: The app reloads automatically when you change code during development

## Project Structure
```
videoplayer/
├── docs/                    # Documentation files
│   ├── README.md           # This file
│   ├── setup.md            # Setup and installation guide
│   ├── features.md         # Detailed features documentation
│   └── development.md      # Development guide
├── main.js                 # Main Electron process
├── renderer.js             # Renderer process (UI logic)
├── index.html              # Main application window
├── styles.css              # Application styles
├── package.json            # Project dependencies and scripts
└── node_modules/           # Installed dependencies
```

## Quick Start
1. Install dependencies: `npm install`
2. Start the application: `npm start`
   - The app will auto-reload on file changes during development.

For detailed setup instructions, see [Setup Guide](setup.md).

## Documentation Sections
- [Setup Guide](setup.md) - Installation and configuration
- [Features](features.md) - Detailed feature documentation
- [Development Guide](development.md) - Guide for developers

## Requirements
- Node.js (v14 or higher)
- npm (v6 or higher)
- Modern web browser (for development)

## License
This project is open source and available under the MIT License. 