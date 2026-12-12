import React, { useEffect, useState } from 'react';
import { Download, FilePlus, Trash2 } from 'lucide-react';

const NOTEPAD_STORAGE_KEY = 'win11_notepad_draft_v1';

export const NotepadApp: React.FC = () => {
  const [text, setText] = useState(() => {
    try {
      return (
        localStorage.getItem(NOTEPAD_STORAGE_KEY) ||
        'Welcome to Windows 11 Notepad.\nConnected network: 0250-WIFI\nUltraviolet Edge proxy: Active'
      );
    } catch {
      return '';
    }
  });
  const [fileName, setFileName] = useState('Untitled.txt');
  const [cursorInfo, setCursorInfo] = useState({ ln: 1, col: 1 });

  useEffect(() => {
    try {
      localStorage.setItem(NOTEPAD_STORAGE_KEY, text);
    } catch {
      // ignore storage quota
    }
  }, [text]);

  const updateCursor = (target: HTMLTextAreaElement) => {
    const before = target.value.slice(0, target.selectionStart || 0);
    const lines = before.split('\n');
    setCursorInfo({
      ln: lines.length,
      col: (lines[lines.length - 1]?.length || 0) + 1,
    });
  };

  const handleDownload = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.txt') ? fileName : `${fileName}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white dark:bg-[#272727] text-slate-900 dark:text-slate-100">
      {/* Compact Notepad Menu Bar */}
      <div className="h-9 px-3 bg-[#F3F3F3] dark:bg-[#202020] border-b border-black/5 dark:border-white/10 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setText('');
              setFileName('Untitled.txt');
            }}
            className="px-2.5 py-1 rounded-[4px] hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-1.5 transition-colors"
          >
            <FilePlus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-2.5 py-1 rounded-[4px] hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Save .txt</span>
          </button>
          <button
            type="button"
            onClick={() => setText('')}
            className="px-2.5 py-1 rounded-[4px] hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-1.5 transition-colors text-slate-600 dark:text-slate-300"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>

        <input
          type="text"
          aria-label="Note filename"
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          className="w-36 px-2 py-0.5 rounded-[4px] bg-white dark:bg-[#2D2D2D] border border-black/10 dark:border-white/10 text-xs focus:outline-none focus:ring-1 focus:ring-[#0067C0]"
        />
      </div>

      {/* Text Editor Canvas */}
      <textarea
        aria-label="Notepad text editor"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          updateCursor(e.target);
        }}
        onClick={(e) => updateCursor(e.currentTarget)}
        onKeyUp={(e) => updateCursor(e.currentTarget)}
        placeholder="Start typing notes..."
        className="flex-1 w-full p-4 resize-none bg-transparent text-sm leading-relaxed focus:outline-none font-normal"
      />

      {/* Windows 11 Notepad Status Bar */}
      <div className="h-7 px-3 bg-[#F3F3F3] dark:bg-[#202020] border-t border-black/5 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
        <span>
          Ln {cursorInfo.ln}, Col {cursorInfo.col}
        </span>
        <span>{text.length} characters · UTF-8</span>
      </div>
    </div>
  );
};
