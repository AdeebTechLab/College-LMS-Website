import mongoose from "mongoose";

// "name!" = required, "code*" = unique, ":n" number, ":b" boolean, otherwise string.
const defs = {
  departments: "code!* name!* head status",
  programs: "code!* name! department!>departments degree duration:n status",
  students: "admissionNo!* name! program!>programs semester:n phone joined status",
  teachers: "employeeId!* name! department!>departments qualification email status",
  academics: "code! title! program!>programs teacher>teachers credits:n semester:n room slot",
  attendance: "date! student!>students course!>academics status",
  exams: "title! type course!>academics date maxMarks:n passMarks:n status",
  fees: "invoice!* student!>students category amount:n paid:n due date status",
  lms: "title! type course!>academics due status",
  admissions: "appNo!* applicant! program!>programs email! status",
  stories: "name! department year:n title category story featured status",
  announcements: "title! audience date body",
  notifications: "title! read:b",
  payments: "invoice amount:n date by",
  inquiries: "name! email! message! status",
};
const types = { n: Number, b: Boolean };
export const refs = {}; // collection -> [[field, target collection]], used for integrity checks
const parse = (col, s) => Object.fromEntries(s.split(" ").map((t) => {
  const [left, ref] = t.split(">");
  const [k, ty] = left.replace(/[!*]/g, "").split(":");
  if (ref) { (refs[col] ??= []).push([k, ref]); return [k, { type: mongoose.Schema.Types.ObjectId, ref, required: left.includes("!") }]; }
  return [k, { type: types[ty] || String, required: left.includes("!"), unique: left.includes("*"), ...(!ty && { trim: true }) }];
}));
const opts = { timestamps: true, toJSON: { versionKey: false, transform: (_d, r) => { r.id = r._id; delete r._id; return r; } } };

const schemas = Object.fromEntries(Object.entries(defs).map(([k, s]) => [k, new mongoose.Schema(parse(k, s), opts)]));
schemas.attendance.index({ date: 1, student: 1, course: 1 }, { unique: true });
schemas.students.index({ name: "text", admissionNo: "text" });
schemas.fees.index({ student: 1, status: 1 });
// ---------- Core academics rules ----------
const rule = (col, path, o) => Object.entries(o).forEach(([k, v]) => {
  const p = schemas[col].path(path);
  if (k === "enum") p.enum(...v);
  else if (k === "range") p.min(v[0]).max(v[1]).validate((n) => n == null || Number.isInteger(n), `${path} must be a whole number.`);
  else p.options[k] = v;
});
for (const c of ["departments", "programs"]) rule(c, "status", { enum: ["Active", "Inactive"] });
rule("students", "status", { enum: ["Active", "Suspended", "Graduated", "Withdrawn"] });
rule("teachers", "status", { enum: ["Active", "On leave", "Resigned"] });
rule("programs", "degree", { enum: ["Bachelor", "Master", "Diploma"] });
rule("programs", "duration", { range: [1, 6] });
rule("students", "semester", { range: [1, 12] });
rule("academics", "semester", { range: [1, 12] });
rule("academics", "credits", { range: [1, 6] });
for (const c of ["departments", "programs", "academics"]) schemas[c].path("code").uppercase(true);
schemas.teachers.path("email").lowercase(true).match(/^\S+@\S+\.\S+$/, "Enter a valid email.");
schemas.academics.path("teacher").set((v) => (v === "" ? null : v)); // teacher is optional
schemas.academics.index({ program: 1, code: 1 }, { unique: true });

// ---------- Attendance, exams, fees ----------
rule("attendance", "status", { enum: ["Present", "Absent", "Late", "Leave"] });
rule("exams", "status", { enum: ["Scheduled", "Marks entered", "Published"] });
schemas.attendance.path("date").validate((d) => d <= new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10), "Attendance cannot be marked for a future date."); // Pakistan time
schemas.exams.pre("validate", function () {
  if (!(this.maxMarks > 0)) this.invalidate("maxMarks", "Max marks must be above zero.");
  if (!(this.passMarks >= 0 && this.passMarks <= this.maxMarks)) this.invalidate("passMarks", "Passing marks must be between 0 and max marks.");
});
schemas.fees.pre("validate", function () {
  this.paid ??= 0;
  if (!(this.amount > 0)) this.invalidate("amount", "Amount must be above zero.");
  if (!(this.paid >= 0 && this.paid <= this.amount)) this.invalidate("paid", "Paid must be between 0 and the invoice amount.");
  this.status = this.paid >= this.amount ? "Paid" : this.paid > 0 ? "Partial" : "Unpaid"; // never trusted from the client
});

// ---------- LMS, admissions, notifications, stories ----------
rule("lms", "status", { enum: ["Draft", "Published"] });
rule("admissions", "status", { enum: ["Submitted", "Under Review", "Documents Required", "Approved", "Rejected", "Enrolled"] });
rule("stories", "status", { enum: ["Pending", "Published", "Rejected"] });
schemas.lms.pre("validate", function () { if (this.type === "Assignment" && !this.due) this.invalidate("due", "Assignments need a due date."); });
schemas.stories.add({ author: mongoose.Schema.Types.ObjectId });
schemas.notifications.add({ user: { type: mongoose.Schema.Types.ObjectId, required: true, index: true } });

export const models = Object.fromEntries(Object.entries(schemas).map(([k, s]) => [k, mongoose.model(k, s)]));

export const User = mongoose.model("User", new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["super_admin", "admin", "teacher", "student", "parent"], required: true },
  status: { type: String, enum: ["active", "suspended"], default: "active" },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: "students" }], // own record (student) or children (parent)
  refreshTokens: [String],
}, { timestamps: true }));
