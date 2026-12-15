"""Step 4: Add ReLU, then add Bias (and see why bias exists).

No imports, no functions, no classes.
- ReLU bends a line at 0: max(0, z). Its slope is 1 if z > 0 else 0.
- Without bias `b`, y = ReLU(w * x) is glued to the origin (0, 0).
- Adding `+ b` lets the neuron slide its line and bend point anywhere.
"""

# Target pattern: y_true = max(0, 2 * x - 1)
# Notice the bend happens at x = 0.5, NOT at x = 0!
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
        # Forward: linear + bias, then ReLU
        z = w * x + b
        y_pred = z if z > 0.0 else 0.0  # ReLU

        loss = (y_pred - y_true) ** 2
        total_loss += loss

        # Backward: chain rule through Loss -> ReLU -> (w * x + b)
        dloss_dy = 2.0 * (y_pred - y_true)
        dy_dz = 1.0 if z > 0.0 else 0.0  # ReLU derivative
        dz = dloss_dy * dy_dz

        dw_sum += dz * x
        db_sum += dz * 1.0  # Derivative of (w * x + b) w.r.t. b is 1

    n = len(data_x)
    w = w - lr * (dw_sum / n)
    b = b - lr * (db_sum / n)

    if epoch in (1, 20, 100, 200):
        print(f"epoch {epoch:3d} | w = {w:.3f} | b = {b:+.3f} | avg_loss = {total_loss / n:.6f}")

print("Target rule was w = 2.000, b = -1.000")
