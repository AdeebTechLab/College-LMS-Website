import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { models, refs, User } from "./models.js";

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (status, message) => Object.assign(new Error(message), { status });
const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
const isAdmin = (u) => u.role === "super_admin" || u.role === "admin";
const shape = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

async function issue(u) {
  const accessToken = jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: "30m" });
  const refreshToken = jwt.sign({ id: u.id, jti: crypto.randomUUID() }, process.env.JWT_REFRESH_SECRET, { expiresIn: "7d" });
  u.refreshTokens = [...u.refreshTokens.slice(-4), sha(refreshToken)];
  await u.save();
  return { accessToken, refreshToken };
}

const protect = wrap(async (req, _res, next) => {
  let p;
  try { p = jwt.verify((req.headers.authorization || "").slice(7), process.env.JWT_SECRET); } catch { throw fail(401, "Please sign in again."); }
  const u = await User.findById(p.id);
  if (!u || u.status !== "active") throw fail(401, "This account is not active.");
  req.user = u;
  next();
});
const only = (...roles) => (req, _res, next) => (roles.includes(req.user.role) ? next() : next(fail(403, "You do not have access to this.")));

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

// ---------- Auth ----------
const auth = express.Router();
const creds = z.object({ email: z.string().email("Enter a valid email."), password: z.string().min(8, "Password must be at least 8 characters.") });
auth.post("/login", wrap(async (req, res) => {
  const { email, password } = creds.parse(req.body);
  const u = await User.findOne({ email: email.toLowerCase() });
  if (!u || !(await bcrypt.compare(password, u.password))) throw fail(401, "Email or password is incorrect.");
  if (u.status !== "active") throw fail(403, "This account is suspended.");
  res.json({ user: shape(u), ...(await issue(u)) });
}));
auth.post("/refresh", wrap(async (req, res) => {
  let p;
  try { p = jwt.verify(req.body.refreshToken, process.env.JWT_REFRESH_SECRET); } catch { throw fail(401, "Session expired."); }
  const u = await User.findById(p.id);
  const h = sha(req.body.refreshToken);
  if (!u || !u.refreshTokens.includes(h)) { if (u) { u.refreshTokens = []; await u.save(); } throw fail(401, "Session expired."); } // reused token: revoke every session
  u.refreshTokens = u.refreshTokens.filter((x) => x !== h);
  res.json(await issue(u));
}));
auth.post("/logout", wrap(async (req, res) => {
  const h = sha(String(req.body.refreshToken || ""));
  await User.updateOne({ refreshTokens: h }, { $pull: { refreshTokens: h } });
  res.json({ ok: true });
}));
auth.get("/me", protect, (req, res) => res.json(shape(req.user)));
auth.post("/users", protect, only("super_admin", "admin"), wrap(async (req, res) => {
  const b = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8), role: z.enum(["super_admin", "admin", "teacher", "student", "parent"]), students: z.array(z.string().length(24)).optional() }).parse(req.body);
  if (["admin", "super_admin"].includes(b.role) && req.user.role !== "super_admin") throw fail(403, "Only a super administrator can create administrators.");
  const u = await User.create({ ...b, password: await bcrypt.hash(b.password, 12) });
  res.status(201).json(shape(u));
}));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false }), auth);

// ---------- Notifications ----------
const admins = { role: { $in: ["super_admin", "admin"] } };
async function alertUsers(filter, title) {
  const ids = await User.find({ ...filter, status: "active" }).distinct("_id");
  if (ids.length) await models.notifications.insertMany(ids.map((user) => ({ user, title })));
}
async function announce(col, doc, was) {
  if ((col === "lms" || col === "exams") && doc.status === "Published" && was !== "Published") {
    const c = await models.academics.findById(doc.course);
    const ids = c ? await models.students.find({ program: c.program, semester: c.semester, status: "Active" }).distinct("_id") : [];
    await alertUsers({ students: { $in: ids }, ...(col === "lms" && { role: "student" }) }, `${col === "lms" ? "New in your course" : "Results published"}: ${doc.title}`);
  }
  if (col === "stories" && doc.status !== was) {
    if (doc.status === "Pending") await alertUsers(admins, `Success story awaiting review: ${doc.title}`);
    else if (doc.author) await alertUsers({ _id: doc.author }, `Your success story is now ${doc.status.toLowerCase()}`);
  }
}

// ---------- Public (no login) ----------
const pub = express.Router();
pub.use("/applications", rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }));
pub.post("/applications", wrap(async (req, res) => {
  const b = z.object({ applicant: z.string().min(2), email: z.string().email(), program: z.string().length(24) }).parse(req.body);
  if (!(await models.programs.exists({ _id: b.program }))) throw fail(400, "Choose a valid program.");
  b.email = b.email.toLowerCase();
  if (await models.admissions.exists({ email: b.email, program: b.program, status: { $ne: "Rejected" } })) throw fail(409, "You have already applied to this program.");
  const d = await models.admissions.create({ ...b, appNo: `AP-${new Date().getFullYear()}-${crypto.randomInt(100000, 1000000)}`, status: "Submitted" });
  await alertUsers(admins, `New admission application: ${d.appNo}`);
  res.status(201).json({ appNo: d.appNo });
}));
pub.get("/applications/:no", wrap(async (req, res) => {
  const d = await models.admissions.findOne({ appNo: String(req.params.no), email: String(req.query.email || "").toLowerCase() }).select("applicant status");
  if (!d) throw fail(404, "No application found.");
  res.json({ applicant: d.applicant, status: d.status });
}));
pub.get("/programs", wrap(async (_q, res) => res.json(await models.programs.find({ status: "Active" }).select("name degree duration").sort({ name: 1 }))));
pub.get("/site", wrap(async (_q, res) => { // everything the public website shows, in one call
  const [departments, programs, faculty, stories, news] = await Promise.all([
    models.departments.find({ status: "Active" }).select("code name head").sort({ name: 1 }),
    models.programs.find({ status: "Active" }).select("name degree duration department").sort({ name: 1 }),
    models.teachers.find({ status: "Active" }).select("name department qualification").sort({ name: 1 }),
    models.stories.find({ status: "Published" }).select("-author -__v").sort({ featured: -1, createdAt: -1 }),
    models.announcements.find({ audience: "All" }).select("title date body").sort({ createdAt: -1 }).limit(6),
  ]);
  res.json({ departments, programs, faculty, stories, news });
}));
pub.use("/inquiries", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }));
pub.post("/inquiries", wrap(async (req, res) => {
  const b = z.object({ name: z.string().min(2), email: z.string().email(), message: z.string().min(10, "Message must be at least 10 characters.").max(1000) }).parse(req.body);
  await models.inquiries.create({ ...b, status: "New" });
  await alertUsers(admins, `New website inquiry from ${b.name}`);
  res.status(201).json({ ok: true });
}));
pub.get("/stories", wrap(async (_q, res) => res.json(await models.stories.find({ status: "Published" }).select("-author -__v").sort({ featured: -1, createdAt: -1 }))));
app.use("/api/public", pub);

// ---------- Reports (aggregation) ----------
app.get("/api/reports/summary", protect, only("super_admin", "admin"), wrap(async (_q, res) => {
  const [byDept, fees] = await Promise.all([
    models.students.aggregate([ // student -> program -> department
      { $lookup: { from: "programs", localField: "program", foreignField: "_id", as: "p" } }, { $unwind: "$p" },
      { $lookup: { from: "departments", localField: "p.department", foreignField: "_id", as: "d" } }, { $unwind: "$d" },
      { $group: { _id: "$d.name", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    models.fees.aggregate([{ $group: { _id: null, billed: { $sum: "$amount" }, collected: { $sum: "$paid" } } }]),
  ]);
  res.json({ byDept, fees: fees[0] || { billed: 0, collected: 0 } });
}));

// Per-student totals over every record (the list endpoints stop at 2000).
app.get("/api/reports/students", protect, only("super_admin", "admin"), wrap(async (_q, res) => {
  const today = new Date().toISOString().slice(0, 10), owed = { $subtract: ["$amount", "$paid"] };
  const [attendance, fees] = await Promise.all([
    models.attendance.aggregate([{ $group: { _id: "$student", total: { $sum: 1 }, present: { $sum: { $cond: [{ $in: ["$status", ["Present", "Late"]] }, 1, 0] } } } }]),
    models.fees.aggregate([{ $group: { _id: "$student", owed: { $sum: owed }, overdue: { $sum: { $cond: [{ $lt: ["$due", today] }, owed, 0] } } } }]),
  ]);
  res.json({ attendance, fees });
}));

// ---------- Resources (role-based CRUD) ----------
const WRITE = { teacher: ["attendance", "lms", "exams"], student: ["stories"], parent: [] };
const REF = ["departments", "programs"]; // reference data every signed-in role needs to show names
const READ = { teacher: [...REF, "students", "academics", "attendance", "lms", "exams", "announcements", "stories"], student: [...REF, "students", "teachers", "academics", "attendance", "exams", "lms", "fees", "stories", "announcements"], parent: [...REF, "teachers", "students", "academics", "attendance", "exams", "fees", "announcements"] };
const may = (u, col, write) => col === "notifications" ? !write : isAdmin(u) || (write ? WRITE : READ)[u.role]?.includes(col) || false;
const scope = async (u, col) => {
  if (col === "notifications") return { user: u._id };
  if ((u.role === "student" && col === "lms") || (["student", "parent"].includes(u.role) && col === "exams")) {
    const mine = await models.students.find({ _id: { $in: u.students } });
    const courses = await models.academics.find({ $or: [{ _id: null }, ...mine.map((s) => ({ program: s.program, semester: s.semester }))] }).distinct("_id");
    return { status: "Published", course: { $in: courses } };
  }
  if (u.role === "student" && col === "stories") return { $or: [{ status: "Published" }, { author: u._id }] };
  if (u.role === "student") return { students: { _id: { $in: u.students } }, attendance: { student: { $in: u.students } }, fees: { student: { $in: u.students } }, exams: { status: "Published" }, }[col] || {};
  if (u.role === "parent") return { students: { _id: { $in: u.students } }, attendance: { student: { $in: u.students } }, fees: { student: { $in: u.students } }, exams: { status: "Published" } }[col] || {};
  return {};
};
const rs = express.Router();
rs.use(protect);
rs.param("col", (_q, _r, next, col) => (models[col] ? next() : next(fail(404, "Unknown resource."))));
const guard = (write) => (req, _r, next) => ((!write || req.params.col !== "payments") && may(req.user, req.params.col, write) ? next() : next(fail(403, "You do not have access to this.")));
const notStudent = (req, _r, next) => (req.user.role === "student" ? next(fail(403, "You do not have access to this.")) : next());

const checkRefs = async (col, body) => { for (const [f, target] of refs[col] || []) if (body[f] && !(await models[target].exists({ _id: body[f] }))) throw fail(400, `Choose a valid ${f}.`); };
// Cross-record rules (two semesters per program year).
async function checkRules(col, doc) {
  if ((col === "students" || col === "academics") && (doc.isModified("semester") || doc.isModified("program"))) {
    const p = await models.programs.findById(doc.program);
    if (p?.duration && doc.semester > p.duration * 2) throw fail(400, `${p.name} has only ${p.duration * 2} semesters.`);
  }
  if (col === "programs" && !doc.isNew && doc.isModified("duration")) {
    const over = { program: doc._id, semester: { $gt: doc.duration * 2 } };
    if ((await models.students.exists(over)) || (await models.academics.exists(over))) throw fail(409, "Students or courses are already in a later semester than this duration allows.");
  }
}
// Only administrators publish results or change published ones.
const checkPublish = (user, col, ...statuses) => { if (col === "exams" && !isAdmin(user) && statuses.includes("Published")) throw fail(403, "Only an administrator can publish or change published results."); };
const logPayment = (doc, amount, by) => models.payments.create({ invoice: doc.invoice, amount, date: new Date().toISOString().slice(0, 10), by });

rs.get("/:col", guard(false), wrap(async (req, res) => res.json(await models[req.params.col].find(await scope(req.user, req.params.col)).sort({ createdAt: -1 }).limit(2000))));
rs.post("/:col", guard(true), wrap(async (req, res) => {
  const body = req.user.role === "student" ? { ...req.body, status: "Pending", featured: "No", author: req.user._id } : req.body;
  await checkRefs(req.params.col, body);
  const doc = new models[req.params.col](body);
  await checkRules(req.params.col, doc);
  checkPublish(req.user, req.params.col, doc.status);
  if (req.params.col === "admissions" && doc.status === "Enrolled") throw fail(400, "Approve the application before enrolling.");
  await doc.save();
  await announce(req.params.col, doc);
  if (req.params.col === "fees" && doc.paid > 0) await logPayment(doc, doc.paid, req.user.name);
  res.status(201).json(doc);
}));
rs.put("/notifications/:id", wrap(async (req, res) => { // everyone may mark only their own as read
  const d = await models.notifications.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true });
  if (!d) throw fail(404, "Record not found.");
  res.json(d);
}));
rs.put("/:col/:id", guard(true), notStudent, wrap(async (req, res) => {
  const doc = await models[req.params.col].findById(req.params.id);
  if (!doc) throw fail(404, "Record not found.");
  const before = doc.paid, was = doc.status;
  await checkRefs(req.params.col, req.body);
  checkPublish(req.user, req.params.col, doc.status, req.body.status);
  doc.set(req.body);
  if (req.params.col === "fees" && doc.paid < before) throw fail(409, "Recorded payments cannot be reduced.");
  await checkRules(req.params.col, doc);
  if (req.params.col === "admissions" && doc.status !== was) {
    if (was === "Enrolled") throw fail(409, "This applicant is already enrolled.");
    if (doc.status === "Enrolled") {
      if (was !== "Approved") throw fail(400, "Approve the application before enrolling.");
      await doc.validate();
      await models.students.create({ admissionNo: `ADM-${doc.appNo.slice(3)}`, name: doc.applicant, program: doc.program, semester: 1, joined: new Date().toISOString().slice(0, 10), status: "Active" });
    }
  }
  await doc.save();
  await announce(req.params.col, doc, was);
  if (req.params.col === "fees" && doc.paid > before) // every payment adds an immutable ledger entry
    await logPayment(doc, doc.paid - before, req.user.name);
  res.json(doc);
}));
rs.delete("/:col/:id", guard(true), only("super_admin", "admin"), wrap(async (req, res) => {
  for (const [c, fs] of Object.entries(refs)) for (const [f, t] of fs) if (t === req.params.col) { // block deleting records that other records still point to
    const n = await models[c].countDocuments({ [f]: req.params.id });
    if (n) throw fail(409, `Cannot delete: ${n} ${c} record${n > 1 ? "s" : ""} still use this.`);
  }
  if (req.params.col === "fees" && (await models.fees.exists({ _id: req.params.id, paid: { $gt: 0 } }))) throw fail(409, "Cannot delete an invoice that has payments.");
  const d = await models[req.params.col].findByIdAndDelete(req.params.id);
  if (!d) throw fail(404, "Record not found.");
  res.json({ ok: true });
}));
app.use("/api", rs);

app.use((_q, _r, next) => next(fail(404, "Not found.")));
app.use((err, _q, res, _n) => {
  const bad = ["ZodError", "ValidationError", "CastError"].includes(err.name);
  const status = err.status || (bad ? 400 : err.code === 11000 ? 409 : 500);
  const message = err.name === "ZodError" ? err.issues[0].message : err.code === 11000 ? "That record already exists." : status === 500 ? "Something went wrong." : err.message;
  if (status === 500) console.error(err);
  res.status(status).json({ message });
});

export default app;
