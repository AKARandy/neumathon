data_x = [-2.0, -1.0, 0.0, 0.5, 1.0, 2.0, 3.0]
w = 2.0
b = -1.0

for x in data_x:
    z = w * x + b
    y_pred = z if z > 0 else 0.0
    print(f"x={x:+.1f} -> z={z:+.1f} -> ReLU={y_pred:.1f}")
