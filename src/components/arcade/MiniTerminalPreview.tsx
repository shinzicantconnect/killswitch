"use client";

import React, { useEffect, useState } from "react";

interface PreviewSequence {
  command: string;
  output: string;
  outputColor: string;
}

const SEQUENCES: PreviewSequence[] = [
  {
    command: "scan 10.24.0.0/24",
    output: "[!] HOST 10.24.0.14 (wkstn-fin-04) — PORT 4444 C2_BEACON",
    outputColor: "text-red-400",
  },
  {
    command: "decode base64 YzI9MTg1LjIyMC4xMDEuNDJ8cGFzcz1ydW40MjA=",
    output: "[OK] DECODED: c2=185.220.101.42 | pass=run420",
    outputColor: "text-purple-300",
  },
  {
    command: "isolate 10.24.0.14",
    output: "[KILLSWITCH] 10.24.0.14 QUARANTINED — THREAT 0%",
    outputColor: "text-emerald-400",
  },
];

export function MiniTerminalPreview() {
  const [seqIndex, setSeqIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [showOutput, setShowOutput] = useState(false);

  const current = SEQUENCES[seqIndex];

  useEffect(() => {
    if (charCount < current.command.length) {
      const t = window.setTimeout(() => {
        setCharCount((c) => c + 1);
      }, 42);
      return () => window.clearTimeout(t);
    }

    if (!showOutput) {
      const t = window.setTimeout(() => {
        setShowOutput(true);
      }, 280);
      return () => window.clearTimeout(t);
    }

    const t = window.setTimeout(() => {
      setShowOutput(false);
      setCharCount(0);
      setSeqIndex((i) => (i + 1) % SEQUENCES.length);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [charCount, current.command.length, showOutput]);

  return (
    <div className="w-full bg-[#07070c] pixel-box-slate p-3 sm:p-4 text-left">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2.5">
        <span className="font-pixel text-[9px] sm:text-[10px] text-purple-300 tracking-wider">
          LIVE TERMINAL PREVIEW
        </span>
        <span className="font-pixel text-[9px] text-emerald-400">
          ● DEMO FEED
        </span>
      </div>

      <div className="font-vt text-lg sm:text-xl leading-snug min-h-[60px]">
        <div className="flex flex-wrap items-center gap-1.5 text-slate-100">
          <span className="text-purple-400">operator@killswitch-gw:~$</span>
          <span className="break-all">
            {current.command.slice(0, charCount)}
          </span>
          <span className="inline-block w-2.5 h-4 bg-purple-400 pixel-cursor align-middle" />
        </div>

        {showOutput && (
          <div className={`mt-1.5 ${current.outputColor}`}>
            {current.output}
          </div>
        )}
      </div>
    </div>
  );
}
