import { useEffect, useState } from "react";
import { api, USE_MOCK } from "../../lib/api";
import Card from "../../components/ui/Card";
import { useData } from "../../context/DataContext";
import { modules, labelOf } from "../../config/modules";
import { demoUsers } from "../../data/mock";
import { downloadCsv } from "../../lib/csv";
import { tally } from "../../lib/stats";
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";

const btn = "rounded-lg border border-secondary px-3 py-1.5 text-sm font-medium text-secondary hover:bg-accent/30";

// Sample mode builds the same totals the API returns.
function localTotals(db) {
  const today = new Date().toISOString().slice(0, 10), att = {}, fees = {};
  for (const a of db.attendance) { const r = (att[a.student] ??= { _id: a.student, total: 0, present: 0 }); r.total++; if (a.status === "Present" || a.status === "Late") r.present++; }
  for (const f of db.fees) { const r = (fees[f.student] ??= { _id: f.student, owed: 0, overdue: 0 }); r.owed += f.amount - f.paid; if (f.due < today) r.overdue += f.amount - f.paid; }
  return { attendance: Object.values(att), fees: Object.values(fees) };
}

function StudentReport({ title, head, rows, file }) {
  const { db } = useData();
  const data = rows.map(([id, value]) => { const s = db.students.find((x) => x.id === id); return { no: s?.admissionNo ?? "Unknown", name: s?.name ?? "Unknown", value }; });
  const cols = [{ k: "no", l: "Admission no." }, { k: "name", l: "Student" }, { k: "value", l: head }];
  return (
    <Card title={`${title} (${data.length})`} action={<button className={btn} onClick={() => downloadCsv(file, data, cols)}>Export CSV</button>}>
      <div className="max-h-72 overflow-auto"><table className="w-full text-left text-sm">
        <thead><tr>{cols.map((c) => <th key={c.k} className="py-2 pr-3 font-medium text-secondary">{c.l}</th>)}</tr></thead>
        <tbody>{data.map((r) => <tr key={r.no + r.name} className="border-t border-accent/50">{cols.map((c) => <td key={c.k} className="py-2 pr-3">{r[c.k].toLocaleString()}</td>)}</tr>)}</tbody>
      </table>{!data.length && <p className="py-3 text-sm text-secondary">No students match this report.</p>}</div>
    </Card>
  );
}

const P = "#000080", S = "#6D8196", A = "#ADD8E6", PIE = [P, S, A, "#3b3ba8", "#c9e6f0"];
const nameOf = (list, id) => list.find((x) => x.id === id)?.name ?? "Unknown";
const Empty = () => <p className="py-10 text-center text-sm text-secondary">No data for these filters.</p>;
const Bars = ({ data }) => (!data.length ? <Empty /> : <div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid stroke={A} strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" stroke={S} tick={{ fontSize: 11 }} /><YAxis stroke={S} allowDecimals={false} /><Tooltip /><Bar dataKey="value" fill={P} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>);
const Donut = ({ data }) => (!data.length ? <Empty /> : <div className="h-56"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>{data.map((_, i) => <Cell key={i} fill={PIE[i % 5]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div>);
const field = "rounded-lg border border-accent bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none";

function Overview() {
  const { db } = useData();
  const [dept, setDept] = useState(""), [from, setFrom] = useState(""), [to, setTo] = useState("");
  const pd = Object.fromEntries(db.programs.map((p) => [p.id, p.department]));
  const sd = Object.fromEntries(db.students.map((s) => [s.id, pd[s.program]]));
  const cd = Object.fromEntries(db.academics.map((c) => [c.id, pd[c.program]]));
  const ok = (d) => !dept || d === dept, inR = (d) => (!from || d >= from) && (!to || d <= to);
  const students = db.students.filter((s) => ok(pd[s.program]) && inR(s.joined));
  const fees = db.fees.filter((f) => ok(sd[f.student]) && inR(f.date));
  const att = db.attendance.filter((a) => ok(sd[a.student]) && inR(a.date));
  const billed = fees.reduce((s, f) => s + f.amount, 0), got = fees.reduce((s, f) => s + f.paid, 0);
  const months = Object.entries(fees.reduce((m, f) => { const k = f.date.slice(0, 7); m[k] ??= { name: k, billed: 0, collected: 0 }; m[k].billed += f.amount; m[k].collected += f.paid; return m; }, {})).sort().map(([, v]) => v);
  const sets = [
    ["Enrollment by program", tally(students, (s) => nameOf(db.programs, s.program)), Bars],
    ["Teachers by department", tally(db.teachers.filter((t) => ok(t.department)), (t) => nameOf(db.departments, t.department)), Bars],
    ["Attendance by status", tally(att, (a) => a.status), Donut],
    ["Admissions by status", tally(db.admissions.filter((a) => ok(pd[a.program])), (a) => a.status), Bars],
    ["Examinations by status", tally(db.exams.filter((e) => ok(cd[e.course])), (e) => e.status), Donut],
    ["Learning items by type and status", tally(db.lms.filter((x) => ok(cd[x.course])), (x) => `${x.type} (${x.status})`), Bars],
    ["Success stories by category (all departments)", tally(db.stories, (s) => s.category), Bars],
  ];
  const exportAll = () => downloadCsv("report-summary", [
    ...sets.flatMap(([section, data]) => data.map((d) => ({ section, label: d.name, value: d.value }))),
    ...months.flatMap((m) => [{ section: "Fees billed by month (Rs)", label: m.name, value: m.billed }, { section: "Fees collected by month (Rs)", label: m.name, value: m.collected }]),
  ], [{ k: "section", l: "Report" }, { k: "label", l: "Item" }, { k: "value", l: "Value" }]);
  const totals = [["Students", students.length], ["Billed", `Rs ${billed.toLocaleString()}`], ["Collected", `Rs ${got.toLocaleString()} (${billed ? Math.round((100 * got) / billed) : 0}%)`], ["Outstanding", `Rs ${(billed - got).toLocaleString()}`]];
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-end gap-3">
        <label className="text-sm text-secondary">Department<select value={dept} onChange={(e) => setDept(e.target.value)} className={`${field} mt-1 block`}><option value="">All departments</option>{db.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label className="text-sm text-secondary">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${field} mt-1 block`} /></label>
        <label className="text-sm text-secondary">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${field} mt-1 block`} /></label>
        {(dept || from || to) && <button className={btn} onClick={() => { setDept(""); setFrom(""); setTo(""); }}>Clear filters</button>}
        <button className={`${btn} ml-auto`} onClick={exportAll}>Export summary (CSV)</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{totals.map(([l, v]) => <div key={l} className="rounded-xl border border-accent/60 bg-surface p-4"><p className="text-sm text-secondary">{l}</p><p className="font-serif text-xl font-semibold text-primary">{v}</p></div>)}</div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Fee collection by month">{!months.length ? <Empty /> : <div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={months}><CartesianGrid stroke={A} strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" stroke={S} tick={{ fontSize: 11 }} /><YAxis stroke={S} tickFormatter={(v) => `${v / 1000}k`} /><Tooltip formatter={(v) => `Rs ${v.toLocaleString()}`} /><Legend /><Bar dataKey="billed" fill={A} radius={[6, 6, 0, 0]} /><Bar dataKey="collected" fill={P} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>}</Card>
        {sets.map(([title, data, Chart]) => <Card key={title} title={title}><Chart data={data} /></Card>)}
      </div>
    </div>
  );
}

export function Reports() {
  const { db } = useData();
  const [remote, setRemote] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => { if (!USE_MOCK) api.get("/reports/students").then(({ data }) => setRemote(data)).catch(() => setError(true)); }, []);
  const totals = USE_MOCK ? localTotals(db) : remote;
  const low = (totals?.attendance ?? []).map((r) => [r._id, Math.floor((100 * r.present) / r.total)]).filter((r) => r[1] < 75).sort((a, b) => a[1] - b[1]);
  const late = (totals?.fees ?? []).filter((r) => r.overdue > 0).sort((a, b) => b.overdue - a.overdue).map((r) => [r._id, r.overdue]);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-3xl font-semibold">Reports</h1><button onClick={() => window.print()} className={btn}>Print or save as PDF</button></div>
      <Overview />
      {error ? <p className="text-sm text-red-700">Could not load student reports. Reload the page to try again.</p>
        : !totals ? <p className="text-sm text-secondary">Loading student reports</p>
        : <div className="grid gap-4 xl:grid-cols-2">
          <StudentReport title="Attendance below 75%" head="Attendance %" rows={low} file="low-attendance" />
          <StudentReport title="Overdue fees" head="Overdue (Rs)" rows={late} file="overdue-fees" />
        </div>}
      <Card title="Export any module as a spreadsheet">
        <ul className="divide-y divide-accent/50">{Object.entries(modules).map(([k, m]) => (
          <li key={k} className="flex items-center justify-between py-3 text-sm"><span>{m.title} <span className="text-secondary">({db[m.col].length} records)</span></span><button className={btn} onClick={() => downloadCsv(k, db[m.col].map((r) => ({ ...r, ...Object.fromEntries(m.fields.filter((f) => f.t === "ref").map((f) => [f.k, ((o) => o && labelOf[f.from](o))(db[f.from].find((o) => o.id === r[f.k]))])) })), m.fields)}>Export CSV</button></li>
        ))}</ul>
      </Card>
    </div>
  );
}

export function Settings() {
  const { reset } = useData();
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Roles & settings</h1>
      <Card title="Accounts and roles"><ul className="divide-y divide-accent/50">{demoUsers.map((u) => <li key={u.email} className="flex justify-between py-3 text-sm"><span>{u.name} <span className="text-secondary">{u.email}</span></span><span className="capitalize text-primary">{u.role.replace("_", " ")}</span></li>)}</ul></Card>
      <Card title="Sample data"><p className="mb-3 text-sm text-secondary">Changes are saved in this browser. Restore the original sample records at any time.</p><button onClick={reset} className={btn}>Restore sample data</button></Card>
    </div>
  );
}
