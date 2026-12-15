// Fastest Nested JSON Flattener to Dotted CSV (make.fun, Node 22).
// One JSON.parse, one flattening pass. Column names are interned
// through a path tree: each tree node caches the provisional column
// index for its dotted path, so repeated schemas never rebuild or
// re-hash a dotted string. A dotted key and the same nested path
// share one column through the name dictionary, consulted only when
// a tree node first becomes a leaf. Rows keep sparse [index, text]
// entries; empty cells (null, empty string) are not stored once the
// column exists. Names are sorted once (JavaScript default order),
// provisional indices remapped, and rows emitted either into a
// reused cell array (dense tables) or as sorted entries joined by
// comma runs (sparse tables), whichever the measured density favors.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const NEEDS_QUOTE = /[",\n\r]/;

function field(s) {
  if (!NEEDS_QUOTE.test(s)) return s;
  // Wrap only, when there is no inner quote to double.
  return s.indexOf('"') < 0 ? '"' + s + '"' : '"' + s.replace(/"/g, '""') + '"';
}

function walk(obj, node, cols, names, ent) {
  const kids = node.k;
  for (const k in obj) {
    const v = obj[k];
    let child = kids[k];
    if (child === undefined) {
      child = { k: Object.create(null), c: -1, n: node.n ? node.n + '.' + k : k };
      kids[k] = child;
    }
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, child, cols, names, ent);
      continue;
    }
    let idx = child.c;
    if (idx < 0) {
      idx = cols[child.n];
      if (idx === undefined) {
        idx = names.length;
        cols[child.n] = idx;
        names.push(child.n);
      }
      child.c = idx;
    }
    const t = typeof v;
    if (t === 'string') {
      if (v !== '') ent.push(idx, field(v));
    } else if (t === 'number') {
      ent.push(idx, '' + v);
    } else if (t === 'boolean') {
      ent.push(idx, v ? 'true' : 'false');
    } else if (v !== null) {
      ent.push(idx, field(JSON.stringify(v))); // array, kept compact
    }
    // null: column named above, cell stays empty, nothing stored
  }
}

const inputName = readdirSync('/input')[0];
const data = JSON.parse(readFileSync('/input/' + inputName, 'utf8'));

const cols = Object.create(null);
const names = [];
const root = { k: Object.create(null), c: -1, n: '' };
const rows = new Array(data.length);
let stored = 0;
for (let r = 0; r < data.length; r++) {
  const ent = [];
  rows[r] = ent;
  walk(data[r], root, cols, names, ent);
  stored += ent.length;
}

const sorted = names.slice().sort();
const remap = new Int32Array(names.length);
for (let j = 0; j < sorted.length; j++) remap[cols[sorted[j]]] = j;

// Rewrite provisional indices to final column positions in place, so
// both emit paths below read them directly with no remap lookup.
for (let r = 0; r < rows.length; r++) {
  const ent = rows[r];
  for (let i = 0; i < ent.length; i += 2) ent[i] = remap[ent[i]];
}

const n = names.length;
let out = sorted.map(field).join(',') + '\n';
const perRow = rows.length ? stored / 2 / rows.length : 0;

if (n > 24 && perRow < n * 0.05) {
  // Sparse: sort each row's few entries, fill the gaps with commas.
  for (let r = 0; r < rows.length; r++) {
    const ent = rows[r];
    const m = ent.length / 2;
    if (m === 0) {
      out += ','.repeat(n - 1) + '\n';
      continue;
    }
    const pairs = new Array(m);
    for (let i = 0, j = 0; i < ent.length; i += 2, j++) {
      pairs[j] = [ent[i], ent[i + 1]];
    }
    pairs.sort((a, b) => a[0] - b[0]);
    let line = '';
    let prev = -1;
    for (let j = 0; j < m; j++) {
      const f = pairs[j][0];
      line += ','.repeat(j ? f - prev : f) + pairs[j][1];
      prev = f;
    }
    if (prev < n - 1) line += ','.repeat(n - 1 - prev);
    out += line + '\n';
  }
} else {
  // Dense: one reused cell array, reset only the cells just written.
  const cells = new Array(n).fill('');
  for (let r = 0; r < rows.length; r++) {
    const ent = rows[r];
    for (let i = 0; i < ent.length; i += 2) cells[ent[i]] = ent[i + 1];
    out += cells.join(',') + '\n';
    for (let i = 0; i < ent.length; i += 2) cells[ent[i]] = '';
  }
}

writeFileSync('/output/' + inputName.replace(/\.in$/, '.out'), out);
