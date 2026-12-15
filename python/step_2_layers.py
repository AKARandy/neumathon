x = 2.0

# Hidden layer: 2 neurons
w1, b1 = 0.8, 0.1
w2, b2 = 1.2, -1.0

a1 = x * w1 + b1
a2 = x * w2 + b2

# Output layer: combines both neurons
v1, v2, b_out = 0.7, -1.5, 0.0
output = a1 * v1 + a2 * v2 + b_out

print(f"a1={a1:.2f}, a2={a2:.2f}, output={output:.2f}")
