import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link2, Zap, Sparkles, ArrowRight, Lightbulb } from 'lucide-react';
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

export function EntanglementAdventureGame({ challenge, muted, onSubmit, onNext, hasNext, lastResult }: Props) {
  const [appliedH, setAppliedH] = useState(false);
  const [appliedCNOT, setAppliedCNOT] = useState(false);
  const [measuredPair, setMeasuredPair] = useState<[number, number] | null>(null);
  const [bAngleDeg, setBAngleDeg] = useState(10);
  const [showHint, setShowHint] = useState(false);

  const isEntangled = appliedH && appliedCNOT;
  const bRad = (bAngleDeg * Math.PI) / 180;
  const chshS = Math.abs(Math.cos(-bRad) + Math.cos(bRad) + Math.cos(Math.PI / 2 - bRad) - Math.cos(Math.PI / 2 + bRad));

  const measureBell = () => {
    soundFx.measure(muted);
    const bit = Math.random() < 0.5 ? 0 : 1;
    setMeasuredPair(isEntangled ? [bit, bit] : [appliedH ? bit : 0, 0]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-500/30 bg-purple-950/30 px-4 py-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5" /> Entanglement & EPR Lab
          </div>
          <div className="text-sm font-bold text-white">{challenge.label}</div>
        </div>
        <button onClick={() => setShowHint(!showHint)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 text-xs text-amber-300">
          <Lightbulb className="h-3.5 w-3.5" /> Hint
        </button>
      </div>
      {showHint && challenge.hint && <div className="rounded-xl bg-amber-950/40 border border-amber-700/50 px-3.5 py-2 text-xs text-amber-200">{challenge.hint}</div>}

      {challenge.mode === 'bell' && (
        <div className="space-y-4">
          {/* Dual animated qubits with glowing entanglement link */}
          <div className="relative flex items-center justify-around rounded-2xl border border-violet-500/30 bg-slate-950 px-6 py-10 overflow-hidden">
            {isEntangled && (
              <motion.svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 120" preserveAspectRatio="none">
                <motion.path
                  d="M 100 60 Q 200 15 300 60"
                  fill="none"
                  stroke="#a855f7"
                  strokeWidth="3"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                <motion.path
                  d="M 100 60 Q 200 105 300 60"
                  fill="none"
                  stroke="#fde047"
                  strokeWidth="3"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: [1, 0.4, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              </motion.svg>
            )}

            <motion.div
              animate={{ scale: isEntangled ? [1, 1.09, 1] : 1 }}
              transition={{ duration: 1.6, repeat: Infinity }}
              className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-amber-400 bg-amber-950/80 shadow-[0_0_30px_rgba(56,189,248,0.4)]"
            >
              <span className="text-[10px] text-amber-300 font-bold">Qubit A</span>
              <span className="font-mono text-2xl font-extrabold text-white">
                {measuredPair ? `|${measuredPair[0]}⟩` : appliedH ? '|+⟩' : '|0⟩'}
              </span>
            </motion.div>

            <div className="relative z-10 text-center">
              <div className={`text-xs font-extrabold px-3 py-1 rounded-full ${isEntangled ? 'bg-purple-600/80 text-white shadow-[0_0_20px_rgba(168,85,247,0.7)]' : 'bg-slate-800 text-slate-400'}`}>
                {isEntangled ? 'ENTANGLED |Φ+⟩' : 'Separable'}
              </div>
            </div>

            <motion.div
              animate={{ scale: isEntangled ? [1, 1.09, 1] : 1 }}
              transition={{ duration: 1.6, repeat: Infinity, delay: 0.2 }}
              className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-violet-400 bg-violet-950/80 shadow-[0_0_30px_rgba(168,85,247,0.4)]"
            >
              <span className="text-[10px] text-violet-300 font-bold">Qubit B</span>
              <span className="font-mono text-2xl font-extrabold text-white">
                {measuredPair ? `|${measuredPair[1]}⟩` : '|0⟩'}
              </span>
            </motion.div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => { setAppliedH(true); setMeasuredPair(null); soundFx.gate(muted); }}
              className={`rounded-xl px-4 py-2 text-xs font-bold border transition ${appliedH ? 'bg-amber-600 border-amber-400 text-white' : 'bg-slate-900 border-slate-700 text-amber-300 hover:border-amber-400'}`}
            >
              1. Apply H on Qubit A
            </button>
            <button
              onClick={() => { if (!appliedH) return; setAppliedCNOT(true); setMeasuredPair(null); soundFx.gate(muted); }}
              className={`rounded-xl px-4 py-2 text-xs font-bold border transition ${appliedCNOT ? 'bg-violet-600 border-violet-400 text-white' : appliedH ? 'bg-slate-900 border-violet-500 text-violet-300 hover:border-violet-400' : 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-700'}`}
            >
              2. Apply CNOT (A → B)
            </button>
            <button onClick={measureBell} className="rounded-xl border border-amber-500/50 bg-amber-950/40 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-900/40">
              Test Correlated Measurement
            </button>
            <button
              onClick={async () => {
                const res = await onSubmit({ appliedH, appliedCNOT });
                if (res?.passed) soundFx.success(muted);
                else soundFx.fail(muted);
              }}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-amber-500 px-5 py-2 text-xs font-extrabold text-white"
            >
              <Sparkles className="h-4 w-4" /> Verify Bell State
            </button>
            {lastResult?.passed && hasNext && (
              <button onClick={onNext} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
                Next <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
          <MathBlock latex={isEntangled ? '|\\Phi^+\\rangle = \\frac{|00\\rangle + |11\\rangle}{\\sqrt{2}}, \\quad \\rho_A = \\frac{I}{2}' : '|\\psi\\rangle = ' + (appliedH ? '|+\\rangle \\otimes |0\\rangle' : '|0\\rangle \\otimes |0\\rangle')} />
        </div>
      )}

      {challenge.mode === 'separability' && (
        <div className="rounded-2xl border border-slate-700/70 bg-slate-950 p-6 space-y-5 text-center">
          <MathBlock latex="|\psi\rangle = \frac{1}{2}|00\rangle + \frac{1}{2}|01\rangle + \frac{1}{2}|10\rangle + \frac{1}{2}|11\rangle" />
          <p className="text-xs text-slate-300">Compute the determinant test: <code>c₀₀·c₁₁ − c₀₁·c₁₀</code>. Classify this two-qubit state:</p>
          <div className="flex justify-center gap-4">
            {['separable', 'entangled'].map((opt) => (
              <button
                key={opt}
                onClick={async () => {
                  const res = await onSubmit({ classification: opt });
                  if (res?.passed) soundFx.success(muted);
                  else soundFx.fail(muted);
                }}
                className="rounded-xl border border-amber-500/50 bg-slate-900 hover:bg-amber-900/40 px-6 py-3 text-sm font-extrabold capitalize text-white transition"
              >
                {opt}
              </button>
            ))}
          </div>
          {lastResult?.passed && hasNext && (
            <button onClick={onNext} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white">
              Next: CHSH Challenge <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {challenge.mode === 'chsh' && (
        <div className="rounded-2xl border border-slate-700/70 bg-slate-950 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold flex items-center gap-2 text-white"><Zap className="h-4 w-4 text-amber-400" /> CHSH Bell Violation Experiment</span>
            <span className={`font-mono text-2xl font-extrabold ${chshS >= challenge.targetS ? 'text-emerald-400' : chshS > 2 ? 'text-amber-400' : 'text-amber-400'}`}>
              S = {chshS.toFixed(4)}
            </span>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Bob’s analyzer angle b (target S ≥ {challenge.targetS})</span>
              <span className="font-mono text-violet-300">{bAngleDeg}°</span>
            </div>
            <input type="range" min={0} max={180} value={bAngleDeg} onChange={(e) => setBAngleDeg(Number(e.target.value))} className="w-full accent-violet-400" />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>0</span><span className="text-amber-400">Classical Limit 2.0</span><span className="text-amber-400">Tsirelson 2.828</span><span>4.0</span>
            </div>
            <div className="relative h-6 rounded-full bg-slate-800 overflow-hidden">
              <div className="absolute top-0 bottom-0 left-[50%] w-0.5 bg-amber-400 z-10" />
              <div className="absolute top-0 bottom-0 left-[70.7%] w-0.5 bg-amber-400 z-10" />
              <motion.div
                animate={{ width: `${Math.min(100, (chshS / 4) * 100)}%` }}
                className={`h-full ${chshS > 2 ? 'bg-gradient-to-r from-violet-500 via-amber-400 to-emerald-400' : 'bg-slate-500'}`}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={async () => {
                const res = await onSubmit({ bAngleDeg });
                if (res?.passed) soundFx.success(muted);
                else soundFx.fail(muted);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-emerald-500 px-5 py-2.5 text-xs font-extrabold text-white"
            >
              <Sparkles className="h-4 w-4" /> Submit CHSH Measurement
            </button>
            {lastResult?.passed && hasNext && (
              <button onClick={onNext} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white">
                Next <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
          <MathBlock latex="S = |E(a,b) + E(a,b') + E(a',b) - E(a',b')| \le 2\sqrt{2}" />
        </div>
      )}
    </div>
  );
}
