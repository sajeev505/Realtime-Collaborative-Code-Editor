const express = require('express');
const app = express();

const http = require('http');
const path = require('path');
const {Server} = require('socket.io');

const ACTIONS = require('./src/actions/Actions');

const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('build'));
app.use((req, res, next) => {
    res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

const userSocketMap = {};
const userFileMap = {};
const roomFiles = {}; // Store files per room: { roomId: { fileId: { name, content } } }

function getAllConnectedClients(roomId) {
    return Array.from(io.sockets.adapter.rooms.get(roomId) || []).map(
        (socketId) => {
            return {
                socketId,
                username: userSocketMap[socketId],
                activeFileId: userFileMap[socketId] || null,
            };
        }
    );
}

io.on('connection', (socket) => {
    console.log('socket connected', socket.id);

    socket.on(ACTIONS.JOIN, ({roomId, username}) => {
        userSocketMap[socket.id] = username;
        socket.join(roomId);
        const clients = getAllConnectedClients(roomId);
        clients.forEach(({socketId}) => {
            io.to(socketId).emit(ACTIONS.JOINED, {
                clients,
                username,
                socketId: socket.id,
            });
        });

        // Send current active file info to the newly joined socket
        Object.entries(userFileMap).forEach(([socketId, fileId]) => {
            const targetSocket = io.sockets.sockets.get(socketId);
            if (fileId && targetSocket && targetSocket.rooms.has(roomId)) {
                io.to(socket.id).emit(ACTIONS.FILE_ACTIVE, {
                    socketId,
                    username: userSocketMap[socketId],
                    fileId,
                });
            }
        });
    });

    socket.on(ACTIONS.CODE_CHANGE, ({roomId, fileId, code}) => {
        // CRITICAL FIX: Store code in server as source of truth
        if (!roomFiles[roomId]) roomFiles[roomId] = {};
        if (!roomFiles[roomId][fileId]) roomFiles[roomId][fileId] = { name: '', content: '' };
        roomFiles[roomId][fileId].content = code;
        
        console.log(`[CODE_CHANGE] Room: ${roomId.substring(0,8)}, File: ${fileId.substring(0,8)}, Length: ${code.length}, Stored on server`);
        
        // CRITICAL FIX: Broadcast to all OTHER clients (not sender) using socket.in() instead of io.in()
        // Sender already has the latest code, no need to send it back to them
        socket.in(roomId).emit(ACTIONS.CODE_CHANGE, {fileId, code});
    });

    socket.on(ACTIONS.SYNC_CODE, ({socketId, fileId, code}) => {
        // Store in server storage when syncing
        const rooms = Array.from(socket.rooms);
        const roomId = rooms.find(room => room !== socket.id);
        if (roomId && fileId && code !== undefined) {
            if (!roomFiles[roomId]) roomFiles[roomId] = {};
            if (!roomFiles[roomId][fileId]) roomFiles[roomId][fileId] = { name: '', content: '' };
            roomFiles[roomId][fileId].content = code;
            console.log(`[SYNC_CODE] Room: ${roomId.substring(0,8)}, File: ${fileId.substring(0,8)}, Length: ${code.length}, Stored on server`);
        }
        
        if (fileId && code !== undefined) {
            io.to(socketId).emit(ACTIONS.CODE_CHANGE, {fileId, code});
        }
    });

    // File operations
    socket.on(ACTIONS.FILE_CREATE, ({roomId, fileId, fileName}) => {
        if (!roomFiles[roomId]) roomFiles[roomId] = {};
        roomFiles[roomId][fileId] = { name: fileName, content: '' };
        
        console.log(`[FILE_CREATE] Room: ${roomId.substring(0,8)}, File: ${fileId.substring(0,8)}, Name: ${fileName}`);
        
        // CRITICAL FIX: Broadcast to OTHER clients only, not sender (sender already created it locally)
        socket.in(roomId).emit(ACTIONS.FILE_CREATE, {fileId, fileName});
    });

    socket.on(ACTIONS.FILE_DELETE, ({roomId, fileId}) => {
        if (roomFiles[roomId] && roomFiles[roomId][fileId]) {
            delete roomFiles[roomId][fileId];
            console.log(`[FILE_DELETE] Room: ${roomId.substring(0,8)}, File: ${fileId.substring(0,8)}, Deleted from server`);
        }
        // Broadcast to others
        socket.in(roomId).emit(ACTIONS.FILE_DELETE, {fileId});
    });

    socket.on(ACTIONS.FILE_RENAME, ({roomId, fileId, newName}) => {
        if (roomFiles[roomId] && roomFiles[roomId][fileId]) {
            roomFiles[roomId][fileId].name = newName;
            console.log(`[FILE_RENAME] Room: ${roomId.substring(0,8)}, File: ${fileId.substring(0,8)}, New name: ${newName}`);
        }
        socket.in(roomId).emit(ACTIONS.FILE_RENAME, {fileId, newName});
    });

    socket.on(ACTIONS.FILE_STRUCTURE, ({roomId}) => {
        // CRITICAL: Server is source of truth - send stored content
        const files = roomFiles[roomId] || {};
        const fileContents = {};
        const filesObj = {};
        
        Object.keys(files).forEach(fileId => {
            filesObj[fileId] = { name: files[fileId].name, id: fileId };
            // Ensure we always send the stored content, even if empty
            fileContents[fileId] = files[fileId].content !== undefined ? files[fileId].content : '';
        });
        
        console.log(`[FILE_STRUCTURE] Room: ${roomId.substring(0,8)}, Files: ${Object.keys(filesObj).length}, Sending stored content from server. Lengths:`, 
            Object.keys(fileContents).map(fid => `${fid.substring(0,8)}:${fileContents[fid].length}ch`));
        
        socket.emit(ACTIONS.FILE_STRUCTURE, {files: filesObj, fileContents});
    });

    socket.on('disconnecting', () => {
        const rooms = [...socket.rooms];
        rooms.forEach((roomId) => {
            socket.in(roomId).emit(ACTIONS.DISCONNECTED, {
                socketId: socket.id,
                username: userSocketMap[socket.id],
            });
            socket.in(roomId).emit(ACTIONS.FILE_ACTIVE, {
                socketId: socket.id,
                username: userSocketMap[socket.id],
                fileId: null,
            });
        });
        delete userSocketMap[socket.id];
        delete userFileMap[socket.id];
        socket.leave();
    });

    socket.on(ACTIONS.FILE_ACTIVE, ({roomId, fileId}) => {
        userFileMap[socket.id] = fileId;
        // Notify others about active file change
        socket.in(roomId).emit(ACTIONS.FILE_ACTIVE, {
            socketId: socket.id,
            username: userSocketMap[socket.id],
            fileId,
        });
        // Also send confirmation back to sender
        socket.emit(ACTIONS.FILE_ACTIVE, {
            socketId: socket.id,
            username: userSocketMap[socket.id],
            fileId,
        });
    });

    socket.on(ACTIONS.CURSOR_POSITION, ({roomId, fileId, cursor, username}) => {
        socket.in(roomId).emit(ACTIONS.CURSOR_POSITION, {
            socketId: socket.id,
            fileId,
            cursor,
            username: username || userSocketMap[socket.id],
        });
    });
});

// Serve response in production
app.get('/', (req, res) => {
    const htmlContent = '<h1>Welcome to the code editor server</h1>';
    res.setHeader('Content-Type', 'text/html');
    res.send(htmlContent);
});

const PORT = process.env.SERVER_PORT || 5000;
server.listen(PORT, () => console.log(`Listening on port ${PORT}`));
