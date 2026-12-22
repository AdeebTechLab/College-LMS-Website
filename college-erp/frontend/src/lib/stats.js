// Count rows by a key function: [{ name, value }] ready for charts.
export const tally = (rows, key) => Object.entries(rows.reduce((m, r) => { const k = key(r); m[k] = (m[k] || 0) + 1; return m; }, {})).map(([name, value]) => ({ name, value }));
