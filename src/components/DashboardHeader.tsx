'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { Trader } from '@/lib/db';
import {
  Shield,
  ChevronDown,
  UserCheck,
  UserPlus,
  Edit2,
  Trash2,
  Plus,
  X,
  Layers,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export type DashboardTab = 'portfolio' | 'challenges' | 'daily' | 'payouts' | 'hedge';

interface DashboardHeaderProps {
  traders?: Trader[];
  challengeCount?: number;
  selectedTraderId?: string;
  onSelectTrader?: (id: string) => void;
  onAddTrader?: (name: string) => Promise<void>;
  onEditTrader?: (id: string, name: string) => Promise<void>;
  onDeleteTrader?: (id: string) => Promise<void>;
  onAddChallenge?: () => void;
  activeTab?: DashboardTab;
  onTabChange?: (tab: DashboardTab) => void;
  currentPage?: 'dashboard' | 'hedge' | 'voyage';
}

export default function DashboardHeader({
  traders = [],
  challengeCount = 0,
  selectedTraderId = 'all',
  onSelectTrader,
  onAddTrader,
  onEditTrader,
  onDeleteTrader,
  onAddChallenge,
  activeTab = 'portfolio',
  onTabChange,
  currentPage = 'dashboard',
}: DashboardHeaderProps) {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  const activeTrader = traders.find((t) => t.id === selectedTraderId);
  const activeLabel = activeTrader ? activeTrader.name : 'Consolidated';

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getErrorMessage = (error: unknown) => {
    return error instanceof Error ? error.message : 'Une erreur est survenue';
  };

  const closeOverlay = () => {
    setIsAdding(false);
    setIsEditing(false);
    setNameInput('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !onAddTrader) return;
    try {
      await onAddTrader(nameInput.trim());
      closeOverlay();
      setIsProfileMenuOpen(false);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !selectedTraderId || selectedTraderId === 'all' || !onEditTrader) return;
    try {
      await onEditTrader(selectedTraderId, nameInput.trim());
      closeOverlay();
      setIsProfileMenuOpen(false);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!selectedTraderId || selectedTraderId === 'all' || !onDeleteTrader) return;
    const confirmMsg = `Êtes-vous sûr de vouloir supprimer définitivement le profil "${activeTrader?.name}" ? Tous les challenges associés seront effacés.`;
    if (confirm(confirmMsg)) {
      try {
        await onDeleteTrader(selectedTraderId);
        setIsProfileMenuOpen(false);
      } catch (err) {
        alert(getErrorMessage(err));
      }
    }
  };

  const startEdit = () => {
    if (!activeTrader) return;
    setNameInput(activeTrader.name);
    setIsProfileMenuOpen(false);
    setIsAdding(false);
    setIsEditing(true);
  };

  const startAdd = () => {
    setNameInput('');
    setIsProfileMenuOpen(false);
    setIsEditing(false);
    setIsAdding(true);
  };

  // Breadcrumb mapping
  const getBreadcrumb = () => {
    if (currentPage === 'hedge') return 'Risk Management / Hedge Engine';
    if (currentPage === 'voyage') return 'Syndicate Capital / Travel Fund';
    if (activeTab === 'challenges') return 'Trading Workstation / Challenges';
    if (activeTab === 'daily') return 'Performance Analytics / Daily Ledger';
    if (activeTab === 'payouts') return 'Capital Distributions / Payouts';
    if (activeTab === 'hedge') return 'Risk Management / Hedge Engine';
    return 'Trading Workstation / Portfolio';
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-xl transition-colors duration-200 dark:border-white/[0.08] dark:bg-[#08090c]/95">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5 lg:px-6">
        {/* PÔLE GAUCHE : Logo + Titre + Breadcrumbs */}
        <div className="flex items-center gap-3">
          <Link href="/" className="group flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-md shadow-violet-950/40 transition-transform group-hover:scale-105">
              <Shield className="h-4 w-4" />
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-xs font-extrabold uppercase tracking-widest text-slate-900 transition-colors dark:text-zinc-100 sm:text-sm">
                Hedge Terminal
              </span>
            </div>
          </Link>

          <div className="hidden h-4 w-px bg-slate-200 dark:bg-white/10 sm:block" />

          <span className="hidden font-mono text-[11px] text-slate-500 dark:text-zinc-400 md:inline">
            {getBreadcrumb()}
          </span>
        </div>

        {/* PÔLE CENTRAL : Onglets Canoniques Unifiés (56px) */}
        <nav className="hidden items-center gap-1 sm:flex" aria-label="Navigation Principale">
          {/* Portfolio Tab */}
          {onTabChange ? (
            <button
              onClick={() => onTabChange('portfolio')}
              className={`relative flex h-14 items-center px-3 text-xs font-medium transition-all ${
                activeTab === 'portfolio' && currentPage === 'dashboard'
                  ? 'font-semibold text-violet-600 dark:text-violet-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Portfolio
              {activeTab === 'portfolio' && currentPage === 'dashboard' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 dark:bg-violet-400 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
              )}
            </button>
          ) : (
            <Link
              href="/"
              className={`relative flex h-14 items-center px-3 text-xs font-medium transition-all ${
                currentPage === 'dashboard'
                  ? 'font-semibold text-violet-600 dark:text-violet-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Portfolio
            </Link>
          )}

          {/* Challenges Tab */}
          {onTabChange ? (
            <button
              onClick={() => onTabChange('challenges')}
              className={`relative flex h-14 items-center px-3 text-xs font-medium transition-all ${
                activeTab === 'challenges' && currentPage === 'dashboard'
                  ? 'font-semibold text-violet-600 dark:text-violet-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Challenges
              {activeTab === 'challenges' && currentPage === 'dashboard' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 dark:bg-violet-400 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
              )}
            </button>
          ) : (
            <Link
              href="/?tab=challenges"
              className="relative flex h-14 items-center px-3 text-xs font-medium text-slate-600 hover:text-slate-900 transition-all dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              Challenges
            </Link>
          )}

          {/* Daily Ledger Tab */}
          {onTabChange ? (
            <button
              onClick={() => onTabChange('daily')}
              className={`relative flex h-14 items-center px-3 text-xs font-medium transition-all ${
                activeTab === 'daily' && currentPage === 'dashboard'
                  ? 'font-semibold text-violet-600 dark:text-violet-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Daily Ledger
              {activeTab === 'daily' && currentPage === 'dashboard' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 dark:bg-violet-400 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
              )}
            </button>
          ) : (
            <Link
              href="/?tab=daily"
              className="relative flex h-14 items-center px-3 text-xs font-medium text-slate-600 hover:text-slate-900 transition-all dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              Daily Ledger
            </Link>
          )}

          {/* Payouts Tab */}
          {onTabChange ? (
            <button
              onClick={() => onTabChange('payouts')}
              className={`relative flex h-14 items-center px-3 text-xs font-medium transition-all ${
                activeTab === 'payouts' && currentPage === 'dashboard'
                  ? 'font-semibold text-violet-600 dark:text-violet-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Payouts
              {activeTab === 'payouts' && currentPage === 'dashboard' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 dark:bg-violet-400 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
              )}
            </button>
          ) : (
            <Link
              href="/?tab=payouts"
              className="relative flex h-14 items-center px-3 text-xs font-medium text-slate-600 hover:text-slate-900 transition-all dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              Payouts
            </Link>
          )}

          {/* Hedge Engine Tab */}
          <Link
            href="/hedge"
            className={`relative flex h-14 items-center px-3 text-xs font-medium transition-all ${
              currentPage === 'hedge' || (currentPage === 'dashboard' && activeTab === 'hedge')
                ? 'font-semibold text-violet-600 dark:text-violet-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Hedge Engine
            {(currentPage === 'hedge' || (currentPage === 'dashboard' && activeTab === 'hedge')) && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 dark:bg-violet-400 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
            )}
          </Link>

          {/* Travel Fund Tab */}
          <Link
            href="/voyage"
            className={`relative flex h-14 items-center px-3 text-xs font-medium transition-all ${
              currentPage === 'voyage'
                ? 'font-semibold text-violet-600 dark:text-violet-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Travel Fund
            {currentPage === 'voyage' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 dark:bg-violet-400 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
            )}
          </Link>
        </nav>

        {/* PÔLE DROIT : Workspace Profile Dropdown + Live DB + ThemeToggle + CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Workspace Profile Dropdown */}
          {onSelectTrader && (
            <div className="relative" ref={menuRef}>
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100/70 px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-white/15 dark:hover:bg-white/[0.06]"
              title="Changer de profil de trading"
            >
              <div className="flex h-4 w-4 items-center justify-center rounded bg-violet-600/20 text-[9px] font-bold text-violet-600 dark:bg-violet-600/30 dark:text-violet-300">
                {activeTrader ? activeTrader.name.slice(0, 1).toUpperCase() : <Layers className="h-2.5 w-2.5" />}
              </div>
              <span className="max-w-[110px] truncate sm:max-w-[140px] font-mono text-[11px] font-semibold">{activeLabel}</span>
              <span className="rounded bg-slate-200/80 px-1 py-0.2 text-[9px] font-mono font-medium text-slate-600 dark:bg-white/[0.06] dark:text-zinc-400">
                {challengeCount}
              </span>
              <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform dark:text-zinc-400 ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Menu Déroulant des Profils */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl backdrop-blur-2xl transition-all animate-fade-in z-50 dark:border-white/10 dark:bg-[#0f1117] dark:shadow-2xl dark:shadow-black/80">
                <div className="px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Profils Traders ({traders.length})
                </div>

                {/* Vue globale */}
                <button
                  onClick={() => {
                    onSelectTrader('all');
                    setIsProfileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                    selectedTraderId === 'all'
                      ? 'bg-violet-50 text-violet-700 font-semibold dark:bg-violet-600/20 dark:text-violet-200'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                    <span>Consolidated Portfolio</span>
                  </div>
                  {selectedTraderId === 'all' && <UserCheck className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />}
                </button>

                {/* Liste des traders */}
                <div className="my-1 max-h-48 overflow-y-auto space-y-0.5">
                  {traders.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        onSelectTrader(t.id);
                        setIsProfileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        selectedTraderId === t.id
                          ? 'bg-violet-50 text-violet-700 font-semibold dark:bg-violet-600/20 dark:text-violet-200'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex h-4 w-4 items-center justify-center rounded bg-slate-200 text-[9px] font-bold text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {t.name.slice(0, 1).toUpperCase()}
                        </div>
                        <span className="truncate">{t.name}</span>
                      </div>
                      {selectedTraderId === t.id && <UserCheck className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />}
                    </button>
                  ))}
                </div>

                {/* Actions de gestion du profil */}
                <div className="border-t border-slate-100 pt-1 mt-1 space-y-0.5 dark:border-white/[0.06]">
                  <button
                    onClick={startAdd}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                    <span>Nouveau profil</span>
                  </button>

                  {selectedTraderId !== 'all' && (
                    <>
                      <button
                        onClick={startEdit}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white"
                      >
                        <Edit2 className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                        <span>Renommer ce profil</span>
                      </button>
                      <button
                        onClick={handleDelete}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Supprimer le profil</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          )}

          {/* Live DB Indicator */}
          <div className="hidden items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 lg:flex" title="Connecté à la base Supabase">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span>Live DB</span>
          </div>

          {/* Theme Switcher */}
          <ThemeToggle />

          {/* New Challenge Primary Action */}
          {onAddChallenge && (
            <button
              onClick={onAddChallenge}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-violet-500 active:scale-95"
              title="Créer un nouveau challenge pour ce profil"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span className="hidden sm:inline">Nouveau Challenge</span>
              <span className="sm:hidden">Challenge</span>
            </button>
          )}
        </div>
      </div>

      {/* MODALE D'AJOUT / RENOMMAGE DU PROFIL */}
      {(isAdding || isEditing) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md animate-fade-in"
          onClick={closeOverlay}
        >
          <div
            className="relative w-full max-w-sm overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-2xl transition-all dark:border-white/10 dark:bg-[#0f1117] dark:shadow-black"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/[0.06]">
              <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
                {isAdding ? 'Créer un profil trader' : 'Renommer le profil'}
              </h3>
              <button
                onClick={closeOverlay}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={isAdding ? handleCreate : handleUpdate} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                  Nom du profil
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Kenan-Alpha, Walid-Apex..."
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 outline-none transition focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 dark:border-white/10 dark:bg-black/50 dark:text-zinc-100"
                  autoFocus
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeOverlay}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-500 shadow-sm"
                >
                  {isAdding ? 'Créer' : 'Sauvegarder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
