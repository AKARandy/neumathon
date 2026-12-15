"""Step 2: Naive learning by random nudging.

Keep a random tweak to `w` if it lowers the loss; reject it if it makes
things worse. Works for 1 weight — falls apart when you have thousands.
"""

import random

random.seed(42)

x = 2.0
y_true = 6.0

w = 0.5
y_pred = w * x
loss = (y_pred - y_true) ** 2

accepted = 0
for step in range(1, 101):
    # Try nudging w by a small random amount
    w_try = w + random.uniform(-0.2, 0.2)
    y_try = w_try * x
    loss_try = (y_try - y_true) ** 2

    # Keep the tweak ONLY if it reduces our error
    if loss_try < loss:
        w = w_try
        y_pred = y_try
        loss = loss_try
        accepted += 1

    if step in (1, 10, 50, 100):
        print(f"step {step:3d} | w = {w:.4f} | y_pred = {y_pred:.4f} | loss = {loss:.6f}")

print(f"Accepted {accepted}/100 random nudges (w should approach 3.0)")
