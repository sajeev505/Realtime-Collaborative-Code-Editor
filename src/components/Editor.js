import React, { useEffect, useRef, useState } from "react";
import { cmtheme } from "../../src/atoms";
import { useRecoilValue } from "recoil";
import ACTIONS from "../actions/Actions";
import { getUserColor } from "../utils/userColors";

// CODE MIRROR
import Codemirror from "codemirror";
import "codemirror/lib/codemirror.css";

// theme imports (keeping all your imports)
import "codemirror/theme/3024-day.css";
import "codemirror/theme/3024-night.css";
import "codemirror/theme/abbott.css";
import "codemirror/theme/abcdef.css";
import "codemirror/theme/ambiance.css";
import "codemirror/theme/ayu-dark.css";
import "codemirror/theme/ayu-mirage.css";
import "codemirror/theme/base16-dark.css";
import "codemirror/theme/base16-light.css";
import "codemirror/theme/bespin.css";
import "codemirror/theme/blackboard.css";
import "codemirror/theme/cobalt.css";
import "codemirror/theme/colorforth.css";
import "codemirror/theme/darcula.css";
import "codemirror/theme/dracula.css";
import "codemirror/theme/duotone-dark.css";
import "codemirror/theme/duotone-light.css";
import "codemirror/theme/eclipse.css";
import "codemirror/theme/elegant.css";
import "codemirror/theme/erlang-dark.css";
import "codemirror/theme/gruvbox-dark.css";
import "codemirror/theme/hopscotch.css";
import "codemirror/theme/icecoder.css";
import "codemirror/theme/idea.css";
import "codemirror/theme/isotope.css";
import "codemirror/theme/juejin.css";
import "codemirror/theme/lesser-dark.css";
import "codemirror/theme/liquibyte.css";
import "codemirror/theme/lucario.css";
import "codemirror/theme/material.css";
import "codemirror/theme/material-darker.css";
import "codemirror/theme/material-palenight.css";
import "codemirror/theme/material-ocean.css";
import "codemirror/theme/mbo.css";
import "codemirror/theme/mdn-like.css";
import "codemirror/theme/midnight.css";
import "codemirror/theme/monokai.css";
import "codemirror/theme/moxer.css";
import "codemirror/theme/neat.css";
import "codemirror/theme/neo.css";
import "codemirror/theme/night.css";
import "codemirror/theme/nord.css";
import "codemirror/theme/oceanic-next.css";
import "codemirror/theme/panda-syntax.css";
import "codemirror/theme/paraiso-dark.css";
import "codemirror/theme/paraiso-light.css";
import "codemirror/theme/pastel-on-dark.css";
import "codemirror/theme/railscasts.css";
import "codemirror/theme/rubyblue.css";
import "codemirror/theme/seti.css";
import "codemirror/theme/shadowfox.css";
import "codemirror/theme/solarized.css";
import "codemirror/theme/the-matrix.css";
import "codemirror/theme/tomorrow-night-bright.css";
import "codemirror/theme/tomorrow-night-eighties.css";
import "codemirror/theme/ttcn.css";
import "codemirror/theme/twilight.css";
import "codemirror/theme/vibrant-ink.css";
import "codemirror/theme/xq-dark.css";
import "codemirror/theme/xq-light.css";
import "codemirror/theme/yeti.css";
import "codemirror/theme/yonce.css";
import "codemirror/theme/zenburn.css";

// modes
import "codemirror/mode/clike/clike";
import "codemirror/mode/css/css";
import "codemirror/mode/dart/dart";
import "codemirror/mode/django/django";
import "codemirror/mode/dockerfile/dockerfile";
import "codemirror/mode/go/go";
import "codemirror/mode/htmlmixed/htmlmixed";
import "codemirror/mode/javascript/javascript";
import "codemirror/mode/jsx/jsx";
import "codemirror/mode/markdown/markdown";
import "codemirror/mode/php/php";
import "codemirror/mode/python/python";
import "codemirror/mode/r/r";
import "codemirror/mode/rust/rust";
import "codemirror/mode/ruby/ruby";
import "codemirror/mode/sass/sass";
import "codemirror/mode/shell/shell";
import "codemirror/mode/sql/sql";
import "codemirror/mode/swift/swift";
import "codemirror/mode/xml/xml";
import "codemirror/mode/yaml/yaml";

// features
import "codemirror/addon/edit/closetag";
import "codemirror/addon/edit/closebrackets";
import "codemirror/addon/scroll/simplescrollbars.css";

//search
import "codemirror/addon/search/search.js";
import "codemirror/addon/search/searchcursor.js";
import "codemirror/addon/search/jump-to-line.js";
import "codemirror/addon/dialog/dialog.js";
import "codemirror/addon/dialog/dialog.css";

const Editor = ({ socketRef, roomId, fileId, fileName, initialContent, onCodeChange, localUsername }) => {
  const editorRef = useRef(null);
  const editorTheme = useRecoilValue(cmtheme);
  const textareaId = `realtimeEditor-${fileId}`;
  const remoteCursorsRef = useRef({});
  const [editorReady, setEditorReady] = useState(false);
  const isRemoteChangeRef = useRef(false); // Track if change is from remote

  // Get mode from file extension
  const getModeFromFileName = (fileName) => {
    if (!fileName) return 'javascript';
    const ext = fileName.split('.').pop()?.toLowerCase();
    const modeMap = {
      'js': 'javascript',
      'jsx': 'jsx',
      'ts': 'javascript',
      'tsx': 'jsx',
      'html': 'htmlmixed',
      'htm': 'htmlmixed',
      'css': 'css',
      'json': 'javascript',
      'md': 'markdown',
      'py': 'python',
      'java': 'clike',
      'cpp': 'clike',
      'cc': 'clike',
      'cxx': 'clike',
      'c': 'clike',
      'cs': 'clike',
      'php': 'php',
      'rb': 'ruby',
      'go': 'go',
      'rs': 'rust',
      'xml': 'xml',
      'yaml': 'yaml',
      'yml': 'yaml',
      'sh': 'shell',
      'bash': 'shell',
      'zsh': 'shell',
      'sql': 'sql',
      'dart': 'dart',
      'swift': 'swift',
      'kt': 'clike',
      'scala': 'clike',
    };
    return modeMap[ext] || 'javascript';
  };

  useEffect(() => {
    let editorInstance = null;
    
    async function init() {
      await new Promise(resolve => setTimeout(resolve, 50));
      
      const textarea = document.getElementById(textareaId);
      if (!textarea) {
        console.error('Textarea not found:', textareaId);
        return;
      }

      const mode = getModeFromFileName(fileName);
      
      try {
        editorInstance = Codemirror.fromTextArea(textarea, {
          mode: mode,
          theme: editorTheme,
          autoCloseTags: true,
          autoCloseBrackets: true,
          lineNumbers: true,
          value: initialContent || '',
          lineWrapping: true,
          readOnly: false,
        });
        
        editorRef.current = editorInstance;
        setEditorReady(true);

        const wrapper = editorInstance.getWrapperElement();
        if (wrapper) {
          wrapper.style.height = '100%';
          wrapper.style.display = 'block';
          
          wrapper.addEventListener('click', () => {
            if (editorInstance) {
              editorInstance.focus();
            }
          });
        }

        setTimeout(() => {
          if (editorInstance) {
            editorInstance.refresh();
            editorInstance.setOption('readOnly', false);
            editorInstance.focus();
          }
        }, 150);

        editorInstance.on("change", (instance, changes) => {
          const { origin } = changes;
          const code = instance.getValue();
          
          // CRITICAL FIX: Only emit changes from user input, not from remote updates
          if (origin !== "setValue" && !isRemoteChangeRef.current && socketRef.current) {
            // Update parent component
            onCodeChange(code);
            
            try {
              console.log('[CLIENT] User typed - Emitting CODE_CHANGE for file:', fileId.substring(0,8), 'Length:', code.length, 'Origin:', origin);
              socketRef.current.emit(ACTIONS.CODE_CHANGE, {
                roomId,
                fileId,
                code,
              });
            } catch (error) {
              console.error('[CLIENT] Error emitting code change:', error);
            }
          } else if (isRemoteChangeRef.current) {
            // This was a remote change, just update parent
            onCodeChange(code);
            console.log('[CLIENT] Remote change applied for file:', fileId.substring(0,8), 'Length:', code.length);
          }
          
          // Reset flag
          isRemoteChangeRef.current = false;
        });
      } catch (error) {
        console.error('Error initializing editor:', error);
      }
    }
    init();

    return () => {
      if (editorInstance && editorRef.current === editorInstance) {
        try {
          if (editorInstance.off) {
            editorInstance.off('change');
          }
          
          const wrapper = editorInstance.getWrapperElement();
          
          if (wrapper) {
            const parent = wrapper.parentNode;
            if (parent && parent.isConnected) {
              try {
                editorInstance.toTextArea();
              } catch (toTextAreaError) {
                if (parent.contains(wrapper)) {
                  parent.removeChild(wrapper);
                }
              }
            }
          }
        } catch (error) {
          // Silently handle cleanup errors
        } finally {
          editorRef.current = null;
          setEditorReady(false);
          editorInstance = null;
        }
      }
    };
  }, [fileId, fileName]);

  useEffect(() => {
    if (editorRef.current && initialContent !== undefined && initialContent !== null) {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== initialContent) {
        console.log(`[EDITOR] Updating content from initialContent prop. File: ${fileId.substring(0,8)}, Current: ${currentValue.length}, New: ${initialContent.length}`);
        
        // Mark as remote change to prevent re-emitting
        isRemoteChangeRef.current = true;
        
        const cursor = editorRef.current.getCursor();
        const scrollInfo = editorRef.current.getScrollInfo();
        editorRef.current.setValue(initialContent);
        
        try {
          const doc = editorRef.current.getDoc();
          if (cursor.line < doc.lineCount()) {
            const lineLength = doc.getLine(cursor.line).length;
            const ch = Math.min(cursor.ch, lineLength);
            editorRef.current.setCursor({ line: cursor.line, ch: ch });
          }
          editorRef.current.scrollTo(scrollInfo.left, scrollInfo.top);
        } catch (e) {
          // Ignore cursor restore errors
        }
      }
    } else if (editorRef.current && initialContent === '') {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== '') {
        console.log(`[EDITOR] Clearing content for file: ${fileId.substring(0,8)}`);
        isRemoteChangeRef.current = true;
        editorRef.current.setValue('');
      }
    }
  }, [initialContent, fileId]);

  useEffect(() => {
    const handleResize = () => {
      if (editorRef.current) {
        setTimeout(() => {
          editorRef.current.refresh();
        }, 100);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (editorRef.current) {
      try {
        editorRef.current.setOption("theme", editorTheme);
        const mode = getModeFromFileName(fileName);
        editorRef.current.setOption("mode", mode);
        setTimeout(() => {
          if (editorRef.current) {
            editorRef.current.refresh();
          }
        }, 50);
      } catch (error) {
        console.error('Error updating editor options:', error);
      }
    }
  }, [editorTheme, fileName]);

  useEffect(() => {
    if (editorRef.current && editorReady) {
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.refresh();
          editorRef.current.focus();
        }
      }, 150);
    }
  }, [fileId, editorReady]);

  const clearRemoteCursor = (socketId) => {
    const marker = remoteCursorsRef.current[socketId];
    if (marker && marker.clear) {
      marker.clear();
    }
    delete remoteCursorsRef.current[socketId];
  };

  useEffect(() => {
    Object.keys(remoteCursorsRef.current).forEach((socketId) => clearRemoteCursor(socketId));
  }, [fileId]);

  const createCursorWidget = (label, color) => {
    const container = document.createElement("span");
    container.className = "remoteCursor";

    const caret = document.createElement("span");
    caret.className = "remoteCursorCaret";
    caret.style.background = color;
    caret.style.display = "inline-block";
    
    if (editorRef.current) {
      try {
        const lineHeight = editorRef.current.defaultTextHeight();
        if (lineHeight && lineHeight > 0) {
          caret.style.height = lineHeight + "px";
        } else {
          const wrapper = editorRef.current.getWrapperElement();
          if (wrapper) {
            const lineDiv = wrapper.querySelector('.CodeMirror-line');
            if (lineDiv) {
              const computedHeight = window.getComputedStyle(lineDiv).lineHeight;
              caret.style.height = computedHeight;
            }
          }
        }
      } catch (e) {
        try {
          const wrapper = editorRef.current.getWrapperElement();
          if (wrapper) {
            const lineDiv = wrapper.querySelector('.CodeMirror-line');
            if (lineDiv) {
              const computedHeight = window.getComputedStyle(lineDiv).lineHeight;
              caret.style.height = computedHeight;
            }
          }
        } catch (err) {
          caret.style.height = "1.2em";
        }
      }
    }

    const name = document.createElement("span");
    name.className = "remoteCursorLabel";
    name.style.background = color;
    name.textContent = label;
    name.style.display = "block";
    name.style.position = "absolute";
    name.style.left = "0";
    name.style.top = "100%";
    name.style.marginTop = "2px";

    container.appendChild(caret);
    container.appendChild(name);

    return container;
  };

  useEffect(() => {
    if (socketRef.current && fileId && editorRef.current && editorReady) {
      const handleCodeChange = ({ fileId: changedFileId, code }) => {
        if (changedFileId === fileId && editorRef.current && code !== null && code !== undefined) {
          const currentValue = editorRef.current.getValue();
          if (currentValue !== code) {
            console.log(`[EDITOR] Received CODE_CHANGE from server for file: ${fileId.substring(0,8)}, Length: ${currentValue.length} -> ${code.length}`);
            
            // Mark as remote change
            isRemoteChangeRef.current = true;
            
            const cursor = editorRef.current.getCursor();
            const scrollInfo = editorRef.current.getScrollInfo();
            
            editorRef.current.setValue(code);
            
            try {
              const doc = editorRef.current.getDoc();
              const lineCount = doc.lineCount();
              
              if (cursor.line < lineCount) {
                const lineLength = doc.getLine(cursor.line).length;
                const ch = Math.min(cursor.ch, lineLength);
                editorRef.current.setCursor({ line: cursor.line, ch: ch });
              } else if (lineCount > 0) {
                const lastLine = lineCount - 1;
                const lastLineLength = doc.getLine(lastLine).length;
                editorRef.current.setCursor({ line: lastLine, ch: lastLineLength });
              }
              
              editorRef.current.scrollTo(scrollInfo.left, scrollInfo.top);
            } catch (e) {
              try {
                const doc = editorRef.current.getDoc();
                if (doc.lineCount() > 0) {
                  const lastLine = doc.lineCount() - 1;
                  const lastLineLength = doc.getLine(lastLine).length;
                  editorRef.current.setCursor({ line: lastLine, ch: lastLineLength });
                }
              } catch (err) {
                // Ignore errors
              }
            }
          }
        }
      };

      const handleRemoteCursor = ({ socketId, fileId: cursorFileId, cursor, username }) => {
        if (!editorRef.current || cursorFileId !== fileId || socketId === socketRef.current.id) {
          if (cursorFileId !== fileId) {
            clearRemoteCursor(socketId);
          }
          return;
        }
        clearRemoteCursor(socketId);
        const color = getUserColor(socketId, roomId);
        const widget = createCursorWidget(username || "Guest", color);
        try {
          const marker = editorRef.current
            .getDoc()
            .setBookmark(cursor, { widget, insertLeft: true });
          remoteCursorsRef.current[socketId] = marker;
        } catch (e) {
          // Ignore invalid cursor positions
        }
      };

      const handleRemoteFileActive = ({ socketId, fileId: activeFileId }) => {
        if (activeFileId !== fileId) {
          clearRemoteCursor(socketId);
        }
      };

      console.log('Setting up socket listeners for file:', fileId.substring(0,8));
      socketRef.current.on(ACTIONS.CODE_CHANGE, handleCodeChange);
      socketRef.current.on(ACTIONS.CURSOR_POSITION, handleRemoteCursor);
      socketRef.current.on(ACTIONS.FILE_ACTIVE, handleRemoteFileActive);

      return () => {
        console.log('Cleaning up socket listeners for file:', fileId.substring(0,8));
        if (socketRef.current) {
          socketRef.current.off(ACTIONS.CODE_CHANGE, handleCodeChange);
          socketRef.current.off(ACTIONS.CURSOR_POSITION, handleRemoteCursor);
          socketRef.current.off(ACTIONS.FILE_ACTIVE, handleRemoteFileActive);
        }
        Object.keys(remoteCursorsRef.current).forEach((socketId) => clearRemoteCursor(socketId));
      };
    }
  }, [fileId, roomId, editorReady]);

  useEffect(() => {
    if (!editorRef.current || !socketRef.current || !editorReady) return;

    const handleCursorActivity = (instance) => {
      const cursor = instance.getCursor();
      if (socketRef.current) {
        socketRef.current.emit(ACTIONS.CURSOR_POSITION, {
          roomId,
          fileId,
          cursor,
          username: localUsername,
        });
      }
    };

    const timeoutId = setTimeout(() => {
      if (editorRef.current && editorReady) {
        editorRef.current.on("cursorActivity", handleCursorActivity);
        try {
          const cursor = editorRef.current.getCursor();
          if (socketRef.current) {
            socketRef.current.emit(ACTIONS.CURSOR_POSITION, {
              roomId,
              fileId,
              cursor,
              username: localUsername,
            });
          }
        } catch (e) {
          // Ignore errors
        }
      }
    }, 150);

    return () => {
      clearTimeout(timeoutId);
      if (editorRef.current) {
        editorRef.current.off("cursorActivity", handleCursorActivity);
      }
    };
  }, [roomId, fileId, localUsername, editorReady]);

  return <textarea id={textareaId}></textarea>;
};

export default Editor;
