"""Step 7: Your working MLP from scratch — folding straight ReLU lines into sin(x).

Only `numpy` (zero ML libraries, zero classes, just 2 tiny helper functions).
Architecture: 1 input -> 32 hidden ReLU neurons -> 1 output.
"""

import numpy as np


def relu(z):
    return np.maximum(0.0, z)


def forward(X, W1, b1, W2, b2):
    z1 = X @ W1 + b1
    a1 = relu(z1)
    y_pred = a1 @ W2 + b2
    return z1, a1, y_pred


# 1. Dataset: 60 points along sin(x) from -pi to pi
rng = np.random.default_rng(7)
X = np.linspace(-np.pi, np.pi, 60).reshape(-1, 1)
y_true = np.sin(X)

# 2. Initialize weights & spread biases so ReLU bends start across [-pi, pi]
H = 32
W1 = rng.normal(0.0, 0.6, size=(1, H))
b1 = rng.uniform(-1.5, 1.5, size=(1, H))
W2 = rng.normal(0.0, 0.25, size=(H, 1))
b2 = np.zeros((1, 1))

lr = 0.01
n = len(X)

# 3. Training loop: Forward -> Loss -> Backprop -> Nudge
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

    # Gradient descent update
    W1 -= lr * dW1
    b1 -= lr * db1
    W2 -= lr * dW2
    b2 -= lr * db2

    if epoch in (1, 200, 1000, 2000, 3000):
        print(f"epoch {epoch:4d} | loss = {loss:.6f}")

# Check a few predictions against true sin(x)
_, _, final_pred = forward(X, W1, b1, W2, b2)
for idx in (0, 15, 30, 45, 59):
    print(f"  x = {X[idx, 0]:+.2f} | sin(x) = {y_true[idx, 0]:+.3f} | y_pred = {final_pred[idx, 0]:+.3f}")
