import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, Play, Sparkles, ArrowRight, Lightbulb } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { simulateOracleAlgorithm, simulateGrover } from '../../lib/quantumMath';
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

export function AlgorithmQuestGame({ challenge, muted, onSubmit, onNext, hasNext, lastResult }: Props) {
  const [queried, setQueried] = useState(false);
  const [secretGuess, setSecretGuess] = useState('');
  const [groverIter, setGroverIter] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const djRes = useMemo(() => simulateOracleAlgorithm(3, challenge.oracleType === 'constant' ? 'dj-constant' : 'dj-balanced'), [challenge.oracleType]);
  const bvRes = useMemo(() => simulateOracleAlgorithm(3, 'bv', challenge.secret || '101'), [challenge.secret]);
  const groverRes = useMemo(() => simulateGrover(3, challenge.target ?? 5, groverIter), [challenge.target, groverIter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5" /> Quantum Algorithm Quest
          </div>
          <div className="text-sm font-bold text-white">{challenge.label}</div>
        </div>
        <button onClick={() => setShowHint(!showHint)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 text-xs text-amber-300">
          <Lightbulb className="h-3.5 w-3.5" /> Hint
        </button>
      </div>
      {showHint && challenge.hint && <div className="rounded-xl bg-amber-950/40 border border-amber-700/50 px-3.5 py-2 text-xs text-amber-200">{challenge.hint}</div>}

      {challenge.mode === 'dj' && (
        <div className="rounded-2xl border border-slate-700/70 bg-slate-950 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              Classical worst-case: <b className="text-rose-400">5 queries</b> • Quantum Deutsch-Jozsa: <b className="text-emerald-400">{queried ? '1 query used' : '0 queries used'}</b>
            </div>
            <button onClick={() => { setQueried(true); soundFx.gate(muted); }} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950">
              <Play className="h-3.5 w-3.5" /> Run H⊗³ → O_f → H⊗³ (1 Query)
            </button>
          </div>

          {queried ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={djRes.labels.map((l, i) => ({ s: `|${l}⟩`, p: Number((djRes.state[i] * 100).toFixed(1)) }))}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="s" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} unit="%" stroke="#94a3b8" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="p" fill="#fde047" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          ) : (
            <div className="h-36 flex items-center justify-center rounded-xl border border-dashed border-slate-700 text-xs text-slate-400">
              Click "Run H⊗³ → O_f → H⊗³" to observe quantum interference!
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {['constant', 'balanced'].map((cls) => (
              <button
                key={cls}
                onClick={async () => {
                  const res = await onSubmit({ oracleClassification: cls, queriesUsed: 1 });
                  if (res?.passed) soundFx.success(muted);
                  else soundFx.fail(muted);
                }}
                className="rounded-xl border border-violet-500/50 bg-slate-900 hover:bg-violet-900/40 px-5 py-2.5 text-xs font-extrabold capitalize text-white"
              >
                Oracle is {cls}
              </button>
            ))}
            {lastResult?.passed && hasNext && (
              <button onClick={onNext} className="ml-auto inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
                Next Quest <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {challenge.mode === 'bv' && (
        <div className="rounded-2xl border border-slate-700/70 bg-slate-950 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-300">Classical: <b>3 queries</b> • Quantum BV: <b className="text-emerald-400">1 query</b></span>
            <button onClick={() => { setQueried(true); soundFx.gate(muted); }} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950">
              <Play className="h-3.5 w-3.5" /> Query Phase Oracle (1 Shot)
            </button>
          </div>
          {queried && (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bvRes.labels.map((l, i) => ({ s: `|${l}⟩`, p: Number((bvRes.state[i] * 100).toFixed(1)) }))}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="s" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} unit="%" stroke="#94a3b8" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="p" fill="#10b981" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={secretGuess}
              onChange={(e) => setSecretGuess(e.target.value.replace(/[^01]/g, '').slice(0, 3))}
              placeholder="Enter 3-bit secret (e.g. 101)"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-mono text-white w-56 outline-none focus:border-amber-400"
            />
            <button
              onClick={async () => {
                const res = await onSubmit({ secretGuess });
                if (res?.passed) soundFx.success(muted);
                else soundFx.fail(muted);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 px-5 py-2 text-xs font-extrabold text-white"
            >
              <Sparkles className="h-4 w-4" /> Submit Secret String
            </button>
            {lastResult?.passed && hasNext && (
              <button onClick={onNext} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
                Next Quest <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
          <MathBlock latex="H^{\otimes n} O_s H^{\otimes n} |0^n\rangle = |s\rangle" />
        </div>
      )}

      {challenge.mode === 'grover' && (
        <div className="rounded-2xl border border-slate-700/70 bg-slate-950 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span>Marked target: <b className="font-mono text-emerald-400">|{groverRes.labels[challenge.target]}⟩</b> (N = 8)</span>
            <span>Probability: <b className="font-mono text-emerald-400">{(groverRes.targetProb * 100).toFixed(1)}%</b></span>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span>Grover Iterations k = <b className="font-mono text-amber-300">{groverIter}</b></span>
            <input type="range" min={0} max={5} value={groverIter} onChange={(e) => { setGroverIter(Number(e.target.value)); soundFx.click(muted); }} className="flex-1 accent-emerald-400" />
          </div>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={groverRes.labels.map((l, i) => ({ s: `|${l}⟩`, p: Number((groverRes.probs[i] * 100).toFixed(1)), hit: i === challenge.target }))}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="s" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 100]} unit="%" stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Bar dataKey="p" radius={[5, 5, 0, 0]}>
                  {groverRes.labels.map((_, i) => <Cell key={i} fill={i === challenge.target ? '#10b981' : '#334155'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <button
            onClick={async () => {
              const res = await onSubmit({ iterations: groverIter });
              if (res?.passed) soundFx.success(muted);
              else soundFx.fail(muted);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Sparkles className="h-4 w-4" /> Measure Amplified Target
          </button>
        </div>
      )}
    </div>
  );
}
