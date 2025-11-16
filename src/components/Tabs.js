import React from 'react';

const Tabs = ({ files, openFiles, activeFileId, onTabSelect, onTabClose }) => {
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

  const handleTabClose = (fileId, e) => {
    e.stopPropagation();
    onTabClose(fileId);
  };

  if (openFiles.length === 0) return null;

  return (
    <div className="tabsContainer">
      {openFiles.map((fileId) => {
        const file = files[fileId];
        if (!file) return null;
        
        return (
          <div
            key={fileId}
            className={`tab ${activeFileId === fileId ? 'active' : ''}`}
            onClick={() => onTabSelect(fileId)}
          >
            <span className="tabIcon">{getFileIcon(file.name)}</span>
            <span className="tabName">{file.name}</span>
            <button
              className="tabCloseBtn"
              onClick={(e) => handleTabClose(fileId, e)}
              title="Close"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default Tabs;

