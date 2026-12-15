import random

random.seed(42)

x = 2.0
y_true = 6.0
w = 0.5

loss = (w * x - y_true) ** 2
kept = 0
wasted = 0

for step in range(1, 101):
    w_try = w + random.uniform(-0.2, 0.2)
    loss_try = (w_try * x - y_true) ** 2

    if loss_try < loss:
        w = w_try
        loss = loss_try
        kept += 1
    else:
        wasted += 1

print(f"w={w:.4f}, loss={loss:.6f}")
print(f"kept={kept}/100, wasted={wasted}/100 ({wasted}% useless guesses!)")
