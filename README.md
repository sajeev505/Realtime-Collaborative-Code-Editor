# Realtime Collaborative Code Editor

A real-time collaborative code editor built with React and Socket.io that allows multiple users to code together in real-time.

## Features

- Real-time code synchronization
- Multi-user collaboration with live cursors
- File management (create, delete, rename)
- Syntax highlighting for multiple languages
- Theme customization
- Room-based collaboration

## Tech Stack

- **Frontend**: React, CodeMirror, Recoil
- **Backend**: Node.js, Express, Socket.io
- **Deployment**: Docker

## Installation

```bash
npm install
```

## Usage

### Development

```bash
# Start server
npm run server:dev

# Start client (in another terminal)
npm start
```

### Production

```bash
# Using Docker
docker-compose up
```

## Screenshots

### Home Page - Room Joining Interface

The landing page where users can create a new room or join an existing one by entering a room ID and username.

![Home Page](screenshots/home-page.png)

### Editor Interface

The main editor interface with sidebar, file tree, and code editor. Shows the collaborative workspace layout.

![Editor Interface](screenshots/editor-interface.png)

### Real-time Code Synchronization

Demonstrates how code changes are synchronized in real-time across multiple users. Shows the same code being edited simultaneously.

![Real-time Sync](screenshots/realtime-sync.png)

### Multi-user Collaboration with Live Cursors

Shows multiple users editing together with their live cursors and usernames displayed. Each user has a unique color-coded cursor.

![Live Cursors](screenshots/live-cursors.png)

### File Management

The file tree sidebar showing file creation, deletion, and renaming capabilities. Demonstrates the file explorer interface.

![File Management](screenshots/file-management.png)

### Syntax Highlighting

Examples of syntax highlighting for different programming languages (JavaScript, Python, HTML, CSS, etc.).

![Syntax Highlighting](screenshots/syntax-highlighting.png)

### Theme Customization

Shows the theme selection menu and different editor themes (light, dark, monokai, etc.) available for customization.

![Theme Customization](screenshots/theme-customization.png)

### Multiple File Tabs

The tab interface showing multiple open files with file icons and the ability to switch between files.

![File Tabs](screenshots/file-tabs.png)

### Connected Users Panel

The sidebar showing all connected users in the room with their avatars and active file indicators.

### Status Bar

The bottom status bar displaying room ID, number of connected users, current file language, and active theme.

## Version

1.0.0

## Author

**Sajeev Shyam**  