export function downloadCsv(name, rows, cols) {
  const q = (v) => `"${String(v ?? "").replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;
  const text = [cols.map((c) => q(c.l)).join(","), ...rows.map((r) => cols.map((c) => q(r[c.k])).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = `${name}.csv`;
  a.click();
}
