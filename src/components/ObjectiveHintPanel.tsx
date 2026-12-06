"use client";

import React from "react";
import { HintMode, IncidentConfig, IncidentStep } from "@/src/types/terminal";

interface ObjectiveHintPanelProps {
  incident: IncidentConfig;
  currentStep: IncidentStep;
  completedStepIds: string[];
  isSolved: boolean;
  hintMode: HintMode;
  proHintRevealed: boolean;
  onRevealProHint: () => void;
  onInsertHint: () => void;
  onQuickCommand: (cmd: string) => void;
  onToggleHintMode: () => void;
  onOpenDebrief: () => void;
}

export function ObjectiveHintPanel({
  incident,
  currentStep,
  completedStepIds,
  isSolved,
  hintMode,
  proHintRevealed,
  onRevealProHint,
  onInsertHint,
  onQuickCommand,
  onToggleHintMode,
  onOpenDebrief,
}: ObjectiveHintPanelProps) {
  const showExactCommand = hintMode === "guided" || proHintRevealed;

  return (
    <section className="rounded-lg border border-purple-500/60 bg-[#0f0f1a] px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_0_24px_rgba(168,85,247,0.12)]">
      {/* Header Row: Step Progress Pills & Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300 mr-1">
            {isSolved ? "Mission Status" : "Active Objective"}
          </span>
          <div className="flex items-center gap-1">
            {incident.steps.map((step, idx) => {
              const done = completedStepIds.includes(step.id);
              const active = !isSolved && step.id === currentStep.id;
              return (
                <span
                  key={step.id}
                  title={step.title}
                  className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold border transition-colors ${
                    done
                      ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
                      : active
                        ? "border-purple-400 bg-purple-500/30 text-purple-100"
                        : "border-slate-700 bg-[#07070c] text-slate-500"
                  }`}
                >
                  {done ? "✓" : idx + 1}
                </span>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHintMode}
            className="text-[11px] text-slate-400 hover:text-purple-300 transition-colors cursor-pointer"
          >
            Mode:{" "}
            <span className="font-semibold text-purple-300">
              {hintMode === "guided" ? "Guided" : "Pro"}
            </span>
          </button>
          {!isSolved && (
            <button
              type="button"
              onClick={onInsertHint}
              className="rounded border border-purple-500/60 bg-purple-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200 hover:bg-purple-500/35 transition-colors cursor-pointer"
            >
              Insert Hint
            </button>
          )}
          {isSolved && (
            <button
              type="button"
              onClick={onOpenDebrief}
              className="rounded border border-emerald-500/60 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/35 transition-colors cursor-pointer"
            >
              View Debrief
            </button>
          )}
        </div>
      </div>

      {/* Objective Description */}
      {isSolved ? (
        <p className="text-xs sm:text-sm text-emerald-300 font-medium">
          All {incident.steps.length}/{incident.steps.length} containment steps completed. Network secured!
        </p>
      ) : (
        <div className="space-y-1.5">
          <p className="text-xs sm:text-sm text-slate-100 font-medium leading-relaxed">
            {currentStep.objective}
          </p>

          {/* Command Hint Row */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {showExactCommand ? (
              <div className="flex flex-wrap items-center gap-1.5 text-purple-300">
                <span className="text-slate-400">Command Hint:</span>
                <code className="rounded bg-[#07070c] border border-purple-500/30 px-2 py-0.5 text-purple-200">
                  {currentStep.commandHint}
                </code>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-400">
                  Hint: <span className="text-slate-300">{currentStep.conceptualHint}</span>
                </span>
                <button
                  type="button"
                  onClick={onRevealProHint}
                  className="rounded border border-purple-500/50 bg-[#07070c] px-2 py-0.5 text-[11px] font-medium text-purple-300 hover:bg-purple-500/20 transition-colors cursor-pointer"
                >
                  Reveal Exact Command
                </button>
              </div>
            )}
          </div>

          {/* Quick Command Chips */}
          {showExactCommand && currentStep.quickCommands.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 mr-0.5">
                Quick Run:
              </span>
              {currentStep.quickCommands.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onQuickCommand(cmd)}
                  className="rounded border border-slate-700/90 bg-[#07070c] px-2 py-0.5 text-[11px] text-slate-300 hover:border-purple-400 hover:text-purple-200 transition-colors cursor-pointer"
                >
                  $ {cmd}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
