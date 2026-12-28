import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, Play, Lightbulb, ArrowRight } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { stateFromBloch, sampleBornShots } from '../../lib/quantumMath';
import { MathBlock } from '../MathText';
import { soundFx } from '../../lib/sound';

interface Props {
  challenge: any;
  muted: boolean;
  onSubmit: (payload: any) => Promise<any>;
  onNext: () => void;
  hasNext: boolean;
  lastResult: any;
}

export function MeasurementChallengeGame({ challenge, muted, onSubmit, onNext, hasNext, lastResult }: Props) {
  const [basis, setBasis] = useState<'Z' | 'X' | 'Y'>(challenge.basis || 'Z');
  const [predictedP0, setPredictedP0] = useState(50);
  const [simResult, setSimResult] = useState<{ p0: number; p1: number; c0: number; c1: number } | null>(null);
  const [collapsing, setCollapsing] = useState(false);
  const [collapsedBit, setCollapsedBit] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  const psi = useMemo(() => stateFromBloch((challenge.stateTheta * Math.PI) / 180, (challenge.statePhi * Math.PI) / 180), [challenge]);
  const labels = basis === 'Z' ? ['|0⟩', '|1⟩'] : basis === 'X' ? ['|+⟩', '|-⟩'] : ['|+i⟩', '|-i⟩'];

  const runAnimatedMeasurement = async () => {
    setCollapsing(true);
    setCollapsedBit(null);
    soundFx.measure(muted);
    await new Promise((r) => setTimeout(r, 450));
    const sample = sampleBornShots(psi, basis, 1000);
    setSimResult(sample);
    setCollapsedBit(Math.random() < sample.p0 ? labels[0] : labels[1]);
    setCollapsing(false);

    const res = await onSubmit({ basis, predictedP0Pct: predictedP0 });
    if (res?.passed) soundFx.success(muted);
    else soundFx.fail(muted);
  };

  const chartData = simResult
    ? [
        { state: labels[0], Predicted: predictedP0, Theoretical: Number((simResult.p0 * 100).toFixed(1)), Simulated: Number((simResult.c0 / 10).toFixed(1)) },
        { state: labels[1], Predicted: 100 - predictedP0, Theoretical: Number((simResult.p1 * 100).toFixed(1)), Simulated: Number((simResult.c1 / 10).toFixed(1)) },
      ]
    : [
        { state: labels[0], Predicted: predictedP0 },
        { state: labels[1], Predicted: 100 - predictedP0 },
      ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-950/30 px-4 py-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Measurement Prediction Lab</div>
          <div className="text-sm font-bold text-white">{challenge.label}</div>
        </div>
        <button onClick={() => setShowHint(!showHint)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 text-xs text-amber-300">
          <Lightbulb className="h-3.5 w-3.5" /> Hint
        </button>
      </div>
      {showHint && challenge.hint && <div className="rounded-xl bg-amber-950/40 border border-amber-700/50 px-3.5 py-2 text-xs text-amber-200">{challenge.hint}</div>}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Animated Superposition & Collapse Chamber */}
        <div className="space-y-4">
          <div className="relative flex flex-col items-center justify-center rounded-2xl border border-yellow-500/30 bg-slate-950 p-6 h-52 overflow-hidden">
            <motion.div
              animate={
                collapsing
                  ? { scale: [1, 1.4, 0.25, 1.15, 1], opacity: [1, 0.8, 0.4, 1, 1] }
                  : { scale: [1, 1.07, 1], rotate: [0, 360] }
              }
              transition={collapsing ? { duration: 0.45 } : { duration: 8, repeat: Infinity, ease: 'linear' }}
              className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-amber-400/70 bg-gradient-to-br from-yellow-600/40 via-violet-600/30 to-amber-500/30 shadow-[0_0_40px_rgba(56,189,248,0.45)]"
            >
              <span className="font-mono text-2xl font-extrabold text-white">
                {collapsing ? '⚡' : collapsedBit || '|ψ⟩'}
              </span>
            </motion.div>
            <p className="mt-4 text-xs text-slate-400">
              {collapsing
                ? 'Wavefunction collapsing across 1,000 projective shots...'
                : collapsedBit
                  ? `Single-shot collapsed to ${collapsedBit} • 1,000-shot histogram updated!`
                  : 'Superposition ready — choose basis, predict P(0), then fire measurement!'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-4 space-y-3 text-xs text-slate-200">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Measurement Basis:</span>
              {(['Z', 'X', 'Y'] as const).map((b) => (
                <button key={b} onClick={() => setBasis(b)} className={`rounded-lg px-3 py-1 font-bold border transition ${basis === b ? 'bg-violet-600 border-violet-500 text-white' : 'border-slate-700 text-slate-300'}`}>
                  Pauli-{b}
                </button>
              ))}
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span>Your Prediction: P({labels[0]})</span>
                <span className="font-mono font-bold text-amber-300">{predictedP0}% (so P({labels[1]}) = {100 - predictedP0}%)</span>
              </div>
              <input type="range" min={0} max={100} value={predictedP0} onChange={(e) => setPredictedP0(Number(e.target.value))} className="w-full accent-amber-400" />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button onClick={runAnimatedMeasurement} disabled={collapsing} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-amber-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg">
                <Play className="h-4 w-4" /> Collapse & Run 1,000 Shots
              </button>
              {lastResult?.passed && hasNext && (
                <button onClick={onNext} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white">
                  Next Challenge <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Histogram */}
        <div className="rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
            <span className="flex items-center gap-1.5"><Zap className="h-4 w-4 text-amber-400" /> Prediction vs Born Rule vs 1,000 Shots (%)</span>
            {simResult && <span className="font-mono text-amber-300">{simResult.c0} / {simResult.c1}</span>}
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="state" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} unit="%" stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Bar dataKey="Predicted" fill="#a855f7" radius={[5, 5, 0, 0]} />
                {simResult && <Bar dataKey="Theoretical" fill="#fde047" radius={[5, 5, 0, 0]} />}
                {simResult && <Bar dataKey="Simulated" fill="#10b981" radius={[5, 5, 0, 0]} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <MathBlock latex="p(m) = |\langle m | \psi \rangle|^2 \quad (\text{Born Rule})" />
        </div>
      </div>
    </div>
  );
}
