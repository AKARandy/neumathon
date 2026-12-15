// Interactive Python code cells aligned with the locked variable glossary
// (x, y_true, w, b, z, a, y_pred, loss, lr, dw, db -> X, W1, b1, z1, a1, W2, b2)
// and matching companion scripts in /python/.

export interface BreakPreset {
  label: string;
  hint: string;
  code: string;
}

export interface CodeCellConfig {
  id: string;
  title: string;
  scriptRef: string;
  defaultCode: string;
  /** Optional non-blocking "Your Turn" fill-in-the-blank challenge */
  challengePrompt?: string;
  challengeCode?: string;
  checkCode?: string;
  breakPresets?: BreakPreset[];
}

export const CODE_CELLS: Record<string, CodeCellConfig> = {
  oneNeuron: {
    id: 'oneNeuron',
    title: '01 · 1 Input, 1 Neuron, 1 Output (Zero Imports)',
    scriptRef: 'python/01_one_neuron.py',
    defaultCode: `x = 2.0
y_true = 6.0   # Goal: match y = 3 * x

w = 0.5        # Random starting weight

# Forward pass: 1 input -> 1 neuron -> 1 output
y_pred = w * x

# Loss: squared error (0 means dead-on)
loss = (y_pred - y_true) ** 2

print(f"y_pred = {y_pred}")
print(f"loss   = {loss}")`,
    challengePrompt: 'Fill in the two blanks to compute y_pred and squared error loss using x, w, and y_true.',
    challengeCode: `x = 2.0
y_true = 6.0
w = 0.5

# YOUR TURN: replace ___ with the forward formula and squared error
y_pred = ___
loss = ___

print(f"y_pred = {y_pred}")
print(f"loss   = {loss}")`,
    checkCode: `assert abs(y_pred - 1.0) < 1e-6, f"Expected y_pred = 1.0 (w * x), got {y_pred}"
assert abs(loss - 25.0) < 1e-6, f"Expected loss = 25.0 ((y_pred - y_true) ** 2), got {loss}"`,
    breakPresets: [
      {
        label: 'Hit the exact answer (w = 3.0)',
        hint: 'When w matches the true rule, loss drops straight to 0.',
        code: `x = 2.0
y_true = 6.0
w = 3.0

y_pred = w * x
loss = (y_pred - y_true) ** 2

print(f"y_pred = {y_pred}")
print(f"loss   = {loss}")`,
      },
      {
        label: 'Flip weight negative (w = -2.0)',
        hint: 'Error flips sign, but squaring keeps loss positive.',
        code: `x = 2.0
y_true = 6.0
w = -2.0

y_pred = w * x
loss = (y_pred - y_true) ** 2

print(f"y_pred = {y_pred} (raw gap = {y_pred - y_true})")
print(f"loss   = {loss} (still positive!)")`,
      },
    ],
  },

  randomNudge: {
    id: 'randomNudge',
    title: '02 · Naive Learning: Random Nudging (Keep If Better)',
    scriptRef: 'python/02_random_nudge.py',
    defaultCode: `import random
random.seed(42)

x = 2.0
y_true = 6.0

w = 0.5
loss = (w * x - y_true) ** 2
accepted = 0

for step in range(1, 101):
    w_try = w + random.uniform(-0.2, 0.2)
    loss_try = (w_try * x - y_true) ** 2

    # Keep the random guess ONLY if it lowers the loss
    if loss_try < loss:
        w = w_try
        loss = loss_try
        accepted += 1

    if step in (1, 10, 50, 100):
        print(f"step {step:3d} | w = {w:.4f} | loss = {loss:.6f}")

print(f"Accepted {accepted}/100 guesses (wasted {100 - accepted}!)")`,
    breakPresets: [
      {
        label: 'Try 50 weights blindly (watch it stall!)',
        hint: 'Random guessing works for 1 weight, but in 50 dimensions almost every random jump makes loss WORSE.',
        code: `import random
random.seed(42)

# Imagine 50 weights instead of 1 (goal: all weights = 1.0)
weights = [0.0] * 50
loss = sum((wi - 1.0) ** 2 for wi in weights)
accepted = 0

for step in range(1, 501):
    trial = [wi + random.uniform(-0.1, 0.1) for wi in weights]
    loss_try = sum((wi - 1.0) ** 2 for wi in trial)
    if loss_try < loss:
        weights = trial
        loss = loss_try
        accepted += 1

print(f"After 500 random tries in 50D:")
print(f"  accepted = {accepted}/500")
print(f"  loss     = {loss:.2f} (started at 50.00 -> barely moved!)")`,
      },
    ],
  },

  backpropOne: {
    id: 'backpropOne',
    title: '03 · Backprop on 1 Neuron (Zero Randomness)',
    scriptRef: 'python/03_backprop_one_neuron.py',
    defaultCode: `x = 2.0
y_true = 6.0

w = 0.5
lr = 0.05   # Learning rate (step size)

for step in range(1, 21):
    # 1. Forward pass
    y_pred = w * x
    loss = (y_pred - y_true) ** 2

    # 2. Backward pass (Chain Rule: dL/dw = dL/dy_pred * dy_pred/dw)
    dloss_dy = 2.0 * (y_pred - y_true)
    dy_dw = x
    dw = dloss_dy * dy_dw

    # 3. Nudge opposite the slope (downhill)
    w = w - lr * dw

    if step in (1, 2, 5, 10, 20):
        print(f"step {step:2d} | w = {w:.4f} | dw = {dw:+.3f} | loss = {loss:.6f}")`,
    challengePrompt: 'Fill in the chain-rule gradient dw and the gradient descent update for w.',
    challengeCode: `x = 2.0
y_true = 6.0
w = 0.5
lr = 0.05

for step in range(1, 21):
    y_pred = w * x
    loss = (y_pred - y_true) ** 2

    dloss_dy = 2.0 * (y_pred - y_true)
    dy_dw = x

    # YOUR TURN: multiply local slopes, then step downhill
    dw = ___
    w = ___

print(f"Final w = {w:.4f} (target 3.0), loss = {loss:.6f}")`,
    checkCode: `assert abs(w - 3.0) < 0.01, f"Expected w close to 3.0, got {w:.4f}. Hint: dw = dloss_dy * dy_dw and w = w - lr * dw"
assert loss < 0.001, f"Expected loss < 0.001, got {loss:.6f}"`,
    breakPresets: [
      {
        label: 'Explode with lr = 0.35',
        hint: 'Too big a learning rate jumps across the valley and blows up!',
        code: `x = 2.0
y_true = 6.0
w = 0.5
lr = 0.35   # WAY too big!

for step in range(1, 11):
    y_pred = w * x
    loss = (y_pred - y_true) ** 2
    dw = 2.0 * (y_pred - y_true) * x
    w = w - lr * dw
    print(f"step {step:2d} | w = {w:+.3f} | loss = {loss:.2f}")`,
      },
      {
        label: 'Use + instead of - (climb uphill!)',
        hint: 'Adding lr * dw walks UPHILL instead of downhill.',
        code: `x = 2.0
y_true = 6.0
w = 0.5
lr = 0.05

for step in range(1, 8):
    y_pred = w * x
    loss = (y_pred - y_true) ** 2
    dw = 2.0 * (y_pred - y_true) * x
    w = w + lr * dw   # Oops: wrong sign!
    print(f"step {step:2d} | w = {w:+.3f} | loss = {loss:.2f}")`,
      },
    ],
  },

  reluBias: {
    id: 'reluBias',
    title: '04 · ReLU + Bias on 1 Neuron (Pure Python)',
    scriptRef: 'python/04_relu_and_bias.py',
    defaultCode: `# Target rule: y_true = max(0, 2 * x - 1) -> bends at x = 0.5!
data_x = [-1.0, 0.0, 0.5, 1.0, 2.0, 3.0]
data_y = [0.0, 0.0, 0.0, 1.0, 3.0, 5.0]

w = 0.5
b = 0.0
lr = 0.02

for epoch in range(1, 201):
    total_loss = 0.0
    dw_sum = 0.0
    db_sum = 0.0

    for x, y_true in zip(data_x, data_y):
        z = w * x + b
        y_pred = z if z > 0.0 else 0.0     # ReLU!
        total_loss += (y_pred - y_true) ** 2

        dloss_dy = 2.0 * (y_pred - y_true)
        dy_dz = 1.0 if z > 0.0 else 0.0    # ReLU slope: 1 or 0
        dz = dloss_dy * dy_dz

        dw_sum += dz * x
        db_sum += dz * 1.0                 # d(w*x + b)/db = 1

    n = len(data_x)
    w = w - lr * (dw_sum / n)
    b = b - lr * (db_sum / n)

    if epoch in (1, 25, 100, 200):
        print(f"epoch {epoch:3d} | w = {w:.3f} | b = {b:+.3f} | avg_loss = {total_loss / n:.5f}")`,
    challengePrompt: 'Fill in ReLU (y_pred) and its derivative (dy_dz) using z.',
    challengeCode: `data_x = [-1.0, 0.0, 0.5, 1.0, 2.0, 3.0]
data_y = [0.0, 0.0, 0.0, 1.0, 3.0, 5.0]
w, b, lr = 0.5, 0.0, 0.02

for epoch in range(1, 201):
    dw_sum = db_sum = total_loss = 0.0
    for x, y_true in zip(data_x, data_y):
        z = w * x + b
        # YOUR TURN: ReLU forward & ReLU slope
        y_pred = ___
        dy_dz = ___

        total_loss += (y_pred - y_true) ** 2
        dz = 2.0 * (y_pred - y_true) * dy_dz
        dw_sum += dz * x
        db_sum += dz
    w -= lr * (dw_sum / len(data_x))
    b -= lr * (db_sum / len(data_x))

print(f"Learned w = {w:.3f} (target 2.0), b = {b:+.3f} (target -1.0)")`,
    checkCode: `assert abs(w - 2.0) < 0.30, f"Expected w near 2.0, got {w:.3f}"
assert abs(b - (-1.0)) < 0.50, f"Expected b near -1.0, got {b:.3f}"
assert total_loss / len(data_x) < 0.05, f"Expected avg loss < 0.05, got {total_loss / len(data_x):.4f}"`,
    breakPresets: [
      {
        label: 'Freeze b = 0 (see why bias matters!)',
        hint: 'Without updating b, the bend stays glued to x = 0 and loss gets stuck.',
        code: `data_x = [-1.0, 0.0, 0.5, 1.0, 2.0, 3.0]
data_y = [0.0, 0.0, 0.0, 1.0, 3.0, 5.0]

w = 0.5
b = 0.0   # Frozen at zero!
lr = 0.02

for epoch in range(1, 201):
    total_loss = 0.0
    dw_sum = 0.0
    for x, y_true in zip(data_x, data_y):
        z = w * x + b
        y_pred = z if z > 0.0 else 0.0
        total_loss += (y_pred - y_true) ** 2
        dz = 2.0 * (y_pred - y_true) * (1.0 if z > 0.0 else 0.0)
        dw_sum += dz * x
    w -= lr * (dw_sum / len(data_x))

print(f"With b frozen at 0: w = {w:.3f}, avg_loss stuck at {total_loss / len(data_x):.4f}!")`,
      },
    ],
  },

  whyMatrices: {
    id: 'whyMatrices',
    title: '06 · Scalar Loops vs. 3 Lines of NumPy Matrices',
    scriptRef: 'python/06_why_matrices.py',
    defaultCode: `import numpy as np

def relu(z):
    return np.maximum(0.0, z)

# 4 inputs (N=4, 1 feature each) -> shape (4, 1)
X = np.array([[-1.0], [0.5], [1.0], [2.0]])

# Hidden layer (1 -> 2 neurons) and Output layer (2 -> 1)
W1 = np.array([[0.8, 1.2]])     # shape (1, 2)
b1 = np.array([[0.1, -1.0]])    # shape (1, 2)
W2 = np.array([[0.7], [-1.5]])  # shape (2, 1)
b2 = np.array([[0.0]])          # shape (1, 1)

# Method A: tedious scalar Python loop
loop_preds = []
for row in X:
    x = float(row[0])
    a1 = max(0.0, 0.8 * x + 0.1)
    a2 = max(0.0, 1.2 * x - 1.0)
    loop_preds.append(0.7 * a1 + (-1.5) * a2 + 0.0)

# Method B: exact same math in 3 lines of NumPy
z1 = X @ W1 + b1
a1 = relu(z1)
y_pred = a1 @ W2 + b2

print("Scalar loop:   ", [round(v, 4) for v in loop_preds])
print("NumPy matrices:", [round(float(v), 4) for v in y_pred[:, 0]])
print("Exact match?   ", np.allclose(loop_preds, y_pred[:, 0]))`,
    challengePrompt: 'Write the 3 matrix lines (z1, a1, y_pred) using @ and relu().',
    challengeCode: `import numpy as np

def relu(z):
    return np.maximum(0.0, z)

X = np.array([[-1.0], [0.5], [1.0], [2.0]])
W1 = np.array([[0.8, 1.2]])
b1 = np.array([[0.1, -1.0]])
W2 = np.array([[0.7], [-1.5]])
b2 = np.array([[0.0]])

# YOUR TURN: fill in the 3 matrix lines
z1 = ___
a1 = ___
y_pred = ___

print("y_pred shape:", y_pred.shape)
print("y_pred values:", np.round(y_pred[:, 0], 4))`,
    checkCode: `expected = np.maximum(0.0, X @ W1 + b1) @ W2 + b2
assert y_pred.shape == (4, 1), f"Expected shape (4, 1), got {y_pred.shape}"
assert np.allclose(y_pred, expected), f"Values didn't match expected {expected[:, 0]}"`,
  },

  workingMlp: {
    id: 'workingMlp',
    title: '07 · Complete Working MLP Fitting sin(x) (~45 Lines, Zero Classes)',
    scriptRef: 'python/07_working_mlp_sin.py',
    defaultCode: `import numpy as np

def relu(z):
    return np.maximum(0.0, z)

def forward(X, W1, b1, W2, b2):
    z1 = X @ W1 + b1
    a1 = relu(z1)
    y_pred = a1 @ W2 + b2
    return z1, a1, y_pred

# Dataset: 60 points along sin(x) from -pi to pi
rng = np.random.default_rng(7)
X = np.linspace(-np.pi, np.pi, 60).reshape(-1, 1)
y_true = np.sin(X)

# 1 input -> 32 hidden ReLU neurons -> 1 output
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

    # Output layer gradients
    dloss_dy = 2.0 * (y_pred - y_true) / n
    dW2 = a1.T @ dloss_dy
    db2 = np.sum(dloss_dy, axis=0, keepdims=True)

    # Hidden layer gradients (blame flows back through W2.T and ReLU)
    da1 = dloss_dy @ W2.T
    dz1 = da1 * (z1 > 0.0)
    dW1 = X.T @ dz1
    db1 = np.sum(dz1, axis=0, keepdims=True)

    # Nudge every parameter downhill
    W1 -= lr * dW1
    b1 -= lr * db1
    W2 -= lr * dW2
    b2 -= lr * db2

    if epoch in (1, 500, 1500, 3000):
        print(f"epoch {epoch:4d} | loss = {loss:.6f}")

_, _, pred = forward(X, W1, b1, W2, b2)
print("\\nSample predictions vs true sin(x):")
for idx in (0, 15, 30, 45, 59):
    print(f"  x = {X[idx, 0]:+.2f} | sin(x) = {y_true[idx, 0]:+.3f} | y_pred = {pred[idx, 0]:+.3f}")`,
    breakPresets: [
      {
        label: 'Only 3 hidden neurons (H = 3)',
        hint: 'Too few ReLU hinges = chunky polygonal approximation instead of a smooth wave.',
        code: `import numpy as np

def relu(z):
    return np.maximum(0.0, z)

def forward(X, W1, b1, W2, b2):
    z1 = X @ W1 + b1
    a1 = relu(z1)
    return z1, a1, a1 @ W2 + b2

rng = np.random.default_rng(7)
X = np.linspace(-np.pi, np.pi, 60).reshape(-1, 1)
y_true = np.sin(X)

H = 3   # Only 3 straight-bent hinges!
W1 = rng.normal(0.0, 0.6, size=(1, H))
b1 = rng.uniform(-1.5, 1.5, size=(1, H))
W2 = rng.normal(0.0, 0.25, size=(H, 1))
b2 = np.zeros((1, 1))

lr, n = 0.01, len(X)
for epoch in range(1, 3001):
    z1, a1, y_pred = forward(X, W1, b1, W2, b2)
    dloss_dy = 2.0 * (y_pred - y_true) / n
    dW2 = a1.T @ dloss_dy
    db2 = np.sum(dloss_dy, axis=0, keepdims=True)
    dz1 = (dloss_dy @ W2.T) * (z1 > 0.0)
    W1 -= lr * (X.T @ dz1)
    b1 -= lr * np.sum(dz1, axis=0, keepdims=True)
    W2 -= lr * dW2
    b2 -= lr * db2

loss = float(np.mean((y_pred - y_true) ** 2))
print(f"With only H = 3 neurons, best loss = {loss:.5f} (vs 0.0025 with H = 32!)")`,
      },
      {
        label: 'Remove ReLU (linear network)',
        hint: 'Without ReLU, 32 neurons collapse into a single straight line!',
        code: `import numpy as np

rng = np.random.default_rng(7)
X = np.linspace(-np.pi, np.pi, 60).reshape(-1, 1)
y_true = np.sin(X)

H = 32
W1 = rng.normal(0.0, 0.6, size=(1, H))
b1 = rng.uniform(-1.5, 1.5, size=(1, H))
W2 = rng.normal(0.0, 0.25, size=(H, 1))
b2 = np.zeros((1, 1))

lr, n = 0.01, len(X)
for epoch in range(1, 2001):
    z1 = X @ W1 + b1
    a1 = z1                  # NO ReLU — purely linear!
    y_pred = a1 @ W2 + b2
    dloss_dy = 2.0 * (y_pred - y_true) / n
    dW2 = a1.T @ dloss_dy
    db2 = np.sum(dloss_dy, axis=0, keepdims=True)
    dz1 = dloss_dy @ W2.T    # No ReLU mask
    W1 -= lr * (X.T @ dz1)
    b1 -= lr * np.sum(dz1, axis=0, keepdims=True)
    W2 -= lr * dW2
    b2 -= lr * db2

loss = float(np.mean((y_pred - y_true) ** 2))
print(f"Without ReLU, 32 neurons are stuck at a straight line! loss = {loss:.4f}")`,
      },
    ],
  },
};
