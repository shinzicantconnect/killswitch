"use client";

import React from "react";

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStart: () => void;
}

export function HowToPlayModal({
  isOpen,
  onClose,
  onStart,
}: HowToPlayModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-[#111122] pixel-box-purple p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-purple-500/30 pb-3 mb-4">
          <h2 className="font-pixel text-xs sm:text-sm text-purple-300">
            HOW TO PLAY // FIELD MANUAL
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="font-pixel text-[10px] text-slate-400 hover:text-white border border-slate-700 px-2 py-1 cursor-pointer"
          >
            [X]
          </button>
        </div>

        <div className="space-y-3 font-vt text-lg sm:text-xl text-slate-200 leading-snug">
          <p>
            <span className="text-purple-400 font-bold">1. READ THE ALERT:</span>{" "}
            You spawn directly inside an active SOC breach on{" "}
            <span className="text-emerald-400">10.24.0.0/24</span>.
          </p>
          <p>
            <span className="text-purple-400 font-bold">2. FOLLOW GUIDED HINTS:</span>{" "}
            The purple Objective Panel above the prompt shows what to investigate
            next—type commands or click{" "}
            <span className="text-purple-300">Insert Hint</span>.
          </p>
          <p>
            <span className="text-purple-400 font-bold">3. KEYBOARD ERGONOMICS:</span>{" "}
            Use <span className="text-emerald-400">TAB</span> to autocomplete
            commands, paths & IPs, and{" "}
            <span className="text-emerald-400">UP/DOWN</span> for command history.
          </p>
        </div>

        <div className="mt-4 bg-[#07070c] border border-slate-800 p-3 font-mono text-xs text-slate-300 space-y-1">
          <div>
            <span className="text-purple-400">cat /var/log/mail.log</span> — inspect logs
          </div>
          <div>
            <span className="text-purple-400">grep Failed /var/log/auth.log</span> — filter alerts
          </div>
          <div>
            <span className="text-purple-400">decode base64 &lt;str&gt;</span> — decode payloads
          </div>
          <div>
            <span className="text-purple-400">block &lt;ip&gt;</span> /{" "}
            <span className="text-purple-400">isolate &lt;ip&gt;</span> — neutralize threats
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="font-pixel text-[10px] border border-slate-600 bg-[#07070c] px-3 py-2 text-slate-300 hover:text-white cursor-pointer"
          >
            CLOSE
          </button>
          <button
            type="button"
            onClick={onStart}
            className="font-pixel text-[10px] bg-purple-600 hover:bg-purple-500 px-4 py-2 text-white pixel-box-purple cursor-pointer"
          >
            ENTER TERMINAL &gt;
          </button>
        </div>
      </div>
    </div>
  );
}
