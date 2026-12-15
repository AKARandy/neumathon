// Fast, crash-proof real-time parser turning the user's typed Python
// into a live network graph, matrix grids, gradient descent trace, or curve.

import type { PySnapshot } from './pyodideClient';

export type VizMode =
  | 'empty'
  | 'single'
  | 'random_nudge'
  | 'backprop'
  | 'relu_curve'
  | 'multi_list'
  | 'two_layer_list'
  | 'matrix'
  | 'backprop_2layer'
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

export interface Backprop2StepState {
  step: number;
  w1: [number, number];
  b1: [number, number];
  w2: [number, number];
  b2: number;
  z1: [number, number];
  a1: [number, number];
  y_pred: number;
  loss: number;
  dloss_dy: number;
  dw2: [number, number];
  db2: number;
  da1: [number, number];
  dz1: [number, number];
  dw1: [number, number];
  db1: [number, number];
  w2_next: [number, number];
  w1_next: [number, number];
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
    multiList: boolean;
    twoLayerList: boolean;
    matrix: boolean;
    backprop2: boolean;
    mlp: boolean;
  };
  scalars: {
    x: number | null;
    w: number | null;
    b: number | null;
    y_true: number | null;
    lr: number;
    b2: number;
    H: number;
    n: number;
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
  };
  multiList: {
    x: number;
    w1: number[];
    b1: number[];
    z1: number[];
    a1: number[];
    usesRelu: boolean;
  } | null;
  twoLayer: {
    x: number;
    w1: number[];
    b1: number[];
    z1: number[];
    a1: number[];
    w2: number[];
    b2: number;
    y_pred: number | null;
  } | null;
  matrix: {
    X: number[][];
    W1: number[][];
    b1: number[];
    Z1: number[][];
  } | null;
  backpropTrace: BackpropStepState[];
  backprop2Trace: Backprop2StepState[];
  uphillSign: boolean;
  randomTrace: RandomStepState[];
  reluCurve: {
    w: number;
    b: number;
    hasBias: boolean;
    useRelu: boolean;
    sampleX: number[];
    hingeX: number | null;
  } | null;
  mlpSummary: {
    H: number;
    lr: number;
    n: number;
    X: number[] | null;
    Y_true: number[] | null;
    Y_pred: number[] | null;
  };
}

function readScalar(code: string, name: string): number | null {
  const re = new RegExp(`^\\s*${name}\\s*=\\s*([-+]?\\d+(?:\\.\\d+)?)\\b`, 'm');
  const m = code.match(re);
  if (m) return parseFloat(m[1]);

  const lines = code.split('\n');
  for (const line of lines) {
    if (!line.includes('=')) continue;
    const eqIdx = line.indexOf('=');
    const lhs = line
      .slice(0, eqIdx)
      .split(',')
      .map((s) => s.trim());
    const idx = lhs.indexOf(name);
    if (idx !== -1 && lhs.length > 1) {
      const rhs = line
        .slice(eqIdx + 1)
        .split(',')
        .map((s) => parseFloat(s.trim()));
      if (Number.isFinite(rhs[idx])) return rhs[idx];
    }
  }
  return null;
}

function extractBalancedBracketSlice(code: string, varName: string): string | null {
  const re = new RegExp(`^\\s*${varName}\\s*=\\s*\\[`, 'm');
  const m = re.exec(code);
  if (!m) return null;

  const openIdx = code.indexOf('[', m.index);
  if (openIdx === -1) return null;

  let depth = 0;
  for (let i = openIdx; i < code.length; i++) {
    if (code[i] === '[') depth += 1;
    else if (code[i] === ']') {
      depth -= 1;
      if (depth === 0) return code.slice(openIdx, i + 1);
    }
  }
  return null;
}

function parseArray1D(code: string, varName: string, limit = 16): number[] | null {
  const slice = extractBalancedBracketSlice(code, varName);
  if (!slice) return null;
  const nums = slice.match(/[-+]?\d+(?:\.\d+)?/g);
  if (!nums || nums.length === 0) return null;
  return nums.slice(0, limit).map((n) => parseFloat(n));
}

function parseArray2D(code: string, varName: string, maxRows = 8, maxCols = 8): number[][] | null {
  const slice = extractBalancedBracketSlice(code, varName);
  if (!slice) return null;
  const inner = slice.slice(1, -1).trim();
  const rows: number[][] = [];
  let i = 0;
  while (i < inner.length && rows.length < maxRows) {
    if (inner[i] === '[') {
      const end = inner.indexOf(']', i);
      if (end === -1) break;
      const nums = inner.slice(i, end + 1).match(/[-+]?\d+(?:\.\d+)?/g);
      if (nums && nums.length > 0) {
        rows.push(nums.slice(0, maxCols).map((n) => parseFloat(n)));
      }
      i = end + 1;
    } else {
      i += 1;
    }
  }
  return rows.length > 0 ? rows : null;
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
  lessonNum: number,
  snapshot?: PySnapshot | null
): ParsedNetwork {
  const code = rawCode.replace(/#.*$/gm, '');
  const trimmed = code.trim();

  const hasW1List = /\bw1\s*=\s*\[/.test(code);
  const hasW2List = /\bw2\s*=\s*\[/.test(code);
  const hasMatrixAssign = /\b(W1|Z1)\s*=/.test(code) || /\bX\s*=\s*\[\s*\[/.test(code);

  const has = {
    x: /\b(x|X)\b/.test(code),
    w: /\b(w|w1|W1)\s*=/.test(code),
    b: /\b(b|b1|b2)\s*=/.test(code),
    output: /\b(y_pred|Y_pred|z|z1|Z1|a1)\s*=/.test(code),
    relu: /(if\s+z\s*>|max\s*\(\s*0|\brelu\b)/.test(code),
    y_true: /\b(y_true|Y_true)\b/.test(code),
    loss: /\bloss\s*=/.test(code),
    dw: /\bdw\s*=/.test(code) || /\bdw1\s*=/.test(code),
    lr: /\blr\s*=/.test(code),
    random: /\brandom\b/.test(code) && /\bloss_try\b/.test(code),
    backprop: /\bdw\s*=/.test(code) || /\bdloss_dy\s*=/.test(code),
    multiList: hasW1List && !hasW2List && !hasMatrixAssign,
    twoLayerList: hasW1List && (hasW2List || /\ba1\s*=/.test(code)),
    matrix: hasMatrixAssign,
    backprop2: /\bdw2\s*=/.test(code) || /\bda1\s*=/.test(code) || /\bdz1\s*=/.test(code) || /\bdw1\s*=/.test(code),
    mlp: /\bdef\s+forward\b/.test(code) || (/\bX\s*=/.test(code) && /\bY_true\s*=/.test(code) && /\bH\s*=/.test(code)),
  };

  const x = readScalar(code, 'x');
  const w = readScalar(code, 'w');
  const b = readScalar(code, 'b');
  const y_true = readScalar(code, 'y_true');
  const lr = readScalar(code, 'lr') ?? (lessonNum === 11 ? 0.018 : 0.05);
  const b2 = readScalar(code, 'b2') ?? 0.0;
  const H = Math.max(1, Math.min(64, Math.round(readScalar(code, 'H') ?? 20)));
  const n = Math.max(8, Math.min(64, Math.round(readScalar(code, 'n') ?? 32)));

  let mode: VizMode = 'empty';
  if (!trimmed) {
    mode = 'empty';
  } else if (has.mlp || (lessonNum === 11 && (/\bdef\s+relu\b/.test(code) || /\bH\s*=/.test(code)))) {
    mode = 'mlp_sin';
  } else if (
    (has.backprop2 && has.twoLayerList) ||
    (lessonNum === 10 && (has.twoLayerList || has.loss || has.dw))
  ) {
    mode = 'backprop_2layer';
  } else if (has.matrix || lessonNum === 9) {
    mode = 'matrix';
  } else if ((has.twoLayerList && hasW2List) || (lessonNum === 8 && (hasW1List || hasW2List))) {
    mode = 'two_layer_list';
  } else if (has.multiList || (lessonNum === 7 && (hasW1List || /\bb1\s*=/.test(code)))) {
    mode = 'multi_list';
  } else if ((has.backprop && !has.twoLayerList) || (lessonNum === 4 && (has.dw || has.lr || has.loss))) {
    mode = 'backprop';
  } else if (has.random || (lessonNum === 3 && (has.loss || /\bkept\s*=/.test(code) || /\bwasted\s*=/.test(code)))) {
    mode = 'random_nudge';
  } else if ((has.relu && !has.multiList && !has.twoLayerList) || lessonNum === 5 || lessonNum === 6) {
    mode = 'relu_curve';
  } else {
    mode = 'single';
  }

  // Single-neuron live evaluation (Lessons 1–6)
  const xv = x ?? 2.0;
  const wv = w ?? 1.0;
  const bv = has.b ? (b ?? 0.0) : 0.0;
  const z = has.x || has.w || has.b ? xv * wv + bv : null;
  const reluActive = z !== null ? (has.relu ? z > 0 : true) : true;
  const output = z !== null ? (has.relu ? Math.max(0, z) : z) : null;
  const loss = output !== null && y_true !== null ? (output - y_true) ** 2 : null;
  const dloss_dy = output !== null && y_true !== null ? 2 * (output - y_true) : null;
  const dw = dloss_dy !== null ? dloss_dy * xv : null;
  const db = dloss_dy !== null && has.b ? dloss_dy : null;

  let formulaText = '';
  if (has.x && has.w && has.b && has.output && z !== null) {
    const outVal = output ?? z;
    formulaText = has.relu
      ? `ReLU(${xv.toFixed(1)} * ${wv.toFixed(1)} ${bv >= 0 ? '+' : '-'} ${Math.abs(bv).toFixed(1)}) = ${outVal.toFixed(2)}`
      : `${xv.toFixed(1)} * ${wv.toFixed(1)} ${bv >= 0 ? '+' : '-'} ${Math.abs(bv).toFixed(1)} = ${outVal.toFixed(2)}`;
  } else if (has.x && has.w && z !== null) {
    formulaText = `${xv.toFixed(1)} * ${wv.toFixed(1)} = ${(xv * wv).toFixed(2)}`;
  } else if (has.x) {
    formulaText = `x = ${xv.toFixed(1)}`;
  }

  // Lesson 7: multi-neuron standardized lists (w1, b1 -> z1, a1)
  let multiList: ParsedNetwork['multiList'] = null;
  if (mode === 'multi_list') {
    const mx = x ?? 2.0;
    const w1Arr = parseArray1D(code, 'w1', 8) ?? [0.8, 1.2, -0.5];
    const parsedB1 = parseArray1D(code, 'b1', 8);
    const b1Arr = w1Arr.map((_, i) => parsedB1?.[i] ?? 0.0);
    const usesRelu = has.relu || /\ba1\b/.test(code);
    const z1Arr = w1Arr.map((wj, i) => mx * wj + b1Arr[i]);
    const a1Arr = z1Arr.map((zv) => (usesRelu ? Math.max(0, zv) : zv));
    multiList = { x: mx, w1: w1Arr, b1: b1Arr, z1: z1Arr, a1: a1Arr, usesRelu };
  }

  // Lesson 8: 2-layer forward network (1 -> H -> 1)
  let twoLayer: ParsedNetwork['twoLayer'] = null;
  if (mode === 'two_layer_list') {
    const tx = x ?? 0.7;
    const w1Arr = parseArray1D(code, 'w1', 8) ?? [1.0, 1.0];
    const b1Parsed = parseArray1D(code, 'b1', 8);
    const b1Arr = w1Arr.map((_, i) => b1Parsed?.[i] ?? (i === 1 ? -1.0 : 0.0));
    const w2Parsed = parseArray1D(code, 'w2', 8);
    const w2Arr = w2Parsed ?? w1Arr.map((_, i) => (i === 0 ? 1.0 : -2.0));
    const usesRelu = has.relu || /\ba1\b/.test(code);
    const z1Arr = w1Arr.map((wj, i) => tx * wj + b1Arr[i]);
    const a1Arr = z1Arr.map((zv) => (usesRelu ? Math.max(0, zv) : zv));
    const outVal =
      w2Parsed !== null
        ? a1Arr.reduce((acc, aj, i) => acc + aj * (w2Arr[i] ?? 0), 0) + b2
        : null;
    twoLayer = {
      x: tx,
      w1: w1Arr,
      b1: b1Arr,
      z1: z1Arr,
      a1: a1Arr,
      w2: w2Arr,
      b2,
      y_pred: outVal,
    };
  }

  // Lesson 9: 2D list-of-lists matrices (X, W1, b1 -> Z1)
  let matrix: ParsedNetwork['matrix'] = null;
  if (mode === 'matrix' || mode === 'mlp_sin') {
    const rawX2 = parseArray2D(code, 'X', 6, 4);
    const fallbackX1 = parseArray1D(code, 'X', 6);
    const matX: number[][] =
      rawX2 ?? (fallbackX1 ? fallbackX1.map((v) => [v]) : [[-1.0], [0.5], [1.0], [2.0]]);

    const D = matX[0]?.length ?? 1;
    const rawW1_2 = parseArray2D(code, 'W1', 4, 6);
    const fallbackW1 = parseArray1D(code, 'W1', 6);
    const matW1: number[][] =
      rawW1_2 ??
      (fallbackW1
        ? [fallbackW1]
        : Array.from({ length: D }, () => [0.8, 1.2]));

    const HCols = matW1[0]?.length ?? 2;
    const parsedB1 = parseArray1D(code, 'b1', 6) ?? new Array(HCols).fill(0.0);
    const vecB1 = Array.from({ length: HCols }, (_, j) => parsedB1[j] ?? 0.0);

    const snapArrays = snapshot?._arrays as Record<string, unknown> | undefined;
    const snapZ = snapArrays?.Z1 ?? snapArrays?.z1;
    if (
      snapArrays &&
      Array.isArray(snapArrays.X) &&
      Array.isArray(snapArrays.W1) &&
      Array.isArray(snapZ)
    ) {
      const sX = (snapArrays.X as unknown[]).slice(0, 6).map((row) =>
        Array.isArray(row) ? row.slice(0, 4).map(Number) : [Number(row)]
      );
      const sW1Raw = snapArrays.W1 as unknown[];
      const sW1 = (Array.isArray(sW1Raw[0]) ? sW1Raw : [sW1Raw]).slice(0, 4).map((row) =>
        (Array.isArray(row) ? row : [row]).slice(0, 6).map(Number)
      );
      const sCols = sW1[0]?.length ?? 2;
      const rawB1 = snapArrays.b1 as unknown[] | undefined;
      const flatB1 = rawB1
        ? (Array.isArray(rawB1[0]) ? (rawB1[0] as unknown[]) : rawB1).slice(0, sCols).map(Number)
        : new Array(sCols).fill(0);
      const sZ1 = (snapZ as unknown[][]).slice(0, 6).map((r) => r.slice(0, 6).map(Number));
      matrix = { X: sX, W1: sW1, b1: flatB1, Z1: sZ1 };
    } else {
      const limX = matX.slice(0, 6);
      const limW = matW1.slice(0, 4).map((row) => row.slice(0, 6));
      const cols = limW[0]?.length ?? 2;
      const limB = Array.from({ length: cols }, (_, j) => vecB1[j] ?? 0);
      const compZ1 = limX.map((row) =>
        Array.from({ length: cols }, (_, j) => {
          let dot = 0;
          for (let k = 0; k < Math.min(row.length, limW.length); k++) {
            dot += row[k] * (limW[k]?.[j] ?? 0);
          }
          return dot + limB[j];
        })
      );
      matrix = { X: limX, W1: limW, b1: limB, Z1: compZ1 };
    }
  }

  // Lesson 4: 1-neuron gradient descent trace
  const uphillSign = /\bw\s*=\s*w\s*\+\s*lr\s*\*/.test(code) || /\bw\s*\+=\s*lr/.test(code);
  const backpropTrace: BackpropStepState[] = [];
  if (mode === 'backprop') {
    const bx = x ?? 2.0;
    const bt = y_true ?? 6.0;
    let bw = w ?? 0.5;
    const blr = Math.max(0.001, Math.min(1.0, lr));
    for (let s = 1; s <= 20; s++) {
      const by = bx * bw;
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

  // Lesson 10: 2-layer (1 -> 2 -> 1) backprop trace
  const backprop2Trace: Backprop2StepState[] = [];
  if (mode === 'backprop_2layer') {
    const bx = x ?? 1.5;
    const bt = y_true ?? 2.0;
    const blr = Math.max(0.001, Math.min(0.5, lr));
    const w1Init = parseArray1D(code, 'w1', 2) ?? [0.8, 1.2];
    const b1Init = parseArray1D(code, 'b1', 2) ?? [0.1, -0.4];
    const w2Init = parseArray1D(code, 'w2', 2) ?? [0.7, -1.0];

    let curW1: [number, number] = [w1Init[0] ?? 0.8, w1Init[1] ?? 1.2];
    let curB1: [number, number] = [b1Init[0] ?? 0.1, b1Init[1] ?? -0.4];
    let curW2: [number, number] = [w2Init[0] ?? 0.7, w2Init[1] ?? -1.0];
    let curB2 = b2;

    for (let s = 1; s <= 20; s++) {
      const z0 = bx * curW1[0] + curB1[0];
      const z1v = bx * curW1[1] + curB1[1];
      const a0 = z0 > 0 ? z0 : 0.0;
      const a1v = z1v > 0 ? z1v : 0.0;
      const yp = a0 * curW2[0] + a1v * curW2[1] + curB2;
      const bloss = (yp - bt) ** 2;
      const bdloss = 2 * (yp - bt);
      const dw2_0 = bdloss * a0;
      const dw2_1 = bdloss * a1v;
      const db2v = bdloss;
      const da1_0 = bdloss * curW2[0];
      const da1_1 = bdloss * curW2[1];
      const dz1_0 = da1_0 * (z0 > 0 ? 1.0 : 0.0);
      const dz1_1 = da1_1 * (z1v > 0 ? 1.0 : 0.0);
      const dw1_0 = dz1_0 * bx;
      const dw1_1 = dz1_1 * bx;
      const db1_0 = dz1_0;
      const db1_1 = dz1_1;

      const w2_next: [number, number] = [curW2[0] - blr * dw2_0, curW2[1] - blr * dw2_1];
      const w1_next: [number, number] = [curW1[0] - blr * dw1_0, curW1[1] - blr * dw1_1];

      backprop2Trace.push({
        step: s,
        w1: [curW1[0], curW1[1]],
        b1: [curB1[0], curB1[1]],
        w2: [curW2[0], curW2[1]],
        b2: curB2,
        z1: [z0, z1v],
        a1: [a0, a1v],
        y_pred: yp,
        loss: bloss,
        dloss_dy: bdloss,
        dw2: [dw2_0, dw2_1],
        db2: db2v,
        da1: [da1_0, da1_1],
        dz1: [dz1_0, dz1_1],
        dw1: [dw1_0, dw1_1],
        db1: [db1_0, db1_1],
        w2_next,
        w1_next,
      });

      curW2 = w2_next;
      curW1 = w1_next;
      curB1 = [curB1[0] - blr * db1_0, curB1[1] - blr * db1_1];
      curB2 = curB2 - blr * db2v;
      if (!Number.isFinite(bloss) || bloss > 1e6) break;
    }
  }

  // Lesson 3: 100-step random nudging trace
  const randomTrace: RandomStepState[] = [];
  if (mode === 'random_nudge') {
    const rx = x ?? 2.0;
    const rt = y_true ?? 6.0;
    let rw = w ?? 0.5;
    let rloss = (rx * rw - rt) ** 2;
    const rng = mulberry32(42);
    for (let s = 1; s <= 100; s++) {
      const w_try = rw + (rng() * 0.4 - 0.2);
      const loss_try = (rx * w_try - rt) ** 2;
      const kept = loss_try < rloss;
      randomTrace.push({ step: s, w: rw, w_try, loss: rloss, loss_try, kept });
      if (kept) {
        rw = w_try;
        rloss = loss_try;
      }
    }
  }

  // Lessons 5 & 6: ReLU (+ Bias) curve
  let reluCurve: ParsedNetwork['reluCurve'] = null;
  if (mode === 'relu_curve') {
    const rw = w ?? 2.0;
    const rb = has.b ? (b ?? 0.0) : 0.0;
    const sxArr =
      parseArray1D(code, 'X', 16) ??
      parseArray1D(code, 'data_x', 16) ??
      [-2.0, -1.0, 0.0, 0.5, 1.0, 2.0, 3.0];
    const hingeX = Math.abs(rw) > 0.02 ? -rb / rw : null;
    reluCurve = {
      w: rw,
      b: rb,
      hasBias: has.b,
      useRelu: has.relu,
      sampleX: sxArr,
      hingeX,
    };
  }

  // Lesson 11 Pyodide snapshot curve overlay (standardized X, Y_true, Y_pred with fallbacks)
  const snapArrays = snapshot?._arrays as Record<string, unknown> | undefined;
  const rawSnapX = snapArrays?.X ?? snapArrays?.xs;
  const rawSnapYTrue = snapArrays?.Y_true ?? snapArrays?.ys;
  const rawSnapYPred = snapArrays?.Y_pred ?? snapArrays?.preds;

  const snapX = Array.isArray(rawSnapX) ? (rawSnapX as unknown[]).map(Number) : null;
  const snapYTrue = Array.isArray(rawSnapYTrue) ? (rawSnapYTrue as unknown[]).map(Number) : null;
  const snapYPred = Array.isArray(rawSnapYPred) ? (rawSnapYPred as unknown[]).map(Number) : null;

  return {
    mode,
    has,
    scalars: {
      x,
      w,
      b,
      y_true,
      lr,
      b2,
      H,
      n,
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
    },
    multiList,
    twoLayer,
    matrix,
    backpropTrace,
    backprop2Trace,
    uphillSign,
    randomTrace,
    reluCurve,
    mlpSummary: {
      H,
      lr,
      n,
      X: snapX,
      Y_true: snapYTrue,
      Y_pred: snapYPred,
    },
  };
}
