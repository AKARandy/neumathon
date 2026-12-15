# Neumathon

**Code first, math second.** An interactive 11-lesson PyCharm Academy-style Python course that draws your neural network live from the variables you type — built using **pure Python `list`s + `math` / `random` only** (zero NumPy, zero classes).

## 11 Lessons (`python/`)

1. `lesson_01_neuron.py` — 1 input, 1 neuron, 1 output (`y_pred = x * w`)
2. `lesson_02_loss.py` — How wrong are we? (`loss = (y_pred - y_true) ** 2`)
3. `lesson_03_random_nudge.py` — Why blind random nudging is painfully inefficient (`kept` vs `wasted`)
4. `lesson_04_backprop_gd.py` — Derivatives, chain rule backprop, and gradient descent (`w = w - lr * dw`)
5. `lesson_05_relu.py` — Add ReLU so straight lines can bend
6. `lesson_06_bias.py` — Why add bias `b`? (slide the bend `x = -b / w`)
7. `lesson_07_more_neurons.py` — Multiple ReLU neurons using plain Python `weights` and `biases` lists
8. `lesson_08_more_layers.py` — Add Layer 2 to combine ReLU bends into shapes
9. `lesson_09_matrices.py` — Why matrices? Nested 2D lists (`X`, `W1`, `b1`)
10. `lesson_10_backprop_2layer.py` — Forward & backward chain rule across 2 layers
11. `lesson_11_working_mlp.py` — Working 1 → 20 → 1 pure-Python ReLU MLP fitting `sin(x)`

## Local Dev & Tests

```bash
npm install
npm run dev
```

Verify all 11 pure-Python lesson scripts:

```bash
.venv/bin/pytest python/test_lessons.py -v
```
