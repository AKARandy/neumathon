export type SideQuestId = 'calculus' | 'activations' | 'losses' | 'matrices';

export interface LessonTask {
  id: string;
  label: string;
  hint?: string;
  roleClass: string;
  check: (code: string) => boolean;
}

export interface LessonSection {
  heading?: string;
  body: string;
  code?: string;
}

export interface LessonConfig {
  id: string;
  num: number;
  filename: string;
  title: string;
  shortLabel: string;
  estMins: number;
  welcome?: string;
  objective: string;
  sections: LessonSection[];
  placeholder: string;
  cheatCode: string;
  tasks: LessonTask[];
  sideQuest?: {
    id: SideQuestId;
    label: string;
  };
}

const stripComments = (code: string) => code.replace(/#.*$/gm, '');

export const LESSONS: LessonConfig[] = [
  {
    id: 'lesson-1',
    num: 1,
    filename: 'lesson_01_neuron.py',
    title: 'Lesson 1: One Input, One Neuron, One Output',
    shortLabel: '1 Neuron',
    estMins: 2,
    welcome:
      'Welcome to Neumathon. Zero NumPy, zero classes, zero textbook fog. You are going to build a real neural network from scratch using plain Python lists — one tiny piece at a time (~25 min total).',
    objective: 'Build your very first neuron in 4 lines of Python and watch it spawn live on the canvas.',
    sections: [
      {
        heading: 'What even IS a neuron?',
        body: 'Forget brain biology for 30 minutes. In code, a single neuron with one input does one stupidly simple thing: take a number x, multiply it by a knob called a weight w, and spit out y_pred.',
        code: 'y_pred = x * w',
      },
      {
        heading: 'Why code first?',
        body: 'Notice there is no bias, no matrix, no fancy function yet. As you type x, w, and y_pred in the editor, the matching colors light up and circles spawn automatically on the right. Hit Cheat anytime if you just want to run and poke the numbers.',
      },
    ],
    placeholder: '# Start empty! Type:\n# x = 2.0\n# w = 3.0\n# y_pred = x * w\n# print(y_pred)',
    cheatCode: `x = 2.0
w = 3.0

y_pred = x * w
print(y_pred)`,
    tasks: [
      {
        id: 'x',
        label: 'Create an input variable x = 2.0',
        roleClass: 'tok-input',
        check: (c) => /\bx\s*=/.test(stripComments(c)),
      },
      {
        id: 'w',
        label: 'Create a weight variable w = 3.0',
        roleClass: 'tok-weight',
        check: (c) => /\bw\s*=/.test(stripComments(c)),
      },
      {
        id: 'y_pred',
        label: 'Multiply them into y_pred = x * w',
        roleClass: 'tok-output',
        check: (c) => /\b(y_pred|output)\s*=/.test(stripComments(c)),
      },
      {
        id: 'print',
        label: 'Print y_pred and hit ▶ Run',
        roleClass: 'tok-output',
        check: (c) => /\bprint\s*\(/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-2',
    num: 2,
    filename: 'lesson_02_loss.py',
    title: 'Lesson 2: How Wrong Are We? (Loss)',
    shortLabel: 'Loss',
    estMins: 2,
    objective: 'Measure how badly our neuron missed the target using squared error.',
    sections: [
      {
        heading: 'Right vs. Wrong needs a score',
        body: 'Suppose for x = 2.0, the true answer y_true should be 6.0, but our random starting weight is w = 0.5. Our neuron outputs 1.0 instead of 6.0. Before we can fix w, Python needs a single number saying how wrong we are. We call that number loss.',
        code: 'loss = (y_pred - y_true) ** 2',
      },
      {
        heading: 'Why square the error?',
        body: 'Squaring does two nice things: being too high (+5) or too low (-5) both become +25 (no canceling out), and huge mistakes get punished much harder than tiny ones. Goal of all learning: make loss hit 0.',
      },
    ],
    placeholder: '# Pick x = 2.0, a bad weight w = 0.5, target y_true = 6.0, then compute loss',
    cheatCode: `x = 2.0
w = 0.5
y_true = 6.0

y_pred = x * w
loss = (y_pred - y_true) ** 2

print(f"y_pred={y_pred}, y_true={y_true}, loss={loss}")`,
    tasks: [
      {
        id: 'inputs',
        label: 'Set x = 2.0 and a bad starting weight w = 0.5',
        roleClass: 'tok-weight',
        check: (c) => /\bx\s*=/.test(stripComments(c)) && /\bw\s*=/.test(stripComments(c)),
      },
      {
        id: 'target',
        label: 'Set the desired target y_true = 6.0',
        roleClass: 'tok-target',
        check: (c) => /\by_true\s*=/.test(stripComments(c)),
      },
      {
        id: 'pred',
        label: 'Compute y_pred = x * w',
        roleClass: 'tok-output',
        check: (c) => /\by_pred\s*=/.test(stripComments(c)),
      },
      {
        id: 'loss',
        label: 'Score the error with loss = (y_pred - y_true) ** 2',
        roleClass: 'tok-loss',
        check: (c) => /\bloss\s*=/.test(stripComments(c)),
      },
    ],
    sideQuest: { id: 'losses', label: 'Side Quest: Why Squared Error?' },
  },
  {
    id: 'lesson-3',
    num: 3,
    filename: 'lesson_03_random_nudge.py',
    title: 'Lesson 3: Why Random Nudging Is Painfully Inefficient',
    shortLabel: 'Random Nudge',
    estMins: 2,
    objective: 'Watch blind guess-and-check waste ~80–90% of its tries so you feel why we need calculus.',
    sections: [
      {
        heading: 'Okay, how do we lower loss?',
        body: 'The naive idea: randomly wiggle w a little bit (w_try), check if loss_try got smaller, and keep it if it improved. Try this for 100 steps and count kept vs wasted.',
        code: 'if loss_try < loss:\n    w = w_try',
      },
      {
        heading: 'The catch: brutal inefficiency',
        body: 'Even with just 1 weight, ~80–90 out of 100 guesses accomplish literally nothing once you get close — you do not know which direction is downhill, so half your guesses walk uphill and smaller wiggles stop improving fast. Now imagine 1,000,000 weights: randomly guessing all directions at once will never converge.',
      },
    ],
    placeholder: '# Import random, loop 100 times trying w_try, track kept vs wasted!',
    cheatCode: `import random

random.seed(42)

x = 2.0
y_true = 6.0
w = 0.5

loss = (w * x - y_true) ** 2
kept = 0
wasted = 0

for step in range(1, 101):
    w_try = w + random.uniform(-0.2, 0.2)
    loss_try = (w_try * x - y_true) ** 2

    if loss_try < loss:
        w = w_try
        loss = loss_try
        kept += 1
    else:
        wasted += 1

print(f"w={w:.4f}, loss={loss:.6f}")
print(f"kept={kept}/100, wasted={wasted}/100 ({wasted}% useless guesses!)")`,
    tasks: [
      {
        id: 'setup',
        label: 'Set x, y_true, starting w, and initial loss',
        roleClass: 'tok-input',
        check: (c) =>
          /\bx\s*=/.test(stripComments(c)) &&
          /\by_true\s*=/.test(stripComments(c)) &&
          /\bw\s*=/.test(stripComments(c)) &&
          /\bloss\s*=/.test(stripComments(c)),
      },
      {
        id: 'counters',
        label: 'Add kept and wasted counters to measure efficiency',
        roleClass: 'tok-loss',
        check: (c) => /\bkept\s*=/.test(stripComments(c)) && /\bwasted\s*=/.test(stripComments(c)),
      },
      {
        id: 'try',
        label: 'Guess w_try and keep only if loss_try < loss',
        roleClass: 'tok-weight',
        check: (c) => /\bw_try\s*=/.test(stripComments(c)) && /loss_try\s*</.test(stripComments(c)),
      },
      {
        id: 'report',
        label: 'Print kept vs wasted tries and run it',
        roleClass: 'tok-output',
        check: (c) => /\bprint\s*\(/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-4',
    num: 4,
    filename: 'lesson_04_backprop_gd.py',
    title: 'Lesson 4: Derivatives, Backprop & Gradient Descent',
    shortLabel: 'Backprop + GD',
    estMins: 3,
    objective: 'Replace blind guessing with exact calculus: chain rule backward (backprop) + stepping downhill (gradient descent).',
    sections: [
      {
        heading: 'How derivatives connect to Backprop',
        body: 'Stop guessing! A derivative is just a sensitivity ratio: if w twitches by +1, how fast does loss move? Look at the two tiny steps from w to loss: w -> y_pred -> loss. By the chain rule, multiply those two local derivatives backward from the end:',
        code: 'dloss_dy = 2 * (y_pred - y_true)   # derivative of (y_pred - y_true)^2\ndw = dloss_dy * x                 # times derivative of (w * x)',
      },
      {
        heading: 'Why subtract it? (Gradient Descent)',
        body: 'The sign of dw points uphill — toward BIGGER error. So to slide straight down the loss bowl, subtract a small fraction lr * dw. Zero wasted guesses: every single step knows the exact direction AND how steep the slope is.',
        code: 'w = w - lr * dw',
      },
    ],
    placeholder: '# Math focus! Compute dloss_dy, dw = dloss_dy * x, and update w = w - lr * dw',
    cheatCode: `x = 2.0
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
        print(f"step {step:2d} | w={w:.4f} | dw={dw:+.2f} | loss={loss:.4f}")`,
    tasks: [
      {
        id: 'init',
        label: 'Set x = 2.0, w = 0.5, y_true = 6.0, and lr = 0.05',
        roleClass: 'tok-lr',
        check: (c) =>
          /\bx\s*=/.test(stripComments(c)) &&
          /\bw\s*=/.test(stripComments(c)) &&
          /\by_true\s*=/.test(stripComments(c)) &&
          /\blr\s*=/.test(stripComments(c)),
      },
      {
        id: 'fwd',
        label: 'Inside the loop, compute y_pred and loss',
        roleClass: 'tok-output',
        check: (c) => /\by_pred\s*=/.test(stripComments(c)) && /\bloss\s*=/.test(stripComments(c)),
      },
      {
        id: 'grad',
        label: 'Backprop: dloss_dy = 2 * (y_pred - y_true) then dw = dloss_dy * x',
        roleClass: 'tok-loss',
        check: (c) => /\bdloss_dy\s*=/.test(stripComments(c)) && /\bdw\s*=/.test(stripComments(c)),
      },
      {
        id: 'step',
        label: 'Step downhill: w = w - lr * dw',
        roleClass: 'tok-lr',
        check: (c) => /\bw\s*(?:-=|=\s*w\s*-)/.test(stripComments(c)),
      },
    ],
    sideQuest: { id: 'calculus', label: 'Side Quest: Power & Chain Rule Refresher' },
  },
  {
    id: 'lesson-5',
    num: 5,
    filename: 'lesson_05_relu.py',
    title: 'Lesson 5: Add ReLU (So It Can Actually Bend)',
    shortLabel: 'ReLU',
    estMins: 2,
    objective: 'Wrap z = w * x in a dead-simple ReLU rule so the neuron stops being stuck as a flat straight line.',
    sections: [
      {
        heading: 'The problem with straight lines',
        body: 'No matter how many w * x layers you stack, multiplying straight lines together just makes another straight line. You could never fit a curve like sin(x) — ever.',
      },
      {
        heading: 'Ignore the 20 other activation functions for now',
        body: 'We will use ReLU. The whole thing is one if-else: keep positive numbers, clamp negative numbers to 0. That tiny hinge puts a corner bend in the graph — and later, adding bends together builds curves.',
        code: 'z = w * x\ny_pred = z if z > 0 else 0.0',
      },
    ],
    placeholder: '# Loop over data_x = [-2.0, -1.0, 0.0, 1.0, 2.0], compute z = w * x and ReLU y_pred',
    cheatCode: `data_x = [-2.0, -1.0, 0.0, 1.0, 2.0]
w = 2.0

for x in data_x:
    z = w * x
    y_pred = z if z > 0 else 0.0
    print(f"x={x:+.1f} -> z={z:+.1f} -> ReLU={y_pred:.1f}")`,
    tasks: [
      {
        id: 'data',
        label: 'Define data_x = [-2.0, -1.0, 0.0, 1.0, 2.0]',
        roleClass: 'tok-input',
        check: (c) => /\bdata_x\s*=/.test(stripComments(c)),
      },
      {
        id: 'w',
        label: 'Set weight w = 2.0',
        roleClass: 'tok-weight',
        check: (c) => /\bw\s*=/.test(stripComments(c)),
      },
      {
        id: 'z',
        label: 'Compute raw output z = w * x',
        roleClass: 'tok-output',
        check: (c) => /\bz\s*=/.test(stripComments(c)),
      },
      {
        id: 'relu',
        label: 'Clamp negatives to 0: y_pred = z if z > 0 else 0.0',
        roleClass: 'tok-output',
        check: (c) => /(if\s+z\s*>|max\s*\(\s*0|\brelu\b)/.test(stripComments(c)),
      },
    ],
    sideQuest: { id: 'activations', label: 'Side Quest: Why Not Sigmoid or Tanh?' },
  },
  {
    id: 'lesson-6',
    num: 6,
    filename: 'lesson_06_bias.py',
    title: 'Lesson 6: Why Add Bias b?',
    shortLabel: 'Bias',
    estMins: 2,
    objective: 'See in 10 seconds why a single added number b unlocks shifting the ReLU bend anywhere on x.',
    sections: [
      {
        heading: 'Fast & honest explanation of bias',
        body: 'Look closely at Lesson 5: when z = w * x, the ReLU hinge happens when w * x = 0 — which is ALWAYS stuck at x = 0, no matter how big or small w is. Changing w only tilts the ramp steeper or flatter.',
      },
      {
        heading: 'Slide the bend anywhere',
        body: 'Adding a bias b gives z = w * x + b. Now the neuron flips on when w * x + b = 0, meaning at x = -b / w. Try changing b in the editor (say b = -1.0 or b = -4.0) and watch the hinge dot slide left and right on the curve.',
        code: 'z = w * x + b',
      },
    ],
    placeholder: '# Same loop as Lesson 5, now add b = -1.0 and compute z = w * x + b',
    cheatCode: `data_x = [-2.0, -1.0, 0.0, 0.5, 1.0, 2.0, 3.0]
w = 2.0
b = -1.0

for x in data_x:
    z = w * x + b
    y_pred = z if z > 0 else 0.0
    print(f"x={x:+.1f} -> z={z:+.1f} -> ReLU={y_pred:.1f}")`,
    tasks: [
      {
        id: 'data',
        label: 'Set data_x and weight w = 2.0',
        roleClass: 'tok-input',
        check: (c) => /\bdata_x\s*=/.test(stripComments(c)) && /\bw\s*=/.test(stripComments(c)),
      },
      {
        id: 'b',
        label: 'Add bias b = -1.0',
        roleClass: 'tok-bias',
        check: (c) => /\bb\s*=/.test(stripComments(c)),
      },
      {
        id: 'z',
        label: 'Shift the pre-activation: z = w * x + b',
        roleClass: 'tok-output',
        check: (c) => /\bz\s*=/.test(stripComments(c)),
      },
      {
        id: 'relu',
        label: 'Apply ReLU to compute y_pred',
        roleClass: 'tok-output',
        check: (c) => /\by_pred\s*=/.test(stripComments(c)) && /(if\s+z\s*>|max\s*\(\s*0|\brelu\b)/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-7',
    num: 7,
    filename: 'lesson_07_more_neurons.py',
    title: 'Lesson 7: Add More Neurons (Plain Python Lists)',
    shortLabel: 'More Neurons',
    estMins: 2,
    objective: 'Store a whole layer of neurons in Python lists and watch circles spawn dynamically as your lists grow.',
    sections: [
      {
        heading: 'One neuron gets one hinge. Three neurons get three.',
        body: 'Instead of making variables w1, w2, w3 by hand, put all weights in a Python list weights = [...] and all biases in biases = [...]. Every pair (w, b) is literally one neuron circle seeing the exact same input x.',
        code: 'weights = [0.8, 1.2, -0.5]\nbiases = [0.1, -1.0, 0.4]',
      },
      {
        heading: 'Try editing the list live!',
        body: 'Once you write weights and biases, try adding a 4th number to both lists — watch a 4th neuron circle spawn automatically in the canvas.',
      },
    ],
    placeholder: '# Define x = 2.0, weights = [...], biases = [...], and loop with zip() into outputs',
    cheatCode: `x = 2.0
weights = [0.8, 1.2, -0.5]
biases = [0.1, -1.0, 0.4]

outputs = []
for w, b in zip(weights, biases):
    z = x * w + b
    a = z if z > 0 else 0.0
    outputs.append(round(a, 2))

print("outputs =", outputs)`,
    tasks: [
      {
        id: 'x',
        label: 'Set single input x = 2.0',
        roleClass: 'tok-input',
        check: (c) => /\bx\s*=/.test(stripComments(c)),
      },
      {
        id: 'lists',
        label: 'Create weights = [...] and biases = [...] lists',
        roleClass: 'tok-weight',
        check: (c) => /\bweights\s*=\s*\[/.test(stripComments(c)) && /\bbiases\s*=\s*\[/.test(stripComments(c)),
      },
      {
        id: 'loop',
        label: 'Loop over zip(weights, biases) and collect outputs',
        roleClass: 'tok-output',
        check: (c) => /\boutputs\s*=/.test(stripComments(c)) && /\bfor\b/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-8',
    num: 8,
    filename: 'lesson_08_more_layers.py',
    title: 'Lesson 8: Add Another Layer (Combine ReLU Bends)',
    shortLabel: 'More Layers',
    estMins: 3,
    objective: 'Connect Layer 1 neurons into a Layer 2 output neuron so two straight hinges fold into a tent shape.',
    sections: [
      {
        heading: 'Why 2 layers changes everything',
        body: 'In Lesson 7, our 3 neurons spat out 3 separate numbers. To make a single prediction (or draw ANY shape), add Layer 2: a neuron that reads a1 as its inputs, multiplies by weights w2, adds b2, and sums them into y_pred.',
        code: 'y_pred = sum(a * w for a, w in zip(a1, w2)) + b2',
      },
      {
        heading: 'Watch the tent appear!',
        body: 'In the Curve preview below, Neuron 1 rises after x = 0, Neuron 2 rises steeper after x = 1 with weight -2.0 pulling back down — together they carve an actual triangle tent out of pure ReLU hinges.',
      },
    ],
    placeholder: '# Layer 1: w1, b1 -> a1  |  Layer 2: w2, b2 combine a1 into y_pred',
    cheatCode: `x = 0.7

# Layer 1: 2 ReLU neurons
w1 = [1.0, 1.0]
b1 = [0.0, -1.0]
a1 = []
for w, b in zip(w1, b1):
    z = x * w + b
    a1.append(z if z > 0 else 0.0)

# Layer 2: combine both hidden neurons into 1 output
w2 = [1.0, -2.0]
b2 = 0.0
y_pred = sum(a * w for a, w in zip(a1, w2)) + b2

print(f"a1={a1}, y_pred={y_pred:.2f}")`,
    tasks: [
      {
        id: 'l1',
        label: 'Set Layer 1 lists w1 = [1.0, 1.0] and b1 = [0.0, -1.0]',
        roleClass: 'tok-weight',
        check: (c) => /\bw1\s*=\s*\[/.test(stripComments(c)) && /\bb1\s*=\s*\[/.test(stripComments(c)),
      },
      {
        id: 'a1',
        label: 'Compute hidden ReLU activations list a1',
        roleClass: 'tok-output',
        check: (c) => /\ba1\s*=/.test(stripComments(c)),
      },
      {
        id: 'l2',
        label: 'Set Layer 2 weights w2 = [1.0, -2.0] and b2 = 0.0',
        roleClass: 'tok-weight',
        check: (c) => /\bw2\s*=\s*\[/.test(stripComments(c)) && /\bb2\s*=/.test(stripComments(c)),
      },
      {
        id: 'out',
        label: 'Combine a1 and w2 into final y_pred',
        roleClass: 'tok-output',
        check: (c) => /\b(y_pred|output)\s*=/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-9',
    num: 9,
    filename: 'lesson_09_matrices.py',
    title: 'Lesson 9: Why Matrices? (2D Lists for Batches & Layers)',
    shortLabel: 'Matrices',
    estMins: 2,
    objective: 'Pack multiple data samples and multiple neurons into 2D Python lists (rows × columns) with zero magic.',
    sections: [
      {
        heading: 'Nothing new mathematically — just a tidy grid',
        body: 'When you want to feed 4 inputs at once into 2 neurons, you pack the inputs into a list of lists X (4 rows, 1 feature each) and the layer weights into W1 (1 row, 2 neurons).',
        code: 'X  = [[-1.0], [0.5], [1.0], [2.0]]   # 4 samples × 1 input\nW1 = [[0.8, 1.2]]                    # 1 input × 2 neurons',
      },
      {
        heading: 'Inspect the Matrix Lens on the right',
        body: 'In Matrix Lens, each row of X is one sample and each column of W1 / b1 is literally one neuron circle. Real libraries like NumPy/PyTorch use this exact grid layout — just accelerated in C/GPU so the double loop runs 1000× faster.',
      },
    ],
    placeholder: '# Pack batch X = [[...], ...], W1 = [[0.8, 1.2]], b1 = [[0.1, -1.0]] and compute 2D z1',
    cheatCode: `X = [[-1.0], [0.5], [1.0], [2.0]]
W1 = [[0.8, 1.2]]
b1 = [[0.1, -1.0]]

z1 = []
for row in X:
    out_row = []
    for col in range(len(W1[0])):
        val = row[0] * W1[0][col] + b1[0][col]
        out_row.append(round(val, 2))
    z1.append(out_row)

print("z1 =", z1)`,
    tasks: [
      {
        id: 'X',
        label: 'Create batch 2D list X (4 rows × 1 col)',
        roleClass: 'tok-input',
        check: (c) => /\bX\s*=\s*\[\[/.test(stripComments(c)),
      },
      {
        id: 'W1',
        label: 'Create 2D weight matrix W1 = [[0.8, 1.2]] and bias b1',
        roleClass: 'tok-weight',
        check: (c) => /\bW1\s*=\s*\[\[/.test(stripComments(c)) && /\bb1\s*=\s*\[\[/.test(stripComments(c)),
      },
      {
        id: 'z1',
        label: 'Build output 2D list z1 with nested loops',
        roleClass: 'tok-output',
        check: (c) => /\bz1\s*=/.test(stripComments(c)),
      },
    ],
    sideQuest: { id: 'matrices', label: 'Side Quest: Shapes & Matrix Cheat Sheet' },
  },
  {
    id: 'lesson-10',
    num: 10,
    filename: 'lesson_10_backprop_2layer.py',
    title: 'Lesson 10: Backprop Across 2 Layers (Pure Python)',
    shortLabel: '2L Backprop',
    estMins: 3,
    objective: 'Pass the error gradient backward from output -> w2 -> ReLU -> w1 using the exact same chain rule.',
    sections: [
      {
        heading: 'Forward computes predictions; Backward assigns blame',
        body: 'Lesson 4 backpropped 1 weight. For 2 layers, we just peel the onion backward: first find how much Layer 2 weights w2 caused the error (dw2), pass blame back to hidden outputs (da1), mute dead ReLU neurons (dz1), then update Layer 1 weights dw1 and db1.',
        code: 'da1 = [dloss_dy * w2[j] for j in range(2)]\ndz1 = [da1[j] * (1.0 if z1[j] > 0 else 0.0) for j in range(2)]',
      },
      {
        heading: 'Scrub step-by-step on the right',
        body: 'Notice the coral-red backward arrows walking right-to-left on the network! Scrub Step 1 -> 20 to watch w1, b1, and w2 smoothly pull y_pred toward 2.0.',
      },
    ],
    placeholder: '# 1 -> 2 -> 1 network: forward z1, a1, y_pred, then backprop dw2, da1, dz1, dw1',
    cheatCode: `x = 1.5
y_true = 2.0
lr = 0.05

# 1 -> 2 -> 1 network in plain Python lists
w1 = [0.8, 1.2]
b1 = [0.1, -0.4]
w2 = [0.7, -1.0]
b2 = 0.0

for step in range(1, 21):
    # Forward pass
    z1 = [x * w1[j] + b1[j] for j in range(2)]
    a1 = [z if z > 0 else 0.0 for z in z1]
    y_pred = a1[0] * w2[0] + a1[1] * w2[1] + b2
    loss = (y_pred - y_true) ** 2

    # Backward pass: output layer -> hidden layer
    dloss_dy = 2 * (y_pred - y_true)
    dw2 = [dloss_dy * a1[j] for j in range(2)]
    db2 = dloss_dy

    da1 = [dloss_dy * w2[j] for j in range(2)]
    dz1 = [da1[j] * (1.0 if z1[j] > 0 else 0.0) for j in range(2)]
    dw1 = [dz1[j] * x for j in range(2)]
    db1 = [dz1[j] for j in range(2)]

    # Update all weights & biases downhill
    for j in range(2):
        w2[j] -= lr * dw2[j]
        w1[j] -= lr * dw1[j]
        b1[j] -= lr * db1[j]
    b2 -= lr * db2

    if step in (1, 5, 10, 20):
        print(f"step {step:2d} | y_pred={y_pred:.4f} | loss={loss:.6f}")`,
    tasks: [
      {
        id: 'weights',
        label: 'Define lists w1, b1, w2 and scalars b2, lr',
        roleClass: 'tok-weight',
        check: (c) => /\bw1\s*=/.test(stripComments(c)) && /\bw2\s*=/.test(stripComments(c)) && /\blr\s*=/.test(stripComments(c)),
      },
      {
        id: 'fwd',
        label: 'Forward pass: compute z1, a1, y_pred, and loss',
        roleClass: 'tok-output',
        check: (c) =>
          /\bz1\s*=/.test(stripComments(c)) &&
          /\ba1\s*=/.test(stripComments(c)) &&
          /\by_pred\s*=/.test(stripComments(c)) &&
          /\bloss\s*=/.test(stripComments(c)),
      },
      {
        id: 'bwd',
        label: 'Backward pass: compute dw2, da1, dz1, dw1',
        roleClass: 'tok-loss',
        check: (c) =>
          /\bdw2\s*=/.test(stripComments(c)) &&
          /\bda1\s*=/.test(stripComments(c)) &&
          /\bdz1\s*=/.test(stripComments(c)) &&
          /\bdw1\s*=/.test(stripComments(c)),
      },
      {
        id: 'upd',
        label: 'Update w2, w1, b1, and b2 with lr',
        roleClass: 'tok-lr',
        check: (c) => /w2\[.*\]\s*-=/.test(stripComments(c)) && /w1\[.*\]\s*-=/.test(stripComments(c)),
      },
    ],
  },
  {
    id: 'lesson-11',
    num: 11,
    filename: 'lesson_11_working_mlp.py',
    title: 'Lesson 11: Working MLP Fitting sin(x) in Pure Python',
    shortLabel: 'Working MLP',
    estMins: 3,
    objective: 'Put every piece together — 20 ReLU neurons + backprop + GD in plain lists — and watch it bend to fit sin(x).',
    sections: [
      {
        heading: 'Zero magic libraries — the whole engine in 50 lines',
        body: 'You built every piece of a Multi-Layer Perceptron (MLP): neurons (w * x + b), ReLU hinges, loss, chain-rule backprop, and gradient descent. Now we pack 20 hidden ReLU neurons into plain Python lists and train across 32 points along sin(x).',
        code: 'def forward(x, w1, b1, w2, b2):\n    z1 = [w1[j] * x + b1[j] for j in range(len(w1))]\n    a1 = [relu(z) for z in z1]\n    y_pred = sum(a1[j] * w2[j] for j in range(len(w2))) + b2\n    return z1, a1, y_pred',
      },
      {
        heading: 'Run your pure-Python network live!',
        body: 'Hit Cheat then ▶ Run (takes ~1 second in your browser) to plot your real Python predictions over the true sine wave — or use Train Live on the right to see how hidden neuron count H changes the fit.',
      },
    ],
    placeholder: '# Complete pure-Python MLP fitting sin(x) (hit Cheat to load, or write relu + forward)',
    cheatCode: `import math
import random

random.seed(7)


def relu(z):
    return z if z > 0.0 else 0.0


def forward(x, w1, b1, w2, b2):
    z1 = [w1[j] * x + b1[j] for j in range(len(w1))]
    a1 = [relu(z) for z in z1]
    y_pred = sum(a1[j] * w2[j] for j in range(len(w2))) + b2
    return z1, a1, y_pred


n = 32
xs = [-math.pi + (i / (n - 1)) * 2 * math.pi for i in range(n)]
ys = [math.sin(x) for x in xs]

H = 20
w1 = [random.gauss(0.0, 0.6) for _ in range(H)]
b1 = [random.uniform(-1.5, 1.5) for _ in range(H)]
w2 = [random.gauss(0.0, 0.25) for _ in range(H)]
b2 = 0.0

lr = 0.018

for epoch in range(1, 1201):
    dw1 = [0.0] * H
    db1 = [0.0] * H
    dw2 = [0.0] * H
    db2 = 0.0
    total_loss = 0.0

    for x, y_true in zip(xs, ys):
        z1, a1, y_pred = forward(x, w1, b1, w2, b2)
        diff = y_pred - y_true
        total_loss += diff * diff

        dloss_dy = 2.0 * diff / n
        db2 += dloss_dy
        for j in range(H):
            dw2[j] += a1[j] * dloss_dy
            if z1[j] > 0.0:
                dz = dloss_dy * w2[j]
                dw1[j] += x * dz
                db1[j] += dz

    for j in range(H):
        w1[j] -= lr * dw1[j]
        b1[j] -= lr * db1[j]
        w2[j] -= lr * dw2[j]
    b2 -= lr * db2

    if epoch in (1, 300, 700, 1200):
        print(f"epoch {epoch:4d} | loss={total_loss / n:.6f}")

preds = [forward(x, w1, b1, w2, b2)[2] for x in xs]
for idx in (0, 8, 16, 24, 31):
    print(f"x={xs[idx]:+.2f} | sin={ys[idx]:+.3f} | pred={preds[idx]:+.3f}")`,
    tasks: [
      {
        id: 'funcs',
        label: 'Define relu(z) and forward(x, w1, b1, w2, b2)',
        roleClass: 'tok-output',
        check: (c) => /\bdef\s+relu\b/.test(stripComments(c)) && /\bdef\s+forward\b/.test(stripComments(c)),
      },
      {
        id: 'data',
        label: 'Generate 32 training points xs and target ys = sin(x)',
        roleClass: 'tok-input',
        check: (c) => /\bxs\s*=/.test(stripComments(c)) && /\bys\s*=/.test(stripComments(c)),
      },
      {
        id: 'train',
        label: 'Accumulate gradients dw1, dw2 and update weights in loop',
        roleClass: 'tok-loss',
        check: (c) => /\bdw1\s*=/.test(stripComments(c)) && /\bdw2\s*=/.test(stripComments(c)),
      },
      {
        id: 'preds',
        label: 'Store final predictions in preds and hit ▶ Run!',
        roleClass: 'tok-output',
        check: (c) => /\bpreds\s*=/.test(stripComments(c)),
      },
    ],
  },
];
