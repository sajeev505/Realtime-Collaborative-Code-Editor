import React, { useState } from 'react';

const FileTree = ({ files, onFileSelect, onFileCreate, onFileDelete, onFileRename, activeFileId, filePresence = {} }) => {
  const [expandedFolders, setExpandedFolders] = useState({});
  const [editingFile, setEditingFile] = useState(null);
  const [newFileName, setNewFileName] = useState('');
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileInput, setNewFileInput] = useState('');

  const toggleFolder = (path) => {
    setExpandedFolders(prev => ({
      ...prev,
      [path]: !prev[path]
    }));
  };

  const handleFileCreate = () => {
    setIsCreatingFile(true);
    setNewFileInput('');
  };

  const submitNewFile = (e) => {
    e.stopPropagation();
    if (newFileInput && newFileInput.trim()) {
      onFileCreate(newFileInput.trim());
      setIsCreatingFile(false);
      setNewFileInput('');
    } else {
      setIsCreatingFile(false);
      setNewFileInput('');
    }
  };

  const cancelNewFile = (e) => {
    e.stopPropagation();
    setIsCreatingFile(false);
    setNewFileInput('');
  };

  const handleFileDelete = (fileId, fileName, e) => {
    e.stopPropagation();
    if (window.confirm(`Delete ${fileName}?`)) {
      onFileDelete(fileId);
    }
  };

  const handleFileRename = (fileId, currentName, e) => {
    e.stopPropagation();
    setEditingFile(fileId);
    setNewFileName(currentName);
  };

  const submitRename = (fileId, e) => {
    e.stopPropagation();
    if (newFileName && newFileName.trim() && newFileName !== files[fileId]?.name) {
      onFileRename(fileId, newFileName.trim());
    }
    setEditingFile(null);
    setNewFileName('');
  };

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    const icons = {
      js: '📄',
      jsx: '⚛️',
      ts: '📘',
      tsx: '⚛️',
      html: '🌐',
      css: '🎨',
      json: '📋',
      md: '📝',
      py: '🐍',
      java: '☕',
      cpp: '⚙️',
      c: '⚙️',
      php: '🐘',
      rb: '💎',
      go: '🐹',
      rs: '🦀',
      xml: '📄',
      yaml: '📄',
      yml: '📄',
    };
    return icons[ext] || '📄';
  };

  const renderFile = (fileId, file) => {
    const isEditing = editingFile === fileId;
    const isActive = activeFileId === fileId;
    const usersOnFile = filePresence[fileId] || [];
    
    return (
      <div
        key={fileId}
        className={`fileItem ${isActive ? 'active' : ''}`}
        onClick={() => !isEditing && onFileSelect(fileId)}
      >
        <span className="fileIcon">{getFileIcon(file.name)}</span>
        {isEditing ? (
          <input
            type="text"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            onBlur={(e) => submitRename(fileId, e)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitRename(fileId, e);
              if (e.key === 'Escape') {
                setEditingFile(null);
                setNewFileName('');
              }
            }}
            className="fileRenameInput"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <>
            <span className="fileName">{file.name}</span>
            {usersOnFile.length > 0 && (
              <div className="filePresenceDots">
                {usersOnFile.slice(0, 3).map((user) => (
                  <span
                    key={`${fileId}-${user.socketId}`}
                    className="presenceDot"
                    style={{ background: user.color }}
                    title={`${user.username}${user.isYou ? ' (You)' : ''}`}
                  />
                ))}
                {usersOnFile.length > 3 && (
                  <span className="presenceDot more">+{usersOnFile.length - 3}</span>
                )}
              </div>
            )}
            <div className="fileActions">
              <button
                className="fileActionBtn"
                onClick={(e) => handleFileRename(fileId, file.name, e)}
                title="Rename"
              >
                ✏️
              </button>
              <button
                className="fileActionBtn"
                onClick={(e) => handleFileDelete(fileId, file.name, e)}
                title="Delete"
              >
                🗑️
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="fileTree">
      <div className="fileTreeHeader">
        <span>OPEN EDITORS</span>
        <button className="addFileBtn" onClick={handleFileCreate} title="New File">
          +
        </button>
      </div>
      <div className="fileTreeContent">
        {isCreatingFile && (
          <div className="newFileInputContainer">
            <input
              type="text"
              value={newFileInput}
              onChange={(e) => setNewFileInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitNewFile(e);
                if (e.key === 'Escape') cancelNewFile(e);
              }}
              className="newFileInput"
              placeholder="Enter file name (e.g., index.js)"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
        {Object.keys(files).length === 0 ? (
          <div className="emptyFileTree">
            <p>No files yet</p>
            <button className="btn createFirstFileBtn" onClick={handleFileCreate}>
              Create First File
            </button>
          </div>
        ) : (
          Object.entries(files).map(([fileId, file]) => renderFile(fileId, file))
        )}
      </div>
    </div>
  );
};

export default FileTree;

