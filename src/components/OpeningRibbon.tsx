"use client";

import { useEffect, useState } from "react";
import { Scissors, Sparkles, Vote } from "lucide-react";

interface OpeningRibbonProps {
  electionTitle: string;
  welcomeMessage?: string;
}

const SESSION_KEY = "campusvote_ribbon_opened";

export function OpeningRibbon({
  electionTitle,
  welcomeMessage,
}: OpeningRibbonProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const alreadyOpened = sessionStorage.getItem(SESSION_KEY) === "1";
      if (!alreadyOpened) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  function handleCutRibbon() {
    if (opening) return;
    setOpening(true);
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage errors in private browsing
    }

    window.setTimeout(() => {
      setVisible(false);
    }, 750);
  }

  if (!mounted || !visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Election Opening Banner"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
    >
      {/* Left & Right Curtain Panels */}
      <div
        className={`absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 transition-transform duration-700 ease-in-out ${
          opening ? "-translate-x-full" : "translate-x-0"
        }`}
      />
      <div
        className={`absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-slate-950 via-indigo-950 to-slate-900 transition-transform duration-700 ease-in-out ${
          opening ? "translate-x-full" : "translate-x-0"
        }`}
      />

      {/* Horizontal Ceremonial Ribbon (Left & Right Halves) */}
      <div
        className={`pointer-events-none absolute left-0 top-1/2 h-2.5 w-1/2 -translate-y-1/2 bg-gradient-to-r from-indigo-500/40 via-amber-400 to-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.5)] transition-all duration-700 ease-in-out ${
          opening ? "-translate-x-full opacity-0" : "translate-x-0 opacity-100"
        }`}
      />
      <div
        className={`pointer-events-none absolute right-0 top-1/2 h-2.5 w-1/2 -translate-y-1/2 bg-gradient-to-l from-indigo-500/40 via-amber-400 to-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.5)] transition-all duration-700 ease-in-out ${
          opening ? "translate-x-full opacity-0" : "translate-x-0 opacity-100"
        }`}
      />

      {/* Center Welcome Card */}
      <div
        className={`relative z-10 mx-4 w-full max-w-md rounded-3xl border border-white/15 bg-slate-900/90 p-7 text-center text-white shadow-2xl backdrop-blur-xl transition-all duration-500 sm:p-9 ${
          opening ? "scale-90 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/20 text-amber-300 ring-1 ring-amber-300/30">
          <Sparkles className="h-7 w-7 animate-pulse" />
        </div>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300">
          {welcomeMessage || "Official College Election"}
        </p>

        <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {electionTitle}
        </h2>

        <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
          Every vote shapes our campus. Cut the ribbon to enter the official
          election portal.
        </p>

        <button
          type="button"
          onClick={handleCutRibbon}
          className="group mt-7 inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 px-7 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-amber-400/25 transition-all duration-200 hover:scale-[1.02] hover:shadow-amber-400/40 active:scale-95 sm:w-auto"
        >
          <Scissors className="h-5 w-5 transition-transform duration-200 group-hover:-rotate-12" />
          <span>Let&apos;s Vote</span>
          <Vote className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
