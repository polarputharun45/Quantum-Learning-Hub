import { Lock, CheckCircle2 } from 'lucide-react';
import { QubitExplorerGame } from './QubitExplorerGame';
import { MeasurementChallengeGame } from './MeasurementChallengeGame';
import { GateAdventureGame } from './GateAdventureGame';
import { EntanglementAdventureGame } from './EntanglementAdventureGame';
import { AlgorithmQuestGame } from './AlgorithmQuestGame';

interface Props {
  challenges: any[];
  currentIndex: number;
  setIndex: (i: number) => void;
  passedIds: string[];
  muted: boolean;
  onSubmit: (payload: any) => Promise<any>;
  lastResult: any;
}

export function LabMissionGame({ challenges, currentIndex, setIndex, passedIds, muted, onSubmit, lastResult }: Props) {
  const ch = challenges[currentIndex];
  const hasNext = currentIndex + 1 < challenges.length;
  const goNext = () => { if (hasNext) setIndex(currentIndex + 1); };

  return (
    <div className="space-y-4">
      {/* 5-Level Progressive Map */}
      <div className="grid grid-cols-5 gap-2">
        {challenges.map((lvl, idx) => {
          const unlocked = idx === 0 || passedIds.includes(challenges[idx - 1].id) || passedIds.includes(lvl.id);
          const done = passedIds.includes(lvl.id);
          const active = idx === currentIndex;
          return (
            <button
              key={lvl.id}
              disabled={!unlocked}
              onClick={() => setIndex(idx)}
              className={`rounded-xl border p-2.5 text-center text-xs transition ${
                active
                  ? 'border-amber-400 bg-amber-950/60 text-white shadow-[0_0_15px_rgba(56,189,248,0.3)]'
                  : done
                    ? 'border-emerald-500/60 bg-emerald-950/30 text-emerald-300'
                    : unlocked
                      ? 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-amber-500'
                      : 'border-slate-800 bg-slate-950/60 text-slate-600 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-center gap-1 font-bold">
                {done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : !unlocked ? <Lock className="h-3.5 w-3.5" /> : null}
                <span>L{lvl.level}</span>
              </div>
              <div className="text-[10px] truncate opacity-80 mt-0.5">U{lvl.unit}</div>
            </button>
          );
        })}
      </div>

      {/* Render the active unit's real interactive simulation */}
      {ch.mode === 'bloch' && (
        <QubitExplorerGame challenge={ch} muted={muted} onSubmit={onSubmit} onNext={goNext} hasNext={hasNext} lastResult={lastResult} />
      )}
      {ch.mode === 'born' && (
        <MeasurementChallengeGame challenge={ch} muted={muted} onSubmit={onSubmit} onNext={goNext} hasNext={hasNext} lastResult={lastResult} />
      )}
      {ch.mode === 'gate' && (
        <GateAdventureGame challenge={ch} muted={muted} onSubmit={onSubmit} onNext={goNext} hasNext={hasNext} lastResult={lastResult} />
      )}
      {ch.mode === 'chsh' && (
        <EntanglementAdventureGame challenge={ch} muted={muted} onSubmit={onSubmit} onNext={goNext} hasNext={hasNext} lastResult={lastResult} />
      )}
      {ch.mode === 'bv' && (
        <AlgorithmQuestGame challenge={ch} muted={muted} onSubmit={onSubmit} onNext={goNext} hasNext={hasNext} lastResult={lastResult} />
      )}
    </div>
  );
}
