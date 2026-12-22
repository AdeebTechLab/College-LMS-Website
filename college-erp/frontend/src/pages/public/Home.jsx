import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { usePublic, useTitle } from "../../lib/site";
import { box } from "./Site";

const More = ({ to, children }) => <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">{children}<ArrowRight size={14} /></Link>;
const Section = ({ title, to, more, tint, children }) => (
  <section className={tint ? "bg-surface py-14" : "py-14"}><div className="mx-auto max-w-6xl px-5">
    <div className="mb-6 flex items-end justify-between gap-3"><h2 className="text-3xl font-semibold">{title}</h2>{to && <More to={to}>{more}</More>}</div>{children}
  </div></section>
);

export default function Home() {
  useTitle("Home", "Meridian College: undergraduate and graduate programs, admissions, faculty and the student portal.");
  const s = usePublic();
  const dn = (id) => s.departments.find((d) => d.id === id)?.name ?? "";
  const stories = [...s.stories].sort((a, b) => (b.featured === "Yes") - (a.featured === "Yes")).slice(0, 3);
  return (
    <main id="main">
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1.4fr_1fr] lg:py-24">
        <div>
          <h1 className="text-4xl font-semibold leading-tight sm:text-6xl">Learn where your work is taken seriously.</h1>
          <p className="mt-5 max-w-xl text-lg text-secondary">Meridian College offers degrees in computing, business, engineering and science, taught by faculty who still do the work they teach.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to="/admissions" className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-medium text-white hover:bg-primary/90">Apply for Fall 2027 <ArrowRight size={18} /></Link><Link to="/programs" className="rounded-lg border border-primary px-6 py-3 font-medium text-primary hover:bg-accent/40">Explore programs</Link></div>
        </div>
        <aside className="self-start rounded-2xl bg-primary p-7 text-white">
          <h2 className="font-serif text-xl text-white">Admissions dates</h2>
          <dl className="mt-4 space-y-4 text-sm">{[["Applications open", "1 January 2027"], ["Entry test", "20 February 2027"], ["Applications close", "15 March 2027"], ["Classes begin", "6 September 2027"]].map(([k, v]) => <div key={k} className="flex justify-between border-b border-white/20 pb-3"><dt className="text-accent">{k}</dt><dd>{v}</dd></div>)}</dl>
        </aside>
      </section>

      <Section title="Mission and vision" to="/about" more="About the college" tint>
        <div className="grid gap-4 md:grid-cols-2"><div className={box}><h3 className="text-xl font-semibold">Mission</h3><p className="mt-2">A rigorous education, honest guidance and practical experience for every student.</p></div><div className={box}><h3 className="text-xl font-semibold">Vision</h3><p className="mt-2">Graduates that employers and universities trust to do the work.</p></div></div>
      </Section>

      <Section title="Departments" to="/departments" more="All departments">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{s.departments.slice(0, 6).map((d) => <article key={d.id} className={box}><h3 className="text-lg font-semibold">{d.name}</h3><p className="mt-1 text-sm text-secondary">{s.programs.filter((p) => p.department === d.id).length} programs</p></article>)}</div>
      </Section>

      <Section title="Programs" to="/programs" more="All programs" tint>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{s.programs.slice(0, 4).map((p) => <article key={p.id} className="rounded-xl border border-accent p-5"><h3 className="text-lg font-semibold">{p.name}</h3><p className="mt-1 text-sm text-secondary">{p.degree}, {p.duration} years</p></article>)}</div>
      </Section>

      <Section title="Faculty" to="/faculty" more="Faculty directory">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{s.faculty.slice(0, 4).map((t) => <article key={t.id} className={box}><h3 className="font-semibold">{t.name}</h3><p className="text-sm text-secondary">{dn(t.department)}</p></article>)}</div>
      </Section>

      <Section title="News" to="/news" more="All news" tint>
        <ul className="grid gap-4 md:grid-cols-3">{s.news.slice(0, 3).map((n) => <li key={n.id} className="rounded-xl border border-accent p-5"><h3 className="font-semibold">{n.title}</h3><p className="text-sm text-secondary">{n.date}</p></li>)}</ul>
      </Section>

      <Section title="Success stories" to="/success-stories" more="All stories">
        <div className="grid gap-4 md:grid-cols-3">{stories.map((x) => <article key={x.id} className="rounded-xl bg-accent/30 p-6"><h3 className="text-lg font-semibold">{x.name}</h3><p className="text-sm text-secondary">{x.department}, {x.year}</p><p className="mt-3">{x.title}</p><Link to={`/success-stories/${x.id}`} className="mt-3 inline-block text-sm font-medium text-primary hover:underline">Read the story</Link></article>)}</div>
        {s.ready && !stories.length && <p className="text-secondary">No stories published yet.</p>}
      </Section>
    </main>
  );
}
