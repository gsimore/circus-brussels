/*
 * Line diff by longest common subsequence. Timetable pages are a few hundred lines, so
 * the quadratic table is small.
 */
export function diffLines(oldText, newText) {
  const a = oldText.split('\n');
  const b = newText.split('\n');
  const n = a.length;
  const m = b.length;
  const lcs = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ op: ' ', line: a[i] });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      out.push({ op: '-', line: a[i++] });
    } else {
      out.push({ op: '+', line: b[j++] });
    }
  }
  while (i < n) out.push({ op: '-', line: a[i++] });
  while (j < m) out.push({ op: '+', line: b[j++] });
  return out;
}

/* Changed lines with one line of context, as a unified-diff-style block. */
export function formatDiff(ops, context = 1) {
  const keep = new Set();
  ops.forEach((o, k) => {
    if (o.op !== ' ') for (let c = k - context; c <= k + context; c++) keep.add(c);
  });
  const lines = [];
  let last = -2;
  ops.forEach((o, k) => {
    if (!keep.has(k)) return;
    if (k !== last + 1 && lines.length) lines.push('…');
    lines.push(`${o.op} ${o.line}`);
    last = k;
  });
  return lines.join('\n');
}
