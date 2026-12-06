"use client";

import React from "react";
import { INCIDENTS } from "@/src/data/incidents";
import { PersistedProgress } from "@/src/types/terminal";

interface IncidentsModalProps {
  isOpen: boolean;
  progress: PersistedProgress;
  onSelectIncident: (id: string) => void;
  onClose: () => void;
}

export function IncidentsModal({
  isOpen,
  progress,
  onSelectIncident,
  onClose,
}: IncidentsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl border border-purple-500/60 bg-[#0f0f1a] p-5 sm:p-6 shadow-[0_0_40px_rgba(168,85,247,0.2)]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-purple-400">
              KILLSWITCH // INCIDENT QUEUE
            </span>
            <h2 className="text-lg font-bold text-slate-100 mt-0.5">
              Select Active Cyber Incident
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1 terminal-scroll">
          {INCIDENTS.map((inc) => {
            const unlocked = progress.unlockedIncidentIds.includes(inc.id);
            const solved = progress.solvedIncidentIds.includes(inc.id);
            const active = progress.activeIncidentId === inc.id;
            const best = progress.bestTimes[inc.id];

            return (
              <div
                key={inc.id}
                className={`rounded-lg border p-3.5 transition-colors ${
                  active
                    ? "border-purple-500 bg-purple-500/10"
                    : unlocked
                      ? "border-slate-700/80 bg-[#07070c] hover:border-purple-500/50"
                      : "border-slate-800/60 bg-[#07070c]/50 opacity-60"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-purple-300">
                        INCIDENT #{String(inc.number).padStart(2, "0")}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          inc.severity === "CRITICAL"
                            ? "bg-red-500/20 text-red-400"
                            : "bg-amber-500/20 text-amber-400"
                        }`}
                      >
                        {inc.severity}
                      </span>
                      {solved && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          SOLVED{best !== undefined ? ` (${best}s)` : ""}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-100 mt-1">
                      {inc.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{inc.subtitle}</p>
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelectIncident(inc.id)}
                      className="shrink-0 rounded border border-purple-500/60 bg-purple-600/80 hover:bg-purple-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      {active ? "Restart" : "Launch"}
                    </button>
                  ) : (
                    <span className="shrink-0 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-500">
                      Locked
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
