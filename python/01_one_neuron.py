"""Step 1: 1 input, 1 neuron, 1 output.

No imports, no functions, no classes, not even a bias yet.
Just one multiplication and one way to measure how wrong we are.
"""

x = 2.0
y_true = 6.0  # Goal: learn the rule y = 3 * x

w = 0.5  # Random starting weight

# Forward pass: 1 input -> 1 neuron -> 1 output
y_pred = w * x

# Loss: squared error (0 means perfect)
loss = (y_pred - y_true) ** 2

print(f"x      = {x}")
print(f"w      = {w}")
print(f"y_pred = {y_pred}")
print(f"y_true = {y_true}")
print(f"loss   = {loss}")
