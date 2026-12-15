# Neumathon

**Code & Math together.** An interactive 11-lesson pure-Python course (`list` + `math` / `random` only, zero NumPy, zero classes) with KaTeX math alongside live Python execution and network diagrams — from `y_pred = x * w` up to a 1 → 20 → 1 MLP fitting `sin(x)`.

## Standardized Variable Contract (`python/`)

- Inputs: `x`, `X`
- Targets: `y_true`, `Y_true`
- Predictions: `y_pred`, `Y_pred`
- Weights & Biases: `w`, `b`, `w1`, `b1`, `w2`, `b2`, `W1`
- Pre-activations & Activations: `z`, `z1`, `a1`, `Z1`
- Loss & Gradients: `loss`, `lr`, `dloss_dy`, `dw`, `dw2`, `db2`, `da1`, `dz1`, `dw1`, `db1`

## 11 Lessons (`python/`)

1. `lesson_01_neuron.py` — 1 input, 1 weight (`y_pred = x * w`)
2. `lesson_02_loss.py` — Squared error (`loss = (y_pred - y_true) ** 2`)
3. `lesson_03_random_nudge.py` — Why blind random nudging wastes tries (`kept` vs `wasted`)
4. `lesson_04_backprop_gd.py` — Chain rule backprop + gradient descent (`w = w - lr * dw`)
5. `lesson_05_relu.py` — ReLU hinge (`z = x * w`, `y_pred = max(0, z)`)
6. `lesson_06_bias.py` — Shifting the ReLU hinge via bias (`z = x * w + b`)
7. `lesson_07_more_neurons.py` — Multiple ReLU neurons (`w1`, `b1` -> `z1`, `a1`)
8. `lesson_08_more_layers.py` — Layer 2 sum (`w2`, `b2` -> `y_pred`)
9. `lesson_09_matrices.py` — Vertically matrix-formatted 2D lists (`X`, `W1`, `b1` -> `Z1`)
10. `lesson_10_backprop_2layer.py` — 2-layer backward pass (`dw2`, `da1`, `dz1`, `dw1`)
11. `lesson_11_working_mlp.py` — Working 1 → 20 → 1 ReLU MLP fitting `sin(x)`

## Local Dev & Tests

```bash
npm install
npm run dev
```

Verify all 11 companion scripts:

```bash
.venv/bin/pytest python/test_lessons.py -v
```
