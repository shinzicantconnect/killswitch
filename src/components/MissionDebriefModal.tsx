"use client";

import React from "react";
import { IncidentConfig } from "@/src/types/terminal";

interface MissionDebriefModalProps {
  isOpen: boolean;
  incident: IncidentConfig;
  elapsedSeconds: number;
  nextIncident: IncidentConfig | null;
  onNextIncident: (id: string) => void;
  onReplay: () => void;
  onClose: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function MissionDebriefModal({
  isOpen,
  incident,
  elapsedSeconds,
  nextIncident,
  onNextIncident,
  onReplay,
  onClose,
}: MissionDebriefModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl border border-emerald-500/60 bg-[#0f0f1a] p-5 sm:p-6 shadow-[0_0_40px_rgba(16,185,129,0.18)]">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              KILLSWITCH // VICTORY DEBRIEF
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-100 mt-0.5">
              Incident #{String(incident.number).padStart(2, "0")}: {incident.title}
            </h2>
          </div>
          <span className="rounded-full border border-emerald-500/50 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
            CONTAINED
          </span>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          <div className="rounded-lg border border-slate-800 bg-[#07070c] p-2.5 text-center">
            <div className="text-[10px] uppercase text-slate-500">Time</div>
            <div className="text-sm font-bold text-purple-300 mt-0.5">
              {formatDuration(elapsedSeconds)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#07070c] p-2.5 text-center">
            <div className="text-[10px] uppercase text-slate-500">Exfil Risk</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">0%</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#07070c] p-2.5 text-center">
            <div className="text-[10px] uppercase text-slate-500">Steps</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">
              {incident.steps.length}/{incident.steps.length}
            </div>
          </div>
        </div>

        {/* Summary */}
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
          {incident.debriefSummary}
        </p>

        {/* Lessons */}
        <div className="rounded-lg border border-purple-500/30 bg-[#07070c] p-3 mb-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300 mb-2">
            SOC Hardening Takeaways
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {incident.mitigationLessons.map((lesson, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">›</span>
                <span>{lesson}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-[#07070c] px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="rounded-lg border border-purple-500/50 bg-purple-500/15 px-3.5 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 transition-colors cursor-pointer"
          >
            Replay Incident
          </button>
          {nextIncident && (
            <button
              type="button"
              onClick={() => onNextIncident(nextIncident.id)}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              Launch Incident #{String(nextIncident.number).padStart(2, "0")} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
