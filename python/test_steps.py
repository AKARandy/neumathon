from pathlib import Path
import subprocess
import sys

PYTHON_DIR = Path(__file__).parent


def run_step(filename: str) -> str:
    res = subprocess.run(
        [sys.executable, str(PYTHON_DIR / filename)],
        capture_output=True,
        text=True,
        check=True,
        timeout=30,
    )
    return res.stdout


def test_step_1_neuron():
    out = run_step("step_1_neuron.py").strip()
    assert out == "7.0"


def test_step_2_layers():
    out = run_step("step_2_layers.py").strip()
    assert "a1=1.70" in out
    assert "a2=1.40" in out
    assert "output=-0.91" in out


def test_step_3_matrices():
    out = run_step("step_3_matrices.py")
    assert "-0.7" in out
    assert "-0.4" in out
    assert "1.7" in out


def test_step_4_relu_bias():
    out = run_step("step_4_relu_bias.py")
    assert "x=+0.5 -> z=+0.0 -> ReLU=0.0" in out
    assert "x=+3.0 -> z=+5.0 -> ReLU=5.0" in out


def test_step_5_random_nudge():
    out = run_step("step_5_random_nudge.py").strip()
    loss_str = out.split("loss=")[1].split(",")[0]
    assert float(loss_str) < 0.01


def test_step_6_backprop():
    out = run_step("step_6_backprop.py").strip().splitlines()
    last = out[-1]
    assert "step 20" in last
    loss_val = float(last.split("loss=")[1])
    assert loss_val < 1e-3


def test_step_7_mlp_sin():
    out = run_step("step_7_mlp_sin.py")
    ep_line = [ln for ln in out.splitlines() if "epoch 3000" in ln][0]
    loss_val = float(ep_line.split("loss=")[1])
    assert loss_val < 0.005
