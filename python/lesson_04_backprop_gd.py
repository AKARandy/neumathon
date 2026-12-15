x = 2.0
w = 0.5
y_true = 6.0
lr = 0.05

for step in range(1, 21):
    y_pred = w * x
    loss = (y_pred - y_true) ** 2

    # Derivative via chain rule: dL/dw = dL/dy_pred * dy_pred/dw
    dloss_dy = 2 * (y_pred - y_true)
    dw = dloss_dy * x

    # Gradient descent: step opposite the slope
    w = w - lr * dw

    if step in (1, 2, 3, 5, 10, 20):
        print(f"step {step:2d} | w={w:.4f} | dw={dw:+.2f} | loss={loss:.4f}")
