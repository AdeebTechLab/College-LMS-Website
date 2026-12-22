import Card from "../components/ui/Card";
import StatCard from "../components/ui/StatCard";
import { useData } from "../context/DataContext";
import { USE_MOCK } from "../lib/api";

const rate = (rows) => (rows.length ? `${Math.round((100 * rows.filter((a) => a.status === "Present" || a.status === "Late").length) / rows.length)}%` : "No data");
const owed = (rows) => `Rs ${rows.reduce((s, f) => s + f.amount - f.paid, 0).toLocaleString()}`;

export default function RoleDashboard({ portal }) {
  const { db } = useData();
  const family = portal !== "teacher";
  // The API already limits records to the signed-in family; sample mode picks the same demo students.
  const kids = !family ? [] : USE_MOCK ? db.students.slice(0, portal === "parent" ? 2 : 1) : db.students;
  const ids = new Set(kids.map((k) => k.id));
  const att = family ? db.attendance.filter((a) => ids.has(a.student)) : db.attendance;
  const fees = db.fees.filter((f) => ids.has(f.student));
  const courses = db.academics.filter((c) => !family || kids.some((k) => k.program === c.program && k.semester === c.semester));
  const results = db.exams.filter((e) => e.status === "Published" && courses.some((c) => c.id === e.course));
  const stats = family
    ? [["Attendance", rate(att), "All recorded classes", "attendance"], ["Fees due", owed(fees), `${fees.filter((f) => f.status !== "Paid").length} open invoices`, "fees"], ["Published results", results.length, "Current courses", "exams"], ["Courses", courses.length, "Current semester", "teachers"]]
    : [["Courses", courses.length, "All programs", "teachers"], ["Class attendance", rate(att), "All sessions", "attendance"], ["Exams awaiting results", db.exams.filter((e) => e.status !== "Published").length, "Not yet published", "exams"], ["Draft materials", db.lms.filter((x) => x.status === "Draft").length, "Not visible to students", "admissions"]];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold capitalize">{portal} dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value, note, icon], i) => <StatCard key={label} {...{ label, value, note, icon }} index={i} />)}</div>
      {portal === "parent" && <Card title="Your children"><ul className="divide-y divide-accent/50">{kids.map((k) => <li key={k.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="font-medium text-primary">{k.name}, semester {k.semester}</span><span>Attendance {rate(att.filter((a) => a.student === k.id))}. Fees due {owed(fees.filter((f) => f.student === k.id))}.</span></li>)}</ul></Card>}
      <Card title="Announcements">
        <ul className="divide-y divide-accent/50">{db.announcements.filter((a) => ["All", `${portal[0].toUpperCase()}${portal.slice(1)}s`].includes(a.audience)).slice(0, 5).map((a) => <li key={a.id} className="py-3 text-sm"><span className="font-medium text-primary">{a.title}</span><span className="ml-2 text-secondary">{a.date}</span><p className="mt-1">{a.body}</p></li>)}</ul>
      </Card>
    </div>
  );
}
