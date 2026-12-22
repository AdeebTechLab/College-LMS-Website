import { createContext, useContext, useState, useEffect } from "react";
import { seed } from "../data/mock";
import { api, USE_MOCK } from "../lib/api";
import { useAuth } from "./AuthContext";
import { modules } from "../config/modules";

const Ctx = createContext(null);
export const useData = () => useContext(Ctx);
const KEY = "erp_data_v4";
const COLS = ["departments", "programs", "students", "teachers", "academics", "attendance", "exams", "fees", "lms", "admissions", "stories", "announcements", "inquiries", "notifications"];
const empty = () => Object.fromEntries(COLS.map((c) => [c, []]));

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [db, setDb] = useState(() => {
    if (!USE_MOCK) return empty();
    try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { return seed(); }
  });
  const [toast, setToast] = useState(null);
  const notify = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };
  const fail = (e) => notify(e.response?.data?.message || "Something went wrong. Try again.");

  const load = async () => {
    const res = await Promise.allSettled(COLS.map((c) => api.get(`/${c}`))); // collections a role cannot read come back empty
    setDb(Object.fromEntries(COLS.map((c, i) => [c, res[i].status === "fulfilled" ? res[i].value.data : []])));
  };
  useEffect(() => { if (!USE_MOCK && user) load(); }, [user]);
  useEffect(() => { if (USE_MOCK) try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage blocked */ } }, [db]);

  const refCount = (c, id) => Object.values(modules).reduce((n, m) => n + m.fields.filter((f) => f.t === "ref" && f.from === c).reduce((k, f) => k + db[m.col].filter((x) => x[f.k] === id).length, 0), 0);
  const run = async (mock, call, apply) => { // browser-only mode runs `mock`, API mode runs `call`; resolves true on success
    try { const data = USE_MOCK ? mock() : (await call()).data; setDb((d) => apply(d, data)); return true; }
    catch (e) { e.response ? fail(e) : notify(e.message); return false; }
  };
  const add = (c, r) => run(() => ({ ...r, id: crypto.randomUUID() }), () => api.post(`/${c}`, r), (d, x) => ({ ...d, [c]: [x, ...d[c]] }));
  const update = async (c, id, p) => { const ok = await run(() => ({ ...db[c].find((x) => x.id === id), ...p }), () => api.put(`/${c}/${id}`, p), (d, x) => ({ ...d, [c]: d[c].map((y) => (y.id === id ? x : y)) }));
    if (ok && !USE_MOCK && p.status === "Enrolled") await load(); // the server created the student record
    return ok; };
  const remove = (c, id) => run(() => { const x = db[c].find((y) => y.id === id);
    const n = refCount(c, id); if (n) throw new Error(`Cannot delete: ${n} other record${n > 1 ? "s" : ""} still use this.`); }, () => api.delete(`/${c}/${id}`), (d) => ({ ...d, [c]: d[c].filter((x) => x.id !== id) }));
  const reset = () => { if (USE_MOCK) { setDb(seed()); notify("Sample data restored"); } else { load(); notify("Data refreshed from the server"); } };

  return (
    <Ctx.Provider value={{ db, add, update, remove, notify, reset }}>
      {children}
      {toast && <div role="status" className="fixed bottom-5 right-5 z-[60] rounded-lg bg-primary px-4 py-3 text-sm text-white shadow-lg">{toast}</div>}
    </Ctx.Provider>
  );
}
