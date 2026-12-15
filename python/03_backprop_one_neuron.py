"""Step 3: Backprop on 1 neuron (derivatives beat blind guessing).

No imports, no functions, no classes.
The derivative tells us BOTH which way is downhill and how steep it is.
"""

x = 2.0
y_true = 6.0

w = 0.5
lr = 0.05  # Learning rate: how big of a step to take downhill

for step in range(1, 26):
    # 1. Forward pass
    y_pred = w * x
    loss = (y_pred - y_true) ** 2

    # 2. Backward pass (Chain Rule: dL/dw = dL/dy_pred * dy_pred/dw)
    dloss_dy = 2.0 * (y_pred - y_true)  # Slope of (y_pred - y_true)^2
    dy_dw = x                           # Slope of w * x with respect to w
    dw = dloss_dy * dy_dw               # Total slope of loss with respect to w

    # 3. Update: step opposite the slope (downhill)
    w = w - lr * dw

    if step in (1, 2, 5, 10, 25):
        print(f"step {step:2d} | w = {w:.4f} | y_pred = {y_pred:.4f} | dw = {dw:+.4f} | loss = {loss:.6f}")
