# Neumathon — Neural Network Math & Python

A zero-fluff, ~30-minute interactive guide to how neural networks actually work — starting from literally **1 input, 1 neuron, 1 output** (`y_pred = w * x`) in raw Python, and building step-by-step to a working NumPy MLP that folds straight ReLU lines into `sin(x)`.

## Philosophy

- **Zero black boxes, zero classes:** Early steps use zero imports and zero functions; the second half introduces only tiny helpers (`relu`, `forward`) and plain `numpy`.
- **One continuous Core Path (~30 min):** Emphasize *how* it works (random nudging → why backprop/derivatives work → ReLU → why bias exists → more neurons & layers → why matrices → working MLP). Extra details live in optional **Side Quests**.
- **Consistent variable glossary:** `x`, `y_true`, `w`, `b`, `z`, `a`, `y_pred`, `loss`, `lr`, `dw`, `db` → `X`, `W1`, `b1`, `W2`, `b2` stay locked across prose, math, visuals, and code.
- **Easy copy editing:** All Core Path prose lives in [`src/content/core-path.mdx`](src/content/core-path.mdx), and all 4 Side Quests live in [`src/data/sideQuests.ts`](src/data/sideQuests.ts).

## Stack (Dec 2026)

- **Astro 7 + MDX** — static HTML + build-time KaTeX math (`0 KB` JS for prose)
- **Svelte 5 (Runes)** — lazy-hydrated 60fps interactive visualizers (`client:visible`)
- **Pyodide 314.x (Web Worker)** — lazy-loaded CPython 3.14 + NumPy running entirely in the browser
- **GitHub Pages** — ready-to-deploy static build + [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)

## Running Locally

### Web App
```bash
npm install
npm run dev
```

### Companion Python Scripts (`python/`)
Every milestone has a standalone verified script:
- `python/01_one_neuron.py`
- `python/02_random_nudge.py`
- `python/03_backprop_one_neuron.py`
- `python/04_relu_and_bias.py`
- `python/05_more_neurons_and_layers.py`
- `python/06_why_matrices.py`
- `python/07_working_mlp_sin.py`

Verify all scripts with `pytest`:
```bash
python3 -m venv .venv
.venv/bin/pip install numpy pytest
.venv/bin/pytest python/test_scripts.py -v
```
