export interface StepTask {
  id: string;
  label: string;
  roleClass: string;
  check: (code: string) => boolean;
}

export interface StepConfig {
  id: string;
  num: number;
  filename: string;
  title: string;
  shortLabel: string;
  placeholder: string;
  cheatCode: string;
  tasks: StepTask[];
  note: string;
}

const stripComments = (code: string) => code.replace(/#.*$/gm, '');

export const STEPS: StepConfig[] = [
  {
    id: 'step-1',
    num: 1,
    filename: 'step_1_neuron.py',
    title: 'Step 1: 1 Neuron',
    shortLabel: '1 Neuron',
    placeholder: '# Start empty! Type: x = 2.0  (or hit Cheat)',
    cheatCode: `x = 2.0
w = 3.0
b = 1.0

output = x * w + b
print(output)`,
    tasks: [
      { id: 'x', label: 'x', roleClass: 'tok-input', check: (c) => /\bx\s*=/.test(stripComments(c)) },
      { id: 'w', label: 'w', roleClass: 'tok-weight', check: (c) => /\bw\s*=/.test(stripComments(c)) },
      { id: 'b', label: 'b', roleClass: 'tok-bias', check: (c) => /\bb\s*=/.test(stripComments(c)) },
      { id: 'out', label: 'output', roleClass: 'tok-output', check: (c) => /\b(output|y_pred)\s*=/.test(stripComments(c)) },
    ],
    note: 'A single neuron is just input x times weight w plus bias b. Tweak w to scale the input, tweak b to shift the whole answer up or down — zero magic.',
  },
  {
    id: 'step-2',
    num: 2,
    filename: 'step_2_layers.py',
    title: 'Step 2: More Neurons & Layers',
    shortLabel: 'Layers',
    placeholder: '# Type x = 2.0, then add w1, b1, w2, b2 and combine into output',
    cheatCode: `x = 2.0

# Hidden layer: 2 neurons
w1, b1 = 0.8, 0.1
w2, b2 = 1.2, -1.0

a1 = x * w1 + b1
a2 = x * w2 + b2

# Output layer: combines both neurons
v1, v2, b_out = 0.7, -1.5, 0.0
output = a1 * v1 + a2 * v2 + b_out

print(f"a1={a1:.2f}, a2={a2:.2f}, output={output:.2f}")`,
    tasks: [
      { id: 'x', label: 'x', roleClass: 'tok-input', check: (c) => /\bx\s*=/.test(stripComments(c)) },
      { id: 'h1', label: 'w1, b1 -> a1', roleClass: 'tok-weight', check: (c) => /\bw1\b/.test(stripComments(c)) && /\ba1\b/.test(stripComments(c)) },
      { id: 'h2', label: 'w2, b2 -> a2', roleClass: 'tok-bias', check: (c) => /\bw2\b/.test(stripComments(c)) && /\ba2\b/.test(stripComments(c)) },
      { id: 'out', label: 'v1, v2 -> output', roleClass: 'tok-output', check: (c) => /\bv1\b/.test(stripComments(c)) && /\b(output|y_pred)\b/.test(stripComments(c)) },
    ],
    note: 'More neurons = run the same x through different weights in parallel. More layers = feed those outputs into the next neuron. Writing w1, w2, b1, b2 by hand gets ugly fast — that is why we switch to matrices next.',
  },
  {
    id: 'step-3',
    num: 3,
    filename: 'step_3_matrices.py',
    title: 'Step 3: Why Matrices? (NumPy)',
    shortLabel: 'Matrices',
    placeholder: '# import numpy as np  -> define X, W1, b1 and z1 = X @ W1 + b1',
    cheatCode: `import numpy as np

X = np.array([[-1.0], [0.5], [1.0], [2.0]])
W1 = np.array([[0.8, 1.2]])
b1 = np.array([[0.1, -1.0]])

z1 = X @ W1 + b1
print(z1)`,
    tasks: [
      { id: 'X', label: 'X', roleClass: 'tok-input', check: (c) => /\bX\s*=/.test(stripComments(c)) },
      { id: 'W1', label: 'W1', roleClass: 'tok-weight', check: (c) => /\bW1\s*=/.test(stripComments(c)) },
      { id: 'b1', label: 'b1', roleClass: 'tok-bias', check: (c) => /\bb1\s*=/.test(stripComments(c)) },
      { id: 'z1', label: 'z1 = X @ W1 + b1', roleClass: 'tok-output', check: (c) => /\bz1\s*=/.test(stripComments(c)) },
    ],
    note: 'Same exact math as Step 2, just packed into grids so 2 neurons or 2,000 neurons run in one line. Each column of W1 and b1 is literally one neuron circle.',
  },
  {
    id: 'step-4',
    num: 4,
    filename: 'step_4_relu_bias.py',
    title: 'Step 4: ReLU & Why Bias Matters',
    shortLabel: 'ReLU + Bias',
    placeholder: '# Try w = 2.0, b = -1.0 and y_pred = z if z > 0 else 0.0',
    cheatCode: `data_x = [-2.0, -1.0, 0.0, 0.5, 1.0, 2.0, 3.0]
w = 2.0
b = -1.0

for x in data_x:
    z = w * x + b
    y_pred = z if z > 0 else 0.0
    print(f"x={x:+.1f} -> z={z:+.1f} -> ReLU={y_pred:.1f}")`,
    tasks: [
      { id: 'w', label: 'w', roleClass: 'tok-weight', check: (c) => /\bw\s*=/.test(stripComments(c)) },
      { id: 'b', label: 'b', roleClass: 'tok-bias', check: (c) => /\bb\s*=/.test(stripComments(c)) },
      { id: 'z', label: 'z = w * x + b', roleClass: 'tok-output', check: (c) => /\bz\s*=/.test(stripComments(c)) },
      { id: 'relu', label: 'ReLU clamp', roleClass: 'tok-output', check: (c) => /(if\s+z\s*>|max\s*\(\s*0|relu|np\.maximum)/.test(stripComments(c)) },
    ],
    note: 'Ignore the 20 other activation functions for now — ReLU just turns negatives into 0 so straight lines can bend. And why bias b? Without b, the bend is stuck at x = 0 forever; b lets you slide the bend anywhere.',
  },
  {
    id: 'step-5',
    num: 5,
    filename: 'step_5_random_nudge.py',
    title: 'Step 5: Random Nudging (Keep If Better)',
    shortLabel: 'Random Nudge',
    placeholder: '# Define x = 2.0, y_true = 6.0, w = 0.5, loss = (w * x - y_true) ** 2',
    cheatCode: `import random

random.seed(42)

x = 2.0
y_true = 6.0
w = 0.5

loss = (w * x - y_true) ** 2
accepted = 0

for step in range(1, 101):
    w_try = w + random.uniform(-0.2, 0.2)
    loss_try = (w_try * x - y_true) ** 2

    if loss_try < loss:
        w = w_try
        loss = loss_try
        accepted += 1

print(f"w={w:.4f}, loss={loss:.6f}, kept={accepted}, wasted={100 - accepted}")`,
    tasks: [
      { id: 'x', label: 'x & y_true', roleClass: 'tok-input', check: (c) => /\bx\s*=/.test(stripComments(c)) && /\by_true\s*=/.test(stripComments(c)) },
      { id: 'w', label: 'w', roleClass: 'tok-weight', check: (c) => /\bw\s*=/.test(stripComments(c)) },
      { id: 'loss', label: 'loss', roleClass: 'tok-loss', check: (c) => /\bloss\s*=/.test(stripComments(c)) },
      { id: 'rnd', label: 'keep if better', roleClass: 'tok-output', check: (c) => /loss_try\s*</.test(stripComments(c)) },
    ],
    note: 'Blindly jiggling w and keeping whatever lowers loss actually works for 1 weight — while wasting half your tries. With 1,000 weights, guessing all the right directions at once basically never happens.',
  },
  {
    id: 'step-6',
    num: 6,
    filename: 'step_6_backprop.py',
    title: 'Step 6: Backprop & Gradient Descent',
    shortLabel: 'Backprop',
    placeholder: '# Math focus: compute y_pred, loss, dw = dloss_dy * x, w = w - lr * dw',
    cheatCode: `x = 2.0
w = 0.5
y_true = 6.0
lr = 0.05

for step in range(1, 21):
    y_pred = w * x
    loss = (y_pred - y_true) ** 2

    dloss_dy = 2 * (y_pred - y_true)
    dw = dloss_dy * x
    w = w - lr * dw

    if step in (1, 2, 3, 5, 10, 20):
        print(f"step {step:2d} | w={w:.4f} | dw={dw:+.2f} | loss={loss:.4f}")`,
    tasks: [
      { id: 'yp', label: 'y_pred', roleClass: 'tok-output', check: (c) => /\by_pred\s*=/.test(stripComments(c)) },
      { id: 'loss', label: 'loss', roleClass: 'tok-loss', check: (c) => /\bloss\s*=/.test(stripComments(c)) },
      { id: 'dw', label: 'dw (slope)', roleClass: 'tok-loss', check: (c) => /\bdw\s*=/.test(stripComments(c)) },
      { id: 'gd', label: 'w = w - lr * dw', roleClass: 'tok-lr', check: (c) => /\bw\s*(?:-=|=\s*w\s*[+-])/.test(stripComments(c)) },
    ],
    note: 'Instead of guessing, the derivative dw gives you the exact downhill direction AND how steep the slope is. Multiply local slopes backward (chain rule), then step opposite the slope: w = w - lr * dw.',
  },
  {
    id: 'step-7',
    num: 7,
    filename: 'step_7_mlp_sin.py',
    title: 'Step 7: Working MLP Fitting sin(x)',
    shortLabel: 'Working MLP',
    placeholder: '# Put it all together: 1 -> H -> 1 ReLU MLP training on sin(x) (hit Cheat to load)',
    cheatCode: `import numpy as np


def relu(z):
    return np.maximum(0.0, z)


def forward(X, W1, b1, W2, b2):
    z1 = X @ W1 + b1
    a1 = relu(z1)
    y_pred = a1 @ W2 + b2
    return z1, a1, y_pred


rng = np.random.default_rng(7)
X = np.linspace(-np.pi, np.pi, 60).reshape(-1, 1)
y_true = np.sin(X)

H = 32
W1 = rng.normal(0.0, 0.6, size=(1, H))
b1 = rng.uniform(-1.5, 1.5, size=(1, H))
W2 = rng.normal(0.0, 0.25, size=(H, 1))
b2 = np.zeros((1, 1))

lr = 0.01
n = len(X)

for epoch in range(1, 3001):
    z1, a1, y_pred = forward(X, W1, b1, W2, b2)
    loss = float(np.mean((y_pred - y_true) ** 2))

    dloss_dy = 2.0 * (y_pred - y_true) / n
    dW2 = a1.T @ dloss_dy
    db2 = np.sum(dloss_dy, axis=0, keepdims=True)

    da1 = dloss_dy @ W2.T
    dz1 = da1 * (z1 > 0.0)
    dW1 = X.T @ dz1
    db1 = np.sum(dz1, axis=0, keepdims=True)

    W1 -= lr * dW1
    b1 -= lr * db1
    W2 -= lr * dW2
    b2 -= lr * db2

    if epoch in (1, 500, 1500, 3000):
        print(f"epoch {epoch:4d} | loss={loss:.6f}")

_, _, pred = forward(X, W1, b1, W2, b2)
for idx in (0, 15, 30, 45, 59):
    print(f"x={X[idx, 0]:+.2f} | sin={y_true[idx, 0]:+.3f} | pred={pred[idx, 0]:+.3f}")`,
    tasks: [
      { id: 'relu', label: 'relu & forward', roleClass: 'tok-output', check: (c) => /\bdef\s+relu\b/.test(stripComments(c)) && /\bdef\s+forward\b/.test(stripComments(c)) },
      { id: 'W', label: 'W1, b1, W2, b2', roleClass: 'tok-weight', check: (c) => /\bW1\b/.test(stripComments(c)) && /\bW2\b/.test(stripComments(c)) },
      { id: 'bp', label: 'dW2, dz1, dW1', roleClass: 'tok-loss', check: (c) => /\bdW2\b/.test(stripComments(c)) && /\bdW1\b/.test(stripComments(c)) },
      { id: 'upd', label: 'update weights', roleClass: 'tok-lr', check: (c) => /\bW1\s*-=/.test(stripComments(c)) && /\bW2\s*-=/.test(stripComments(c)) },
    ],
    note: 'That is the entire working MLP in ~45 lines of NumPy — zero classes, zero ML frameworks. 32 tilted and shifted ReLU hinges add together to fold a straight line smoothly into sin(x).',
  },
];
