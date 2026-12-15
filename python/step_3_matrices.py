import numpy as np

X = np.array([[-1.0], [0.5], [1.0], [2.0]])
W1 = np.array([[0.8, 1.2]])
b1 = np.array([[0.1, -1.0]])

z1 = X @ W1 + b1
print(z1)
