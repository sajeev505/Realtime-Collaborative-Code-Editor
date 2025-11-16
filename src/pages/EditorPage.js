import React, { useState, useRef, useEffect, useMemo } from "react";
import toast from "react-hot-toast";
import Client from "../components/Client";
import Editor from "../components/Editor";
import FileTree from "../components/FileTree";
import Tabs from "../components/Tabs";
import { language, cmtheme } from "../../src/atoms";
import { useRecoilState } from "recoil";
import ACTIONS from "../actions/Actions";
import { initSocket } from "../socket";
import { v4 as uuidV4 } from "uuid";
import { getUserColor, removeUserColor } from "../utils/userColors";
import {
  useLocation,
  useNavigate,
  Navigate,
  useParams,
} from "react-router-dom";

const EditorPage = () => {
  const [lang, setLang] = useRecoilState(language);
  const [them, setThem] = useRecoilState(cmtheme);

  const [clients, setClients] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const themeMenuRef = useRef(null);
  const [mySocketId, setMySocketId] = useState(null);
  
  // File management state
  const [files, setFiles] = useState({});
  const [openFiles, setOpenFiles] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const activeFileIdRef = useRef(null); // Ref to track current active file (for event handlers)
  const fileContentsRef = useRef({});
  const [contentVersion, setContentVersion] = useState(0);
  const [activeFileContent, setActiveFileContent] = useState('');

  const socketRef = useRef(null);
  const codeRef = useRef(null);
  const location = useLocation();
  const { roomId } = useParams();
  const reactNavigator = useNavigate();
  const localUsername = location.state?.username || "Anonymous";

  // Helper to update activeFileId in both state and ref
  const updateActiveFileId = (fileId) => {
    setActiveFileId(fileId);
    activeFileIdRef.current = fileId;
  };

  const updateClientActiveFile = (socketId, usernameValue, fileId) => {
    setClients((prev) => {
      let found = false;
      const mapped = prev.map((client) => {
        if (client.socketId === socketId) {
          found = true;
          return { ...client, activeFileId: fileId };
        }
        return client;
      });
      if (!found && usernameValue) {
        return [
          ...mapped,
          {
            socketId,
            username: usernameValue,
            activeFileId: fileId,
          },
        ];
      }
      return mapped;
    });
  };

  const emitActiveFile = (fileId) => {
    if (socketRef.current) {
      socketRef.current.emit(ACTIONS.FILE_ACTIVE, { roomId, fileId });
      if (socketRef.current.id) {
        updateClientActiveFile(socketRef.current.id, localUsername, fileId || null);
      }
    }
  };

  useEffect(() => {
    const init = async () => {
      socketRef.current = await initSocket();
      setMySocketId(socketRef.current.id);
      socketRef.current.on("connect_error", (err) => handleErrors(err));
      socketRef.current.on("connect_failed", (err) => handleErrors(err));

      function handleErrors(e) {
        console.log("socket error", e);
        toast.error("Socket connection failed, try again later.");
        reactNavigator("/");
      }

      socketRef.current.emit(ACTIONS.JOIN, {
        roomId,
        username: location.state?.username,
      });

      // Listening for joined event
      socketRef.current.on(
        ACTIONS.JOINED,
        ({ clients, username, socketId }) => {
          if (username !== location.state?.username) {
            toast.success(`${username} joined the room.`);
            console.log(`${username} joined`);
          }
          setClients(clients);
          // Sync all open files for the new user
          Object.keys(fileContentsRef.current).forEach(fileId => {
            socketRef.current.emit(ACTIONS.SYNC_CODE, {
              fileId,
              code: fileContentsRef.current[fileId],
              socketId,
            });
          });
        }
      );

      // Listening for disconnected
      socketRef.current.on(ACTIONS.DISCONNECTED, ({ socketId, username }) => {
        toast.error(`${username} left the room.`);
        setClients((prev) => {
          return prev.filter((client) => client.socketId !== socketId);
        });
        // Clean up color assignment when user leaves
        removeUserColor(socketId, roomId);
      });

      // File operations listeners
      socketRef.current.on(ACTIONS.FILE_CREATE, ({ fileId, fileName }) => {
        setFiles(prev => ({
          ...prev,
          [fileId]: { name: fileName, id: fileId }
        }));
        fileContentsRef.current[fileId] = '';
        // If this becomes the active file, update activeFileContent
        if (fileId === activeFileId) {
          setActiveFileContent('');
        }
      });

      socketRef.current.on(ACTIONS.FILE_DELETE, ({ fileId }) => {
        setFiles(prev => {
          const newFiles = { ...prev };
          delete newFiles[fileId];
          return newFiles;
        });
        setOpenFiles(prev => prev.filter(id => id !== fileId));
        delete fileContentsRef.current[fileId];
        if (activeFileId === fileId) {
          const nextFileId = openFiles.find(id => id !== fileId) || null;
          updateActiveFileId(nextFileId);
        }
        setClients(prev => prev.map(client => client.activeFileId === fileId ? { ...client, activeFileId: null } : client));
      });

      socketRef.current.on(ACTIONS.FILE_RENAME, ({ fileId, newName }) => {
        setFiles(prev => ({
          ...prev,
          [fileId]: { ...prev[fileId], name: newName }
        }));
      });

      socketRef.current.on(ACTIONS.FILE_STRUCTURE, ({ files: fileStructure, fileContents }) => {
        console.log('Received FILE_STRUCTURE:', Object.keys(fileStructure || {}), 'Content lengths:', 
          Object.keys(fileContents || {}).map(fid => `${fid.substring(0,8)}:${(fileContents[fid] || '').length}`));
        
        const filesObj = {};
        Object.keys(fileStructure || {}).forEach(fileId => {
          filesObj[fileId] = { name: fileStructure[fileId].name, id: fileId };
        });
        setFiles(filesObj);
        
        // Always trust server as source of truth
        // Server stores all CODE_CHANGE events, so it has the latest content
        const newContents = fileContents || {};
        fileContentsRef.current = { ...newContents };
        
        // Update active file content if we have an active file
        if (activeFileId && newContents[activeFileId] !== undefined) {
          setActiveFileContent(newContents[activeFileId]);
        }
        
        // Increment version to force Editor to update with server content
        setContentVersion(prev => prev + 1);
        
        if (Object.keys(filesObj).length > 0 && !activeFileId) {
          const firstFileId = Object.keys(filesObj)[0];
          updateActiveFileId(firstFileId);
          setOpenFiles([firstFileId]);
          emitActiveFile(firstFileId);
          setActiveFileContent(newContents[firstFileId] || '');
        }
      });

      socketRef.current.on(ACTIONS.FILE_ACTIVE, ({ socketId, fileId, username }) => {
        updateClientActiveFile(socketId, username, fileId);
      });

      // Listen to code changes for ALL files (not just active one)
      socketRef.current.on(ACTIONS.CODE_CHANGE, ({ fileId, code }) => {
        if (fileId && code !== undefined && code !== null) {
          // Always update the file contents ref for all files, regardless of which file is active
          // This ensures code syncs even when users are on different files
          const previousLength = (fileContentsRef.current[fileId] || '').length;
          const previousContent = fileContentsRef.current[fileId] || '';
          fileContentsRef.current[fileId] = code;
          
          // Use ref to get current activeFileId (avoids closure issues)
          const currentActiveFileId = activeFileIdRef.current;
          
          // If this is the currently active file, update the state to trigger Editor update
          if (fileId === currentActiveFileId) {
            console.log(`[CLIENT] CODE_CHANGE for ACTIVE file: ${fileId.substring(0,8)}, Length: ${previousLength} -> ${code.length}, updating activeFileContent`);
            setActiveFileContent(code);
          } else {
            console.log(`[CLIENT] CODE_CHANGE for INACTIVE file: ${fileId.substring(0,8)}, Length: ${previousLength} -> ${code.length}, stored in ref. Current active: ${currentActiveFileId?.substring(0,8) || 'none'}, Content preview: ${code.substring(0, 50)}...`);
            // Even though it's not active, ensure the ref has the latest content
            // The useEffect watching activeFileId will sync it when user switches to this file
          }
        } else {
          console.warn(`[CLIENT] Received invalid CODE_CHANGE: fileId=${fileId}, code=${code}`);
        }
      });

      // Request file structure on join
      // The server is the source of truth - it stores all CODE_CHANGE events
      socketRef.current.emit(ACTIONS.FILE_STRUCTURE, { roomId });
    };
    init();
    return () => {
      socketRef.current.off(ACTIONS.JOINED);
      socketRef.current.off(ACTIONS.DISCONNECTED);
      socketRef.current.off(ACTIONS.FILE_CREATE);
      socketRef.current.off(ACTIONS.FILE_DELETE);
      socketRef.current.off(ACTIONS.FILE_RENAME);
      socketRef.current.off(ACTIONS.FILE_STRUCTURE);
      socketRef.current.off(ACTIONS.CODE_CHANGE);
      socketRef.current.off(ACTIONS.FILE_ACTIVE);
      socketRef.current.disconnect();
    };
  }, []);

  async function copyRoomId() {
    try {
      await navigator.clipboard.writeText(roomId);
      toast.success("Room ID has been copied to clipboard");
    } catch (err) {
      toast.error("Could not copy the Room ID");
      console.error(err);
    }
  }

  function leaveRoom() {
    reactNavigator("/");
  }

  // File management functions
  const handleFileCreate = (fileName) => {
    const fileId = uuidV4();
    const newFile = { name: fileName, id: fileId };
    setFiles(prev => ({ ...prev, [fileId]: newFile }));
    fileContentsRef.current[fileId] = '';
    setOpenFiles(prev => [...prev, fileId]);
    updateActiveFileId(fileId);
    setActiveFileContent(''); // Initialize content for new file
    socketRef.current.emit(ACTIONS.FILE_CREATE, { roomId, fileId, fileName });
    emitActiveFile(fileId);
    toast.success(`Created ${fileName}`);
  };

  const handleFileDelete = (fileId) => {
    // Optimistically update UI
    setFiles(prev => {
      const updated = { ...prev };
      delete updated[fileId];
      return updated;
    });
    const updatedTabs = openFiles.filter(id => id !== fileId);
    setOpenFiles(updatedTabs);
    delete fileContentsRef.current[fileId];

    if (activeFileId === fileId) {
      const nextActive = updatedTabs.length > 0 ? updatedTabs[updatedTabs.length - 1] : null;
      updateActiveFileId(nextActive);
      emitActiveFile(nextActive);
    }
    setClients(prev => prev.map(client => client.activeFileId === fileId ? { ...client, activeFileId: null } : client));

    socketRef.current.emit(ACTIONS.FILE_DELETE, { roomId, fileId });
    toast.success(`Deleted ${files[fileId]?.name || 'file'}`);
  };

  const handleFileRename = (fileId, newName) => {
    socketRef.current.emit(ACTIONS.FILE_RENAME, { roomId, fileId, newName });
    toast.success(`Renamed to ${newName}`);
  };

  const handleFileSelect = (fileId) => {
    if (!openFiles.includes(fileId)) {
      setOpenFiles(prev => [...prev, fileId]);
    }
    updateActiveFileId(fileId);
    emitActiveFile(fileId);
    // Load the latest content from fileContentsRef when switching files
    // This ensures any CODE_CHANGE events received while file was inactive are loaded
    const fileContent = fileContentsRef.current[fileId] || '';
    console.log(`[CLIENT] Switching to file: ${fileId.substring(0,8)}, Content length from ref: ${fileContent.length}, Content preview: ${fileContent.substring(0, 50)}...`);
    // CRITICAL: Set content and increment version in the same render cycle
    setActiveFileContent(fileContent);
    setContentVersion(prev => prev + 1);
  };

  // Ensure activeFileContent is synced with fileContentsRef when activeFileId changes
  useEffect(() => {
    if (activeFileId && fileContentsRef.current[activeFileId] !== undefined) {
      const refContent = fileContentsRef.current[activeFileId] || '';
      if (refContent !== activeFileContent) {
        console.log(`[CLIENT] Syncing activeFileContent with ref for file: ${activeFileId.substring(0,8)}, Ref length: ${refContent.length}, State length: ${activeFileContent.length}`);
        setActiveFileContent(refContent);
      }
    }
  }, [activeFileId]); // Only depend on activeFileId, not activeFileContent to avoid loops

  const handleTabClose = (fileId) => {
    setOpenFiles(prev => prev.filter(id => id !== fileId));
    if (activeFileId === fileId) {
      const remaining = openFiles.filter(id => id !== fileId);
      updateActiveFileId(remaining.length > 0 ? remaining[remaining.length - 1] : null);
    }
  };

  // Close theme menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target)) {
        setShowThemeMenu(false);
      }
    };

    if (showThemeMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showThemeMenu]);

  // Calculate file presence - must be before any early returns
  const filePresence = useMemo(() => {
    const map = {};
    clients.forEach((client) => {
      if (client.activeFileId && files[client.activeFileId]) {
        if (!map[client.activeFileId]) {
          map[client.activeFileId] = [];
        }
        map[client.activeFileId].push({
          username: client.socketId === mySocketId ? "You" : client.username,
          socketId: client.socketId,
          color: getUserColor(client.socketId, roomId),
          isYou: client.socketId === mySocketId,
        });
      }
    });
    return map;
  }, [clients, files, mySocketId]);

  // Early return check - must be after all hooks
  if (!location.state) {
    return <Navigate to="/" />;
  }

  return (
    <div className={`mainWrap ${sidebarOpen ? '' : 'sidebar-closed'}`}>
      {/* Activity Bar */}
      <div className="activityBar">
        <div className="activityBarIcon active" title="Explorer">
          📁
        </div>
        <div className="activityBarIcon" title="Search">
          🔍
        </div>
        <div className="activityBarIcon" title="Source Control">
          🔀
        </div>
        <div className="activityBarIcon" title="Extensions">
          🧩
        </div>
      </div>

      {/* Sidebar Toggle when collapsed */}
      {!sidebarOpen && (
        <button
          className="sidebarToggle sidebarToggle--floating"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open sidebar"
          title="Open sidebar"
        >
          ▶
        </button>
      )}

      {/* Sidebar */}
      <div className={`aside ${sidebarOpen ? '' : 'closed'}`}>
        <div className="sidebarHeader">
          <span>EXPLORER</span>
          <button 
            className="sidebarToggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          >
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>
        <div className="asideInner">
          <FileTree
            files={files}
            activeFileId={activeFileId}
            filePresence={filePresence}
            onFileSelect={handleFileSelect}
            onFileCreate={handleFileCreate}
            onFileDelete={handleFileDelete}
            onFileRename={handleFileRename}
          />

          <div style={{ marginTop: '16px' }}>
            <h3>PEOPLE ({clients.length})</h3>
            <div className="clientsList">
              {clients.map((client) => (
                <Client
                  key={client.socketId}
                  username={client.socketId === mySocketId ? `${client.username} (You)` : client.username}
                  activeFileName={client.activeFileId ? files[client.activeFileId]?.name : null}
                  color={getUserColor(client.socketId, roomId)}
                />
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginTop: '24px', position: 'relative' }} ref={themeMenuRef}>
          <button
            className="settingsBtn"
            onClick={() => setShowThemeMenu(!showThemeMenu)}
            title="Settings"
          >
            ⚙️
          </button>
          {showThemeMenu && (
            <div className="themeMenu">
              <div className="themeMenuHeader">
                <span>Select Theme</span>
                <button className="closeThemeMenu" onClick={() => setShowThemeMenu(false)}>×</button>
              </div>
              <div className="themeMenuContent">
                <label>
                  <select
                    value={them}
                    onChange={(e) => {
                      setThem(e.target.value);
                      setShowThemeMenu(false);
                    }}
                    className="themeSelect"
                  >
            <option value="default">default</option>
            <option value="3024-day">3024-day</option>
            <option value="3024-night">3024-night</option>
            <option value="abbott">abbott</option>
            <option value="abcdef">abcdef</option>
            <option value="ambiance">ambiance</option>
            <option value="ayu-dark">ayu-dark</option>
            <option value="ayu-mirage">ayu-mirage</option>
            <option value="base16-dark">base16-dark</option>
            <option value="base16-light">base16-light</option>
            <option value="bespin">bespin</option>
            <option value="blackboard">blackboard</option>
            <option value="cobalt">cobalt</option>
            <option value="colorforth">colorforth</option>
            <option value="darcula">darcula</option>
            <option value="duotone-dark">duotone-dark</option>
            <option value="duotone-light">duotone-light</option>
            <option value="eclipse">eclipse</option>
            <option value="elegant">elegant</option>
            <option value="erlang-dark">erlang-dark</option>
            <option value="gruvbox-dark">gruvbox-dark</option>
            <option value="hopscotch">hopscotch</option>
            <option value="icecoder">icecoder</option>
            <option value="idea">idea</option>
            <option value="isotope">isotope</option>
            <option value="juejin">juejin</option>
            <option value="lesser-dark">lesser-dark</option>
            <option value="liquibyte">liquibyte</option>
            <option value="lucario">lucario</option>
            <option value="material">material</option>
            <option value="material-darker">material-darker</option>
            <option value="material-palenight">material-palenight</option>
            <option value="material-ocean">material-ocean</option>
            <option value="mbo">mbo</option>
            <option value="mdn-like">mdn-like</option>
            <option value="midnight">midnight</option>
            <option value="monokai">monokai</option>
            <option value="moxer">moxer</option>
            <option value="neat">neat</option>
            <option value="neo">neo</option>
            <option value="night">night</option>
            <option value="nord">nord</option>
            <option value="oceanic-next">oceanic-next</option>
            <option value="panda-syntax">panda-syntax</option>
            <option value="paraiso-dark">paraiso-dark</option>
            <option value="paraiso-light">paraiso-light</option>
            <option value="pastel-on-dark">pastel-on-dark</option>
            <option value="railscasts">railscasts</option>
            <option value="rubyblue">rubyblue</option>
            <option value="seti">seti</option>
            <option value="shadowfox">shadowfox</option>
            <option value="solarized">solarized</option>
            <option value="the-matrix">the-matrix</option>
            <option value="tomorrow-night-bright">tomorrow-night-bright</option>
            <option value="tomorrow-night-eighties">
              tomorrow-night-eighties
            </option>
            <option value="ttcn">ttcn</option>
            <option value="twilight">twilight</option>
            <option value="vibrant-ink">vibrant-ink</option>
            <option value="xq-dark">xq-dark</option>
            <option value="xq-light">xq-light</option>
            <option value="yeti">yeti</option>
            <option value="yonce">yonce</option>
            <option value="zenburn">zenburn</option>
                  </select>
                </label>
              </div>
            </div>
          )}
        </div>

        <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button className="btn copyBtn" onClick={copyRoomId}>
            Copy Room ID
          </button>
          <button className="btn leaveBtn" onClick={leaveRoom}>
            Leave Room
          </button>
        </div>
      </div>

      <div className="editorWrap">
        <Tabs
          files={files}
          openFiles={openFiles}
          activeFileId={activeFileId}
          onTabSelect={handleFileSelect}
          onTabClose={handleTabClose}
        />
        <div className="editorContent">
          {activeFileId && files[activeFileId] ? (
            <Editor
              key={`${activeFileId}-${contentVersion}`}
              socketRef={socketRef}
              roomId={roomId}
              fileId={activeFileId}
              fileName={files[activeFileId].name}
              initialContent={activeFileContent}
              onCodeChange={(code) => {
                fileContentsRef.current[activeFileId] = code;
                setActiveFileContent(code);
              }}
              localUsername={localUsername}
            />
          ) : (
            <div className="noFileSelected">
              <p>No file selected</p>
              <p className="hint">Create a new file or select one from the sidebar</p>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="statusBar">
        <div className="statusBarItem" title="Room ID">
          <span>Room: {roomId.substring(0, 8)}...</span>
        </div>
        <div className="statusBarItem" title="Connected Users">
          <span>{clients.length} {clients.length === 1 ? 'user' : 'users'}</span>
        </div>
        <div className="statusBarItem" style={{ marginLeft: 'auto' }} title="Language">
          <span>{files[activeFileId]?.name?.split('.').pop()?.toUpperCase() || 'TEXT'}</span>
        </div>
        <div className="statusBarItem" title="Theme">
          <span>{them}</span>
        </div>
      </div>
    </div>
  );
};

export default EditorPage;
