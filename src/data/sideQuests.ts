// All 4 optional Side Quests — kept cleanly separated from UI components
// so you can edit or rewrite any text in your own voice effortlessly.

import type { SideQuestId } from '../lib/stores';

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
  subtitle: string;
  readTime: string;
  tldr: string;
  sections: SideQuestSection[];
}

export const SIDE_QUESTS: Record<SideQuestId, SideQuestData> = {
  activations: {
    id: 'activations',
    badge: 'Side Quest 01',
    title: 'Other Activation Functions',
    subtitle: 'Sigmoid, Tanh, Softmax — and why we only bothered with ReLU on the Core Path.',
    readTime: '3 min',
    tldr: 'Any non-linear bend works in theory. ReLU won modern deep learning because it is stupidly fast, never squashes gradients to zero for positive numbers, and its derivative is literally 1 or 0.',
    sections: [
      {
        heading: 'ReLU — The Default Workhorse',
        body: 'Outputs z if z > 0, otherwise 0. Zero exponentials, zero division, and the slope stays a clean 1.0 no matter how big z gets.',
        formula: 'ReLU(z) = max(0, z)   |   slope = 1 if z > 0 else 0',
      },
      {
        heading: 'Sigmoid — Squashes Into (0, 1)',
        body: 'Great when you want a probability (like spam vs. not-spam) at the final output layer. Weak inside deep hidden layers because for large |z| the curve goes totally flat — its slope shrinks near 0 ("vanishing gradient"), so early layers stop learning.',
        formula: 'σ(z) = 1 / (1 + e^(-z))   |   slope = σ(z) · (1 - σ(z))',
        code: `import math\nz = 2.0\nsigmoid = 1 / (1 + math.exp(-z))  # 0.8808`,
      },
      {
        heading: 'Tanh — Centered Sigmoid (-1, 1)',
        body: 'Same S-shape as Sigmoid, just shifted to live between -1 and +1 instead of 0 and 1. Often converges slightly better than Sigmoid, still suffers from flat tails when |z| is big.',
        formula: 'tanh(z) = (e^z - e^(-z)) / (e^z + e^(-z))   |   slope = 1 - tanh(z)^2',
      },
      {
        heading: 'Softmax — Multi-Class Probabilities',
        body: 'Used on the final layer when picking 1 class out of K (e.g., cat vs. dog vs. frog). It turns raw scores into positive numbers that sum to 1.0. Trick from NNFS: subtract max(z) first so e^z never overflows!',
        code: `import numpy as np\nz = np.array([2.0, 1.0, 0.1])\nexp_z = np.exp(z - np.max(z))\nprobs = exp_z / np.sum(exp_z)  # sums to 1.0`,
      },
    ],
  },

  losses: {
    id: 'losses',
    badge: 'Side Quest 02',
    title: 'Other Loss Functions',
    subtitle: 'MAE & Cross-Entropy — why MSE was plenty for sin(x), and when you swap it.',
    readTime: '3 min',
    tldr: 'A loss function just grades how wrong your network is with one smooth number. Use MSE when predicting continuous numbers (regression like sin(x)); use Cross-Entropy when predicting class probabilities.',
    sections: [
      {
        heading: 'MSE — Mean Squared Error (Core Path)',
        body: 'Squares the gap (y_pred - y_true)^2. Squaring does two helpful things: errors are always positive, and being wildly wrong gets punished way harder than being slightly off. Bonus: its derivative is just 2 * (y_pred - y_true).',
        formula: 'L_MSE = (1/N) · Σ (y_pred - y_true)^2',
      },
      {
        heading: 'MAE — Mean Absolute Error',
        body: 'Uses |y_pred - y_true| instead of squaring. Less sensitive to wild outlier data points, because big errors grow linearly instead of quadratically. Its slope is always +1 or -1 (sharp V-corner at 0).',
        formula: 'L_MAE = (1/N) · Σ |y_pred - y_true|',
      },
      {
        heading: 'Cross-Entropy — For Classification',
        body: 'When your network outputs a probability p for the correct class (say 0.01 when it should be 1.0), -log(p) blows up hard (-log(0.01) ≈ 4.6) while -log(0.99) ≈ 0.01. Paired with Softmax, the gradient simplifies magically to (y_pred - y_true)!',
        formula: 'L_CE = -log(p_correct)',
        code: `import math\n# Confident and right -> tiny loss\nprint(-math.log(0.95))  # 0.051\n# Confident and wrong -> huge penalty\nprint(-math.log(0.05))  # 2.996`,
      },
    ],
  },

  calculus: {
    id: 'calculus',
    badge: 'Side Quest 03',
    title: '60-Second Calculus & Chain Rule',
    subtitle: 'The exact 3 derivative facts you actually need for neural networks — nothing more.',
    readTime: '2 min',
    tldr: 'A derivative is just a local exchange rate: "if I nudge input A by a tiny bit, how much does output B move?" Chain rule multiplies exchange rates across a pipeline.',
    sections: [
      {
        heading: '1. Derivative = Local Sensitivity',
        body: 'Think of dL/dw as a multiplier: if dL/dw = -20, nudging w up by +0.01 drops L by roughly -20 × 0.01 = -0.20. Negative slope means "increase w to go downhill"; positive slope means "decrease w to go downhill".',
        formula: 'dL/dw ≈ (L(w + h) - L(w)) / h   for tiny h (like 0.0001)',
      },
      {
        heading: '2. The Only 3 Rules Used on the Core Path',
        body: 'Rule A (line): derivative of w·x with respect to w is just x. Rule B (square): derivative of u^2 with respect to u is 2u. Rule C (add constant): derivative of (u + b) with respect to b is 1 (and w.r.t. u is 1).',
        formula: 'd/dw(w·x) = x   |   d/du(u^2) = 2u   |   d/db(w·x + b) = 1',
      },
      {
        heading: '3. Chain Rule = Gear Ratios',
        body: 'Suppose turning knob w by 1 turns gear y by 2 (dy/dw = 2), and turning gear y by 1 moves loss L by -10 (dL/dy = -10). Then turning knob w by 1 moves L by 2 × (-10) = -20. Backprop is literally multiplying those local ratios from the end back to the start.',
        formula: 'dL/dw = (dL/dy_pred) · (dy_pred/dw)',
        code: `# Check our exact derivative against a tiny numerical nudge\nx, w, y_true = 2.0, 0.5, 6.0\nh = 1e-6\nnum_slope = (((w + h)*x - y_true)**2 - (w*x - y_true)**2) / h\nexact_dw  = 2 * (w*x - y_true) * x\nprint(round(num_slope, 4), exact_dw)  # Both -20.0!`,
      },
    ],
  },

  matrices: {
    id: 'matrices',
    badge: 'Side Quest 04',
    title: 'Matrix Shapes & Transpose Survival Guide',
    subtitle: 'One shape rule that saves 90% of NumPy bugs — and why W2.T shows up in backprop.',
    readTime: '3 min',
    tldr: 'In A @ B, the inner numbers MUST match, and the outer numbers give the output shape: (N, D) @ (D, H) → (N, H). Backprop simply reverses the arrows, which forces a transpose (.T) so shapes match again.',
    sections: [
      {
        heading: 'The Domino Rule for @',
        body: 'Picture (N, D) @ (D, H). The two D\'s touch in the middle and cancel out, leaving (N, H). In our MLP: X is (60, 1) (60 points, 1 feature) and W1 is (1, 32) (1 input → 32 neurons). The 1s match, giving z1 with shape (60, 32).',
        formula: '(N, 1) @ (1, H) → (N, H)     then     (N, H) @ (H, 1) → (N, 1)',
      },
      {
        heading: 'Why W2.T Appears in Backprop',
        body: 'Forward went from hidden a1 (60, 32) through W2 (32, 1) to output y_pred (60, 1). Going backward, we start with dloss_dy of shape (60, 1) and need blame da1 for every hidden neuron, shape (60, 32). How do you multiply (60, 1) with W2 (32, 1) to get (60, 32)? Flip W2 sideways into W2.T (1, 32)!',
        formula: 'da1 = dloss_dy @ W2.T     →     (60, 1) @ (1, 32) = (60, 32)',
      },
      {
        heading: 'Why X.T Appears for dW1 (and a1.T for dW2)',
        body: 'dW2 must have the exact same shape as W2: (32, 1). We have a1 (60, 32) and dloss_dy (60, 1). Flip a1 to a1.T (32, 60) and multiply: (32, 60) @ (60, 1) = (32, 1). Not only do the shapes match — that dot product automatically sums the gradient across all 60 data points!',
        formula: 'dW2 = a1.T @ dloss_dy     →     (32, 60) @ (60, 1) = (32, 1)',
      },
    ],
  },
};
