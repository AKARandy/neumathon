// Fast, crash-proof real-time parser turning the user's typed Python
// into a live network graph, matrix grids, gradient descent trace, or curve.

import type { PySnapshot } from './pyodideClient';

export type VizMode =
  | 'empty'
  | 'single'
  | 'multi_scalar'
  | 'matrix'
  | 'relu_curve'
  | 'random_nudge'
  | 'backprop'
  | 'mlp_sin';

export interface BackpropStepState {
  step: number;
  w: number;
  y_pred: number;
  loss: number;
  dloss_dy: number;
  dw: number;
  w_next: number;
}

export interface RandomStepState {
  step: number;
  w: number;
  w_try: number;
  loss: number;
  loss_try: number;
  kept: boolean;
}

export interface ParsedNetwork {
  mode: VizMode;
  has: {
    x: boolean;
    w: boolean;
    b: boolean;
    output: boolean;
    relu: boolean;
    y_true: boolean;
    loss: boolean;
    dw: boolean;
    lr: boolean;
    random: boolean;
    backprop: boolean;
    matrix: boolean;
    multiNeuron: boolean;
    mlp: boolean;
  };
  scalars: {
    x: number | null;
    w: number | null;
    b: number | null;
    y_true: number | null;
    lr: number;
    w1: number | null;
    b1: number | null;
    w2: number | null;
    b2: number | null;
    v1: number | null;
    v2: number | null;
    b_out: number;
    H: number;
  };
  computed: {
    z: number | null;
    output: number | null;
    loss: number | null;
    dloss_dy: number | null;
    dw: number | null;
    db: number | null;
    reluActive: boolean;
    formulaText: string;
    multi: {
      a1: number | null;
      a2: number | null;
      output: number | null;
    } | null;
  };
  matrix: {
    X: number[];
    W1: number[];
    b1: number[];
    z1: number[][];
  } | null;
  backpropTrace: BackpropStepState[];
  uphillSign: boolean;
  randomTrace: RandomStepState[];
  reluCurve: {
    w: number;
    b: number;
    useRelu: boolean;
    sampleX: number[];
    hingeX: number | null;
  } | null;
  mlpSummary: {
    H: number;
    lr: number;
  };
}

function readScalar(code: string, name: string): number | null {
  // Single assignment: name = 2.0
  const re = new RegExp(`^\\s*${name}\\s*=\\s*([-+]?\\d+(?:\\.\\d+)?)\\b`, 'm');
  const m = code.match(re);
  if (m) return parseFloat(m[1]);

  // Tuple assignment: w1, b1 = 0.8, 0.1 or v1, v2, b_out = 0.7, -1.5, 0.0
  const lines = code.split('\n');
  for (const line of lines) {
    if (!line.includes('=')) continue;
    const eqIdx = line.indexOf('=');
    const lhs = line.slice(0, eqIdx).split(',').map((s) => s.trim());
    const idx = lhs.indexOf(name);
    if (idx !== -1 && lhs.length > 1) {
      const rhs = line.slice(eqIdx + 1).split(',').map((s) => parseFloat(s.trim()));
      if (Number.isFinite(rhs[idx])) return rhs[idx];
    }
  }
  return null;
}

function parseArray1D(code: string, varName: string): number[] | null {
  const re = new RegExp(`\\b${varName}\\s*=\\s*(?:np\\.array\\()?\\s*\\[`, 'm');
  const m = re.exec(code);
  if (!m) return null;

  const openIdx = code.indexOf('[', m.index);
  if (openIdx === -1) return null;

  let depth = 0;
  let endIdx = -1;
  for (let i = openIdx; i < code.length; i++) {
    if (code[i] === '[') depth += 1;
    else if (code[i] === ']') {
      depth -= 1;
      if (depth === 0) {
        endIdx = i;
        break;
      }
    }
  }
  if (endIdx === -1) return null;

  const slice = code.slice(openIdx, endIdx + 1);
  const nums = slice.match(/[-+]?\d+(?:\.\d+)?/g);
  if (!nums || nums.length === 0) return null;
  return nums.slice(0, 16).map((n) => parseFloat(n));
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function parseNetworkFromCode(
  rawCode: string,
  stepNum: number,
  snapshot?: PySnapshot | null
): ParsedNetwork {
  const code = rawCode.replace(/#.*$/gm, '');
  const trimmed = code.trim();

  const has = {
    x: /\b(x|X|data_x)\b/.test(code),
    w: /\b(w|w1|W1)\s*=/.test(code) || /\b[a-zA-Z0-9_,\s]*\bw\b[a-zA-Z0-9_,\s]*=/.test(code),
    b: /\b(b|b1|b_out)\s*=/.test(code) || /\b[a-zA-Z0-9_,\s]*\bb\b[a-zA-Z0-9_,\s]*=/.test(code),
    output: /\b(output|y_pred|z|z1|a1|pred)\s*=/.test(code),
    relu: /(if\s+z\s*>|max\s*\(\s*0|\brelu\b|np\.maximum)/.test(code),
    y_true: /\by_true\b/.test(code),
    loss: /\bloss\s*=/.test(code),
    dw: /\bdw\s*=/.test(code) || /\bdW1\s*=/.test(code),
    lr: /\blr\s*=/.test(code),
    random: /\brandom\b/.test(code) || /\bloss_try\b/.test(code),
    backprop: /\bdw\s*=/.test(code) || /\bdloss_dy\s*=/.test(code) || /\bdW1\s*=/.test(code),
    matrix: /\b(X|W1|z1)\s*=/.test(code) || /@/.test(code),
    multiNeuron: /\bw1\b/.test(code) && (/\bw2\b/.test(code) || /\bv1\b/.test(code)),
    mlp: /\bW2\b/.test(code) && /\bdef\s+forward\b/.test(code),
  };

  // Extract scalars (fallback cleanly to sensible defaults only where paired expressions need numbers)
  const x = readScalar(code, 'x');
  const w = readScalar(code, 'w');
  const b = readScalar(code, 'b');
  const y_true = readScalar(code, 'y_true');
  const lr = readScalar(code, 'lr') ?? 0.05;

  const w1 = readScalar(code, 'w1');
  const b1 = readScalar(code, 'b1');
  const w2 = readScalar(code, 'w2');
  const b2 = readScalar(code, 'b2');
  const v1 = readScalar(code, 'v1');
  const v2 = readScalar(code, 'v2');
  const b_out = readScalar(code, 'b_out') ?? 0.0;
  const H = Math.max(1, Math.min(128, Math.round(readScalar(code, 'H') ?? 32)));

  // Determine active visualization mode based on typed code & step context
  let mode: VizMode = 'empty';
  if (!trimmed) {
    mode = 'empty';
  } else if (has.mlp || (stepNum === 7 && (has.matrix || /\bnp\.sin\b/.test(code)))) {
    mode = 'mlp_sin';
  } else if (has.matrix) {
    mode = 'matrix';
  } else if (has.multiNeuron) {
    mode = 'multi_scalar';
  } else if (has.backprop || (stepNum === 6 && (has.dw || has.loss))) {
    mode = 'backprop';
  } else if (has.random || (stepNum === 5 && has.loss)) {
    mode = 'random_nudge';
  } else if (has.relu || (stepNum === 4 && (has.w || has.b || has.x))) {
    mode = 'relu_curve';
  } else {
    mode = 'single';
  }

  // Single neuron live evaluation
  const xv = x ?? 2.0;
  const wv = w ?? 1.0;
  const bv = has.b ? (b ?? 0.0) : 0.0;
  const z = has.x || has.w || has.b ? xv * wv + bv : null;
  const reluActive = z !== null ? (has.relu ? z > 0 : true) : true;
  const output = z !== null ? (has.relu ? Math.max(0, z) : z) : null;
  const loss =
    output !== null && y_true !== null ? (output - y_true) ** 2 : null;
  const dloss_dy =
    output !== null && y_true !== null ? 2 * (output - y_true) : null;
  const dw = dloss_dy !== null ? dloss_dy * xv : null;
  const db = dloss_dy !== null && has.b ? dloss_dy : null;

  let formulaText = '';
  if (has.x && has.w && has.b && has.output && z !== null) {
    const outVal = output ?? z;
    formulaText = has.relu
      ? `ReLU(${xv.toFixed(1)} * ${wv.toFixed(1)} ${bv >= 0 ? '+' : '-'} ${Math.abs(bv).toFixed(1)}) = ${outVal.toFixed(2)}`
      : `${xv.toFixed(1)} * ${wv.toFixed(1)} ${bv >= 0 ? '+' : '-'} ${Math.abs(bv).toFixed(1)} = ${outVal.toFixed(2)}`;
  } else if (has.x && has.w && has.output && z !== null) {
    formulaText = `${xv.toFixed(1)} * ${wv.toFixed(1)} = ${(xv * wv).toFixed(2)}`;
  } else if (has.x && has.w) {
    formulaText = `${xv.toFixed(1)} * ${wv.toFixed(1)} = ${(xv * wv).toFixed(2)}`;
  } else if (has.x) {
    formulaText = `x = ${xv.toFixed(1)}`;
  }

  // Multi-neuron scalar evaluation
  let multi: ParsedNetwork['computed']['multi'] = null;
  if (mode === 'multi_scalar') {
    const mx = x ?? 2.0;
    const a1 = w1 !== null ? mx * w1 + (b1 ?? 0) : null;
    const a2 = w2 !== null ? mx * w2 + (b2 ?? 0) : null;
    const outM =
      a1 !== null && a2 !== null && v1 !== null && v2 !== null
        ? a1 * v1 + a2 * v2 + b_out
        : null;
    multi = { a1, a2, output: outM };
  }

  // Matrix parsing (X, W1, b1 -> z1)
  let matrix: ParsedNetwork['matrix'] = null;
  if (mode === 'matrix' || mode === 'mlp_sin') {
    const parsedX = parseArray1D(code, 'X') ?? [-1.0, 0.5, 1.0, 2.0];
    const parsedW1 = parseArray1D(code, 'W1') ?? [0.8, 1.2];
    const parsedB1 = parseArray1D(code, 'b1') ?? parsedW1.map(() => 0.0);

    // Prefer real Pyodide snapshot arrays if available for exact Step 3 match
    const snapArrays = snapshot?._arrays as Record<string, unknown> | undefined;
    if (
      snapArrays &&
      Array.isArray(snapArrays.X) &&
      Array.isArray(snapArrays.W1) &&
      Array.isArray(snapArrays.z1)
    ) {
      const flatX = (snapArrays.X as number[][]).slice(0, 8).map((r) => (Array.isArray(r) ? Number(r[0]) : Number(r)));
      const flatW1 = (Array.isArray((snapArrays.W1 as number[][])[0])
        ? (snapArrays.W1 as number[][])[0]
        : (snapArrays.W1 as number[])
      ).slice(0, 8).map(Number);
      const flatB1 = Array.isArray(snapArrays.b1)
        ? (Array.isArray((snapArrays.b1 as number[][])[0])
            ? (snapArrays.b1 as number[][])[0]
            : (snapArrays.b1 as number[])
          ).slice(0, 8).map(Number)
        : flatW1.map(() => 0);
      const z1 = (snapArrays.z1 as number[][]).slice(0, 8).map((r) => r.slice(0, 8).map(Number));
      matrix = { X: flatX, W1: flatW1, b1: flatB1, z1 };
    } else {
      const limX = parsedX.slice(0, 6);
      const limW = parsedW1.slice(0, 6);
      const limB = limW.map((_, j) => parsedB1[j] ?? 0);
      const z1 = limX.map((xi) => limW.map((wj, j) => xi * wj + limB[j]));
      matrix = { X: limX, W1: limW, b1: limB, z1 };
    }
  }

  // Backprop gradient descent trace
  const uphillSign = /\bw\s*=\s*w\s*\+\s*lr\s*\*/.test(code) || /\bw\s*\+=\s*lr/.test(code);
  const backpropTrace: BackpropStepState[] = [];
  if (mode === 'backprop') {
    const bx = x ?? 2.0;
    const bt = y_true ?? 6.0;
    let bw = w ?? 0.5;
    const blr = Math.max(0.001, Math.min(1.0, lr));
    for (let s = 1; s <= 20; s++) {
      const by = bw * bx;
      const bloss = (by - bt) ** 2;
      const bdloss = 2 * (by - bt);
      const bdw = bdloss * bx;
      const w_next = uphillSign ? bw + blr * bdw : bw - blr * bdw;
      backpropTrace.push({
        step: s,
        w: bw,
        y_pred: by,
        loss: bloss,
        dloss_dy: bdloss,
        dw: bdw,
        w_next,
      });
      bw = w_next;
      if (!Number.isFinite(bw) || Math.abs(bw) > 1e4) break;
    }
  }

  // Random nudge trace
  const randomTrace: RandomStepState[] = [];
  if (mode === 'random_nudge') {
    const rx = x ?? 2.0;
    const rt = y_true ?? 6.0;
    let rw = w ?? 0.5;
    let rloss = (rw * rx - rt) ** 2;
    const rng = mulberry32(42);
    for (let s = 1; s <= 40; s++) {
      const w_try = rw + (rng() * 0.4 - 0.2);
      const loss_try = (w_try * rx - rt) ** 2;
      const kept = loss_try < rloss;
      randomTrace.push({ step: s, w: rw, w_try, loss: rloss, loss_try, kept });
      if (kept) {
        rw = w_try;
        rloss = loss_try;
      }
    }
  }

  // ReLU + bias curve data
  let reluCurve: ParsedNetwork['reluCurve'] = null;
  if (mode === 'relu_curve') {
    const rw = w ?? 2.0;
    const rb = has.b ? (b ?? 0.0) : 0.0;
    const sxArr = parseArray1D(code, 'data_x') ?? [-2.0, -1.0, 0.0, 0.5, 1.0, 2.0, 3.0];
    const hingeX = Math.abs(rw) > 0.02 ? -rb / rw : null;
    reluCurve = { w: rw, b: rb, useRelu: has.relu, sampleX: sxArr, hingeX };
  }

  return {
    mode,
    has,
    scalars: {
      x,
      w,
      b,
      y_true,
      lr,
      w1,
      b1,
      w2,
      b2,
      v1,
      v2,
      b_out,
      H,
    },
    computed: {
      z,
      output,
      loss,
      dloss_dy,
      dw,
      db,
      reluActive,
      formulaText,
      multi,
    },
    matrix,
    backpropTrace,
    uphillSign,
    randomTrace,
    reluCurve,
    mlpSummary: { H, lr },
  };
}
