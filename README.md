# Neumathon

**Code first, math second.** An interactive PyCharm-style Python workbench that draws your neural network live from the variables you type — starting from 1 neuron (`output = x * w + b`) to a NumPy MLP fitting `sin(x)`.

## 7 Steps (`python/`)

1. `step_1_neuron.py` — `x`, `w`, `b`, `output = x * w + b`
2. `step_2_layers.py` — 2 hidden neurons + output layer in plain Python
3. `step_3_matrices.py` — `X @ W1 + b1` in NumPy
4. `step_4_relu_bias.py` — ReLU + why bias `b` moves the bend
5. `step_5_random_nudge.py` — Keep-if-lower-loss random guessing
6. `step_6_backprop.py` — Derivatives & gradient descent (`w = w - lr * dw`)
7. `step_7_mlp_sin.py` — Working 1 → 32 → 1 NumPy MLP fitting `sin(x)`

## Local Dev & Tests

```bash
npm install
npm run dev
```

Verify all 7 companion Python scripts:

```bash
.venv/bin/pytest python/test_steps.py -v
```
