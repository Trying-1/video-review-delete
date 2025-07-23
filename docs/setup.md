# Setup Guide

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)
- Git (optional, for version control)

### Steps

1. **Clone or Download the Repository**
   ```bash
   git clone <repository-url>
   cd videoplayer
   ```
   Or download and extract the ZIP file to your desired location.

2. **Install Dependencies**
   ```bash
   npm install
   ```
   This will install all required dependencies listed in `package.json`.

3. **Start the Application**
   ```bash
   npm start
   ```

## Configuration

### Environment Variables
The application currently doesn't require any environment variables to run.

### Application Settings
The application settings are stored in the following locations:
- Windows: `%APPDATA%/videoplayer/`
- macOS: `~/Library/Application Support/videoplayer/`
- Linux: `~/.config/videoplayer/`

## Troubleshooting

### Common Issues

1. **Application won't start**
   - Ensure Node.js and npm are properly installed
   - Check if all dependencies are installed correctly
   - Verify that the port 3000 is not in use

2. **Videos not playing**
   - Check if the video format is supported
   - Verify that the video file is not corrupted
   - Ensure the video file path doesn't contain special characters

3. **UI not loading properly**
   - Clear the application cache
   - Check if all required files are present in the project directory

### Getting Help
If you encounter any issues not covered in this guide:
1. Check the [Features Documentation](features.md) for detailed feature information
2. Review the [Development Guide](development.md) for technical details
3. Open an issue in the project repository

## Updating

To update the application to the latest version:

1. **Backup your data** (if any)
2. **Pull the latest changes**
   ```bash
   git pull origin main
   ```
3. **Reinstall dependencies**
   ```bash
   npm install
   ```
4. **Restart the application**
   ```bash
   npm start
   ``` 