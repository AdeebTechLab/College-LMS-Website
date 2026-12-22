import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Download, Printer, Pencil, Trash2, Eye, ArrowUpDown } from "lucide-react";
import Card from "../components/ui/Card";
import Modal from "../components/ui/Modal";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { modules, labelOf } from "../config/modules";
import { downloadCsv } from "../lib/csv";

const good = ["Active", "Paid", "Published", "Present", "Approved", "Enrolled", "Graduated", "Yes"];
const bad = ["Rejected", "Absent", "Unpaid", "Suspended", "Withdrawn", "Resigned", "Inactive"];
const Badge = ({ v }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${good.includes(v) ? "bg-green-100 text-green-800" : bad.includes(v) ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>{v}</span>;
const field = "w-full rounded-lg border border-secondary/50 px-3 py-2 focus:border-primary focus:outline-none focus:ring-2 focus:ring-accent";
const btn = "flex items-center gap-2 rounded-lg border border-secondary px-3 py-2 text-sm font-medium text-secondary hover:bg-accent/30";

function Form({ cfg, row, db, onSave, onCancel }) {
  const { register, handleSubmit, getValues, formState: { errors } } = useForm({ defaultValues: Object.fromEntries(cfg.fields.map((x) => [x.k, row?.[x.k] ?? x.def?.() ?? x.opts?.[0] ?? ""])) });
  const submit = (v) => onSave(Object.fromEntries(Object.entries(v).map(([k, val]) => [k, cfg.fields.find((x) => x.k === k).t === "number" ? Number(val) : val])));
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      {cfg.fields.map((x) => {
        const rules = { required: x.req !== false && `${x.l} is required.` };
        if (x.min) Object.assign(rules, { min: { value: x.min, message: `${x.l} must be at least ${x.min}.` }, max: { value: x.max, message: `${x.l} cannot be more than ${x.max}.` },
          validate: (v) => {
            if (!Number.isInteger(Number(v))) return `${x.l} must be a whole number.`;
            const p = x.k === "semester" && db.programs.find((o) => o.id === getValues("program"));
            return !p || Number(v) <= p.duration * 2 || `${p.name} has only ${p.duration * 2} semesters.`;
          } });
        return (
          <div key={x.k}>
            <label htmlFor={x.k} className="mb-1 block text-sm font-medium text-primary">{x.l}</label>
            {x.t === "ref" ? <select id={x.k} {...register(x.k, rules)} className={field}><option value="">Select {x.l.toLowerCase()}</option>{db[x.from].map((o) => <option key={o.id} value={o.id}>{labelOf[x.from](o)}</option>)}</select>
              : x.t === "select" ? <select id={x.k} {...register(x.k)} className={field}>{x.opts.map((o) => <option key={o}>{o}</option>)}</select>
              : x.t === "textarea" ? <textarea id={x.k} rows={3} {...register(x.k, rules)} className={field} />
              : <input id={x.k} type={x.t} {...register(x.k, rules)} className={field} />}
            {errors[x.k] && <p className="mt-1 text-sm text-red-700">{errors[x.k].message}</p>}
          </div>
        );
      })}
      <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={onCancel} className={btn}>Cancel</button><button className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90">Save</button></div>
    </form>
  );
}

export default function ResourcePage({ name, readOnly }) {
  const cfg = modules[name];
  const submitOnly = useAuth().user.role === "student"; // students submit stories; only admins change them
  const { db, add, update, remove, notify } = useData();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState({ k: null, dir: 1 });
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState(params.get("new") && !readOnly ? { type: "form" } : null);
  const sf = cfg.fields.find((x) => x.k === "status");
  const show = (x, v) => (x.t === "ref" ? ((o) => (o ? labelOf[x.from](o) : "None"))(db[x.from].find((o) => o.id === v)) : v);
  const cols = cfg.fields.filter((x) => !x.hide);

  const rows = useMemo(() => {
    let r = db[cfg.col].filter((x) => (!q || cfg.fields.map((f) => show(f, x[f.k])).join(" ").toLowerCase().includes(q.toLowerCase())) && (!status || x.status === status));
    if (sort.k) { const fd = cfg.fields.find((f) => f.k === sort.k); r = [...r].sort((a, b) => String(show(fd, a[sort.k])).localeCompare(String(show(fd, b[sort.k])), undefined, { numeric: true }) * sort.dir); }
    return r;
  }, [db, cfg, q, status, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / 8));
  const pg = Math.min(page, pages - 1);
  const close = () => setModal(null);
  const save = async (v) => { const ok = await (modal.row ? update(cfg.col, modal.row.id, v) : add(cfg.col, v)); if (ok) { notify(`${cfg.single} ${modal.row ? "updated" : "added"}`); close(); } };
  const run = async (a, r) => { const out = a.run(r, db); if (!out) return; if (out.patch && !(await update(cfg.col, r.id, out.patch))) return; if (out.add) add(...out.add); notify(out.msg || `${a.l}: done`); };
  const sortBy = (k) => setSort((s) => ({ k, dir: s.k === k ? -s.dir : 1 }));
  const ib = "rounded-md p-1.5 text-secondary hover:bg-accent/40 hover:text-primary";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-semibold">{cfg.title}</h1><p className="text-secondary">{rows.length} of {db[cfg.col].length} records</p></div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => downloadCsv(name, rows.map((r) => Object.fromEntries(cfg.fields.map((f) => [f.k, show(f, r[f.k])]))), cfg.fields)} className={btn}><Download size={16} />Export CSV</button>
          <button onClick={() => window.print()} className={btn}><Printer size={16} />Print</button>
          {!readOnly && <button onClick={() => setModal({ type: "form" })} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"><Plus size={16} />Add {cfg.single.toLowerCase()}</button>}
        </div>
      </div>
      <Card>
        <div className="mb-4 flex flex-wrap gap-3">
          <label className="relative block min-w-56 flex-1 sm:max-w-sm"><span className="sr-only">Search</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" aria-hidden />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search records" className="w-full rounded-lg border border-accent py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none" /></label>
          {sf && <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} className="rounded-lg border border-accent bg-surface px-3 py-2 text-sm"><option value="">All statuses</option>{sf.opts.map((o) => <option key={o}>{o}</option>)}</select>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead><tr className="border-b border-accent">{cols.map((c) => <th key={c.k} className="py-3 pr-4 font-medium text-secondary"><button onClick={() => sortBy(c.k)} className="flex items-center gap-1">{c.l}<ArrowUpDown size={13} aria-hidden /></button></th>)}<th className="py-3 font-medium text-secondary">Actions</th></tr></thead>
            <tbody>
              {rows.slice(pg * 8, pg * 8 + 8).map((r) => (
                <tr key={r.id} className="border-b border-accent/40 hover:bg-accent/20">
                  {cols.map((c) => <td key={c.k} className="py-3 pr-4">{c.badge ? <Badge v={r[c.k]} /> : c.k === "paid" || c.k === "amount" ? Number(r[c.k]).toLocaleString() : show(c, r[c.k])}</td>)}
                  <td className="py-2"><div className="flex flex-wrap items-center gap-1">
                    <button className={ib} aria-label="View" onClick={() => setModal({ type: "view", row: r })}><Eye size={16} /></button>
                    {!readOnly && !submitOnly && <>
                      <button className={ib} aria-label="Edit" onClick={() => setModal({ type: "form", row: r })}><Pencil size={16} /></button>
                      <button className={ib} aria-label="Delete" onClick={() => setModal({ type: "delete", row: r })}><Trash2 size={16} /></button>
                      {cfg.actions?.filter((a) => a.show(r)).map((a) => <button key={a.l} onClick={() => run(a, r)} className="rounded-md border border-accent px-2 py-1 text-xs font-medium text-primary hover:bg-accent/40">{a.l}</button>)}
                    </>}
                  </div></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={cols.length + 1} className="py-10 text-center text-secondary">No records match. Clear the search or add a new {cfg.single.toLowerCase()}.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm text-secondary">
          <span>Page {pg + 1} of {pages}</span>
          <div className="flex gap-2"><button disabled={pg === 0} onClick={() => setPage(pg - 1)} className="rounded-lg border border-accent px-3 py-1.5 disabled:opacity-40">Previous</button><button disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)} className="rounded-lg border border-accent px-3 py-1.5 disabled:opacity-40">Next</button></div>
        </div>
      </Card>

      <Modal open={modal?.type === "form"} title={`${modal?.row ? "Edit" : "Add"} ${cfg.single.toLowerCase()}`} onClose={close}>{modal?.type === "form" && <Form cfg={cfg} row={modal.row} db={db} onSave={save} onCancel={close} />}</Modal>
      <Modal open={modal?.type === "view"} title={cfg.single} onClose={close}>
        <dl className="space-y-3 text-sm">{modal?.row && cfg.fields.map((x) => <div key={x.k} className="flex justify-between gap-4 border-b border-accent/50 pb-2"><dt className="text-secondary">{x.l}</dt><dd className="text-right">{x.badge ? <Badge v={modal.row[x.k]} /> : String(show(x, modal.row[x.k]) ?? "")}</dd></div>)}</dl>
      </Modal>
      <Modal open={modal?.type === "delete"} title="Delete record" onClose={close}>
        <p className="text-sm">This permanently removes the {cfg.single.toLowerCase()} from the system.</p>
        <div className="mt-5 flex justify-end gap-2"><button onClick={close} className={btn}>Keep it</button><button onClick={async () => { if (await remove(cfg.col, modal.row.id)) notify(`${cfg.single} deleted`); close(); }} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white">Delete</button></div>
      </Modal>
    </div>
  );
}
