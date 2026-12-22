import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { useData } from "../../context/DataContext";
import { api, USE_MOCK } from "../../lib/api";

const field = "w-full rounded-lg border border-secondary/50 px-3 py-2.5 focus:border-primary focus:outline-none focus:ring-2 focus:ring-accent";

export default function Apply() {
  const { db, add } = useData();
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { program: "" } });
  const [done, setDone] = useState(null);
  const [track, setTrack] = useState("");
  const [trackEmail, setTrackEmail] = useState("");
  const [found, setFound] = useState(undefined);
  const [programs, setPrograms] = useState([]);
  useEffect(() => { if (USE_MOCK) setPrograms(db.programs.filter((p) => p.status === "Active")); else api.get("/public/programs").then(({ data }) => setPrograms(data)).catch(() => {}); }, [db.programs]);
  const submit = async (v) => {
    if (USE_MOCK) { const appNo = `AP-2026-${Math.floor(1000 + Math.random() * 9000)}`; add("admissions", { appNo, ...v, status: "Submitted" }); setDone(appNo); reset(); return; }
    try { const { data } = await api.post("/public/applications", v); setDone(data.appNo); reset(); }
    catch (e) { setDone(null); alert(e.response?.data?.message || "Could not submit. Please try again."); }
  };
  return (
    <main id="main" className="mx-auto max-w-2xl space-y-6 px-5 py-10">
      <Link to="/" className="text-sm font-medium text-primary hover:underline">Back to home</Link>
      <h1 className="text-4xl font-semibold">Apply to Meridian College</h1>
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4 rounded-xl border border-accent bg-surface p-6">
        <div><label htmlFor="applicant" className="mb-1 block text-sm font-medium text-primary">Full name</label><input id="applicant" {...register("applicant", { required: "Enter your full name." })} className={field} />{errors.applicant && <p className="mt-1 text-sm text-red-700">{errors.applicant.message}</p>}</div>
        <div><label htmlFor="email" className="mb-1 block text-sm font-medium text-primary">Email</label><input id="email" type="email" {...register("email", { required: "Enter your email address.", pattern: { value: /\S+@\S+\.\S+/, message: "Enter a valid email address." } })} className={field} />{errors.email && <p className="mt-1 text-sm text-red-700">{errors.email.message}</p>}</div>
        <div><label htmlFor="program" className="mb-1 block text-sm font-medium text-primary">Program</label><select id="program" {...register("program", { required: "Choose a program." })} className={field}><option value="">Select a program</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>{errors.program && <p className="mt-1 text-sm text-red-700">{errors.program.message}</p>}</div>
        <button className="rounded-lg bg-primary px-6 py-2.5 font-medium text-white hover:bg-primary/90">Submit application</button>
        {done && <p role="status" className="rounded-lg bg-accent/40 p-3 text-sm text-primary">Application received. Your number is <b>{done}</b>. Keep it to track your status.</p>}
      </form>
      <section className="rounded-xl border border-accent bg-surface p-6">
        <h2 className="text-xl font-semibold">Track your application</h2>
        <div className="mt-3 flex flex-wrap gap-2"><input aria-label="Email used to apply" type="email" value={trackEmail} onChange={(e) => setTrackEmail(e.target.value)} placeholder="Email you applied with" className={field} /><input aria-label="Application number" value={track} onChange={(e) => setTrack(e.target.value)} placeholder="AP-2026-0000" className={field} /><button onClick={async () => {
          if (USE_MOCK) return setFound(db.admissions.find((a) => a.appNo.toLowerCase() === track.trim().toLowerCase() && a.email.toLowerCase() === trackEmail.trim().toLowerCase()) || null);
          try { setFound((await api.get(`/public/applications/${encodeURIComponent(track.trim())}`, { params: { email: trackEmail.trim() } })).data); } catch { setFound(null); }
        }} className="rounded-lg bg-primary px-5 text-sm font-medium text-white">Check</button></div>
        {found && <p className="mt-3 text-sm">Status for {found.applicant}: <b className="text-primary">{found.status}</b></p>}
        {found === null && <p className="mt-3 text-sm text-red-700">No application found with that number and email. Check them and try again.</p>}
      </section>
    </main>
  );
}
