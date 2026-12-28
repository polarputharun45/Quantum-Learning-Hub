import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RotateCcw, ArrowRight, Lightbulb, Cpu } from 'lucide-react';
import { GATES_1Q, matVec, stateFromBloch, fmtComplex, cAbs2, cAdd, cConj, cMul, C, type Vec } from '../../lib/quantumMath';
import { MathBlock } from '../MathText';
import { soundFx } from '../../lib/sound';

const GATE_COLORS: Record<string, string> = {
  H: 'from-amber-500 to-yellow-600',
  X: 'from-rose-500 to-pink-600',
  Y: 'from-amber-500 to-orange-600',
  Z: 'from-violet-500 to-purple-600',
  S: 'from-emerald-500 to-teal-600',
  T: 'from-yellow-500 to-yellow-700',
};

interface Props {
  challenge: any;
  muted: boolean;
  onSubmit: (payload: any) => Promise<any>;
  onNext: () => void;
  hasNext: boolean;
  lastResult: any;
}

export function GateAdventureGame({ challenge, muted, onSubmit, onNext, hasNext, lastResult }: Props) {
  const [gates, setGates] = useState<string[]>([]);
  const [bits, setBits] = useState<number[]>(challenge.startBits ? [...challenge.startBits] : [1, 1, 1]);
  const [showHint, setShowHint] = useState(false);

  const is3Q = challenge.mode === 'toffoli' || challenge.mode === 'fredkin';

  const outputVec: Vec = useMemo(() => {
    let v: Vec = challenge.start === '1' ? [C(0), C(1)] : [C(1), C(0)];
    for (const g of gates) {
      if (GATES_1Q[g]) v = matVec(GATES_1Q[g], v);
    }
    return v;
  }, [gates, challenge.start]);

  const targetFidelity = useMemo(() => {
    if (is3Q) return 0;
    const t = stateFromBloch((challenge.targetTheta * Math.PI) / 180, (challenge.targetPhi * Math.PI) / 180);
    const ip = cAdd(cMul(cConj(t[0]), outputVec[0]), cMul(cConj(t[1]), outputVec[1]));
    return Math.max(0, Math.min(1, cAbs2(ip)));
  }, [outputVec, challenge, is3Q]);

  const addGate = (g: string) => {
    if (gates.length >= 6) return;
    setGates([...gates, g]);
    soundFx.gate(muted);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const g = e.dataTransfer.getData('text/plain');
    if (GATES_1Q[g]) addGate(g);
  };

  const verify = async () => {
    const payload = is3Q ? { bits } : { gates };
    const res = await onSubmit(payload);
    if (res?.passed) soundFx.success(muted);
    else soundFx.fail(muted);
  };

  const threeQOut = challenge.mode === 'toffoli'
    ? [bits[0], bits[1], bits[2] ^ (bits[0] & bits[1])]
    : bits[0] === 1 ? [bits[0], bits[2], bits[1]] : [...bits];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-yellow-500/30 bg-yellow-950/30 px-4 py-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-yellow-300 flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5" /> Quantum Circuit Adventure
          </div>
          <div className="text-sm font-bold text-white">{challenge.label}</div>
        </div>
        <button onClick={() => setShowHint(!showHint)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 text-xs text-amber-300">
          <Lightbulb className="h-3.5 w-3.5" /> Hint
        </button>
      </div>
      {showHint && challenge.hint && <div className="rounded-xl bg-amber-950/40 border border-amber-700/50 px-3.5 py-2 text-xs text-amber-200">{challenge.hint}</div>}

      {is3Q ? (
        <div className="rounded-2xl border border-slate-700/70 bg-slate-950 p-6 space-y-5">
          <div className="text-center text-xs text-slate-300">
            Click input qubits to toggle 0/1 and hit target output <b className="font-mono text-emerald-400">|{challenge.targetBits.join('')}⟩</b>
          </div>
          <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
            {['a (ctrl 1)', challenge.mode === 'toffoli' ? 'b (ctrl 2)' : 'b (swap 1)', challenge.mode === 'toffoli' ? 'c (target)' : 'c (swap 2)'].map((lbl, idx) => (
              <button
                key={lbl}
                onClick={() => { const n = [...bits]; n[idx] = n[idx] ? 0 : 1; setBits(n); soundFx.click(muted); }}
                className="rounded-2xl border border-amber-500/40 bg-slate-900 py-4 text-center hover:border-amber-400 transition active:scale-95"
              >
                <div className="text-[11px] text-slate-400">{lbl}</div>
                <div className="font-mono text-3xl font-extrabold text-amber-300 mt-1">{bits[idx]}</div>
              </button>
            ))}
          </div>
          <div className="text-center font-mono text-sm text-slate-300">
            {challenge.mode === 'toffoli' ? 'CCNOT' : 'CSWAP'} |{bits.join('')}⟩ ──▶{' '}
            <span className="text-xl font-extrabold text-emerald-400">|{threeQOut.join('')}⟩</span>
          </div>
          <div className="flex justify-center gap-3">
            <button onClick={verify} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 px-5 py-2.5 text-xs font-extrabold text-white">
              <Sparkles className="h-4 w-4" /> Verify Reversible Gate
            </button>
            {lastResult?.passed && hasNext && (
              <button onClick={onNext} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white">
                Next Stage <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Draggable Gate Palette */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-900/70 p-3">
            <span className="text-xs font-semibold text-slate-400 mr-1">Drag or click gates:</span>
            {['H', 'X', 'Y', 'Z', 'S', 'T'].map((g) => (
              <motion.button
                key={g}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                draggable
                onDragStart={(e: any) => e.dataTransfer?.setData('text/plain', g)}
                onClick={() => addGate(g)}
                className={`h-11 w-11 rounded-xl bg-gradient-to-br ${GATE_COLORS[g]} font-mono text-base font-extrabold text-white shadow-lg`}
              >
                {g}
              </motion.button>
            ))}
            <button onClick={() => setGates([])} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-600 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800">
              <RotateCcw className="h-3.5 w-3.5" /> Clear
            </button>
          </div>

          {/* Animated Circuit Wire Drop Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="relative overflow-x-auto rounded-2xl border-2 border-dashed border-amber-500/40 bg-slate-950 p-6 min-h-[120px] flex items-center"
          >
            <div className="absolute left-6 right-6 top-1/2 h-0.5 bg-gradient-to-r from-amber-500/60 via-violet-500/60 to-emerald-500/60" />
            <div className="relative z-10 flex items-center gap-3 min-w-max">
              <span className="rounded-lg bg-slate-900 border border-amber-500/50 px-3 py-2 font-mono text-sm font-bold text-amber-300">
                |{challenge.start}⟩
              </span>
              <AnimatePresence>
                {gates.map((g, i) => (
                  <motion.button
                    key={`${g}-${i}`}
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0 }}
                    onClick={() => setGates(gates.filter((_, idx) => idx !== i))}
                    title="Click to remove"
                    className={`h-12 w-12 rounded-xl bg-gradient-to-br ${GATE_COLORS[g]} font-mono text-lg font-extrabold text-white shadow-lg border border-white/20`}
                  >
                    {g}
                  </motion.button>
                ))}
              </AnimatePresence>
              {gates.length === 0 && (
                <span className="rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs text-slate-400 italic">Drop gates onto wire here...</span>
              )}
              <span className="rounded-lg bg-slate-900 border border-emerald-500/50 px-3 py-2 font-mono text-xs font-bold text-emerald-300">
                |ψ_out⟩
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <MathBlock latex={`|\\psi_{\\text{out}}\\rangle = (${fmtComplex(outputVec[0], 2)})|0\\rangle + (${fmtComplex(outputVec[1], 2)})|1\\rangle`} />
            <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3 flex flex-col justify-center">
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-slate-300">Match vs Target {challenge.targetKet}</span>
                <span className="font-mono text-amber-400">{Math.round(targetFidelity * 100)}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <motion.div
                  animate={{ width: `${Math.round(targetFidelity * 100)}%` }}
                  className={`h-full ${targetFidelity >= 0.98 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={verify} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg">
              <Sparkles className="h-4 w-4" /> Test Circuit Output
            </button>
            {lastResult?.passed && hasNext && (
              <button onClick={onNext} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white">
                Next Stage <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
