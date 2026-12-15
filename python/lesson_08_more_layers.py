x = 0.7

# Layer 1: 2 ReLU neurons
w1 = [1.0, 1.0]
b1 = [0.0, -1.0]
a1 = []
for w, b in zip(w1, b1):
    z = x * w + b
    a1.append(z if z > 0 else 0.0)

# Layer 2: combine both hidden neurons into 1 output
w2 = [1.0, -2.0]
b2 = 0.0
y_pred = sum(a * w for a, w in zip(a1, w2)) + b2

print(f"a1={a1}, y_pred={y_pred:.2f}")
