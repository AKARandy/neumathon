# 4 samples x 1 feature
X = [
    [-1.0],
    [ 0.5],
    [ 1.0],
    [ 2.0],
]

# 1 feature x 2 neurons
W1 = [
    [0.8, 1.2],
]
b1 = [0.1, -1.0]

Z1 = []
for row in X:
    out = []
    for j in range(len(W1[0])):
        dot = sum(row[k] * W1[k][j] for k in range(len(W1)))
        out.append(round(dot + b1[j], 2))
    Z1.append(out)

for row in Z1:
    print(row)
