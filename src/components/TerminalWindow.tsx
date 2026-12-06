"use client";

import React, { useEffect, useRef } from "react";
import { TerminalLine } from "@/src/types/terminal";
import { playSound } from "@/src/utils/sound";

interface TerminalWindowProps {
  lines: TerminalLine[];
  promptPrefix: string;
  inputValue: string;
  soundEnabled: boolean;
  onInputChange: (val: string) => void;
  onSubmit: (cmd: string) => void;
  onAutocomplete: (current: string) => void;
  onHistoryNavigate: (dir: "up" | "down") => void;
  hintPanel: React.ReactNode;
}

function getLineClasses(type: TerminalLine["type"]): string {
  switch (type) {
    case "banner":
      return "text-purple-300 font-bold tracking-wider border-l-2 border-purple-500 pl-2.5 py-0.5 bg-purple-500/10";
    case "alert":
      return "text-red-400 font-semibold border-l-2 border-red-500/80 pl-2.5 bg-red-500/5";
    case "success":
      return "text-emerald-400 font-medium";
    case "warning":
      return "text-amber-400";
    case "hint":
      return "text-purple-300";
    case "info":
      return "text-slate-400";
    case "command":
      return "text-slate-100";
    default:
      return "text-slate-200";
  }
}

export function TerminalWindow({
  lines,
  promptPrefix,
  inputValue,
  soundEnabled,
  onInputChange,
  onSubmit,
  onAutocomplete,
  onHistoryNavigate,
  hintPanel,
}: TerminalWindowProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto-scroll to bottom when lines update
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [lines]);

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const focusInput = () => {
    // Avoid stealing focus if user is selecting text
    const selection = window.getSelection()?.toString();
    if (!selection) {
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onSubmit(inputValue);
    } else if (e.key === "Tab") {
      e.preventDefault();
      onAutocomplete(inputValue);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      onHistoryNavigate("up");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onHistoryNavigate("down");
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      playSound("key", soundEnabled);
    }
  };

  return (
    <div
      onClick={focusInput}
      className="flex-1 flex flex-col min-h-0 mx-auto w-full max-w-6xl p-2.5 sm:p-4 gap-2.5"
    >
      {/* Terminal Scrollback Output */}
      <div
        ref={scrollRef}
        className="terminal-scroll flex-1 min-h-[240px] overflow-y-auto rounded-lg border border-slate-800/90 bg-[#0b0b14] p-3 sm:p-4 text-xs sm:text-sm leading-relaxed shadow-inner"
      >
        <div className="space-y-1">
          {lines.map((line) => (
            <div
              key={line.id}
              className={`whitespace-pre-wrap break-words ${getLineClasses(line.type)}`}
            >
              {line.type === "command" && line.promptPrefix ? (
                <>
                  <span className="text-purple-400 font-semibold mr-2">
                    {line.promptPrefix}
                  </span>
                  <span className="text-slate-100">{line.text}</span>
                </>
              ) : (
                line.text
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Live Objective & Command Hint Panel directly above input bar */}
      {hintPanel}

      {/* Command Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(inputValue);
        }}
        className="flex items-center gap-2 rounded-lg border border-purple-500/50 bg-[#0f0f1a] px-3 py-2.5 shadow-[0_0_20px_rgba(168,85,247,0.1)] focus-within:border-purple-400"
      >
        <span className="text-xs sm:text-sm font-semibold text-purple-400 shrink-0 select-none">
          {promptPrefix}
        </span>
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a command (e.g. help, ls /var/log, scan)..."
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Terminal command input"
          className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded bg-purple-600/80 hover:bg-purple-500 px-3 py-1 text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
        >
          RUN
        </button>
      </form>
    </div>
  );
}
