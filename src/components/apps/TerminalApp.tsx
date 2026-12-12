import React, { useEffect, useRef, useState } from 'react';
import type { AppId, StoreAppId, UserProfile, UvProxyConfig } from '../../types/os';
import { executeTerminalCommand } from '../../utils/terminalEngine';

interface TerminalAppProps {
  profile: UserProfile;
  proxyConfig: UvProxyConfig;
  installedApps: StoreAppId[];
  onLaunchApp: (appId: AppId) => void;
}

export const TerminalApp: React.FC<TerminalAppProps> = ({
  profile,
  proxyConfig,
  installedApps,
  onLaunchApp,
}) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<Array<{ id: number; prompt?: string; lines: string[] }>>([
    {
      id: 1,
      lines: [
        'Windows PowerShell',
        'Copyright (C) Microsoft Corporation. All rights reserved.',
        'Type "help" for available commands (whoami, ipconfig, uv, dir, open edge).',
        '',
      ],
    },
  ]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [history]);

  const promptPrefix = `PS C:\\Users\\${(profile.firstName || 'Guest').replace(/\s+/g, '')}>`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input;
    setInput('');
    const result = executeTerminalCommand(cmd, {
      profile,
      proxyConfig,
      installedApps,
    });
    if (result.clear) {
      setHistory([]);
    } else {
      setHistory((prev) => [
        ...prev,
        {
          id: Date.now() + Math.random(),
          prompt: `${promptPrefix} ${cmd}`,
          lines: result.lines,
        },
      ]);
    }
    if (result.launchApp) {
      onLaunchApp(result.launchApp);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex-1 min-h-0 flex flex-col bg-[#0C0C0C] text-[#CCCCCC] font-mono text-xs select-text"
    >
      {/* PowerShell Tab Strip */}
      <div className="h-8 px-3 bg-[#1E1E1E] border-b border-white/10 flex items-center gap-2 text-[11px]">
        <span className="px-2.5 py-1 rounded-t-[4px] bg-[#0C0C0C] text-white font-medium border-t border-x border-white/10">
          Windows PowerShell
        </span>
      </div>

      {/* Console Buffer */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-1.5 leading-relaxed">
        {history.map((entry) => (
          <div key={entry.id} className="space-y-0.5">
            {entry.prompt && <div className="text-white">{entry.prompt}</div>}
            {entry.lines.map((line, idx) => (
              <div key={idx} className="whitespace-pre-wrap break-words text-[#CCCCCC]">
                {line}
              </div>
            ))}
          </div>
        ))}

        <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-0.5">
          <span className="text-[#60CDFF] shrink-0">{promptPrefix}</span>
          <input
            ref={inputRef}
            type="text"
            aria-label="Terminal command input"
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-transparent text-white focus:outline-none font-mono text-xs"
            spellCheck={false}
          />
        </form>
      </div>
    </div>
  );
};
