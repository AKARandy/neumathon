"""Step 6: Why matrices? Pack every weight into NumPy arrays.

Exact same math as Step 5 — just packed into shapes so 2 neurons or
2,000 neurons take the exact same 1 line: `X @ W1 + b1`.
We introduce one tiny helper function `relu(z)`, still zero classes.
"""

import numpy as np


def relu(z):
    return np.maximum(0.0, z)


# 4 data points (N=4), each has 1 input feature -> shape (4, 1)
X = np.array([[-1.0], [0.5], [1.0], [2.0]])

# Hidden layer: 1 input -> 2 neurons -> W1 shape (1, 2), b1 shape (1, 2)
W1 = np.array([[0.8, 1.2]])
b1 = np.array([[0.1, -1.0]])

# Output layer: 2 hidden -> 1 output -> W2 shape (2, 1), b2 shape (1, 1)
W2 = np.array([[0.7], [-1.5]])
b2 = np.array([[0.0]])

# 1. Pure Python scalar loop (from Step 5)
scalar_preds = []
for row in X:
    x = float(row[0])
    a1 = max(0.0, 0.8 * x + 0.1)
    a2 = max(0.0, 1.2 * x - 1.0)
    scalar_preds.append(0.7 * a1 + (-1.5) * a2 + 0.0)

# 2. Exact same computation in 3 lines of NumPy matrices
z1 = X @ W1 + b1      # (4, 1) @ (1, 2) -> (4, 2)
a1 = relu(z1)         # (4, 2)
y_pred = a1 @ W2 + b2 # (4, 2) @ (2, 1) -> (4, 1)

print("Pure Python loop:", [round(v, 4) for v in scalar_preds])
print("NumPy matrices:  ", [round(float(v), 4) for v in y_pred[:, 0]])
print("Exact match?     ", np.allclose(scalar_preds, y_pred[:, 0]))
