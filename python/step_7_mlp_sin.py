import numpy as np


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
    print(f"x={X[idx, 0]:+.2f} | sin={y_true[idx, 0]:+.3f} | pred={pred[idx, 0]:+.3f}")
