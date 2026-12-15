// Role-aware Python syntax tokenizer using the synced 5-role NN variable palette.

const INPUT_VARS = new Set(['x', 'X', 'row']);
const WEIGHT_VARS = new Set(['w', 'w1', 'w2', 'W1', 'W2', 'w_try']);
const BIAS_VARS = new Set(['b', 'b1', 'b2']);
const OUTPUT_VARS = new Set([
  'z',
  'z1',
  'Z1',
  'a1',
  'relu',
  'forward',
  'y_pred',
  'Y_pred',
  'out',
  'dot',
]);
const LOSS_VARS = new Set([
  'loss',
  'loss_try',
  'dloss_dy',
  'dw',
  'db',
  'dz1',
  'da1',
  'dw1',
  'db1',
  'dw2',
  'db2',
  'kept',
  'wasted',
]);
const LR_VARS = new Set(['lr']);
const TARGET_VARS = new Set(['y_true', 'Y_true']);
const KEYWORDS = new Set([
  'import',
  'as',
  'from',
  'for',
  'in',
  'if',
  'else',
  'elif',
  'def',
  'return',
  'print',
  'range',
  'zip',
  'len',
  'float',
  'int',
  'max',
  'sum',
  'round',
  'True',
  'False',
  'None',
]);

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function classifyIdent(ident: string): string | null {
  if (INPUT_VARS.has(ident)) return 'tok-input';
  if (WEIGHT_VARS.has(ident)) return 'tok-weight';
  if (BIAS_VARS.has(ident)) return 'tok-bias';
  if (OUTPUT_VARS.has(ident)) return 'tok-output';
  if (LOSS_VARS.has(ident)) return 'tok-loss';
  if (LR_VARS.has(ident)) return 'tok-lr';
  if (TARGET_VARS.has(ident)) return 'tok-target';
  if (KEYWORDS.has(ident)) return 'tok-kw';
  return null;
}

const TOKEN_RE =
  /(#[^\n]*)|([furbFURB]?(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

export function highlightRolePython(code: string): string {
  if (!code) return '';
  let out = '';
  let lastIdx = 0;

  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(code)) !== null) {
    if (match.index > lastIdx) {
      out += escapeHtml(code.slice(lastIdx, match.index));
    }
    const [full, comment, str, num, ident] = match;
    if (comment) {
      out += `<span class="tok-comment">${escapeHtml(comment)}</span>`;
    } else if (str) {
      out += `<span class="tok-str">${escapeHtml(str)}</span>`;
    } else if (num) {
      out += `<span class="tok-num">${escapeHtml(num)}</span>`;
    } else if (ident) {
      const cls = classifyIdent(ident);
      out += cls ? `<span class="${cls}">${escapeHtml(ident)}</span>` : escapeHtml(ident);
    } else {
      out += escapeHtml(full);
    }
    lastIdx = match.index + full.length;
  }

  if (lastIdx < code.length) {
    out += escapeHtml(code.slice(lastIdx));
  }
  // Trailing newline keeps pre height aligned with textarea when code ends with \n
  if (code.endsWith('\n')) {
    out += ' ';
  }
  return out;
}
