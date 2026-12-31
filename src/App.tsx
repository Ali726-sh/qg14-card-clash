import React, { useCallback, useEffect, useState } from 'react';
import { Globe, LogOut, ShieldCheck } from 'lucide-react';
import { AdminLibraryPage } from './components/pages/AdminLibraryPage';
import { AuthGatePage } from './components/pages/AuthGatePage';
import { HealthManagerPage } from './components/pages/HealthManagerPage';
import { JudgeDashboardPage } from './components/pages/JudgeDashboardPage';
import { LandingPage } from './components/pages/LandingPage';
import { MatchCreationPage } from './components/pages/MatchCreationPage';
import { PlayerPortalPage } from './components/pages/PlayerPortalPage';
import { RoundPresentationPage } from './components/pages/RoundPresentationPage';
import { CardPreviewModal } from './components/ui/CardPreviewModal';
import { ToastStack } from './components/ui/ConfirmModal';
import { QG14Emblem } from './components/ui/Logo';
import { api, type PublicOverview } from './lib/api';
import { useMatchSocket } from './lib/useMatchSocket';
import { t } from './shared/i18n';
import type {
  AuthSession,
  CardDef,
  GameModeId,
  Language,
  LibrarySnapshot,
  MatchSummary,
  MatchView,
  WsNotification,
} from './shared/types';

type ViewName =
  | 'landing'
  | 'auth-judge'
  | 'auth-token'
  | 'create'
  | 'judge'
  | 'round'
  | 'health'
  | 'player'
  | 'admin';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [view, setView] = useState<ViewName>('landing');
  const [overview, setOverview] = useState<PublicOverview | null>(null);
  const [selectedMode, setSelectedMode] = useState<GameModeId>('standard');

  // Session token kept strictly in React memory (never localStorage)
  const [session, setSession] = useState<AuthSession | null>(null);
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [activeMatch, setActiveMatch] = useState<MatchView | null>(null);
  const [activeRoundNum, setActiveRoundNum] = useState<number>(1);
  const [library, setLibrary] = useState<LibrarySnapshot | null>(null);

  const [inspectCard, setInspectCard] = useState<CardDef | null>(null);
  const [toasts, setToasts] = useState<WsNotification[]>([]);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const pushToast = useCallback((note: WsNotification) => {
    setToasts((prev) => [note, ...prev].slice(0, 2));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== note.id));
    }, 3200);
  }, []);

  const pushLocalError = useCallback((msg: string) => {
    setGlobalError(msg);
    window.setTimeout(() => setGlobalError(null), 5000);
  }, []);

  // Keep <html dir="..." lang="..."> synced for Arabic RTL & English LTR
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Initial public overview load + hash token bootstrap + ?autostart=1 support
  useEffect(() => {
    let mounted = true;

    const consumeHashToken = async (): Promise<boolean> => {
      const hash = window.location.hash.replace(/^#/, '');
      if (!hash) return false;
      const params = new URLSearchParams(hash);
      const token = params.get('token');
      if (!token) return false;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      try {
        const { session: authSession } = await api.loginToken(token);
        if (!mounted) return true;
        setSession(authSession);
        if (authSession.matchId) {
          const res = await api.getMatch(authSession.sessionToken, authSession.matchId);
          if (!mounted) return true;
          setActiveMatch(res.match);
          setActiveRoundNum(Math.max(1, res.match.currentRound || 1));
          setView(authSession.role === 'p1' || authSession.role === 'p2' ? 'player' : 'judge');
        }
      } catch (err) {
        pushLocalError(err instanceof Error ? err.message : 'Invalid access link.');
      }
      return true;
    };

    const onHashChange = () => {
      void consumeHashToken();
    };
    window.addEventListener('hashchange', onHashChange);

    (async () => {
      try {
        const data = await api.getOverview();
        if (!mounted) return;
        setOverview(data);
        setSelectedMode(data.settings.defaultMode);
      } catch {
        // Retry gracefully if server boots right after
      }

      const consumed = await consumeHashToken();
      if (consumed || !mounted) return;

      const qs = new URLSearchParams(window.location.search);
      if (qs.get('autostart') === '1') {
        setView('auth-judge');
      }
    })();

    return () => {
      mounted = false;
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [pushLocalError]);

  const loadMatches = useCallback(async (tok: string) => {
    const res = await api.listMatches(tok);
    setMatches(res.matches);
  }, []);

  const loadLibrary = useCallback(async (tok: string) => {
    const lib = await api.getLibrary(tok);
    setLibrary(lib);
  }, []);

  const handleAuthSuccess = async (newSession: AuthSession) => {
    setSession(newSession);
    setGlobalError(null);
    const updatedOverview = await api.getOverview().catch(() => null);
    if (updatedOverview) setOverview(updatedOverview);

    if (newSession.role === 'p1' || newSession.role === 'p2') {
      if (newSession.matchId) {
        const res = await api.getMatch(newSession.sessionToken, newSession.matchId);
        setActiveMatch(res.match);
        setActiveRoundNum(Math.max(1, res.match.currentRound || 1));
      }
      setView('player');
      return;
    }

    await Promise.all([loadMatches(newSession.sessionToken), loadLibrary(newSession.sessionToken)]);
    if (newSession.role === 'judge' && newSession.matchId) {
      const res = await api.getMatch(newSession.sessionToken, newSession.matchId);
      setActiveMatch(res.match);
      setActiveRoundNum(Math.max(1, res.match.currentRound || 1));
      setView('judge');
    } else {
      setView('create');
    }
  };

  const handleLogout = async () => {
    if (session) {
      await api.logout(session.sessionToken).catch(() => {});
    }
    setSession(null);
    setActiveMatch(null);
    setMatches([]);
    setView('landing');
  };

  // Real-time WebSocket synchronization for active match
  const { wsConnected } = useMatchSocket({
    sessionToken: session?.sessionToken ?? null,
    matchId: activeMatch?.id ?? null,
    onMatchState: useCallback((updated: MatchView) => {
      setActiveMatch(updated);
      if (updated.currentRound > 0) {
        setActiveRoundNum((prev) => (prev < 1 ? updated.currentRound : prev));
      }
    }, []),
    onNotification: pushToast,
  });

  const isStaff = session?.role === 'admin' || session?.role === 'judge';

  const openMatch = async (matchId: string) => {
    if (!session) return;
    try {
      const res = await api.getMatch(session.sessionToken, matchId);
      setActiveMatch(res.match);
      setActiveRoundNum(Math.max(1, res.match.currentRound || 1));
      setView('judge');
    } catch (err) {
      pushLocalError(err instanceof Error ? err.message : 'Unable to open match.');
    }
  };

  const openRoleView = async (matchId: string, role: 'p1' | 'p2') => {
    if (!session) return;
    try {
      const res = await api.openRoleSession(session.sessionToken, matchId, role);
      setSession(res.session);
      const matchRes = await api.getMatch(res.session.sessionToken, matchId);
      setActiveMatch(matchRes.match);
      setActiveRoundNum(Math.max(1, matchRes.match.currentRound || 1));
      setView('player');
    } catch (err) {
      pushLocalError(err instanceof Error ? err.message : 'Unable to open player interface.');
    }
  };

  const openRoundPage = async (roundNum: number) => {
    if (!session || !activeMatch) return;
    try {
      if (isStaff) {
        const res = await api.openRound(session.sessionToken, activeMatch.id, roundNum);
        setActiveMatch(res.match);
      }
      setActiveRoundNum(roundNum);
      setView('round');
    } catch (err) {
      pushLocalError(err instanceof Error ? err.message : 'Unable to open round.');
    }
  };

  // ---- Top Navigation Bar for Authenticated Workspaces ----
  const renderAppHeader = () => (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-7 py-3 border-b border-[#d4a64a]/25 bg-[#14040a]/95">
      <button
        type="button"
        onClick={() => setView(isStaff ? 'create' : 'landing')}
        className="flex items-center gap-2 shrink-0"
      >
        <QG14Emblem className="w-7 h-7" />
        <span className="font-display text-base font-bold text-[#f6e2a9] whitespace-nowrap">
          {t(lang, 'brand')}
        </span>
      </button>

      <div className="flex items-center gap-2 overflow-x-auto">
        {isStaff && (
          <>
            <button
              type="button"
              onClick={() => setView('create')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                view === 'create' ? 'text-[#f3d27d] bg-[#3d1021]' : 'text-[#d8c4cb] hover:text-[#faf5f0]'
              }`}
            >
              {t(lang, 'navCreateMatch')}
            </button>
            {activeMatch && (
              <button
                type="button"
                onClick={() => setView('judge')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  view === 'judge' ? 'text-[#f3d27d] bg-[#3d1021]' : 'text-[#d8c4cb] hover:text-[#faf5f0]'
                }`}
              >
                {t(lang, 'navJudge')}
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                if (session) await loadLibrary(session.sessionToken);
                setView('admin');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                view === 'admin' ? 'text-[#f3d27d] bg-[#3d1021]' : 'text-[#d8c4cb] hover:text-[#faf5f0]'
              }`}
            >
              {t(lang, 'navAdmin')}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
          aria-label={t(lang, 'languageLabel')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#2a0a16] border border-[#d4a64a]/30 text-[#faf5f0] whitespace-nowrap"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{t(lang, 'languageLabel')}</span>
        </button>

        {session && (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/25 text-[#d4c0c7] hover:text-white whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t(lang, 'logout')}</span>
          </button>
        )}
      </div>
    </header>
  );

  // ---- View Switching ----
  let content: React.ReactNode = null;

  if (view === 'landing') {
    content = (
      <LandingPage
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        modes={overview?.modes ?? []}
        selectedMode={selectedMode}
        onSelectMode={setSelectedMode}
        cardCount={overview?.cardCount ?? 64}
        onStartMatch={() => setView(isStaff ? 'create' : 'auth-judge')}
        onJudgeLogin={() => setView(isStaff ? (activeMatch ? 'judge' : 'create') : 'auth-judge')}
        onPlayerAccess={() => setView('auth-token')}
      />
    );
  } else if (view === 'auth-judge') {
    content = (
      <AuthGatePage
        lang={lang}
        mode="judge"
        authConfigured={overview?.auth.configured ?? false}
        onSuccess={handleAuthSuccess}
        onBack={() => setView('landing')}
      />
    );
  } else if (view === 'auth-token') {
    content = (
      <AuthGatePage
        lang={lang}
        mode="token"
        authConfigured={overview?.auth.configured ?? false}
        onSuccess={handleAuthSuccess}
        onBack={() => setView('landing')}
      />
    );
  } else {
    content = (
      <div className="min-h-screen bg-[#16050b] text-[#faf5f0] flex flex-col">
        {renderAppHeader()}

        {globalError && (
          <div className="mx-5 sm:mx-8 mt-4 rounded-xl bg-[#be123c]/25 border border-[#fb7185]/55 px-4 py-2.5 text-xs sm:text-sm text-[#fecdd3]">
            {globalError}
          </div>
        )}

        <main className="flex-1">
          {view === 'create' && session && isStaff && (
            <MatchCreationPage
              lang={lang}
              token={session.sessionToken}
              modes={overview?.modes ?? []}
              defaultMode={selectedMode}
              defaultHp={overview?.settings.defaultHp ?? 10}
              matches={matches}
              onCreated={async (match) => {
                setActiveMatch(match);
                await loadMatches(session.sessionToken);
              }}
              onOpenMatch={openMatch}
              onOpenRoleView={openRoleView}
            />
          )}

          {view === 'judge' && session && isStaff && activeMatch && (
            <JudgeDashboardPage
              lang={lang}
              match={activeMatch}
              wsConnected={wsConnected}
              onStartMatch={async () => {
                try {
                  const res = await api.startMatch(session.sessionToken, activeMatch.id);
                  setActiveMatch(res.match);
                  setActiveRoundNum(1);
                  setView('round');
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Unable to start match.');
                }
              }}
              onOpenRound={openRoundPage}
              onOpenHealth={() => setView('health')}
              onAssignNumbers={async (p1Numbers, p2Numbers) => {
                try {
                  const res = await api.assignMatchNumbers(session.sessionToken, activeMatch.id, {
                    p1Numbers,
                    p2Numbers,
                  });
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Unable to assign numbers.');
                }
              }}
              onRevealCards={async () => {
                try {
                  const res = await api.revealMatchCards(session.sessionToken, activeMatch.id);
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Unable to reveal cards.');
                }
              }}
              onResetNumbers={async () => {
                try {
                  const res = await api.resetMatchNumbers(session.sessionToken, activeMatch.id);
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Unable to reset numbers.');
                }
              }}
              onUnlockOrder={async (slot) => {
                try {
                  const res = await api.unlockPlayerOrder(session.sessionToken, activeMatch.id, slot);
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Unable to unlock order.');
                }
              }}
              onDecideAbility={async (requestId, decision, note) => {
                try {
                  const res = await api.decideAbility(
                    session.sessionToken,
                    activeMatch.id,
                    requestId,
                    decision,
                    note
                  );
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Decision failed.');
                }
              }}
              onTogglePause={async (paused) => {
                try {
                  const res = await api.pauseMatch(session.sessionToken, activeMatch.id, paused);
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Pause update failed.');
                }
              }}
              onCompleteMatch={async (note) => {
                try {
                  const res = await api.completeMatch(session.sessionToken, activeMatch.id, note);
                  setActiveMatch(res.match);
                  await loadMatches(session.sessionToken);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Unable to complete match.');
                }
              }}
              onOpenRoleView={(role) => openRoleView(activeMatch.id, role)}
              onOpenAdminLibrary={async () => {
                await loadLibrary(session.sessionToken);
                setView('admin');
              }}
            />
          )}

          {view === 'round' && session && activeMatch && (
            <RoundPresentationPage
              lang={lang}
              match={activeMatch}
              roundNumber={activeRoundNum}
              isJudge={isStaff}
              viewerSlot={
                session.role === 'p1' || session.role === 'p2' ? session.role : undefined
              }
              onInspectCard={setInspectCard}
              onOpenRound={openRoundPage}
              onOpenHealth={() => setView('health')}
              onBackDashboard={() => setView(isStaff ? 'judge' : 'player')}
              onRequestAbility={async (cardId, abilityId, roundNum) => {
                if (session.role !== 'p1' && session.role !== 'p2') return;
                try {
                  const res = await api.requestAbility(
                    session.sessionToken,
                    activeMatch.id,
                    session.role,
                    { cardId, abilityId, roundNumber: roundNum }
                  );
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Request failed.');
                }
              }}
              onDecideAbility={async (requestId, decision, note) => {
                try {
                  const res = await api.decideAbility(
                    session.sessionToken,
                    activeMatch.id,
                    requestId,
                    decision,
                    note
                  );
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Decision failed.');
                }
              }}
              onSaveNote={async (roundNum, note) => {
                try {
                  const res = await api.saveRoundNotes(
                    session.sessionToken,
                    activeMatch.id,
                    roundNum,
                    note
                  );
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Failed to save note.');
                }
              }}
              onTogglePause={async (paused) => {
                try {
                  const res = await api.pauseMatch(session.sessionToken, activeMatch.id, paused);
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Failed to pause match.');
                }
              }}
              onCompleteMatch={async (note) => {
                try {
                  const res = await api.completeMatch(session.sessionToken, activeMatch.id, note);
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'Failed to complete match.');
                }
              }}
            />
          )}

          {view === 'health' && session && activeMatch && (
            <HealthManagerPage
              lang={lang}
              match={activeMatch}
              isJudge={isStaff}
              onAdjustHp={async (slot, delta, exactValue) => {
                try {
                  const res = await api.adjustHp(session.sessionToken, activeMatch.id, {
                    playerSlot: slot,
                    delta,
                    exactValue,
                  });
                  setActiveMatch(res.match);
                } catch (err) {
                  pushLocalError(err instanceof Error ? err.message : 'HP update failed.');
                }
              }}
              onBackDashboard={() => setView(isStaff ? 'judge' : 'player')}
              onOpenCurrentRound={() => setView('round')}
            />
          )}

          {view === 'player' &&
            session &&
            (session.role === 'p1' || session.role === 'p2') &&
            activeMatch && (
              <PlayerPortalPage
                lang={lang}
                match={activeMatch}
                slot={session.role}
                wsConnected={wsConnected}
                onInspectCard={setInspectCard}
                onSaveOrder={async (orderedCardIds) => {
                  try {
                    const res = await api.savePlayerOrder(
                      session.sessionToken,
                      activeMatch.id,
                      session.role as 'p1' | 'p2',
                      orderedCardIds
                    );
                    setActiveMatch(res.match);
                  } catch (err) {
                    pushLocalError(err instanceof Error ? err.message : 'Failed to save order.');
                  }
                }}
                onConfirmOrder={async () => {
                  try {
                    const res = await api.confirmPlayerOrder(
                      session.sessionToken,
                      activeMatch.id,
                      session.role as 'p1' | 'p2'
                    );
                    setActiveMatch(res.match);
                  } catch (err) {
                    pushLocalError(err instanceof Error ? err.message : 'Failed to lock order.');
                  }
                }}
                onSetReady={async (ready) => {
                  try {
                    const res = await api.setPlayerReady(
                      session.sessionToken,
                      activeMatch.id,
                      session.role as 'p1' | 'p2',
                      ready
                    );
                    setActiveMatch(res.match);
                  } catch (err) {
                    pushLocalError(err instanceof Error ? err.message : 'Failed to update readiness.');
                  }
                }}
                onRequestAbility={async (cardId, abilityId, roundNumber) => {
                  try {
                    const res = await api.requestAbility(
                      session.sessionToken,
                      activeMatch.id,
                      session.role as 'p1' | 'p2',
                      { cardId, abilityId, roundNumber }
                    );
                    setActiveMatch(res.match);
                  } catch (err) {
                    pushLocalError(err instanceof Error ? err.message : 'Ability request denied.');
                  }
                }}
              />
            )}

          {view === 'admin' && session && isStaff && library && (
            <AdminLibraryPage
              lang={lang}
              token={session.sessionToken}
              library={library}
              onRefresh={() => loadLibrary(session.sessionToken)}
              onInspectCard={setInspectCard}
              onBack={() => setView(activeMatch ? 'judge' : 'create')}
            />
          )}

          {view === 'judge' && !activeMatch && (
            <div className="max-w-lg mx-auto px-6 py-16 text-center">
              <ShieldCheck className="w-10 h-10 text-[#f0cb72] mx-auto mb-3" />
              <p className="text-sm text-[#cbb8be] mb-4">{t(lang, 'noMatchesYet')}</p>
              <button
                type="button"
                onClick={() => setView('create')}
                className="px-5 py-2.5 rounded-xl text-sm font-bold qg-gold-button"
              >
                {t(lang, 'navCreateMatch')}
              </button>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <>
      {content}
      <CardPreviewModal card={inspectCard} lang={lang} onClose={() => setInspectCard(null)} />
      <ToastStack
        toasts={toasts}
        lang={lang}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </>
  );
}
