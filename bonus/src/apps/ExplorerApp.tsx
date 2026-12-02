import React, { useState } from 'react';
import { LORE_FILES } from '../data/lore';
import type { AppId, LoreFile } from '../types/os';
import { soundEngine } from '../audio/soundEngine';

interface ExplorerAppProps {
  onLaunchApp: (id: AppId) => void;
}

export const ExplorerApp: React.FC<ExplorerAppProps> = ({ onLaunchApp }) => {
  const [folder, setFolder] = useState<'SECRETS' | 'RECYCLE_BIN'>('SECRETS');
  const [selectedFile, setSelectedFile] = useState<LoreFile | null>(LORE_FILES[1]);

  const filesInFolder = LORE_FILES.filter((f) => f.folder === folder);

  const handleOpenFile = (file: LoreFile) => {
    soundEngine.playClick();
    if (file.opensApp) {
      soundEngine.playWindowOpen();
      onLaunchApp(file.opensApp);
      return;
    }
    setSelectedFile(file);
  };

  return (
    <div className="explorer-app">
      <div className="explorer-address-bar">
        <span className="explorer-addr-label">Address:</span>
        <div className="explorer-addr-box">
          {folder === 'SECRETS' ? '📁 C:\\SECRETS\\' : '🗑️ C:\\RECYCLE_BIN\\'}
        </div>
      </div>

      <div className="explorer-split">
        <aside className="explorer-sidebar">
          <button
            type="button"
            className={`explorer-folder-btn ${folder === 'SECRETS' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playClick();
              setFolder('SECRETS');
            }}
          >
            📁 C:\SECRETS
          </button>
          <button
            type="button"
            className={`explorer-folder-btn ${folder === 'RECYCLE_BIN' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playClick();
              setFolder('RECYCLE_BIN');
            }}
          >
            🗑️ Recycle Bin
          </button>
        </aside>

        <div className="explorer-files-grid">
          {filesInFolder.map((file) => (
            <button
              key={file.id}
              type="button"
              className={`explorer-file-card ${selectedFile?.id === file.id ? 'selected' : ''} ${
                file.ext === 'EXE' ? 'exe-highlight' : ''
              }`}
              onClick={() => handleOpenFile(file)}
            >
              <span className="explorer-file-icon">{file.icon}</span>
              <span className="explorer-file-name">
                {file.name}.{file.ext}
              </span>
              <span className="explorer-file-meta">{file.size}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="explorer-preview">
        <div className="explorer-preview-header">
          <span>
            📝 Haunted QuickView:{' '}
            {selectedFile ? `${selectedFile.name}.${selectedFile.ext}` : 'Select a file'}
          </span>
          {selectedFile && <span>{selectedFile.modified}</span>}
        </div>
        <pre className="explorer-preview-body">
          {selectedFile?.content || 'Double-click or tap an item above to inspect its contents.'}
        </pre>
      </div>
    </div>
  );
};
