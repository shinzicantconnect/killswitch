"use client";

import React from "react";
import Link from "next/link";
import { HintMode, IncidentConfig } from "@/src/types/terminal";

interface TopHudProps {
  incident: IncidentConfig;
  promptPrefix: string;
  threatLevel: number;
  elapsedSeconds: number;
  isSolved: boolean;
  hintMode: HintMode;
  crtEnabled: boolean;
  soundEnabled: boolean;
  onToggleHintMode: () => void;
  onToggleCrt: () => void;
  onToggleSound: () => void;
  onOpenIncidents: () => void;
  onRestart: () => void;
}

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TopHud({
  incident,
  promptPrefix,
  threatLevel,
  elapsedSeconds,
  isSolved,
  hintMode,
  crtEnabled,
  soundEnabled,
  onToggleHintMode,
  onToggleCrt,
  onToggleSound,
  onOpenIncidents,
  onRestart,
}: TopHudProps) {
  const threatColor =
    threatLevel === 0
      ? "text-emerald-400"
      : threatLevel >= 60
        ? "text-red-400"
        : "text-amber-400";

  const threatBarColor =
    threatLevel === 0
      ? "bg-emerald-500"
      : threatLevel >= 60
        ? "bg-red-500"
        : "bg-amber-500";

  return (
    <header className="w-full border-b border-purple-500/30 bg-[#0f0f1a]/95 backdrop-blur-sm px-3 py-2.5 sm:px-5">
      <div className="mx-auto max-w-6xl flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Brand & Active Incident */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            title="Return to Arcade Home"
            className="flex items-center gap-2 rounded border border-purple-500/50 bg-purple-500/15 px-2.5 py-1 hover:border-purple-400 transition-colors"
          >
            <span className="h-2 w-2 rounded-full bg-purple-400 animate-pulse" />
            <span className="text-xs sm:text-sm font-bold tracking-wider text-purple-300">
              KILLSWITCH
            </span>
          </Link>

          <span className="hidden sm:inline text-[11px] tracking-widest text-slate-500">
            {"// SOC DEFENSE TERMINAL"}
          </span>

          <button
            type="button"
            onClick={onOpenIncidents}
            title="Switch Incident"
            className="flex items-center gap-2 rounded border border-slate-700/80 bg-[#07070c] px-2.5 py-1 text-xs hover:border-purple-400/70 transition-colors cursor-pointer"
          >
            <span
              className={`font-semibold ${
                isSolved ? "text-emerald-400" : "text-red-400"
              }`}
            >
              INCIDENT #{String(incident.number).padStart(2, "0")}
            </span>
            <span className="text-slate-200 font-medium truncate max-w-[170px] sm:max-w-none">
              {incident.title}
            </span>
            <span className="text-purple-400 text-[10px]">▼</span>
          </button>
        </div>

        {/* Center/Right: Host Path, Threat Gauge, Timer & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          {/* Host & Path */}
          <div className="hidden md:flex items-center gap-1.5 rounded bg-[#07070c] border border-slate-800 px-2.5 py-1 text-xs">
            <span className="text-slate-500">HOST:</span>
            <span className="text-purple-300 font-medium">{promptPrefix}</span>
          </div>

          {/* Threat Gauge */}
          <div className="flex items-center gap-2 rounded bg-[#07070c] border border-slate-800 px-2.5 py-1">
            <span className="text-[11px] uppercase tracking-wider text-slate-400">
              Exfil Risk
            </span>
            <div className="w-16 sm:w-20 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${threatBarColor}`}
                style={{ width: `${threatLevel}%` }}
              />
            </div>
            <span className={`text-xs font-bold tabular-nums ${threatColor}`}>
              {threatLevel}%
            </span>
          </div>

          {/* Timer */}
          <div className="rounded bg-[#07070c] border border-slate-800 px-2.5 py-1 text-xs tabular-nums text-slate-300">
            <span className="text-slate-500 mr-1">TIME</span>
            {formatTimer(elapsedSeconds)}
          </div>

          {/* Toggles */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleHintMode}
              className={`rounded border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                hintMode === "guided"
                  ? "border-purple-500/60 bg-purple-500/20 text-purple-200"
                  : "border-slate-700 bg-[#07070c] text-slate-300 hover:border-purple-500/50"
              }`}
              title="Toggle Guided vs Pro Hint Mode"
            >
              {hintMode === "guided" ? "GUIDED" : "PRO"}
            </button>

            <button
              type="button"
              onClick={onToggleCrt}
              className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                crtEnabled
                  ? "border-purple-500/50 bg-purple-500/15 text-purple-300"
                  : "border-slate-700 bg-[#07070c] text-slate-500"
              }`}
              title="Toggle CRT Scanlines"
            >
              CRT
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                soundEnabled
                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-[#07070c] text-slate-500"
              }`}
              title="Toggle Synthesized Audio"
            >
              {soundEnabled ? "SFX ON" : "SFX OFF"}
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="rounded border border-slate-700 bg-[#07070c] px-2 py-1 text-[11px] text-slate-300 hover:border-red-500/60 hover:text-red-300 transition-colors cursor-pointer"
              title="Restart Current Incident"
            >
              RESET
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
