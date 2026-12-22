import { Link } from "react-router-dom";
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import Card from "../../components/ui/Card";
import StatCard from "../../components/ui/StatCard";
import { tally } from "../../lib/stats";
import { useData } from "../../context/DataContext";

const P = "#000080", S = "#6D8196", A = "#ADD8E6", pie = [P, S, A, "#3b3ba8", "#c9e6f0"];
const Chart = ({ children }) => <div className="h-64"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
const Donut = ({ data }) => (data.length ? <Chart><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>{data.map((_, i) => <Cell key={i} fill={pie[i % 5]} />)}</Pie><Tooltip /><Legend /></PieChart></Chart> : <p className="py-10 text-center text-sm text-secondary">No records yet.</p>);
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const group = (rows, key, fn) => { const m = {}; rows.forEach((r) => (m[key(r)] ??= []).push(r)); return Object.entries(m).sort().map(([k, v]) => ({ k: k.slice(-5), ...fn(v) })); };
const present = (x) => x.status === "Present" || x.status === "Late";
const pct = (v) => Math.round((100 * v.filter(present).length) / Math.max(1, v.length));
export const quick = [["Add student", "students"], ["Mark attendance", "attendance"], ["New invoice", "fees"], ["New announcement", "announcements"]];

export default function Dashboard() {
  const { db } = useData();
  const last = db.attendance.map((a) => a.date).sort().at(-1);
  const collected = sum(db.fees, (f) => f.paid), owed = sum(db.fees, (f) => f.amount - f.paid);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = db.exams.filter((e) => e.status === "Scheduled" && e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const overdue = db.fees.filter((f) => f.status !== "Paid" && f.due < today).sort((a, b) => a.due.localeCompare(b.due));
  const stats = [
    { label: "Students", value: db.students.filter((s) => s.status === "Active").length, note: `${db.students.length} on record`, icon: "students" },
    { label: "Teachers", value: db.teachers.length, note: `${db.departments.length} departments`, icon: "teachers" },
    { label: "Courses", value: db.academics.length, note: `${db.programs.length} programs`, icon: "exams" },
    { label: "Attendance (latest day)", value: last ? `${pct(db.attendance.filter((a) => a.date === last))}%` : "No data", note: last || "No records", icon: "attendance" },
    { label: "Fees collected", value: `Rs ${collected.toLocaleString()}`, note: `${db.fees.filter((f) => f.status === "Paid").length} paid invoices`, icon: "fees" },
    { label: "Outstanding fees", value: `Rs ${owed.toLocaleString()}`, note: `${db.fees.filter((f) => f.status !== "Paid").length} open invoices`, icon: "fees" },
    { label: "Pending applications", value: db.admissions.filter((a) => ["Submitted", "Under Review", "Documents Required"].includes(a.status)).length, note: "Need action", icon: "admissions" },
    { label: "Upcoming exams", value: upcoming.length, note: "Scheduled", icon: "exams" },
  ];
  const enrol = group(db.students, (r) => r.joined.slice(0, 7), (v) => ({ students: v.length })).slice(-6);
  const att = group(db.attendance, (r) => r.date, (v) => ({ rate: pct(v) })).slice(-6);
  const feeTrend = group(db.fees, (r) => r.date.slice(0, 7), (v) => ({ collected: Math.round(sum(v, (x) => x.paid) / 1000), pending: Math.round(sum(v, (x) => x.amount - x.paid) / 1000) })).slice(-6);
  const progDept = Object.fromEntries(db.programs.map((p) => [p.id, p.department]));
  const deptName = Object.fromEntries(db.departments.map((d) => [d.id, d.name]));
  const depts = Object.entries(db.students.reduce((m, s) => { const n = deptName[progDept[s.program]] || "Unassigned"; return { ...m, [n]: (m[n] || 0) + 1 }; }, {})).map(([name, value]) => ({ name, value }));
  const lists = [
    ["Recent admissions", db.admissions.slice(0, 5).map((a) => `${a.applicant}: ${a.status}`), "admissions"],
    ["Latest announcements", db.announcements.slice(0, 5).map((a) => a.title), "announcements"],
    ["Upcoming exams", upcoming.slice(0, 5).map((e) => `${e.title} (${e.date})`), "exams"],
    ["Overdue invoices", overdue.slice(0, 5).map((f) => `${f.invoice}: Rs ${(f.amount - f.paid).toLocaleString()}, due ${f.due}`), "fees"],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-semibold">Dashboard</h1><p className="text-secondary">Live figures from the records in this system.</p></div>
        <div className="flex flex-wrap gap-2">{quick.map(([l, m]) => <Link key={l} to={`/admin/${m}?new=1`} className="rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white hover:bg-primary/90">{l}</Link>)}</div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((s, i) => <StatCard key={s.label} {...s} index={i} />)}</div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Enrollment by month"><Chart><BarChart data={enrol}><CartesianGrid stroke={A} strokeDasharray="3 3" vertical={false} /><XAxis dataKey="k" stroke={S} /><YAxis stroke={S} allowDecimals={false} /><Tooltip /><Bar dataKey="students" fill={P} radius={[6, 6, 0, 0]} /></BarChart></Chart></Card>
        <Card title="Attendance rate (%)"><Chart><LineChart data={att}><CartesianGrid stroke={A} strokeDasharray="3 3" vertical={false} /><XAxis dataKey="k" stroke={S} /><YAxis domain={[0, 100]} stroke={S} /><Tooltip /><Line dataKey="rate" stroke={P} strokeWidth={2.5} dot={{ r: 4, fill: P }} /></LineChart></Chart></Card>
        <Card title="Fees by month (Rs thousands)"><Chart><BarChart data={feeTrend}><CartesianGrid stroke={A} strokeDasharray="3 3" vertical={false} /><XAxis dataKey="k" stroke={S} /><YAxis stroke={S} /><Tooltip /><Legend /><Bar dataKey="collected" fill={P} radius={[6, 6, 0, 0]} /><Bar dataKey="pending" fill={A} radius={[6, 6, 0, 0]} /></BarChart></Chart></Card>
        <Card title="Attendance overview (latest day)"><Donut data={tally(db.attendance.filter((a) => a.date === last), (a) => a.status)} /></Card>
        <Card title="Invoice status"><Donut data={tally(db.fees, (f) => f.status)} /></Card>
        <Card title="Students by department"><Chart><PieChart><Pie data={depts} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>{depts.map((_, i) => <Cell key={i} fill={pie[i % 5]} />)}</Pie><Tooltip /><Legend /></PieChart></Chart></Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {lists.map(([t, items, m]) => <Card key={t} title={t} action={<Link to={`/admin/${m}`} className="text-sm font-medium text-primary hover:underline">View all</Link>}><ul className="divide-y divide-accent/50">{items.length ? items.map((x) => <li key={x} className="py-2.5 text-sm">{x}</li>) : <li className="py-2.5 text-sm text-secondary">Nothing to show yet.</li>}</ul></Card>)}
      </div>
    </div>
  );
}
