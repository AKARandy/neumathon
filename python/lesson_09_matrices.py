X = [[-1.0], [0.5], [1.0], [2.0]]
W1 = [[0.8, 1.2]]
b1 = [[0.1, -1.0]]

z1 = []
for row in X:
    out_row = []
    for col in range(len(W1[0])):
        val = row[0] * W1[0][col] + b1[0][col]
        out_row.append(round(val, 2))
    z1.append(out_row)

print("z1 =", z1)
