import math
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
    print(f"x={X[idx]:+.2f} | y_true={Y_true[idx]:+.3f} | y_pred={Y_pred[idx]:+.3f}")
