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
    title: 'Derivatives & Chain Rule',
    tldr: 'A derivative measures local sensitivity: $\\frac{\\partial L}{\\partial w} = \\frac{\\partial L}{\\partial \\hat{y}} \\cdot \\frac{\\partial \\hat{y}}{\\partial w}$. Subtracting $\\eta \\frac{\\partial L}{\\partial w}$ moves strictly downhill.',
    sections: [
      {
        heading: 'Slope gives direction & step size',
        body: 'If $\\frac{\\partial L}{\\partial w} = -20$, nudging $w$ by $+0.01$ changes $L$ by roughly $-0.20$.',
        formula: '\\frac{\\partial L}{\\partial w} = \\lim_{h \\to 0} \\frac{L(w + h) - L(w)}{h}',
      },
      {
        heading: 'The 3 rules used in this course',
        body: 'Power rule on squared error plus linear slope on $x w + b$:',
        formula: '\\frac{\\partial}{\\partial w}(xw) = x, \\qquad \\frac{\\partial}{\\partial u}(u^2) = 2u, \\qquad \\frac{\\partial}{\\partial b}(xw + b) = 1',
        code: `x, w, y_true = 2.0, 0.5, 6.0
h = 1e-6
approx = (((x*(w + h)) - y_true)**2 - ((x*w) - y_true)**2) / h
exact = 2 * (x*w - y_true) * x
print(round(approx, 4), exact)  # -20.0 -20.0`,
      },
    ],
  },
  activations: {
    id: 'activations',
    badge: 'SQ 2 · Activations',
    title: 'ReLU vs Sigmoid & Softmax',
    tldr: 'ReLU avoids exponential math and has derivative $1$ for $z > 0$ and $0$ for $z \\le 0$, preventing vanishing gradients.',
    sections: [
      {
        heading: 'Sigmoid & Tanh saturate',
        body: 'Sigmoid squashes inputs to $(0, 1)$ and its slope peaks at $0.25$ before flattening to $0$ at both tails.',
        formula: '\\sigma(z) = \\frac{1}{1 + e^{-z}}, \\qquad \\sigma\'(z) = \\sigma(z)(1 - \\sigma(z))',
      },
      {
        heading: 'Softmax (multi-class logits)',
        body: 'Turns raw logits into probabilities summing to $1$. Subtracting $\\max(z)$ prevents overflow in $e^{z_i}$:',
        formula: '\\text{softmax}(z)_i = \\frac{e^{z_i - \\max(z)}}{\\sum_k e^{z_k - \\max(z)}}',
        code: `import math
z = [2.0, 1.0, 0.1]
m = max(z)
exps = [math.exp(v - m) for v in z]
probs = [round(e / sum(exps), 3) for e in exps]`,
      },
    ],
  },
  losses: {
    id: 'losses',
    badge: 'SQ 3 · Losses',
    title: 'MSE, MAE & Cross-Entropy',
    tldr: 'MSE fits smooth continuous targets like $\\sin(x)$ with gradient $2(\\hat{y} - y)$. Use Cross-Entropy for class probabilities.',
    sections: [
      {
        heading: 'MSE vs MAE',
        body: 'MSE squares residuals so outliers dominate and the minimum at $\\hat{y}=y$ stays smooth.',
        formula: '\\text{MSE} = \\frac{1}{N}\\sum_{i=1}^N (\\hat{y}_i - y_i)^2, \\qquad \\text{MAE} = \\frac{1}{N}\\sum_{i=1}^N |\\hat{y}_i - y_i|',
      },
      {
        heading: 'Cross-Entropy (classification)',
        body: 'Penalizes confident wrong predictions logarithmically:',
        formula: 'L_{\\text{CE}} = -\\log(p_{\\text{target}})',
        code: `import math
print(round(-math.log(0.95), 3))  # 0.051
print(round(-math.log(0.05), 3))  # 2.996`,
      },
    ],
  },
  matrices: {
    id: 'matrices',
    badge: 'SQ 4 · Matrices',
    title: '2D Lists, Shapes & Vectorization',
    tldr: 'A matrix is a 2D list shaped $(N, D)$. Multiplying $(N, D) \\cdot (D, H) \\to (N, H)$ runs every dot product in one sweep.',
    sections: [
      {
        heading: 'Visual 2D list layout',
        body: 'Format nested lists vertically so rows and columns line up spatially with the linear algebra:',
        code: `X = [
    [-1.0],
    [ 0.5],
    [ 1.0],
    [ 2.0],
]  # shape (4, 1)

W1 = [
    [0.8, 1.2],
]  # shape (1, 2)`,
      },
      {
        heading: 'Why libraries use @',
        body: 'C-backed libraries evaluate the exact same inner product loop without Python interpreter overhead:',
        formula: '(X W_1)_{i,j} = \\sum_{k=0}^{D-1} X_{i,k} W_{1,k,j}',
      },
    ],
  },
};
