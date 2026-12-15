x = 2.0
w1 = [0.8, 1.2, -0.5]
b1 = [0.1, -1.0, 0.4]

z1 = [x * w + b for w, b in zip(w1, b1)]
a1 = [round(z if z > 0 else 0.0, 2) for z in z1]

print("a1 =", a1)
