x = 1.5
y_true = 2.0
lr = 0.05

# 1 -> 2 -> 1 network in plain Python lists
w1 = [0.8, 1.2]
b1 = [0.1, -0.4]
w2 = [0.7, -1.0]
b2 = 0.0

for step in range(1, 21):
    # Forward pass
    z1 = [x * w1[j] + b1[j] for j in range(2)]
    a1 = [z if z > 0 else 0.0 for z in z1]
    y_pred = a1[0] * w2[0] + a1[1] * w2[1] + b2
    loss = (y_pred - y_true) ** 2

    # Backward pass: output layer -> hidden layer
    dloss_dy = 2 * (y_pred - y_true)
    dw2 = [dloss_dy * a1[j] for j in range(2)]
    db2 = dloss_dy

    da1 = [dloss_dy * w2[j] for j in range(2)]
    dz1 = [da1[j] * (1.0 if z1[j] > 0 else 0.0) for j in range(2)]
    dw1 = [dz1[j] * x for j in range(2)]
    db1 = [dz1[j] for j in range(2)]

    # Update all weights & biases downhill
    for j in range(2):
        w2[j] -= lr * dw2[j]
        w1[j] -= lr * dw1[j]
        b1[j] -= lr * db1[j]
    b2 -= lr * db2

    if step in (1, 5, 10, 20):
        print(f"step {step:2d} | y_pred={y_pred:.4f} | loss={loss:.6f}")
