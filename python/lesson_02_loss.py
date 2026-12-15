x = 2.0
w = 0.5
y_true = 6.0

y_pred = x * w
loss = (y_pred - y_true) ** 2

print(f"y_pred={y_pred}, y_true={y_true}, loss={loss}")
