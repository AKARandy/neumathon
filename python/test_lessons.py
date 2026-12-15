from pathlib import Path
import subprocess
import sys

PYTHON_DIR = Path(__file__).parent


def run_lesson(filename: str) -> str:
    src = (PYTHON_DIR / filename).read_text()
    assert "numpy" not in src, f"{filename} must not import numpy"
    res = subprocess.run(
        [sys.executable, str(PYTHON_DIR / filename)],
        capture_output=True,
        text=True,
        check=True,
        timeout=30,
    )
    return res.stdout


def test_lesson_01_neuron():
    assert run_lesson("lesson_01_neuron.py").strip() == "6.0"


def test_lesson_02_loss():
    out = run_lesson("lesson_02_loss.py").strip()
    assert "y_pred=1.0" in out
    assert "loss=25.0" in out


def test_lesson_03_random_nudge():
    out = run_lesson("lesson_03_random_nudge.py")
    assert "wasted=" in out
    loss_val = float(out.split("loss=")[1].splitlines()[0])
    assert loss_val < 0.01


def test_lesson_04_backprop_gd():
    out = run_lesson("lesson_04_backprop_gd.py").strip().splitlines()
    last = out[-1]
    assert "step 20" in last
    assert float(last.split("loss=")[1]) < 1e-3


def test_lesson_05_relu():
    out = run_lesson("lesson_05_relu.py")
    assert "x=-2.0 -> z=-4.0 -> y_pred=0.0" in out
    assert "x=+2.0 -> z=+4.0 -> y_pred=4.0" in out


def test_lesson_06_bias():
    out = run_lesson("lesson_06_bias.py")
    assert "x=+0.5 -> z=+0.0 -> y_pred=0.0" in out
    assert "x=+3.0 -> z=+5.0 -> y_pred=5.0" in out


def test_lesson_07_more_neurons():
    out = run_lesson("lesson_07_more_neurons.py")
    assert "a1 = [1.7, 1.4, 0.0]" in out


def test_lesson_08_more_layers():
    out = run_lesson("lesson_08_more_layers.py")
    assert "a1=[0.7, 0.0]" in out
    assert "y_pred=0.70" in out


def test_lesson_09_matrices():
    lines = run_lesson("lesson_09_matrices.py").strip().splitlines()
    assert lines[0] == "[-0.7, -2.2]"
    assert lines[1] == "[0.5, -0.4]"
    assert lines[2] == "[0.9, 0.2]"
    assert lines[3] == "[1.7, 1.4]"


def test_lesson_10_backprop_2layer():
    out = run_lesson("lesson_10_backprop_2layer.py").strip().splitlines()
    last = out[-1]
    assert "step 20" in last
    assert float(last.split("loss=")[1]) < 0.01


def test_lesson_11_working_mlp():
    out = run_lesson("lesson_11_working_mlp.py")
    ep_line = [ln for ln in out.splitlines() if "epoch 1200" in ln][0]
    assert float(ep_line.split("loss=")[1]) < 0.008
    assert "y_true=" in out and "y_pred=" in out
