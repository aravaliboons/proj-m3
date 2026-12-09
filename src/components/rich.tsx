import React from 'react';

// Turns simple math markup into real superscripts/subscripts:
//   e^(−Ea/RT) → e with "−Ea/RT" raised   (parentheses may nest)
//   [A]^½, [B]^3/2, mol^−½  → raised token (stops at space, brackets or parentheses)
//   Z_AB, Z_(AB)            → lowered capitals / group
// Text without ^ or _ comes back unchanged.
const SUP: React.CSSProperties = {fontSize: '0.62em', position: 'relative', top: '-0.55em', marginLeft: '0.04em'};
const SUB: React.CSSProperties = {fontSize: '0.62em', position: 'relative', top: '0.3em', marginLeft: '0.02em'};

export const rich = (text: string): React.ReactNode => {
  if (!text || (!text.includes('^') && !/_[A-Z(]/.test(text))) return text;
  const out: React.ReactNode[] = [];
  let buf = '';
  let i = 0;
  let key = 0;
  const flush = () => {
    if (buf) out.push(buf);
    buf = '';
  };
  const group = (start: number): [string, number] => {
    // text[start] === '(' → return inner text and index after the matching ')'
    let depth = 0;
    for (let j = start; j < text.length; j++) {
      if (text[j] === '(') depth++;
      else if (text[j] === ')') {
        depth--;
        if (depth === 0) return [text.slice(start + 1, j), j + 1];
      }
    }
    return [text.slice(start + 1), text.length];
  };
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1] ?? '';
    if (ch === '^' && next) {
      let inner: string;
      if (next === '(') [inner, i] = group(i + 1);
      else {
        const m = /^[^\s[\]()]+/.exec(text.slice(i + 1));
        inner = m ? m[0] : '';
        i += 1 + inner.length;
      }
      flush();
      out.push(<span key={key++} style={SUP}>{inner}</span>);
      continue;
    }
    if (ch === '_' && (next === '(' || /[A-Z]/.test(next))) {
      let inner: string;
      if (next === '(') [inner, i] = group(i + 1);
      else {
        const m = /^[A-Z]+/.exec(text.slice(i + 1));
        inner = m ? m[0] : '';
        i += 1 + inner.length;
      }
      flush();
      out.push(<span key={key++} style={SUB}>{inner}</span>);
      continue;
    }
    buf += ch;
    i++;
  }
  flush();
  return <>{out}</>;
};
