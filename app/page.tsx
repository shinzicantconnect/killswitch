"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HowToPlayModal } from "@/src/components/arcade/HowToPlayModal";
import { MiniTerminalPreview } from "@/src/components/arcade/MiniTerminalPreview";
import { PixelEmblem } from "@/src/components/arcade/PixelEmblem";
import { IncidentsModal } from "@/src/components/IncidentsModal";
import { PersistedProgress } from "@/src/types/terminal";
import {
  playHoverBlip,
  playMenuTick,
  playPressStartChime,
  startBgmLoop,
  stopBgmLoop,
} from "@/src/utils/segaAudio";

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

export default function LandingPage() {
  const router = useRouter();
  const [progress, setProgress] = useState<PersistedProgress>(DEFAULT_PROGRESS);
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(true);
  const [bgmStarted, setBgmStarted] = useState<boolean>(false);
  const [showIncidents, setShowIncidents] = useState<boolean>(false);
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);
  const [isLaunching, setIsLaunching] = useState<boolean>(false);

  // Hydrate persisted progress from localStorage
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
          setProgress((prev) => ({
            ...prev,
            ...parsed,
            unlockedIncidentIds: Array.from(
              new Set([
                "incident-01-phish",
                ...(parsed.unlockedIncidentIds ?? []),
              ])
            ),
          }));
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      cancelled = true;
      stopBgmLoop();
    };
  }, []);

  const ensureBgmOnInteraction = useCallback(() => {
    if (progress.soundEnabled && bgmEnabled && !bgmStarted) {
      startBgmLoop();
      setBgmStarted(true);
    }
  }, [bgmEnabled, bgmStarted, progress.soundEnabled]);

  const handleToggleSound = () => {
    const nextSound = !progress.soundEnabled;
    const next = { ...progress, soundEnabled: nextSound };
    setProgress(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }

    if (!nextSound) {
      stopBgmLoop();
      setBgmStarted(false);
    } else {
      playMenuTick(true);
      if (bgmEnabled) {
        startBgmLoop();
        setBgmStarted(true);
      }
    }
  };

  const handleToggleBgm = () => {
    const nextBgm = !bgmEnabled;
    setBgmEnabled(nextBgm);
    playMenuTick(progress.soundEnabled);
    if (nextBgm && progress.soundEnabled) {
      startBgmLoop();
      setBgmStarted(true);
    } else {
      stopBgmLoop();
      setBgmStarted(false);
    }
  };

  const handleToggleCrt = () => {
    ensureBgmOnInteraction();
    playMenuTick(progress.soundEnabled);
    const next = { ...progress, crtEnabled: !progress.crtEnabled };
    setProgress(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const launchTerminal = useCallback(
    (incidentId?: string) => {
      if (isLaunching) return;
      setIsLaunching(true);
      stopBgmLoop();

      if (incidentId) {
        const next = { ...progress, activeIncidentId: incidentId };
        setProgress(next);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
      }

      playPressStartChime(progress.soundEnabled);
      window.setTimeout(() => {
        router.push("/play");
        window.setTimeout(() => {
          setIsLaunching(false);
        }, 400);
      }, 320);
    },
    [isLaunching, progress, router]
  );

  // Enter / Space triggers PRESS START when no modal is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowIncidents(false);
        setShowHowToPlay(false);
        return;
      }
      if (showIncidents || showHowToPlay) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "BUTTON" || tag === "A") return;

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        launchTerminal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const onPageShow = () => setIsLaunching(false);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [launchTerminal, showHowToPlay, showIncidents]);

  return (
    <main
      onClick={ensureBgmOnInteraction}
      className="relative min-h-dvh w-full flex flex-col justify-between bg-[#07070c] text-slate-200 overflow-x-hidden"
    >
      {/* Top Arcade Status Bar */}
      <header className="w-full border-b-2 border-purple-500/40 bg-[#111122]/95 px-3 py-2.5 sm:px-6">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5 font-pixel text-[9px] sm:text-[10px]">
            <span className="text-purple-300">1UP // GUEST_OPERATOR</span>
            <span className="text-emerald-400">CREDIT 00 [FREE PLAY]</span>
            <span className="hidden md:inline text-slate-400">
              NO LOGIN REQUIRED
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onMouseEnter={() => playHoverBlip(progress.soundEnabled)}
              onClick={handleToggleSound}
              className={`font-pixel text-[9px] sm:text-[10px] px-2.5 py-1.5 border-2 transition-colors cursor-pointer ${
                progress.soundEnabled
                  ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-600 bg-[#07070c] text-slate-400"
              }`}
            >
              SOUND: {progress.soundEnabled ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onMouseEnter={() => playHoverBlip(progress.soundEnabled)}
              onClick={handleToggleBgm}
              className={`font-pixel text-[9px] sm:text-[10px] px-2.5 py-1.5 border-2 transition-colors cursor-pointer ${
                bgmEnabled && progress.soundEnabled
                  ? "border-purple-400 bg-purple-500/15 text-purple-200"
                  : "border-slate-600 bg-[#07070c] text-slate-400"
              }`}
              title="Toggle 16-bit Sega FM Background Music"
            >
              BGM: {bgmEnabled && progress.soundEnabled ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onMouseEnter={() => playHoverBlip(progress.soundEnabled)}
              onClick={handleToggleCrt}
              className={`font-pixel text-[9px] sm:text-[10px] px-2.5 py-1.5 border-2 transition-colors cursor-pointer ${
                progress.crtEnabled
                  ? "border-purple-400 bg-purple-500/15 text-purple-200"
                  : "border-slate-600 bg-[#07070c] text-slate-400"
              }`}
            >
              CRT: {progress.crtEnabled ? "ON" : "OFF"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero & Preview Container */}
      <div className="mx-auto w-full max-w-5xl flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-10 gap-8">
        {/* Hero Frame */}
        <section className="w-full bg-[#111122] pixel-box-purple p-6 sm:p-10 text-center flex flex-col items-center">
          {/* Status Pill */}
          <div className="inline-flex items-center gap-2 border-2 border-emerald-500/60 bg-[#07070c] px-3 py-1 mb-5">
            <span className="h-2 w-2 bg-emerald-400 pixel-cursor" />
            <span className="font-pixel text-[9px] sm:text-[10px] text-emerald-400 tracking-wider">
              SYSTEM ONLINE // BREACH ALERT ACTIVE
            </span>
          </div>

          <PixelEmblem />

          {/* Pixel Title Banner */}
          <h1
            className="font-pixel text-3xl sm:text-5xl md:text-6xl text-purple-300 tracking-wider mt-3 mb-4"
            style={{
              textShadow: "4px 4px 0px #581c87, 0 0 24px rgba(168,85,247,0.55)",
            }}
          >
            KILLSWITCH
          </h1>

          <p className="font-vt text-xl sm:text-2xl md:text-3xl text-slate-200 tracking-wide max-w-2xl mb-7">
            TYPE COMMANDS. TRACE INTRUSIONS. PULL THE PLUG ON CYBERCRIME.
          </p>

          {/* Primary Arcade CTA */}
          <button
            type="button"
            onMouseEnter={() => playHoverBlip(progress.soundEnabled)}
            onClick={() => launchTerminal()}
            disabled={isLaunching}
            className="font-pixel text-xs sm:text-sm md:text-base bg-purple-600 hover:bg-purple-500 text-white px-6 py-4 sm:px-8 sm:py-5 pixel-btn-arcade cursor-pointer mb-6"
          >
            {isLaunching
              ? "BOOTING SOC TERMINAL..."
              : "> PRESS START // ENTER TERMINAL"}
          </button>

          {/* Secondary Quick-Select Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onMouseEnter={() => playHoverBlip(progress.soundEnabled)}
              onClick={() => {
                ensureBgmOnInteraction();
                playMenuTick(progress.soundEnabled);
                setShowIncidents(true);
              }}
              className="font-pixel text-[10px] sm:text-xs border-2 border-purple-400/70 bg-[#07070c] px-4 py-2.5 text-purple-200 hover:bg-purple-500/20 transition-colors cursor-pointer"
            >
              [ SELECT INCIDENT ]
            </button>

            <button
              type="button"
              onMouseEnter={() => playHoverBlip(progress.soundEnabled)}
              onClick={() => {
                ensureBgmOnInteraction();
                playMenuTick(progress.soundEnabled);
                setShowHowToPlay(true);
              }}
              className="font-pixel text-[10px] sm:text-xs border-2 border-slate-600 bg-[#07070c] px-4 py-2.5 text-slate-200 hover:border-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              [ HOW TO PLAY ]
            </button>
          </div>

          <p className="font-pixel text-[9px] text-slate-500 mt-5">
            PRESS [ENTER] OR [SPACE] TO START IMMEDIATELY
          </p>
        </section>

        {/* Interactive "How to Play" 3-Card Strip */}
        <section className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#111122] pixel-box-slate p-4">
            <div className="font-pixel text-[10px] text-red-400 mb-2">
              01. READ THE ALERT
            </div>
            <p className="font-vt text-lg sm:text-xl text-slate-300 leading-snug">
              Drop straight into a live SOC intrusion. Inspect mail, auth, and
              firewall logs to find the entry point.
            </p>
          </div>

          <div className="bg-[#111122] pixel-box-slate p-4">
            <div className="font-pixel text-[10px] text-purple-300 mb-2">
              02. FOLLOW GUIDED HINTS
            </div>
            <p className="font-vt text-lg sm:text-xl text-slate-300 leading-snug">
              Learn real Linux & security commands with live step-by-step hints,
              or switch to Pro Mode for a challenge.
            </p>
          </div>

          <div className="bg-[#111122] pixel-box-slate p-4">
            <div className="font-pixel text-[10px] text-emerald-400 mb-2">
              03. BLOCK & ISOLATE
            </div>
            <p className="font-vt text-lg sm:text-xl text-slate-300 leading-snug">
              Decode C2 payloads, sever attacker IPs at the firewall, and
              quarantine compromised hosts before exfiltration hits 100%.
            </p>
          </div>
        </section>

        {/* Live Auto-Typing Pixel Mini-Terminal Preview */}
        <MiniTerminalPreview />
      </div>

      {/* Footer */}
      <footer className="w-full border-t border-slate-800/80 bg-[#0b0b14] px-4 py-2.5 text-center space-y-1">
        <p className="font-pixel text-[9px] text-slate-500 tracking-wider">
          KILLSWITCH // 100% CLIENT-SIDE SOC TERMINAL // PROGRESS SAVED LOCALLY
        </p>
        <p className="font-pixel text-[9px] text-purple-400/75 tracking-wider">
          Developed by: Sai Mendoza
        </p>
      </footer>

      {/* Modals */}
      <IncidentsModal
        isOpen={showIncidents}
        progress={progress}
        onSelectIncident={(id) => {
          setShowIncidents(false);
          launchTerminal(id);
        }}
        onClose={() => {
          playMenuTick(progress.soundEnabled);
          setShowIncidents(false);
        }}
      />

      <HowToPlayModal
        isOpen={showHowToPlay}
        onClose={() => {
          playMenuTick(progress.soundEnabled);
          setShowHowToPlay(false);
        }}
        onStart={() => {
          setShowHowToPlay(false);
          launchTerminal();
        }}
      />

      {/* Toggleable CRT Scanlines & Vignette */}
      {progress.crtEnabled && (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-40 crt-overlay" />
          <div aria-hidden="true" className="fixed inset-0 z-40 crt-vignette" />
        </>
      )}
    </main>
  );
}
