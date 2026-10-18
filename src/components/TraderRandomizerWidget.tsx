'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Trader } from '@/lib/db';
import {
  Dices,
  Sparkles,
  Check,
  ArrowRight,
  Trash2,
  Volume2,
  VolumeX,
  ChevronDown,
} from 'lucide-react';

interface TraderRandomizerWidgetProps {
  traders: Trader[];
  selectedTraderId: string;
  onSelectTrader: (id: string) => void;
}

// Procedural Web Audio API sound synthesizer
function playTickSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.025);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.025);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.025);
  } catch {
    // Ignore
  }
}

function playWinSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const startTime = ctx.currentTime + idx * 0.05;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.07, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.18);
    });
  } catch {
    // Ignore
  }
}

export default function TraderRandomizerWidget({
  traders,
  selectedTraderId,
  onSelectTrader,
}: TraderRandomizerWidgetProps) {
  const [isRolling, setIsRolling] = useState(false);
  const [displayedTrader, setDisplayedTrader] = useState<Trader | null>(null);

  // Lazy initialize state from localStorage to avoid cascading render lint errors
  const [soundEnabled, setSoundEnabled] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('random_sound_enabled');
    return saved !== null ? saved === 'true' : true;
  });

  const [history, setHistory] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('random_trader_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [chosenTrader, setChosenTrader] = useState<Trader | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const savedId = localStorage.getItem('last_random_trader_id');
      if (savedId) {
        return traders.find((t) => t.id === savedId) || null;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [isPoolMenuOpen, setIsPoolMenuOpen] = useState(false);

  const lastChosenIdRef = useRef<string | null>(chosenTrader ? chosenTrader.id : null);
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const poolRef = useRef<HTMLDivElement>(null);

  // Click outside listener for pool menu
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (poolRef.current && !poolRef.current.contains(event.target as Node)) {
        setIsPoolMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
    };
  }, []);

  const activePool = useMemo(() => {
    return traders.filter((t) => !excludedIds.has(t.id));
  }, [traders, excludedIds]);

  const toggleExclude = (id: string) => {
    if (activePool.length <= 1 && !excludedIds.has(id)) return;
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('random_sound_enabled', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleRoll = () => {
    if (activePool.length === 0 || isRolling) return;

    let candidatePool = activePool;
    if (activePool.length > 1 && lastChosenIdRef.current) {
      const filtered = activePool.filter((t) => t.id !== lastChosenIdRef.current);
      if (filtered.length > 0) candidatePool = filtered;
    }

    const winner = candidatePool[Math.floor(Math.random() * candidatePool.length)];
    lastChosenIdRef.current = winner.id;

    setIsRolling(true);
    setChosenTrader(null);

    let step = 0;
    const totalSteps = 16;
    let delay = 50;

    const runStep = () => {
      const randomIndex = Math.floor(Math.random() * activePool.length);
      setDisplayedTrader(activePool[randomIndex]);

      if (soundEnabled) playTickSound();

      step += 1;
      if (step < totalSteps) {
        delay += 15;
        animationTimerRef.current = setTimeout(runStep, delay);
      } else {
        setDisplayedTrader(winner);
        setChosenTrader(winner);
        setIsRolling(false);
        if (soundEnabled) playWinSound();

        setHistory((prev) => {
          const next = [winner.name, ...prev.filter((n) => n !== winner.name)].slice(0, 5);
          try {
            localStorage.setItem('random_trader_history', JSON.stringify(next));
            localStorage.setItem('last_random_trader_id', winner.id);
          } catch {
            // ignore
          }
          return next;
        });
      }
    };

    runStep();
  };

  const handleApply = () => {
    if (chosenTrader) onSelectTrader(chosenTrader.id);
  };

  const handleFlushHistory = () => {
    setHistory([]);
    lastChosenIdRef.current = null;
    try {
      localStorage.removeItem('random_trader_history');
      localStorage.removeItem('last_random_trader_id');
    } catch {
      // ignore
    }
  };

  const isCurrentActive = Boolean(chosenTrader && selectedTraderId === chosenTrader.id);

  return (
    <div className="relative z-20 flex min-h-[46px] flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 shadow-xs backdrop-blur-xl transition-colors dark:border-white/[0.08] dark:bg-[#0f1117]">
      {/* GAUCHE : Bouton de tirage + Cadre résultat & activation */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        <button
          onClick={handleRoll}
          disabled={isRolling || activePool.length === 0}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-violet-500 active:scale-95 disabled:opacity-40"
          title="Tirer un profil trader au sort pour démarrer la session"
        >
          <Dices className={`h-3.5 w-3.5 ${isRolling ? 'animate-spin' : ''}`} />
          <span>{isRolling ? 'Tirage...' : chosenTrader ? 'Relancer' : 'Pick Next Profile'}</span>
        </button>

        {/* Cadre de résultat */}
        <div className="flex h-8 min-w-[140px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs transition-colors dark:border-white/[0.08] dark:bg-black/40">
          {isRolling ? (
            <span className="font-mono font-bold text-violet-600 dark:text-violet-400 animate-pulse">
              🎲 {displayedTrader?.name}...
            </span>
          ) : chosenTrader ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-500 dark:text-zinc-500">Locked:</span>
              <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">{chosenTrader.name}</span>
            </div>
          ) : (
            <span className="text-slate-400 dark:text-zinc-500 text-[11px] font-mono">En attente de tirage</span>
          )}
        </div>

        {/* Bouton d'activation rapide */}
        {chosenTrader && !isRolling && (
          <button
            onClick={handleApply}
            disabled={isCurrentActive}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-mono font-medium transition ${
              isCurrentActive
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 cursor-default'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 dark:bg-white/[0.05] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white'
            }`}
            title={`Filtrer le dashboard sur ${chosenTrader.name}`}
          >
            {isCurrentActive ? (
              <>
                <Check className="h-3 w-3" />
                <span>Actif</span>
              </>
            ) : (
              <>
                <span>Activer</span>
                <ArrowRight className="h-3 w-3 text-slate-400 dark:text-zinc-400" />
              </>
            )}
          </button>
        )}
      </div>

      {/* DROITE : Pool compact + Anti-doublon + Historique + Son */}
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="hidden items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:bg-white/[0.03] dark:text-zinc-400 lg:inline-flex"
          title="Garantit qu'aucun trader n'est tiré 2 fois de suite"
        >
          <Sparkles className="h-2.5 w-2.5 text-violet-500 dark:text-violet-400" />
          Anti-doublon
        </span>

        {/* Popover du Pool d'IDs */}
        <div className="relative" ref={poolRef}>
          <button
            onClick={() => setIsPoolMenuOpen(!isPoolMenuOpen)}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-mono font-medium text-slate-700 transition hover:bg-slate-100 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-zinc-300 dark:hover:bg-white/[0.06]"
            title="Gérer les profils inclus dans le tirage"
          >
            <span>Pool: {activePool.length} IDs</span>
            <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform dark:text-zinc-400 ${isPoolMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isPoolMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl backdrop-blur-2xl animate-fade-in z-50 dark:border-white/10 dark:bg-[#0f1117]">
              <div className="mb-1.5 px-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                Inclus dans le tirage
              </div>
              <div className="space-y-0.5 max-h-48 overflow-y-auto">
                {traders.map((t) => {
                  const isExcluded = excludedIds.has(t.id);
                  return (
                    <button
                      key={t.id}
                      onClick={() => toggleExclude(t.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs font-mono transition ${
                        !isExcluded
                          ? 'text-slate-700 hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-white/[0.06]'
                          : 'text-slate-400 line-through hover:bg-slate-50 dark:text-zinc-500 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <span className="truncate">{t.name}</span>
                      <span className={`h-2 w-2 rounded-full ${!isExcluded ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-zinc-700'}`} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Historique */}
        {history.length > 0 && (
          <div className="flex items-center gap-1 border-l border-slate-200 pl-2 dark:border-white/[0.08]">
            <div className="hidden sm:flex items-center gap-1 font-mono text-[11px]">
              {history.slice(0, 3).map((name, idx) => (
                <span
                  key={`${name}-${idx}`}
                  className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600 dark:bg-white/[0.04] dark:text-zinc-400"
                >
                  {name}
                </span>
              ))}
            </div>
            <button
              onClick={handleFlushHistory}
              className="p-1 text-slate-400 transition hover:text-rose-500 dark:text-zinc-500 dark:hover:text-rose-400"
              title="Vider l'historique"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Toggle son */}
        <button
          onClick={toggleSound}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-500 dark:hover:bg-white/[0.05] dark:hover:text-zinc-300"
          title={soundEnabled ? 'Désactiver le son' : 'Activer le son'}
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
