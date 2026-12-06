"use client";

import React, { useEffect } from "react";
import { IncidentsModal } from "@/src/components/IncidentsModal";
import { MissionDebriefModal } from "@/src/components/MissionDebriefModal";
import { ObjectiveHintPanel } from "@/src/components/ObjectiveHintPanel";
import { TerminalWindow } from "@/src/components/TerminalWindow";
import { TopHud } from "@/src/components/TopHud";
import { useTerminalGame } from "@/src/hooks/useTerminalGame";
import { stopBgmLoop } from "@/src/utils/segaAudio";

export default function PlayPage() {
  const {
    progress,
    activeIncident,
    runtimeState,
    lines,
    threatLevel,
    elapsedSeconds,
    isSolved,
    showDebriefModal,
    setShowDebriefModal,
    showIncidentsModal,
    setShowIncidentsModal,
    currentHintMode,
    proHintRevealed,
    setProHintRevealed,
    currentStep,
    promptPrefix,
    inputValue,
    setInputValue,
    runCommand,
    handleAutocomplete,
    navigateHistory,
    insertHintCommand,
    toggleHintMode,
    toggleCrt,
    toggleSound,
    loadIncident,
    restartCurrentIncident,
    nextIncident,
  } = useTerminalGame();

  useEffect(() => {
    stopBgmLoop();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowDebriefModal(false);
        setShowIncidentsModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setShowDebriefModal, setShowIncidentsModal]);

  return (
    <main className="relative flex flex-col h-dvh w-full overflow-hidden bg-[#07070c] text-slate-200">
      <TopHud
        incident={activeIncident}
        promptPrefix={promptPrefix}
        threatLevel={threatLevel}
        elapsedSeconds={elapsedSeconds}
        isSolved={isSolved}
        hintMode={currentHintMode}
        crtEnabled={progress.crtEnabled}
        soundEnabled={progress.soundEnabled}
        onToggleHintMode={toggleHintMode}
        onToggleCrt={toggleCrt}
        onToggleSound={toggleSound}
        onOpenIncidents={() => setShowIncidentsModal(true)}
        onRestart={restartCurrentIncident}
      />

      <TerminalWindow
        lines={lines}
        promptPrefix={promptPrefix}
        inputValue={inputValue}
        soundEnabled={progress.soundEnabled}
        onInputChange={setInputValue}
        onSubmit={runCommand}
        onAutocomplete={handleAutocomplete}
        onHistoryNavigate={navigateHistory}
        hintPanel={
          <ObjectiveHintPanel
            incident={activeIncident}
            currentStep={currentStep}
            completedStepIds={runtimeState.completedStepIds}
            isSolved={isSolved}
            hintMode={currentHintMode}
            proHintRevealed={proHintRevealed}
            onRevealProHint={() => setProHintRevealed(true)}
            onInsertHint={insertHintCommand}
            onQuickCommand={runCommand}
            onToggleHintMode={toggleHintMode}
            onOpenDebrief={() => setShowDebriefModal(true)}
          />
        }
      />

      <MissionDebriefModal
        isOpen={showDebriefModal}
        incident={activeIncident}
        elapsedSeconds={elapsedSeconds}
        nextIncident={nextIncident}
        onNextIncident={loadIncident}
        onReplay={restartCurrentIncident}
        onClose={() => setShowDebriefModal(false)}
      />

      <IncidentsModal
        isOpen={showIncidentsModal}
        progress={progress}
        onSelectIncident={loadIncident}
        onClose={() => setShowIncidentsModal(false)}
      />

      <div className="w-full px-4 pb-1.5 text-center select-none">
        <span className="text-[10px] tracking-wider text-purple-400/60">
          Developed by: Sai Mendoza
        </span>
      </div>

      {progress.crtEnabled && (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-40 crt-overlay" />
          <div aria-hidden="true" className="fixed inset-0 z-40 crt-vignette" />
        </>
      )}
    </main>
  );
}
