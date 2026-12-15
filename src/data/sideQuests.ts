export type SideQuestId = 'calculus' | 'activations' | 'losses' | 'matrices';

export interface SideQuestSection {
  heading: string;
  body: string;
  formula?: string;
  code?: string;
}

export interface SideQuestData {
  id: SideQuestId;
  badge: string;
  title: string;
  tldr: string;
  sections: SideQuestSection[];
}

export const SIDE_QUESTS: Record<SideQuestId, SideQuestData> = {
  calculus: {
    id: 'calculus',
    badge: 'SQ 1 · Calculus',
    title: '60-Second Derivatives & Chain Rule',
    tldr: 'A derivative is just sensitivity: nudge w by a tiny bit, how much does loss move? Chain rule multiplies those ratios from end to start.',
    sections: [
      {
        heading: 'Why slope tells you direction + step size',
        body: 'If dL/dw = -20, nudging w up by +0.01 drops loss by roughly -20 * 0.01 = -0.20. Negative slope = push w up; positive slope = push w down. Subtracting lr * dw always moves downhill.',
        formula: 'dL/dw ≈ (loss(w + h) - loss(w)) / h   for tiny h',
      },
      {
        heading: 'The only 3 rules used here',
        body: 'Slope of w * x w.r.t. w is x. Slope of u^2 w.r.t. u is 2u. Slope of u + b w.r.t. b is 1.',
        formula: 'd/dw(w*x) = x   |   d/du(u^2) = 2u   |   d/db(w*x + b) = 1',
        code: `x, w, y_true = 2.0, 0.5, 6.0\nh = 1e-6\nnum = (((w + h)*x - y_true)**2 - (w*x - y_true)**2) / h\nexact = 2 * (w*x - y_true) * x\nprint(round(num, 4), exact)  # Both -20.0`,
      },
    ],
  },
  activations: {
    id: 'activations',
    badge: 'SQ 2 · Activations',
    title: 'Other Activations (Why We Picked ReLU)',
    tldr: 'ReLU won because it has zero exponentials, never squashes positive gradients to zero, and its slope is literally 1 or 0.',
    sections: [
      {
        heading: 'Sigmoid & Tanh',
        body: 'Sigmoid squashes numbers into (0, 1); Tanh squashes into (-1, 1). Both go super flat at the edges, making slopes near zero so deep layers learn slowly.',
        formula: 'sigmoid(z) = 1 / (1 + e^-z)',
      },
      {
        heading: 'Softmax (Multi-Class)',
        body: 'Turns raw scores into probabilities that add up to 1.0 when picking 1 class out of many. Subtract max(z) first so e^z does not overflow.',
        code: `import numpy as np\nz = np.array([2.0, 1.0, 0.1])\nexp_z = np.exp(z - np.max(z))\nprobs = exp_z / np.sum(exp_z)`,
      },
    ],
  },
  losses: {
    id: 'losses',
    badge: 'SQ 3 · Losses',
    title: 'Other Loss Functions (Why MSE)',
    tldr: 'Squared error fits continuous targets like sin(x) cleanly and its derivative is just 2 * (y_pred - y_true). Use Cross-Entropy when predicting class probabilities.',
    sections: [
      {
        heading: 'MSE vs MAE',
        body: 'MSE squares errors so big misses get punished harder and the curve stays smooth at 0. MAE uses abs(y_pred - y_true) — gentler on outliers.',
        formula: 'MSE = mean((y_pred - y_true)^2)   |   MAE = mean(|y_pred - y_true|)',
      },
      {
        heading: 'Cross-Entropy (Classification)',
        body: 'Uses -log(p_correct). Confident and right gives ~0; confident and wrong blows up.',
        code: `import math\nprint(round(-math.log(0.95), 3))  # 0.051\nprint(round(-math.log(0.05), 3))  # 2.996`,
      },
    ],
  },
  matrices: {
    id: 'matrices',
    badge: 'SQ 4 · Matrices',
    title: '2D Lists, Shapes & Why Libraries Use NumPy',
    tldr: 'A matrix is just a Python list of lists: outer length = rows (samples), inner length = columns (neurons). Production libraries use NumPy (@) only to run those exact nested loops in C/GPU hardware.',
    sections: [
      {
        heading: 'Plain Python Grid Layout',
        body: 'In Lesson 9, X has 4 rows × 1 input column, and W1 has 1 input row × 2 neuron columns. Every row[0] * W1[0][col] + b1[0][col] evaluates one sample for one neuron circle.',
        code: `X = [[-1.0], [0.5], [1.0], [2.0]]  # shape (4, 1)
W1 = [[0.8, 1.2]]                 # shape (1, 2)`,
      },
      {
        heading: 'Optional Speed Quest: NumPy @',
        body: 'Pure Python loops explain 100% of the math. Once you train millions of numbers, rewriting those loops with NumPy X @ W1 + b1 gives identical numbers 100×–1000× faster via compiled C vectorization.',
        formula: '(N, D) · (D, H) -> (N, H)  (same math, faster loop)',
      },
    ],
  },
};
