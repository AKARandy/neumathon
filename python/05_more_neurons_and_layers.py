"""Step 5: Add another neuron, add another layer (still pure Python!).

Two hidden ReLU neurons combine into one output neuron (1 -> 2 -> 1).
With two hinges at different spots, the network can build a tent/bump
that a single straight or ReLU line could NEVER fit.

Notice how tedious writing w1, b1, w2, b2, v1, v2 by hand gets —
that is the exact reason we switch to matrices next!
"""

# A tent/bump pattern: rises from x=0 to x=1, then drops back down
data_x = [-1.0, 0.0, 0.5, 1.0, 1.5, 2.0, 3.0]
data_y = [0.0, 0.0, 0.5, 1.0, 0.5, 0.0, 0.0]

# Hidden layer: 2 neurons
w1, b1 = 0.8, 0.1
w2, b2 = 1.2, -1.0

# Output layer: combines the 2 hidden neurons
v1, v2, b_out = 0.7, -1.5, 0.0

lr = 0.02

for epoch in range(1, 601):
    total_loss = 0.0
    dw1 = db1 = dw2 = db2 = 0.0
    dv1 = dv2 = db_out = 0.0

    for x, y_true in zip(data_x, data_y):
        # Forward: Hidden layer (2 ReLU neurons)
        z1 = w1 * x + b1
        a1 = z1 if z1 > 0.0 else 0.0

        z2 = w2 * x + b2
        a2 = z2 if z2 > 0.0 else 0.0

        # Forward: Output layer (1 linear neuron)
        y_pred = v1 * a1 + v2 * a2 + b_out
        total_loss += (y_pred - y_true) ** 2

        # Backward: Output layer
        dloss_dy = 2.0 * (y_pred - y_true)
        dv1 += dloss_dy * a1
        dv2 += dloss_dy * a2
        db_out += dloss_dy

        # Backward: Blame flows back into Hidden Neuron 1 and Hidden Neuron 2
        dz1 = (dloss_dy * v1) * (1.0 if z1 > 0.0 else 0.0)
        dw1 += dz1 * x
        db1 += dz1

        dz2 = (dloss_dy * v2) * (1.0 if z2 > 0.0 else 0.0)
        dw2 += dz2 * x
        db2 += dz2

    n = len(data_x)
    w1 -= lr * (dw1 / n)
    b1 -= lr * (db1 / n)
    w2 -= lr * (dw2 / n)
    b2 -= lr * (db2 / n)
    v1 -= lr * (dv1 / n)
    v2 -= lr * (dv2 / n)
    b_out -= lr * (db_out / n)

    if epoch in (1, 100, 300, 600):
        print(f"epoch {epoch:3d} | avg_loss = {total_loss / n:.5f}")

print("Predictions on the tent curve:")
for x, y_true in zip(data_x, data_y):
    a1 = max(0.0, w1 * x + b1)
    a2 = max(0.0, w2 * x + b2)
    y_pred = v1 * a1 + v2 * a2 + b_out
    print(f"  x = {x:4.1f} | y_true = {y_true:.2f} | y_pred = {y_pred:.2f}")
