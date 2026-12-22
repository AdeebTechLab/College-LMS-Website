import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, USE_MOCK } from "../../lib/api";
import { useData } from "../../context/DataContext";
import { usePublic, useTitle } from "../../lib/site";

export const box = "rounded-xl border border-accent bg-surface p-6";
const input = "w-full rounded-lg border border-secondary/50 bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-accent";
const Page = ({ title, intro, children }) => (
  <main id="main" className="mx-auto max-w-6xl px-5 py-12">
    <h1 className="text-4xl font-semibold">{title}</h1>
    {intro && <p className="mt-3 max-w-2xl text-lg text-secondary">{intro}</p>}
    <div className="mt-8">{children}</div>
  </main>
);
const Wait = ({ s }) => (s.error ? <p role="alert" className="text-red-700">This page could not load. Refresh to try again.</p> : !s.ready ? <p className="text-secondary">Loading</p> : null);
const deptName = (s, id) => s.departments.find((d) => d.id === id)?.name ?? "";

export function About() {
  useTitle("About us", "The history, mission, vision and campus facilities of Meridian College.");
  return (
    <Page title="About Meridian College" intro="A teaching-first college where students work on real problems alongside faculty.">
      <div className="grid gap-4 md:grid-cols-2">
        <section className={box}><h2 className="text-2xl font-semibold">Mission</h2><p className="mt-2">To give every student a rigorous education, honest guidance and the practical experience to build a career or continue into research.</p></section>
        <section className={box}><h2 className="text-2xl font-semibold">Vision</h2><p className="mt-2">To be the college employers and universities trust for graduates who can do the work, not just describe it.</p></section>
        <section className={box}><h2 className="text-2xl font-semibold">History</h2><ol className="mt-2 space-y-2 text-sm"><li><b className="text-primary">1998</b> Founded with 120 students and two departments.</li><li><b className="text-primary">2009</b> Engineering and Sciences campus opened.</li><li><b className="text-primary">2018</b> Graduate programs and research labs added.</li><li><b className="text-primary">2026</b> Fully digital admissions, fees and results.</li></ol></section>
        <section className={box}><h2 className="text-2xl font-semibold">Campus facilities</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm"><li>Central library with 24-hour study hall</li><li>Computing, electronics and physics laboratories</li><li>Sports ground, gymnasium and cafeteria</li><li>Transport service across the city</li></ul></section>
      </div>
    </Page>
  );
}

export function Departments() {
  useTitle("Departments", "Academic departments, their heads and the programs they run.");
  const s = usePublic();
  return (
    <Page title="Departments" intro="Each department runs its own programs, labs and research groups."><Wait s={s} />
      <div className="grid gap-4 sm:grid-cols-2">{s.departments.map((d) => (
        <article key={d.id} className={box}><h2 className="text-xl font-semibold">{d.name}</h2><p className="mt-1 text-sm text-secondary">{d.head ? `Head: ${d.head}` : "Head to be announced"}</p>
          <p className="mt-3 text-sm">{s.programs.filter((p) => p.department === d.id).map((p) => p.name).join(", ") || "No programs listed yet."}</p></article>
      ))}</div>
    </Page>
  );
}

export function Programs() {
  useTitle("Programs", "Undergraduate and graduate programs offered at Meridian College.");
  const s = usePublic();
  return (
    <Page title="Academic programs" intro="Choose a program, then apply online. You can track your application with your reference number."><Wait s={s} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{s.programs.map((p) => (
        <article key={p.id} className={box}><h2 className="text-xl font-semibold">{p.name}</h2><p className="mt-1 text-sm text-secondary">{p.degree} degree, {p.duration} years</p><p className="mt-2 text-sm">{deptName(s, p.department)}</p>
          <Link to="/admissions" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">Apply to this program</Link></article>
      ))}</div>
    </Page>
  );
}

export function Faculty() {
  useTitle("Faculty directory", "Meet the teaching faculty of Meridian College.");
  const s = usePublic();
  const [q, setQ] = useState(""), [d, setD] = useState("");
  const list = s.faculty.filter((t) => (!d || t.department === d) && `${t.name} ${t.qualification}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page title="Faculty directory" intro="Our teachers are practitioners as well as academics."><Wait s={s} />
      <div className="mb-5 flex flex-wrap gap-3">
        <input aria-label="Search faculty" placeholder="Search by name or qualification" value={q} onChange={(e) => setQ(e.target.value)} className={`${input} max-w-xs`} />
        <select aria-label="Department" value={d} onChange={(e) => setD(e.target.value)} className={`${input} max-w-xs`}><option value="">All departments</option>{s.departments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((t) => <article key={t.id} className={box}><h2 className="text-lg font-semibold">{t.name}</h2><p className="text-sm text-secondary">{deptName(s, t.department)}</p><p className="mt-2 text-sm">{t.qualification}</p></article>)}</div>
      {s.ready && !list.length && <p className="text-secondary">No faculty match your search.</p>}
    </Page>
  );
}

export function Stories() {
  useTitle("Success stories", "Achievements of Meridian College students and alumni.");
  const s = usePublic();
  const [q, setQ] = useState(""), [d, setD] = useState(""), [y, setY] = useState(""), [c, setC] = useState("");
  const uniq = (k) => [...new Set(s.stories.map((x) => x[k]))].sort();
  const list = s.stories.filter((x) => (!d || x.department === d) && (!y || String(x.year) === y) && (!c || x.category === c) && `${x.name} ${x.title} ${x.story ?? ""}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (b.featured === "Yes") - (a.featured === "Yes"));
  const sel = (label, v, set, k) => <select aria-label={label} value={v} onChange={(e) => set(e.target.value)} className={`${input} max-w-[11rem]`}><option value="">{label}</option>{uniq(k).map((o) => <option key={o}>{o}</option>)}</select>;
  return (
    <Page title="Success stories" intro="Scholarships, startups, championships and careers built by our graduates."><Wait s={s} />
      <div className="mb-5 flex flex-wrap gap-3"><input aria-label="Search stories" placeholder="Search stories" value={q} onChange={(e) => setQ(e.target.value)} className={`${input} max-w-xs`} />{sel("All departments", d, setD, "department")}{sel("All years", y, setY, "year")}{sel("All categories", c, setC, "category")}</div>
      <div className="grid gap-4 md:grid-cols-3">{list.map((x) => (
        <article key={x.id} className="rounded-xl bg-accent/30 p-6">{x.featured === "Yes" && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">Featured</p>}
          <h2 className="text-lg font-semibold">{x.name}</h2><p className="text-sm text-secondary">{x.department}, {x.year} · {x.category}</p><p className="mt-3">{x.title}</p>
          <Link to={`/success-stories/${x.id}`} className="mt-3 inline-block text-sm font-medium text-primary hover:underline">Read the story</Link></article>
      ))}</div>
      {s.ready && !list.length && <p className="text-secondary">No stories match these filters.</p>}
    </Page>
  );
}

export function Story() {
  const { id } = useParams();
  const s = usePublic();
  const x = s.stories.find((v) => v.id === id);
  useTitle(x ? x.name : "Success story", x?.title);
  return (
    <Page title={x ? x.name : "Success story"}><Wait s={s} />
      {x ? <article className={`${box} max-w-2xl`}><p className="text-sm text-secondary">{x.department}, class of {x.year} · {x.category}</p><h2 className="mt-2 text-2xl font-semibold">{x.title}</h2><p className="mt-4">{x.story || "The full story will be added soon."}</p></article>
        : s.ready && <p>That story is not available. <Link to="/success-stories" className="font-medium text-primary underline">See all stories</Link></p>}
    </Page>
  );
}

export function News() {
  useTitle("News and announcements", "Latest announcements from Meridian College.");
  const s = usePublic();
  return (
    <Page title="News and announcements"><Wait s={s} />
      <ul className="space-y-4">{s.news.map((n) => <li key={n.id} className={box}><h2 className="text-xl font-semibold">{n.title}</h2><p className="text-sm text-secondary">{n.date}</p><p className="mt-2">{n.body}</p></li>)}</ul>
      {s.ready && !s.news.length && <p className="text-secondary">No announcements yet.</p>}
    </Page>
  );
}

export function Contact() {
  useTitle("Contact us", "Address, email and an inquiry form for Meridian College.");
  const { add } = useData();
  const [f, setF] = useState({ name: "", email: "", message: "" });
  const [state, setState] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setState("sending");
    try {
      if (USE_MOCK) { if (f.message.trim().length < 10) throw new Error("Message must be at least 10 characters."); await add("inquiries", { ...f, status: "New" }); } else await api.post("/public/inquiries", f);
      setState("sent"); setF({ name: "", email: "", message: "" });
    } catch (err) { setState(err.response?.data?.message || err.message || "Could not send your message. Please try again."); }
  };
  return (
    <Page title="Contact us" intro="Questions about programs, fees or admissions? We reply within two working days.">
      <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
        <section className={box}><h2 className="text-xl font-semibold">Visit or write</h2><p className="mt-3 text-sm">Meridian College<br />12 University Road<br />admissions@meridian.edu</p><p className="mt-3 text-sm text-secondary">Office hours: Monday to Friday, 9:00 to 17:00.</p></section>
        <form onSubmit={submit} className={`${box} space-y-4`}>
          {[["name", "Your name", "text"], ["email", "Email", "email"]].map(([k, l, t]) => <div key={k}><label htmlFor={k} className="mb-1 block text-sm font-medium text-primary">{l}</label><input id={k} type={t} required value={f[k]} onChange={set(k)} className={input} /></div>)}
          <div><label htmlFor="message" className="mb-1 block text-sm font-medium text-primary">Message</label><textarea id="message" rows={4} required minLength={10} value={f.message} onChange={set("message")} className={input} /></div>
          <button disabled={state === "sending"} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60">{state === "sending" ? "Sending" : "Send message"}</button>
          {state === "sent" && <p role="status" className="rounded-lg bg-accent/40 p-3 text-sm text-primary">Thank you. Your message has been sent.</p>}
          {state && !["sent", "sending"].includes(state) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state}</p>}
        </form>
      </div>
    </Page>
  );
}
