import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Gamepad2,
  Play,
  RotateCcw,
  Lock,
  CheckCircle2,
  XCircle,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  ArrowRight,
  Trophy,
} from 'lucide-react';
import { api } from '../lib/api';
import { soundFx } from '../lib/sound';
import { LoadingState, ErrorBanner, Badge } from '../components/StatusStates';
import { DynamicChallengePlayer } from '../components/arena/DynamicChallengePlayer';

const GAME_ACCENTS: Record<string, string> = {
  'qubit-explorer': 'from-amber-500/20 to-yellow-600/20 border-amber-500/40',
  'measurement-challenge': 'from-yellow-500/20 to-yellow-600/20 border-yellow-500/40',
  'gate-adventure': 'from-yellow-500/20 to-violet-600/20 border-yellow-500/40',
  'entanglement-adventure': 'from-violet-500/20 to-purple-600/20 border-violet-500/40',
  'algorithm-quest': 'from-emerald-500/20 to-amber-600/20 border-emerald-500/40',
  'lab-mission': 'from-amber-500/20 via-violet-500/20 to-amber-500/20 border-amber-400/50',
};

export function GamesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [games, setGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [muted, setMuted] = useState(false);

  const [activeGame, setActiveGame] = useState<any | null>(null);
  const [activeLevel, setActiveLevel] = useState<number>(1);
  const [lastResult, setLastResult] = useState<any>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api<{ games: any[] }>('/games/sequential');
      setGames(res.games);
      const continueKey = searchParams.get('play');
      if (continueKey && !activeGame) {
        const g = res.games.find((x) => x.game_key === continueKey);
        if (g) {
          setActiveGame(g);
          setActiveLevel(g.current_level);
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openGame = (game: any, levelNum?: number) => {
    soundFx.click(muted);
    setActiveGame(game);
    setActiveLevel(levelNum ?? game.current_level);
    setLastResult(null);
    setSearchParams({ play: game.game_key });
  };

  const closeGame = () => {
    setActiveGame(null);
    setLastResult(null);
    setSearchParams({});
    load();
  };

  const submitLevel = async (payload: any) => {
    if (!activeGame) return null;
    try {
      const res = await api<any>(`/games/${activeGame.game_key}/submit-level`, {
        method: 'POST',
        body: JSON.stringify({ level: activeLevel, payload }),
      });
      setLastResult(res);
      if (res.passed) {
        soundFx.levelUp(muted);
        setActiveGame((prev: any) =>
          prev
            ? {
                ...prev,
                completed_levels: res.completed_levels,
                current_level: res.current_level,
                total_score: res.total_score,
                is_completed: res.game_completed,
              }
            : prev
        );
      } else {
        soundFx.fail(muted);
      }
      return res;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  };

  const nextLevel = () => {
    if (!activeGame) return;
    if (activeLevel < activeGame.total_levels) {
      setActiveLevel((l) => l + 1);
      setLastResult(null);
    }
  };

  const resetGame = async () => {
    if (!activeGame) return;
    if (!confirm(`Reset all saved levels and score for "${activeGame.title}"?`)) return;
    await api(`/games/${activeGame.game_key}/reset-level-state`, { method: 'POST' });
    setActiveGame((prev: any) => ({ ...prev, current_level: 1, completed_levels: [], total_score: 0, is_completed: false }));
    setActiveLevel(1);
    setLastResult(null);
    load();
  };

  if (loading) return <LoadingState label="Loading sequential interactive quantum games..." />;
  if (error && !games.length) return <ErrorBanner message={error} onRetry={load} />;

  const currentLvlObj = activeGame?.levels?.find((l: any) => l.level === activeLevel);
  const totalLevelsDone = games.reduce((s, g) => s + g.completed_levels.length, 0);
  const totalScore = games.reduce((s, g) => s + g.total_score, 0);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-500/30 bg-gradient-to-br from-[#060d24] via-[#0c1440] to-[#1a0f3b] p-6 text-white shadow-xl">
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> Interactive Simulation Games • Sequential Progress Saved
            </div>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight">Quantum Games (Exact Resume Mode)</h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-2xl">
              Actual interactive 3D Bloch sphere, measurement collapse, circuit builder, Bell entanglement, and oracle experiments — no random repeats, no MCQ-primary levels. Each level unlocks after completing the previous one.
            </p>
            <p className="mt-1.5 text-[11px] text-amber-300 font-medium">
              Note: Game scores & levels are tracked independently as bonus mastery statistics and do <b>NOT</b> affect your overall course completion %.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => setMuted(!muted)} className="rounded-xl border border-white/20 bg-white/10 p-2.5 hover:bg-white/20">
              {muted ? <VolumeX className="h-4 w-4 text-slate-300" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
            </button>
            <div className="rounded-2xl border border-white/15 bg-black/30 px-4 py-2 text-xs">
              <div className="text-slate-400">Levels Cleared</div>
              <div className="font-mono text-lg font-extrabold text-emerald-400">{totalLevelsDone} • <span className="text-amber-400">{totalScore} pts</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Sequential Interactive Game Cards */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {games.map((g, idx) => {
          const doneCount = g.completed_levels.length;
          const pct = g.total_levels > 0 ? Math.round((doneCount / g.total_levels) * 100) : 0;
          return (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`rounded-2xl border bg-gradient-to-br p-5 flex flex-col justify-between bg-slate-950/90 text-white shadow-lg ${GAME_ACCENTS[g.game_key] || 'border-slate-700'}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-300">
                    {g.game_key === 'lab-mission' ? 'ALL 5 UNITS' : `UNIT ${g.unit_number}`}
                  </span>
                  <span className="font-mono text-[11px] text-amber-300 font-bold">{g.total_score} pts</span>
                </div>
                <h3 className="text-lg font-extrabold">{g.title}</h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{g.description}</p>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>{g.is_completed ? 'All levels completed!' : `Current Level: ${g.current_level} / ${g.total_levels}`}</span>
                    <span className="font-mono text-emerald-400">{doneCount}/{g.total_levels} cleared</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>

              <button
                onClick={() => openGame(g)}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-violet-600 hover:from-amber-400 hover:to-violet-500 py-2.5 text-xs font-extrabold text-white shadow-lg transition active:scale-95"
              >
                {g.is_completed ? <Trophy className="h-4 w-4" /> : g.has_started ? <Play className="h-4 w-4" /> : <Gamepad2 className="h-4 w-4" />}
                {g.is_completed ? 'Replay Completed Game' : g.has_started ? `Continue Game (Level ${g.current_level})` : 'Start Level 1'}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Sequential Level Modal */}
      <AnimatePresence>
        {activeGame && currentLvlObj && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md overflow-y-auto">
            <motion.div initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} className="w-full max-w-5xl rounded-3xl border border-yellow-500/40 bg-gradient-to-b from-[#070f28] to-[#050816] text-white shadow-2xl overflow-hidden my-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/30 px-5 py-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Level {activeLevel} of {activeGame.total_levels} • Score: {activeGame.total_score} pts • {currentLvlObj.difficulty}
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold">{activeGame.title} — {currentLvlObj.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={resetGame} className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-xs" title="Reset Game Progress">
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                  <button onClick={() => setMuted(!muted)} className="rounded-lg bg-white/10 hover:bg-white/20 p-2">
                    {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
                  </button>
                  <button onClick={closeGame} className="rounded-lg bg-rose-500/20 hover:bg-rose-500/40 p-2 text-rose-300">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 max-h-[82vh] overflow-y-auto space-y-4">
                {/* Sequential Level Strip */}
                <div className="flex flex-wrap gap-2">
                  {activeGame.levels.map((l: any) => {
                    const done = activeGame.completed_levels.includes(l.level);
                    const unlocked = l.level <= Math.max(1, activeGame.completed_levels.length + 1);
                    const isCur = l.level === activeLevel;
                    return (
                      <button
                        key={l.level}
                        disabled={!unlocked}
                        onClick={() => { setActiveLevel(l.level); setLastResult(null); }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                          isCur ? 'border-amber-400 bg-amber-600/30 text-white' : done ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-300' : unlocked ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-800 bg-slate-950/50 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : !unlocked ? <Lock className="h-3.5 w-3.5" /> : null}
                        L{l.level}
                      </button>
                    );
                  })}
                </div>

                {activeGame.completed_levels.includes(activeLevel) && !lastResult && (
                  <Badge tone="green"><CheckCircle2 className="h-3.5 w-3.5" /> Already completed — replay freely (no duplicate score)</Badge>
                )}

                <DynamicChallengePlayer
                  key={`${activeGame.game_key}-${activeLevel}`}
                  config={currentLvlObj}
                  muted={muted}
                  onSubmit={submitLevel}
                  onNextNew={nextLevel}
                  lastResult={lastResult}
                />

                {lastResult && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl border p-4 text-xs space-y-2 ${lastResult.passed ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-100' : 'border-amber-500/60 bg-amber-950/40 text-amber-100'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-sm">
                      <span className="flex items-center gap-1.5">
                        {lastResult.passed ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-amber-400" />}
                        {lastResult.feedback}
                      </span>
                      {lastResult.xp_earned > 0 && <span className="font-mono text-xs text-amber-300">+{lastResult.xp_earned} XP</span>}
                    </div>
                    <p className="text-slate-300">{lastResult.explanation}</p>
                    {lastResult.passed && activeLevel < activeGame.total_levels && (
                      <button onClick={nextLevel} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white">
                        Next Level (Level {activeLevel + 1}) <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                    {lastResult.game_completed && (
                      <div className="text-emerald-300 font-extrabold">🎉 Game Complete! All {activeGame.total_levels} sequential levels cleared!</div>
                    )}
                  </motion.div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
