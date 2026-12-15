export type SideQuestId = 'calculus' | 'activations' | 'losses' | 'matrices';

export interface LessonTask {
  id: string;
  label: string;
  roleClass: string;
  check: (code: string) => boolean;
}

export interface LessonSection {
  heading?: string;
  body: string;
  math?: string;
  code?: string;
}

export interface LessonConfig {
  id: string;
  num: number;
  filename: string;
  title: string;
  shortLabel: string;
  estMins: number;
  objective: string;
  math: string;
  sections: LessonSection[];
  placeholder: string;
  starterCode: string;
  cheatCode: string;
  extendsPrev?: boolean;
  carryComment?: string;
  tasks: LessonTask[];
  sideQuest?: {
    id: SideQuestId;
    label: string;
  };
}

const stripComments = (code: string) => code.replace(/#.*$/gm, '');

export const LESSONS: LessonConfig[] = [
  {
    id: 'lesson-1',
    num: 1,
    filename: 'lesson_01_neuron.py',
    title: 'Lesson 1: One Input, One Weight',
    shortLabel: '1 Neuron',
    estMins: 2,
    objective: 'Multiply input $x$ by weight $w$ to produce prediction $\\hat{y}$.',
    math: '\\hat{y} = x \\cdot w',
    sections: [
      {
        heading: 'Core operation',
        body: 'A single-input neuron scales $x$ by a weight $w$. Edit the numbers on the right and watch the nodes update live.',
        code: 'y_pred = x * w',
      },
    ],
    placeholder: 'x = 2.0\nw = 3.0\ny_pred = x * w\nprint(y_pred)',
    starterCode: `x = 2.0
w = 3.0

# TODO: multiply x * w into y_pred and print it
`,
    cheatCode: `x = 2.0
w = 3.0

y_pred = x * w
print(y_pred)`,
    tasks: [
      {
        id: 'x',
        label: 'Set input `x`',
        roleClass: 'tok-input',
        check: (c) => /\bx\s*=/.test(stripComments(c)),
      },
      {
        id: 'w',
        label: 'Set weight `w`',
        roleClass: 'tok-weight',
        check: (c) => /\bw\s*=/.test(stripComments(c)),
      },
      {
        id: 'y_pred',
        label: 'Compute `y_pred = x * w`',
        roleClass: 'tok-output',
        check: (c) => /\by_pred\s*=/.test(stripComments(c)),
      },
      {
        id: 'print',
        label: 'Print `y_pred` and hit Run',
        roleClass: 'tok-output',
        check: (c) => /\bprint\s*\(/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-2',
    num: 2,
    filename: 'lesson_02_loss.py',
    title: 'Lesson 2: Measuring Error (Loss)',
    shortLabel: 'Loss',
    estMins: 2,
    objective: 'Score how far prediction $\\hat{y}$ is from target $y$ with squared error $L$.',
    math: 'L = (\\hat{y} - y)^2',
    extendsPrev: true,
    carryComment: 'add target y_true and squared error loss',
    sections: [
      {
        heading: 'Why square the difference?',
        body: 'Squaring $(\\hat{y} - y)^2$ keeps $L \\ge 0$, punishes large errors harder, and stays smooth everywhere when we take derivatives.',
        code: 'loss = (y_pred - y_true) ** 2',
      },
    ],
    placeholder: 'x = 2.0\nw = 0.5\ny_true = 6.0\ny_pred = x * w\nloss = (y_pred - y_true) ** 2',
    starterCode: `x = 2.0
w = 0.5
y_true = 6.0

y_pred = x * w
# TODO: compute loss = (y_pred - y_true) ** 2
`,
    cheatCode: `x = 2.0
w = 0.5
y_true = 6.0

y_pred = x * w
loss = (y_pred - y_true) ** 2

print(f"y_pred={y_pred}, y_true={y_true}, loss={loss}")`,
    tasks: [
      {
        id: 'y_true',
        label: 'Set target `y_true = 6.0`',
        roleClass: 'tok-target',
        check: (c) => /\by_true\s*=/.test(stripComments(c)),
      },
      {
        id: 'y_pred',
        label: 'Compute `y_pred = x * w`',
        roleClass: 'tok-output',
        check: (c) => /\by_pred\s*=/.test(stripComments(c)),
      },
      {
        id: 'loss',
        label: 'Compute `loss = (y_pred - y_true) ** 2`',
        roleClass: 'tok-loss',
        check: (c) => /\bloss\s*=/.test(stripComments(c)),
      },
    ],
    sideQuest: { id: 'losses', label: 'Side Quest: MSE vs MAE & Cross-Entropy' },
  },
  {
    id: 'lesson-3',
    num: 3,
    filename: 'lesson_03_random_nudge.py',
    title: 'Lesson 3: Why Random Nudging Is Inefficient',
    shortLabel: 'Random Nudge',
    estMins: 2,
    objective: 'Count kept vs wasted random steps so you see why blind search does not scale.',
    math: 'w_{\\text{try}} = w + \\epsilon,\\quad \\epsilon \\sim \\mathcal{U}(-0.2, 0.2);\\quad \\text{keep iff } L(w_{\\text{try}}) < L(w)',
    extendsPrev: true,
    carryComment: 'try random nudges on w and count wasted tries',
    sections: [
      {
        heading: 'Guess-and-check hits a wall',
        body: 'Randomly perturbing $w$ gives zero sign information, so ~70–90% of guesses walk uphill or overshoot. Even worse, in $D$ weights the probability of a random vector lowering $L$ shrinks exponentially.',
        code: 'if loss_try < loss:\n    w, loss = w_try, loss_try\n    kept += 1\nelse:\n    wasted += 1',
      },
    ],
    placeholder: 'w_try = w + random.uniform(-0.2, 0.2)\nloss_try = (x * w_try - y_true) ** 2',
    starterCode: `import random

random.seed(42)

x = 2.0
y_true = 6.0
w = 0.5

loss = (x * w - y_true) ** 2
kept = 0
wasted = 0

for step in range(1, 101):
    w_try = w + random.uniform(-0.2, 0.2)
    loss_try = (x * w_try - y_true) ** 2
    # TODO: if loss_try < loss keep w & increment kept, else increment wasted
`,
    cheatCode: `import random

random.seed(42)

x = 2.0
y_true = 6.0
w = 0.5

loss = (x * w - y_true) ** 2
kept = 0
wasted = 0

for step in range(1, 101):
    w_try = w + random.uniform(-0.2, 0.2)
    loss_try = (x * w_try - y_true) ** 2

    if loss_try < loss:
        w = w_try
        loss = loss_try
        kept += 1
    else:
        wasted += 1

print(f"w={w:.4f}, loss={loss:.6f}")
print(f"kept={kept}/100, wasted={wasted}/100 ({wasted}% wasted)")`,
    tasks: [
      {
        id: 'counters',
        label: 'Track `kept` and `wasted` tries',
        roleClass: 'tok-loss',
        check: (c) => /\bkept\b/.test(stripComments(c)) && /\bwasted\b/.test(stripComments(c)),
      },
      {
        id: 'check',
        label: 'Compare `loss_try < loss` to update `w`',
        roleClass: 'tok-weight',
        check: (c) => /loss_try\s*</.test(stripComments(c)),
      },
      {
        id: 'print',
        label: 'Print the final `kept` / `wasted` count',
        roleClass: 'tok-output',
        check: (c) => /\bprint\s*\(/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-4',
    num: 4,
    filename: 'lesson_04_backprop_gd.py',
    title: 'Lesson 4: Derivatives, Backprop & Gradient Descent',
    shortLabel: 'Backprop + GD',
    estMins: 3,
    objective: 'Compute the exact slope $\\frac{\\partial L}{\\partial w}$ via chain rule and step downhill.',
    math: '\\frac{\\partial L}{\\partial \\hat{y}} = 2(\\hat{y} - y),\\quad \\frac{\\partial L}{\\partial w} = \\frac{\\partial L}{\\partial \\hat{y}} \\cdot x,\\quad w \\leftarrow w - \\eta \\frac{\\partial L}{\\partial w}',
    extendsPrev: true,
    carryComment: 'replace random nudging with exact gradient descent',
    sections: [
      {
        heading: 'Chain rule = backprop',
        body: 'Since $\\hat{y} = x w$ gives $\\frac{\\partial \\hat{y}}{\\partial w} = x$ and $L = (\\hat{y}-y)^2$ gives $\\frac{\\partial L}{\\partial \\hat{y}} = 2(\\hat{y}-y)$, multiplying backward gives the exact derivative `dw`.',
        code: 'dloss_dy = 2 * (y_pred - y_true)\ndw = dloss_dy * x\nw = w - lr * dw',
      },
    ],
    placeholder: 'dloss_dy = 2 * (y_pred - y_true)\ndw = dloss_dy * x\nw = w - lr * dw',
    starterCode: `x = 2.0
w = 0.5
y_true = 6.0
lr = 0.05

for step in range(1, 21):
    y_pred = x * w
    loss = (y_pred - y_true) ** 2

    # TODO: compute dloss_dy, dw = dloss_dy * x, and update w = w - lr * dw
`,
    cheatCode: `x = 2.0
w = 0.5
y_true = 6.0
lr = 0.05

for step in range(1, 21):
    y_pred = x * w
    loss = (y_pred - y_true) ** 2

    # Chain rule: dL/dw = dL/dy_pred * dy_pred/dw
    dloss_dy = 2 * (y_pred - y_true)
    dw = dloss_dy * x

    # Gradient descent: step opposite the slope
    w = w - lr * dw

    if step in (1, 2, 3, 5, 10, 20):
        print(f"step {step:2d} | w={w:.4f} | dw={dw:+.2f} | loss={loss:.4f}")`,
    tasks: [
      {
        id: 'dloss',
        label: 'Compute `dloss_dy = 2 * (y_pred - y_true)`',
        roleClass: 'tok-loss',
        check: (c) => /\bdloss_dy\s*=/.test(stripComments(c)),
      },
      {
        id: 'dw',
        label: 'Chain rule `dw = dloss_dy * x`',
        roleClass: 'tok-loss',
        check: (c) => /\bdw\s*=/.test(stripComments(c)),
      },
      {
        id: 'gd',
        label: 'Step downhill `w = w - lr * dw`',
        roleClass: 'tok-lr',
        check: (c) => /\bw\s*(?:-=|=\s*w\s*-)/.test(stripComments(c)),
      },
    ],
    sideQuest: { id: 'calculus', label: 'Side Quest: Derivatives & Chain Rule' },
  },
  {
    id: 'lesson-5',
    num: 5,
    filename: 'lesson_05_relu.py',
    title: 'Lesson 5: ReLU (Adding a Bend)',
    shortLabel: 'ReLU',
    estMins: 2,
    objective: 'Clamp negative outputs to $0$ using $\\text{ReLU}(z) = \\max(0, z)$ so the function bends.',
    math: 'z = x \\cdot w,\\qquad \\hat{y} = \\text{ReLU}(z) = \\max(0, z)',
    sections: [
      {
        heading: 'Why linear layers collapse',
        body: 'Composing linear functions $x \\cdot w_1 \\cdot w_2$ collapses to one line. Clamping $z < 0$ to $0$ introduces a piecewise hinge at $x = 0$.',
        code: 'z = x * w\ny_pred = z if z > 0 else 0.0',
      },
    ],
    placeholder: 'X = [-2.0, -1.0, 0.0, 1.0, 2.0]\nw = 2.0\nz = x * w\ny_pred = z if z > 0 else 0.0',
    starterCode: `X = [-2.0, -1.0, 0.0, 1.0, 2.0]
w = 2.0

for x in X:
    z = x * w
    # TODO: clamp negatives to 0.0 in y_pred and print
`,
    cheatCode: `X = [-2.0, -1.0, 0.0, 1.0, 2.0]
w = 2.0

for x in X:
    z = x * w
    y_pred = z if z > 0 else 0.0
    print(f"x={x:+.1f} -> z={z:+.1f} -> y_pred={y_pred:.1f}")`,
    tasks: [
      {
        id: 'X',
        label: 'Loop over input list `X`',
        roleClass: 'tok-input',
        check: (c) => /\bX\s*=/.test(stripComments(c)) && /\bfor\b/.test(stripComments(c)),
      },
      {
        id: 'z',
        label: 'Compute `z = x * w`',
        roleClass: 'tok-output',
        check: (c) => /\bz\s*=/.test(stripComments(c)),
      },
      {
        id: 'relu',
        label: 'Clamp ReLU into `y_pred`',
        roleClass: 'tok-output',
        check: (c) => /\by_pred\s*=/.test(stripComments(c)) && /(if\s+z\s*>|max\s*\(\s*0|\brelu\b)/.test(stripComments(c)),
      },
    ],
    sideQuest: { id: 'activations', label: 'Side Quest: Why ReLU vs Sigmoid/Softmax?' },
  },
  {
    id: 'lesson-6',
    num: 6,
    filename: 'lesson_06_bias.py',
    title: 'Lesson 6: Why Add Bias $b$?',
    shortLabel: 'Bias',
    estMins: 2,
    objective: 'Add bias $b$ to shift the ReLU activation threshold to $x = -b / w$.',
    math: 'z = x \\cdot w + b,\\qquad z = 0 \\iff x = -\\frac{b}{w}',
    extendsPrev: true,
    carryComment: 'add bias b to shift the ReLU hinge',
    sections: [
      {
        heading: 'Moving the hinge off $x = 0$',
        body: 'Without $b$, $\\text{ReLU}(xw)$ always bends at $x=0$. Adding $b$ turns the threshold into $x w + b = 0$, letting you place the corner at any $x$.',
        code: 'z = x * w + b',
      },
    ],
    placeholder: 'X = [-2.0, -1.0, 0.0, 0.5, 1.0, 2.0, 3.0]\nw = 2.0\nb = -1.0\nz = x * w + b',
    starterCode: `X = [-2.0, -1.0, 0.0, 0.5, 1.0, 2.0, 3.0]
w = 2.0
b = -1.0

for x in X:
    # TODO: shift z = x * w + b, apply ReLU into y_pred, print
`,
    cheatCode: `X = [-2.0, -1.0, 0.0, 0.5, 1.0, 2.0, 3.0]
w = 2.0
b = -1.0

for x in X:
    z = x * w + b
    y_pred = z if z > 0 else 0.0
    print(f"x={x:+.1f} -> z={z:+.1f} -> y_pred={y_pred:.1f}")`,
    tasks: [
      {
        id: 'b',
        label: 'Define bias `b`',
        roleClass: 'tok-bias',
        check: (c) => /\bb\s*=/.test(stripComments(c)),
      },
      {
        id: 'z',
        label: 'Shift `z = x * w + b`',
        roleClass: 'tok-output',
        check: (c) => /\bz\s*=.*?\+\s*b\b/.test(stripComments(c)) || /\bz\s*=/.test(stripComments(c)),
      },
      {
        id: 'relu',
        label: 'Apply ReLU into `y_pred`',
        roleClass: 'tok-output',
        check: (c) => /\by_pred\s*=/.test(stripComments(c)) && /(if\s+z\s*>|max\s*\(\s*0|\brelu\b)/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-7',
    num: 7,
    filename: 'lesson_07_more_neurons.py',
    title: 'Lesson 7: More Neurons (Layer Lists)',
    shortLabel: 'More Neurons',
    estMins: 2,
    objective: 'Compute $H$ neurons in parallel using standardized lists `w1` and `b1`.',
    math: 'z_{1,j} = x \\cdot w_{1,j} + b_{1,j},\\qquad a_{1,j} = \\max(0, z_{1,j}) \\quad (j = 0, \\dots, H-1)',
    sections: [
      {
        heading: 'One list = one layer',
        body: 'Each index $j$ across `w1` and `b1` defines neuron $j$. Append a 4th item to both lists in the editor and watch a 4th circle appear.',
        code: 'z1 = [x * w + b for w, b in zip(w1, b1)]\na1 = [round(z if z > 0 else 0.0, 2) for z in z1]',
      },
    ],
    placeholder: 'x = 2.0\nw1 = [0.8, 1.2, -0.5]\nb1 = [0.1, -1.0, 0.4]\nz1 = [x * w + b for w, b in zip(w1, b1)]',
    starterCode: `x = 2.0
w1 = [0.8, 1.2, -0.5]
b1 = [0.1, -1.0, 0.4]

# TODO: compute z1 and ReLU activations a1
`,
    cheatCode: `x = 2.0
w1 = [0.8, 1.2, -0.5]
b1 = [0.1, -1.0, 0.4]

z1 = [x * w + b for w, b in zip(w1, b1)]
a1 = [round(z if z > 0 else 0.0, 2) for z in z1]

print("a1 =", a1)`,
    tasks: [
      {
        id: 'lists',
        label: 'Define `w1` and `b1` lists',
        roleClass: 'tok-weight',
        check: (c) => /\bw1\s*=\s*\[/.test(stripComments(c)) && /\bb1\s*=\s*\[/.test(stripComments(c)),
      },
      {
        id: 'z1',
        label: 'Compute `z1` across `(w1, b1)`',
        roleClass: 'tok-output',
        check: (c) => /\bz1\s*=/.test(stripComments(c)),
      },
      {
        id: 'a1',
        label: 'Apply ReLU into `a1`',
        roleClass: 'tok-output',
        check: (c) => /\ba1\s*=/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-8',
    num: 8,
    filename: 'lesson_08_more_layers.py',
    title: 'Lesson 8: Stacking a Second Layer',
    shortLabel: 'More Layers',
    estMins: 2,
    objective: 'Feed hidden activations `a1` into Layer 2 weights `w2`, `b2` to bend lines into a tent.',
    math: '\\hat{y} = \\sum_{j=1}^{H} a_{1,j}\\, w_{2,j} + b_2',
    extendsPrev: true,
    carryComment: 'feed a1 into Layer 2 weights w2 and bias b2',
    sections: [
      {
        heading: 'Combining hinges',
        body: 'Weighted sums of shifted ReLUs can turn up, then back down — forming closed shapes (dashed pieces summing to the solid green tent).',
        code: 'y_pred = sum(a * w for a, w in zip(a1, w2)) + b2',
      },
    ],
    placeholder: 'w2 = [1.0, -2.0]\nb2 = 0.0\ny_pred = sum(a * w for a, w in zip(a1, w2)) + b2',
    starterCode: `x = 0.7

# Layer 1 (2 ReLU neurons)
w1 = [1.0, 1.0]
b1 = [0.0, -1.0]
z1 = [x * w + b for w, b in zip(w1, b1)]
a1 = [z if z > 0 else 0.0 for z in z1]

# Layer 2: combine a1 using w2, b2 -> y_pred
w2 = [1.0, -2.0]
b2 = 0.0
# TODO: compute y_pred and print it
`,
    cheatCode: `x = 0.7

# Layer 1 (2 ReLU neurons)
w1 = [1.0, 1.0]
b1 = [0.0, -1.0]
z1 = [x * w + b for w, b in zip(w1, b1)]
a1 = [z if z > 0 else 0.0 for z in z1]

# Layer 2 (combine hidden neurons -> 1 output)
w2 = [1.0, -2.0]
b2 = 0.0
y_pred = sum(a * w for a, w in zip(a1, w2)) + b2

print(f"a1={a1}, y_pred={y_pred:.2f}")`,
    tasks: [
      {
        id: 'l1',
        label: 'Keep Layer 1 (`w1`, `b1` -> `a1`)',
        roleClass: 'tok-weight',
        check: (c) => /\bw1\s*=/.test(stripComments(c)) && /\ba1\s*=/.test(stripComments(c)),
      },
      {
        id: 'l2',
        label: 'Define Layer 2 `w2` and `b2`',
        roleClass: 'tok-weight',
        check: (c) => /\bw2\s*=/.test(stripComments(c)) && /\bb2\s*=/.test(stripComments(c)),
      },
      {
        id: 'out',
        label: 'Compute `y_pred` from `a1`, `w2`, `b2`',
        roleClass: 'tok-output',
        check: (c) => /\by_pred\s*=/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-9',
    num: 9,
    filename: 'lesson_09_matrices.py',
    title: 'Lesson 9: Matrices as 2D Python Lists',
    shortLabel: 'Matrices',
    estMins: 2,
    objective: 'Format batches $X$ and weights $W_1$ as 2D grids so rows $\\times$ columns compute all samples at once.',
    math: 'Z_1 = X W_1 + b_1,\\qquad (Z_1)_{i,j} = \\sum_{k=0}^{D-1} X_{i,k}\\, W_{1,k,j} + b_{1,j}',
    sections: [
      {
        heading: 'Rows = samples, Columns = features / neurons',
        body: 'Formatting nested lists across lines makes the $(4 \\times 1) \\cdot (1 \\times 2) \\to (4 \\times 2)$ shape obvious before writing the dot-product loop into `Z1`.',
        code: 'dot = sum(row[k] * W1[k][j] for k in range(len(W1)))\nout.append(round(dot + b1[j], 2))',
      },
    ],
    placeholder: 'X = [\n    [-1.0],\n    [ 0.5],\n]\nW1 = [\n    [0.8, 1.2],\n]',
    starterCode: `# 4 samples x 1 feature
X = [
    [-1.0],
    [ 0.5],
    [ 1.0],
    [ 2.0],
]

# 1 feature x 2 neurons
W1 = [
    [0.8, 1.2],
]
b1 = [0.1, -1.0]

Z1 = []
# TODO: loop over rows of X and columns of W1, compute dot + b1[j] into Z1
`,
    cheatCode: `# 4 samples x 1 feature
X = [
    [-1.0],
    [ 0.5],
    [ 1.0],
    [ 2.0],
]

# 1 feature x 2 neurons
W1 = [
    [0.8, 1.2],
]
b1 = [0.1, -1.0]

Z1 = []
for row in X:
    out = []
    for j in range(len(W1[0])):
        dot = sum(row[k] * W1[k][j] for k in range(len(W1)))
        out.append(round(dot + b1[j], 2))
    Z1.append(out)

for row in Z1:
    print(row)`,
    tasks: [
      {
        id: 'X',
        label: 'Define 2D batch matrix `X`',
        roleClass: 'tok-input',
        check: (c) => /\bX\s*=\s*\[/.test(stripComments(c)),
      },
      {
        id: 'W1',
        label: 'Define 2D weight matrix `W1` and `b1`',
        roleClass: 'tok-weight',
        check: (c) => /\bW1\s*=\s*\[/.test(stripComments(c)) && /\bb1\s*=\s*\[/.test(stripComments(c)),
      },
      {
        id: 'Z1',
        label: 'Populate output matrix `Z1`',
        roleClass: 'tok-output',
        check: (c) => /\bZ1\s*=/.test(stripComments(c)) && /Z1\.append/.test(stripComments(c)),
      },
    ],
    sideQuest: { id: 'matrices', label: 'Side Quest: Matrix Shapes & NumPy Note' },
  },
  {
    id: 'lesson-10',
    num: 10,
    filename: 'lesson_10_backprop_2layer.py',
    title: 'Lesson 10: Backprop Across 2 Layers',
    shortLabel: '2L Backprop',
    estMins: 3,
    objective: 'Push $\\frac{\\partial L}{\\partial \\hat{y}}$ backward through `w2`, the ReLU gate, and `w1`.',
    math: '\\frac{\\partial L}{\\partial w_{2,j}} = \\frac{\\partial L}{\\partial \\hat{y}}\\,a_{1,j},\\quad \\frac{\\partial L}{\\partial z_{1,j}} = \\frac{\\partial L}{\\partial \\hat{y}}\\,w_{2,j}\\cdot\\mathbf{1}[z_{1,j}>0],\\quad \\frac{\\partial L}{\\partial w_{1,j}} = \\frac{\\partial L}{\\partial z_{1,j}}\\,x',
    extendsPrev: true,
    carryComment: 'backprop gradients across both w2 and w1',
    sections: [
      {
        heading: 'Reverse the forward graph',
        body: 'Dead ReLU neurons ($z_{1,j} \\le 0$) multiply their local slope by $0$, blocking gradient flow to `w1[j]` and `b1[j]`.',
        code: 'da1 = [dloss_dy * w2[j] for j in range(2)]\ndz1 = [da1[j] * (1.0 if z1[j] > 0 else 0.0) for j in range(2)]',
      },
    ],
    placeholder: 'dloss_dy = 2 * (y_pred - y_true)\ndw2 = [dloss_dy * a1[j] for j in range(2)]',
    starterCode: `x = 1.5
y_true = 2.0
lr = 0.05

w1 = [0.8, 1.2]
b1 = [0.1, -0.4]
w2 = [0.7, -1.0]
b2 = 0.0

for step in range(1, 21):
    z1 = [x * w1[j] + b1[j] for j in range(2)]
    a1 = [z if z > 0 else 0.0 for z in z1]
    y_pred = sum(a1[j] * w2[j] for j in range(2)) + b2
    loss = (y_pred - y_true) ** 2

    # TODO: backward pass (dloss_dy, dw2, db2, da1, dz1, dw1, db1) + updates
`,
    cheatCode: `x = 1.5
y_true = 2.0
lr = 0.05

# 1 -> 2 -> 1 network
w1 = [0.8, 1.2]
b1 = [0.1, -0.4]
w2 = [0.7, -1.0]
b2 = 0.0

for step in range(1, 21):
    # Forward pass
    z1 = [x * w1[j] + b1[j] for j in range(2)]
    a1 = [z if z > 0 else 0.0 for z in z1]
    y_pred = sum(a1[j] * w2[j] for j in range(2)) + b2
    loss = (y_pred - y_true) ** 2

    # Backward pass: output -> hidden
    dloss_dy = 2 * (y_pred - y_true)
    dw2 = [dloss_dy * a1[j] for j in range(2)]
    db2 = dloss_dy

    da1 = [dloss_dy * w2[j] for j in range(2)]
    dz1 = [da1[j] * (1.0 if z1[j] > 0 else 0.0) for j in range(2)]
    dw1 = [dz1[j] * x for j in range(2)]
    db1 = [dz1[j] for j in range(2)]

    # Gradient descent update
    for j in range(2):
        w2[j] -= lr * dw2[j]
        w1[j] -= lr * dw1[j]
        b1[j] -= lr * db1[j]
    b2 -= lr * db2

    if step in (1, 5, 10, 20):
        print(f"step {step:2d} | y_pred={y_pred:.4f} | loss={loss:.6f}")`,
    tasks: [
      {
        id: 'dw2',
        label: 'Compute output gradients `dloss_dy`, `dw2`, `db2`',
        roleClass: 'tok-loss',
        check: (c) => /\bdloss_dy\s*=/.test(stripComments(c)) && /\bdw2\s*=/.test(stripComments(c)),
      },
      {
        id: 'dz1',
        label: 'Gate hidden gradient via `da1` -> `dz1`',
        roleClass: 'tok-loss',
        check: (c) => /\bda1\s*=/.test(stripComments(c)) && /\bdz1\s*=/.test(stripComments(c)),
      },
      {
        id: 'dw1',
        label: 'Compute `dw1`, `db1` and update parameters',
        roleClass: 'tok-lr',
        check: (c) => /\bdw1\s*=/.test(stripComments(c)) && /w1\[.*\]\s*-=/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-11',
    num: 11,
    filename: 'lesson_11_working_mlp.py',
    title: 'Lesson 11: Working MLP Fitting sin(x)',
    shortLabel: 'Working MLP',
    estMins: 3,
    objective: 'Train a $1 \\to H \\to 1$ pure-Python ReLU MLP on $N=32$ samples of $\\sin(x)$ by averaging gradients over the batch.',
    math: '\\hat{y}_i = \\sum_{j=1}^{H} \\max(0, x_i w_{1,j} + b_{1,j})\\, w_{2,j} + b_2,\\qquad L = \\frac{1}{N}\\sum_{i=1}^{N} (\\hat{y}_i - \\sin x_i)^2',
    sections: [
      {
        heading: 'Everything combined in pure Python',
        body: 'Each epoch sums the exact chain-rule gradients from Lesson 10 across all `X`, `Y_true` pairs, takes one gradient descent step, and stores `Y_pred`. Hit `Run` to plot your Python `Y_pred` over $\\sin(x)$.',
        code: 'Y_pred = [forward(x, w1, b1, w2, b2)[2] for x in X]',
      },
    ],
    placeholder: '# Complete the backward accumulation or hit Cheat + Run',
    starterCode: `import math
import random

random.seed(7)


def relu(z):
    return z if z > 0.0 else 0.0


def forward(x, w1, b1, w2, b2):
    z1 = [x * w1[j] + b1[j] for j in range(len(w1))]
    a1 = [relu(z) for z in z1]
    y_pred = sum(a1[j] * w2[j] for j in range(len(w2))) + b2
    return z1, a1, y_pred


n = 32
X = [-math.pi + (i / (n - 1)) * 2 * math.pi for i in range(n)]
Y_true = [math.sin(x) for x in X]

H = 20
w1 = [random.gauss(0.0, 0.6) for _ in range(H)]
b1 = [random.uniform(-1.5, 1.5) for _ in range(H)]
w2 = [random.gauss(0.0, 0.25) for _ in range(H)]
b2 = 0.0

lr = 0.018

# TODO: write training loop + compute Y_pred (or hit Cheat)
Y_pred = [forward(x, w1, b1, w2, b2)[2] for x in X]
print(f"initial loss={sum((yp - yt) ** 2 for yp, yt in zip(Y_pred, Y_true)) / n:.4f}")
`,
    cheatCode: `import math
import random

random.seed(7)


def relu(z):
    return z if z > 0.0 else 0.0


def forward(x, w1, b1, w2, b2):
    z1 = [x * w1[j] + b1[j] for j in range(len(w1))]
    a1 = [relu(z) for z in z1]
    y_pred = sum(a1[j] * w2[j] for j in range(len(w2))) + b2
    return z1, a1, y_pred


n = 32
X = [-math.pi + (i / (n - 1)) * 2 * math.pi for i in range(n)]
Y_true = [math.sin(x) for x in X]

H = 20
w1 = [random.gauss(0.0, 0.6) for _ in range(H)]
b1 = [random.uniform(-1.5, 1.5) for _ in range(H)]
w2 = [random.gauss(0.0, 0.25) for _ in range(H)]
b2 = 0.0

lr = 0.018

for epoch in range(1, 1201):
    dw1 = [0.0] * H
    db1 = [0.0] * H
    dw2 = [0.0] * H
    db2 = 0.0
    loss = 0.0

    for x, y_true in zip(X, Y_true):
        z1, a1, y_pred = forward(x, w1, b1, w2, b2)
        loss += (y_pred - y_true) ** 2 / n

        dloss_dy = 2.0 * (y_pred - y_true) / n
        db2 += dloss_dy
        for j in range(H):
            dw2[j] += dloss_dy * a1[j]
            if z1[j] > 0.0:
                dz1 = dloss_dy * w2[j]
                dw1[j] += dz1 * x
                db1[j] += dz1

    for j in range(H):
        w1[j] -= lr * dw1[j]
        b1[j] -= lr * db1[j]
        w2[j] -= lr * dw2[j]
    b2 -= lr * db2

    if epoch in (1, 300, 700, 1200):
        print(f"epoch {epoch:4d} | loss={loss:.6f}")

Y_pred = [forward(x, w1, b1, w2, b2)[2] for x in X]
for idx in (0, 8, 16, 24, 31):
    print(f"x={X[idx]:+.2f} | y_true={Y_true[idx]:+.3f} | y_pred={Y_pred[idx]:+.3f}")`,
    tasks: [
      {
        id: 'funcs',
        label: 'Define `relu` and `forward`',
        roleClass: 'tok-output',
        check: (c) => /\bdef\s+relu\b/.test(stripComments(c)) && /\bdef\s+forward\b/.test(stripComments(c)),
      },
      {
        id: 'data',
        label: 'Generate `X` and `Y_true` (`sin(x)`)',
        roleClass: 'tok-input',
        check: (c) => /\bX\s*=/.test(stripComments(c)) && /\bY_true\s*=/.test(stripComments(c)),
      },
      {
        id: 'grads',
        label: 'Accumulate `dw1`, `dw2` in epoch loop',
        roleClass: 'tok-loss',
        check: (c) => /\bdw1\s*=/.test(stripComments(c)) && /\bdw2\s*=/.test(stripComments(c)),
      },
      {
        id: 'preds',
        label: 'Store final predictions in `Y_pred` and run',
        roleClass: 'tok-output',
        check: (c) => /\bY_pred\s*=/.test(stripComments(c)),
      },
    ],
  },
];
