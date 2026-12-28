import { useState } from 'react';
import { Lightbulb, Sparkles, ArrowRight } from 'lucide-react';
import { BlochSphere3D } from '../BlochSphere3D';
import { QubitExplorerGame } from './QubitExplorerGame';
import { MeasurementChallengeGame } from './MeasurementChallengeGame';
import { GateAdventureGame } from './GateAdventureGame';
import { EntanglementAdventureGame } from './EntanglementAdventureGame';
import { AlgorithmQuestGame } from './AlgorithmQuestGame';
import { MathBlock } from '../MathText';
import { soundFx } from '../../lib/sound';

interface Props {
  config: any;
  muted: boolean;
  onSubmit: (payload: any) => Promise<any>;
  onNextNew: () => void;
  lastResult: any;
}

export function DynamicChallengePlayer({ config, muted, onSubmit, onNextNew, lastResult }: Props) {
  const [radius, setRadius] = useState(0.5);
  const [numAnswer, setNumAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);

  const it = config.interaction_type;

  // Reuse all 5 animated Three.js / SVG / Canvas simulation engines directly!
  if (it === 'bloch') {
    return (
      <QubitExplorerGame
        challenge={config}
        muted={muted}
        onSubmit={onSubmit}
        onNext={onNextNew}
        hasNext={Boolean(lastResult?.passed)}
        lastResult={lastResult}
      />
    );
  }
  if (it === 'measurement') {
    return (
      <MeasurementChallengeGame
        challenge={config}
        muted={muted}
        onSubmit={onSubmit}
        onNext={onNextNew}
        hasNext={Boolean(lastResult?.passed)}
        lastResult={lastResult}
      />
    );
  }
  if (it === 'circuit_1q' || it === 'reversible_3q') {
    return (
      <GateAdventureGame
        challenge={config}
        muted={muted}
        onSubmit={onSubmit}
        onNext={onNextNew}
        hasNext={Boolean(lastResult?.passed)}
        lastResult={lastResult}
      />
    );
  }
  if (it === 'bell_build' || it === 'separability' || it === 'chsh') {
    return (
      <EntanglementAdventureGame
        challenge={config}
        muted={muted}
        onSubmit={onSubmit}
        onNext={onNextNew}
        hasNext={Boolean(lastResult?.passed)}
        lastResult={lastResult}
      />
    );
  }
  if (it === 'dj_oracle' || it === 'bv_secret' || it === 'grover_k') {
    return (
      <AlgorithmQuestGame
        challenge={config}
        muted={muted}
        onSubmit={onSubmit}
        onNext={onNextNew}
        hasNext={Boolean(lastResult?.passed)}
        lastResult={lastResult}
      />
    );
  }

  // Interactive 3D Mixed-State Purity Lab (Bloch Ball Radius)
  if (it === 'purity') {
    const livePurity = (1 + radius * radius) / 2;
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 px-4 py-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">{config.category}</div>
          <div className="text-sm font-bold text-white">{config.label}</div>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <BlochSphere3D thetaDeg={60} phiDeg={45} radiusScale={radius} height={300} autoRotate />
          <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-5 flex flex-col justify-center space-y-4 text-xs">
            <div className="flex justify-between font-bold">
              <span>Bloch Ball Radius r</span>
              <span className="font-mono text-amber-300">{radius.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-amber-400" />
            <div className="rounded-lg bg-slate-950 p-3 font-mono text-center">
              Live Purity Tr(ρ²) = <span className="text-lg font-extrabold text-violet-300">{livePurity.toFixed(3)}</span>
            </div>
            <MathBlock latex="\operatorname{Tr}(\rho^2) = \frac{1 + r^2}{2}" />
            <div className="flex flex-wrap gap-2">
              <button
                onClick={async () => {
                  const res = await onSubmit({ radius });
                  if (res?.passed) soundFx.success(muted);
                  else soundFx.fail(muted);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-violet-600 px-5 py-2.5 font-extrabold text-white"
              >
                <Sparkles className="h-4 w-4" /> Verify Purity
              </button>
              {lastResult?.passed && (
                <button onClick={onNextNew} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2.5 font-bold text-white">
                  Next Challenge <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Concept / Matrix / Eigenvalue / Entropy Interactive Cards
  return (
    <div className="rounded-2xl border border-yellow-500/30 bg-slate-950/90 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-violet-300">
            {config.category} • {config.template_code}
          </span>
          <h3 className="text-base font-extrabold text-white mt-0.5">{config.title}</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Objective: {config.learning_objective}</p>
        </div>
        <button onClick={() => setShowHint(!showHint)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 text-xs text-amber-300">
          <Lightbulb className="h-3.5 w-3.5" /> Hint
        </button>
      </div>
      {showHint && config.hint && <div className="rounded-xl bg-amber-950/40 border border-amber-700/50 px-3.5 py-2 text-xs text-amber-200">{config.hint}</div>}

      <p className="text-sm font-semibold text-white">{config.prompt}</p>
      {config.latex && <MathBlock latex={config.latex} />}

      {it === 'choice' && Array.isArray(config.options) && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {config.options.map((opt: string) => (
            <button
              key={opt}
              onClick={async () => {
                const res = await onSubmit({ answer: opt });
                if (res?.passed) soundFx.success(muted);
                else soundFx.fail(muted);
              }}
              className="rounded-xl border border-slate-700 bg-slate-900 hover:border-amber-400 hover:bg-amber-950/40 px-4 py-3 text-left text-xs sm:text-sm font-medium text-white transition"
            >
              {opt}
            </button>
          ))}
        </div>
      )}

      {it === 'numeric' && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            step="any"
            value={numAnswer}
            onChange={(e) => setNumAnswer(e.target.value)}
            placeholder="Enter numeric value..."
            className="w-56 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-amber-400"
          />
          <button
            onClick={async () => {
              const res = await onSubmit({ answer: numAnswer });
              if (res?.passed) soundFx.success(muted);
              else soundFx.fail(muted);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-violet-600 px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Sparkles className="h-4 w-4" /> Submit Value
          </button>
        </div>
      )}

      {lastResult?.passed && (
        <button onClick={onNextNew} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-bold text-white">
          Draw Next Random Challenge <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
