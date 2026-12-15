"""Automated tests verifying every standalone Neumathon Python script runs and learns."""

from pathlib import Path
import subprocess
import sys

PYTHON_DIR = Path(__file__).parent


def run_script(name: str) -> str:
    result = subprocess.run(
        [sys.executable, str(PYTHON_DIR / name)],
        capture_output=True,
        text=True,
        check=True,
        timeout=30,
    )
    return result.stdout


def test_01_one_neuron():
    out = run_script("01_one_neuron.py")
    assert "y_pred = 1.0" in out
    assert "loss   = 25.0" in out


def test_02_random_nudge():
    out = run_script("02_random_nudge.py")
    assert "step 100" in out
    last_loss = float(out.splitlines()[-2].split("loss = ")[1])
    assert last_loss < 0.01


def test_03_backprop_one_neuron():
    out = run_script("03_backprop_one_neuron.py")
    assert "step 25" in out
    last_loss = float(out.splitlines()[-1].split("loss = ")[1])
    assert last_loss < 1e-4


def test_04_relu_and_bias():
    out = run_script("04_relu_and_bias.py")
    assert "epoch 200" in out
    epoch_line = [line for line in out.splitlines() if "epoch 200" in line][0]
    avg_loss = float(epoch_line.split("avg_loss = ")[1])
    assert avg_loss < 0.05


def test_05_more_neurons_and_layers():
    out = run_script("05_more_neurons_and_layers.py")
    epoch_line = [line for line in out.splitlines() if "epoch 600" in line][0]
    avg_loss = float(epoch_line.split("avg_loss = ")[1])
    assert avg_loss < 0.05


def test_06_why_matrices():
    out = run_script("06_why_matrices.py")
    assert "Exact match?      True" in out


def test_07_working_mlp_sin():
    out = run_script("07_working_mlp_sin.py")
    epoch_line = [line for line in out.splitlines() if "epoch 3000" in line][0]
    loss = float(epoch_line.split("loss = ")[1])
    assert loss < 0.01
