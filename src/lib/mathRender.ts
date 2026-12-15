import katex from 'katex';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderDisplayMath(tex: string): string {
  return katex.renderToString(tex, {
    displayMode: true,
    throwOnError: false,
    strict: false,
  });
}

export function renderInlineMath(tex: string): string {
  return katex.renderToString(tex, {
    displayMode: false,
    throwOnError: false,
    strict: false,
  });
}

// Renders mixed prose containing $inline math$ and `inline code` safely into HTML.
export function renderMathText(text: string): string {
  const tokenRe = /\$([^$\n]+?)\$|`([^`\n]+?)`/g;
  let out = '';
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIdx) {
      out += escapeHtml(text.slice(lastIdx, match.index));
    }
    if (match[1] !== undefined) {
      out += renderInlineMath(match[1]);
    } else if (match[2] !== undefined) {
      out += `<code class="inline-code">${escapeHtml(match[2])}</code>`;
    }
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    out += escapeHtml(text.slice(lastIdx));
  }
  return out;
}
