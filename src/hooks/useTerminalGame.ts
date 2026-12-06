"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getIncidentById, INCIDENTS } from "@/src/data/incidents";
import {
  executeCommand,
  getAutocompleteSuggestions,
  getPromptPrefix,
} from "@/src/engine/commandParser";
import {
  HintMode,
  IncidentConfig,
  IncidentRuntimeState,
  PersistedProgress,
  TerminalLine,
} from "@/src/types/terminal";
import { playSound } from "@/src/utils/sound";

const STORAGE_KEY = "killswitch_progress_v1";

const DEFAULT_PROGRESS: PersistedProgress = {
  activeIncidentId: "incident-01-phish",
  unlockedIncidentIds: ["incident-01-phish"],
  solvedIncidentIds: [],
  bestTimes: {},
  commandHistory: [],
  crtEnabled: true,
  soundEnabled: true,
  hintModeByIncident: {
    "incident-01-phish": "guided",
    "incident-02-bruteforce": "pro",
  },
};

function createInitialRuntimeState(incident: IncidentConfig): IncidentRuntimeState {
  return {
    incidentId: incident.id,
    currentHostIp: incident.gatewayIp,
    currentPath: "/home/operator",
    discoveredIps: [incident.gatewayIp],
    discoveredCredentials: {},
    blockedIps: [],
    isolatedHosts: [],
    closedPorts: {},
    readFiles: [],
    decodedStrings: [],
    greppedQueries: [],
    scannedTargets: [],
    completedStepIds: [],
  };
}

function createBootLines(incident: IncidentConfig): TerminalLine[] {
  const lines: Omit<TerminalLine, "id">[] = [
    {
      type: "banner",
      text: "KILLSWITCH // SOC DEFENSE TERMINAL v2.4",
    },
    {
      type: "info",
      text: `INCIDENT #${String(incident.number).padStart(2, "0")}: ${incident.title.toUpperCase()} [${incident.severity}]`,
    },
    {
      type: "info",
      text: `GATEWAY: ${incident.gatewayIp} | SUBNET: ${incident.subnet} | TYPE 'help' OR 'hint'`,
    },
    { type: "output", text: "------------------------------------------------------------------------" },
    ...incident.initialAlert.map((alert) => ({
      type: "alert" as const,
      text: alert,
    })),
    { type: "output", text: "------------------------------------------------------------------------" },
  ];

  return lines.map((line, idx) => ({
    ...line,
    id: `boot-${incident.id}-${idx}`,
  }));
}

export function useTerminalGame() {
  const [progress, setProgress] = useState<PersistedProgress>(DEFAULT_PROGRESS);
  const [hydrated, setHydrated] = useState(false);

  const activeIncident = useMemo(
    () => getIncidentById(progress.activeIncidentId),
    [progress.activeIncidentId]
  );

  const [runtimeState, setRuntimeState] = useState<IncidentRuntimeState>(() =>
    createInitialRuntimeState(getIncidentById(DEFAULT_PROGRESS.activeIncidentId))
  );
  const [lines, setLines] = useState<TerminalLine[]>(() =>
    createBootLines(getIncidentById(DEFAULT_PROGRESS.activeIncidentId))
  );
  const [threatLevel, setThreatLevel] = useState<number>(
    getIncidentById(DEFAULT_PROGRESS.activeIncidentId).initialThreat
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const [showDebriefModal, setShowDebriefModal] = useState<boolean>(false);
  const [showIncidentsModal, setShowIncidentsModal] = useState<boolean>(false);
  const [proHintRevealed, setProHintRevealed] = useState<boolean>(false);
  const [inputValue, setInputValue] = useState<string>("");
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
          const merged: PersistedProgress = {
            ...DEFAULT_PROGRESS,
            ...parsed,
            unlockedIncidentIds: Array.from(
              new Set([
                "incident-01-phish",
                ...(parsed.unlockedIncidentIds ?? []),
              ])
            ),
            hintModeByIncident: {
              ...DEFAULT_PROGRESS.hintModeByIncident,
              ...(parsed.hintModeByIncident ?? {}),
            },
          };
          setProgress(merged);
          const inc = getIncidentById(merged.activeIncidentId);
          setRuntimeState(createInitialRuntimeState(inc));
          setLines(createBootLines(inc));
          setThreatLevel(inc.initialThreat);
        }
      } catch {
        // Fallback to default state
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save progress to localStorage whenever it changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress, hydrated]);

  // Elapsed timer & threat escalation tick while incident is active
  useEffect(() => {
    if (!hydrated || isSolved) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    const threatTimer = setInterval(() => {
      setThreatLevel((prev) => (prev < 98 ? prev + 1 : prev));
    }, 5000);

    return () => {
      clearInterval(timer);
      clearInterval(threatTimer);
    };
  }, [hydrated, isSolved]);

  const currentHintMode: HintMode =
    progress.hintModeByIncident[activeIncident.id] ??
    activeIncident.defaultHintMode;

  const currentStepIndex = useMemo(() => {
    const idx = activeIncident.steps.findIndex(
      (s) => !runtimeState.completedStepIds.includes(s.id)
    );
    return idx === -1 ? activeIncident.steps.length - 1 : idx;
  }, [activeIncident.steps, runtimeState.completedStepIds]);

  const currentStep = activeIncident.steps[currentStepIndex];
  const promptPrefix = useMemo(
    () => getPromptPrefix(activeIncident, runtimeState),
    [activeIncident, runtimeState]
  );

  const appendLines = useCallback((newLines: Omit<TerminalLine, "id">[]) => {
    const stamped = newLines.map((l, idx) => ({
      ...l,
      id: `line-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    }));
    setLines((prev) => [...prev, ...stamped]);
  }, []);

  const loadIncident = useCallback(
    (incidentId: string) => {
      const inc = getIncidentById(incidentId);
      setProgress((prev) => ({ ...prev, activeIncidentId: inc.id }));
      setRuntimeState(createInitialRuntimeState(inc));
      setLines(createBootLines(inc));
      setThreatLevel(inc.initialThreat);
      setElapsedSeconds(0);
      setIsSolved(false);
      setShowDebriefModal(false);
      setShowIncidentsModal(false);
      setProHintRevealed(false);
      setInputValue("");
      setHistoryIndex(-1);
      playSound("alert", progress.soundEnabled);
    },
    [progress.soundEnabled]
  );

  const restartCurrentIncident = useCallback(() => {
    loadIncident(activeIncident.id);
  }, [activeIncident.id, loadIncident]);

  const toggleHintMode = useCallback(() => {
    setProgress((prev) => {
      const current =
        prev.hintModeByIncident[activeIncident.id] ??
        activeIncident.defaultHintMode;
      const next: HintMode = current === "guided" ? "pro" : "guided";
      return {
        ...prev,
        hintModeByIncident: {
          ...prev.hintModeByIncident,
          [activeIncident.id]: next,
        },
      };
    });
    setProHintRevealed(false);
  }, [activeIncident.id, activeIncident.defaultHintMode]);

  const toggleCrt = useCallback(() => {
    setProgress((prev) => ({ ...prev, crtEnabled: !prev.crtEnabled }));
  }, []);

  const toggleSound = useCallback(() => {
    setProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const runCommand = useCallback(
    (rawCommand: string) => {
      const trimmed = rawCommand.trim();
      if (!trimmed) return;

      // Record command in persisted history
      setProgress((prev) => {
        const last = prev.commandHistory[prev.commandHistory.length - 1];
        const updated =
          last === trimmed
            ? prev.commandHistory
            : [...prev.commandHistory.slice(-99), trimmed];
        return { ...prev, commandHistory: updated };
      });
      setHistoryIndex(-1);
      setInputValue("");

      // Echo command in terminal
      const commandLine: Omit<TerminalLine, "id"> = {
        type: "command",
        text: trimmed,
        promptPrefix,
      };

      const result = executeCommand(trimmed, activeIncident, runtimeState);

      if (result.clearTerminal) {
        setLines([]);
        return;
      }

      if (result.restartIncident) {
        restartCurrentIncident();
        return;
      }

      if (result.openIncidentsModal) {
        appendLines([commandLine, ...result.lines]);
        setShowIncidentsModal(true);
        return;
      }

      if (result.switchIncidentId) {
        if (!progress.unlockedIncidentIds.includes(result.switchIncidentId)) {
          appendLines([
            commandLine,
            {
              type: "warning",
              text: "Incident is locked. Complete the previous incident first to unlock it.",
            },
          ]);
          playSound("error", progress.soundEnabled);
          return;
        }
        loadIncident(result.switchIncidentId);
        return;
      }

      // Check step completions
      let updatedState = result.nextState;
      const newlyCompletedMessages: Omit<TerminalLine, "id">[] = [];
      let totalThreatDelta = 0;

      const updatedCompleted = [...updatedState.completedStepIds];
      for (const step of activeIncident.steps) {
        if (!updatedCompleted.includes(step.id) && step.checkCompleted(updatedState)) {
          updatedCompleted.push(step.id);
          newlyCompletedMessages.push({
            type: "success",
            text: step.onCompleteMessage,
          });
          totalThreatDelta += step.threatDelta;
        }
      }

      if (newlyCompletedMessages.length > 0) {
        updatedState = { ...updatedState, completedStepIds: updatedCompleted };
        setProHintRevealed(false);
        setThreatLevel((prev) => Math.max(0, prev + totalThreatDelta));
        playSound("success", progress.soundEnabled);
      } else if (result.soundEffect) {
        playSound(result.soundEffect, progress.soundEnabled);
      }

      setRuntimeState(updatedState);
      appendLines([commandLine, ...result.lines, ...newlyCompletedMessages]);

      // Check if entire incident is solved
      const allDone = activeIncident.steps.every((s) =>
        updatedState.completedStepIds.includes(s.id)
      );

      if (allDone && !isSolved) {
        setIsSolved(true);
        setThreatLevel(0);
        setShowDebriefModal(true);
        playSound("success", progress.soundEnabled);

        setProgress((prev) => {
          const solved = prev.solvedIncidentIds.includes(activeIncident.id)
            ? prev.solvedIncidentIds
            : [...prev.solvedIncidentIds, activeIncident.id];

          const nextIncident = INCIDENTS.find(
            (i) => i.number === activeIncident.number + 1
          );
          const unlocked =
            nextIncident && !prev.unlockedIncidentIds.includes(nextIncident.id)
              ? [...prev.unlockedIncidentIds, nextIncident.id]
              : prev.unlockedIncidentIds;

          const prevBest = prev.bestTimes[activeIncident.id];
          const bestTimes = {
            ...prev.bestTimes,
            [activeIncident.id]:
              prevBest === undefined
                ? elapsedSeconds
                : Math.min(prevBest, elapsedSeconds),
          };

          return {
            ...prev,
            solvedIncidentIds: solved,
            unlockedIncidentIds: unlocked,
            bestTimes,
          };
        });
      }
    },
    [
      activeIncident,
      appendLines,
      elapsedSeconds,
      isSolved,
      loadIncident,
      progress.soundEnabled,
      progress.unlockedIncidentIds,
      promptPrefix,
      restartCurrentIncident,
      runtimeState,
    ]
  );

  const handleAutocomplete = useCallback(
    (current: string) => {
      const matches = getAutocompleteSuggestions(
        current,
        activeIncident,
        runtimeState
      );
      if (matches.length === 0) return;

      const hasTrailingSpace = /\s$/.test(current);
      const parts = current.trimStart().split(/\s+/);

      if (matches.length === 1) {
        const match = matches[0];
        if (parts.length <= 1 && !hasTrailingSpace) {
          setInputValue(`${match} `);
        } else if (hasTrailingSpace) {
          setInputValue(`${current}${match}`);
        } else {
          parts[parts.length - 1] = match;
          setInputValue(parts.join(" "));
        }
        playSound("key", progress.soundEnabled);
      } else {
        appendLines([
          { type: "info", text: `Suggestions: ${matches.join("   ")}` },
        ]);
      }
    },
    [activeIncident, appendLines, progress.soundEnabled, runtimeState]
  );

  const navigateHistory = useCallback(
    (direction: "up" | "down") => {
      const history = progress.commandHistory;
      if (history.length === 0) return;

      if (direction === "up") {
        const nextIdx =
          historyIndex === -1
            ? history.length - 1
            : Math.max(0, historyIndex - 1);
        setHistoryIndex(nextIdx);
        setInputValue(history[nextIdx]);
      } else {
        if (historyIndex === -1) return;
        const nextIdx = historyIndex + 1;
        if (nextIdx >= history.length) {
          setHistoryIndex(-1);
          setInputValue("");
        } else {
          setHistoryIndex(nextIdx);
          setInputValue(history[nextIdx]);
        }
      }
    },
    [historyIndex, progress.commandHistory]
  );

  const insertHintCommand = useCallback(() => {
    if (!currentStep) return;
    // Prefer the first quickCommand or clean commandHint
    const cmd =
      currentStep.quickCommands[0] ??
      currentStep.commandHint.split("->")[0].trim();
    setInputValue(cmd);
    playSound("key", progress.soundEnabled);
  }, [currentStep, progress.soundEnabled]);

  const nextIncident = useMemo(
    () => INCIDENTS.find((i) => i.number === activeIncident.number + 1) ?? null,
    [activeIncident.number]
  );

  return {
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
    currentStepIndex,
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
  };
}
