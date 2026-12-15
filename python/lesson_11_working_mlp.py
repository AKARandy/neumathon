import math
import random

random.seed(7)


def relu(z):
    return z if z > 0.0 else 0.0


def forward(x, w1, b1, w2, b2):
    z1 = [w1[j] * x + b1[j] for j in range(len(w1))]
    a1 = [relu(z) for z in z1]
    y_pred = sum(a1[j] * w2[j] for j in range(len(w2))) + b2
    return z1, a1, y_pred


n = 32
xs = [-math.pi + (i / (n - 1)) * 2 * math.pi for i in range(n)]
ys = [math.sin(x) for x in xs]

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
    total_loss = 0.0

    for x, y_true in zip(xs, ys):
        z1, a1, y_pred = forward(x, w1, b1, w2, b2)
        diff = y_pred - y_true
        total_loss += diff * diff

        dloss_dy = 2.0 * diff / n
        db2 += dloss_dy
        for j in range(H):
            dw2[j] += a1[j] * dloss_dy
            if z1[j] > 0.0:
                dz = dloss_dy * w2[j]
                dw1[j] += x * dz
                db1[j] += dz

    for j in range(H):
        w1[j] -= lr * dw1[j]
        b1[j] -= lr * db1[j]
        w2[j] -= lr * dw2[j]
    b2 -= lr * db2

    if epoch in (1, 300, 700, 1200):
        print(f"epoch {epoch:4d} | loss={total_loss / n:.6f}")

preds = [forward(x, w1, b1, w2, b2)[2] for x in xs]
for idx in (0, 8, 16, 24, 31):
    print(f"x={xs[idx]:+.2f} | sin={ys[idx]:+.3f} | pred={preds[idx]:+.3f}")
