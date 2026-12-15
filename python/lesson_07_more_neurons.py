x = 2.0
weights = [0.8, 1.2, -0.5]
biases = [0.1, -1.0, 0.4]

outputs = []
for w, b in zip(weights, biases):
    z = x * w + b
    a = z if z > 0 else 0.0
    outputs.append(round(a, 2))

print("outputs =", outputs)
