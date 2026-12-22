import { USE_MOCK } from "../lib/api";

const D = ["Computer Science", "Business", "Engineering", "Sciences", "Humanities"];
const today = () => new Date().toISOString().slice(0, 10);
const f = (k, l, o = {}) => ({ k, l, t: "text", ...o });
const sel = (k, l, opts, o = {}) => f(k, l, { t: "select", opts, ...o });
const ref = (k, l, from, o = {}) => f(k, l, { t: "ref", from, ...o });
const byName = (o) => o.name;
export const labelOf = { departments: byName, programs: byName, teachers: byName, students: (o) => `${o.name} (${o.admissionNo})`, academics: (o) => `${o.code} ${o.title}` };
const S = (opts) => sel("status", "Status", opts, { badge: true });
const pick = (r, status, msg) => ({ l: status, show: (x) => x.status !== status, run: () => ({ patch: { status }, msg }) });

export const modules = {
  departments: { title: "Departments", single: "Department", col: "departments", fields: [
    f("code", "Code"), f("name", "Name"), f("head", "Head of department", { req: false }), S(["Active", "Inactive"])] },
  programs: { title: "Programs", single: "Program", col: "programs", fields: [
    f("code", "Code"), f("name", "Program name"), ref("department", "Department", "departments"), sel("degree", "Degree", ["Bachelor", "Master", "Diploma"]),
    f("duration", "Years", { t: "number", def: () => 4, min: 1, max: 6 }), S(["Active", "Inactive"])] },
  students: { title: "Students", single: "Student", col: "students", fields: [
    f("admissionNo", "Admission no.", { def: () => `ADM-2026-${Date.now() % 10000}` }), f("name", "Full name"), ref("program", "Program", "programs"),
    f("semester", "Semester", { t: "number", min: 1, max: 12 }), f("phone", "Phone", { hide: true, req: false }), f("joined", "Joined", { t: "date", hide: true, def: today }), S(["Active", "Suspended", "Graduated", "Withdrawn"])] },
  teachers: { title: "Teachers & staff", single: "Teacher", col: "teachers", fields: [
    f("employeeId", "Employee ID", { def: () => `EMP-${Date.now() % 10000}` }), f("name", "Full name"), ref("department", "Department", "departments"),
    sel("qualification", "Qualification", ["PhD", "MPhil", "MSc", "MBA"]), f("email", "Email", { t: "email" }), S(["Active", "On leave", "Resigned"])] },
  academics: { title: "Courses & timetable", single: "Course", col: "academics", fields: [
    f("code", "Code"), f("title", "Title"), ref("program", "Program", "programs"), ref("teacher", "Teacher", "teachers", { req: false }), f("credits", "Credits", { t: "number", min: 1, max: 6 }),
    f("semester", "Semester", { t: "number", min: 1, max: 12 }), f("room", "Room", { hide: true }), f("slot", "Time slot")] },
  attendance: { title: "Attendance", single: "Attendance record", col: "attendance", fields: [
    f("date", "Date", { t: "date", def: today }), ref("student", "Student", "students"), ref("course", "Course", "academics"), S(["Present", "Absent", "Late", "Leave"])],
    actions: [{ l: "Present", show: (x) => x.status !== "Present", run: () => ({ patch: { status: "Present" } }) }, { l: "Absent", show: (x) => x.status !== "Absent", run: () => ({ patch: { status: "Absent" } }) }] },
  exams: { title: "Examinations", single: "Exam", col: "exams", fields: [
    f("title", "Title"), sel("type", "Type", ["Monthly test", "Midterm", "Final", "Practical", "Internal"]), ref("course", "Course", "academics"), f("date", "Date", { t: "date", def: today }),
    f("maxMarks", "Max marks", { t: "number", def: () => 100 }), f("passMarks", "Passing marks", { t: "number", hide: true, def: () => 40 }), S(["Scheduled", "Marks entered", "Published"])],
    actions: [{ l: "Publish", show: (x) => x.status !== "Published", run: () => ({ patch: { status: "Published" }, msg: "Result published to students and parents" }) }, { l: "Unpublish", show: (x) => x.status === "Published", run: () => ({ patch: { status: "Marks entered" } }) }] },
  fees: { title: "Fees & invoices", single: "Invoice", col: "fees", fields: [
    f("invoice", "Invoice", { def: () => `INV-${Date.now() % 100000}` }), ref("student", "Student", "students"), sel("category", "Category", ["Tuition", "Library", "Laboratory", "Transport", "Examination"]),
    f("amount", "Amount (Rs)", { t: "number" }), f("paid", "Paid (Rs)", { t: "number", def: () => 0 }), f("due", "Due date", { t: "date", def: today }), f("date", "Issued", { t: "date", hide: true, def: today }), S(["Unpaid", "Partial", "Paid"])],
    actions: [{ l: "Record payment", show: (x) => x.status !== "Paid", run: (x) => {
      const a = Number(prompt(`Payment amount in Rs. Balance: ${x.amount - x.paid}`));
      if (!a || a <= 0) return null;
      const paid = Math.min(x.amount, x.paid + a);
      return { patch: { paid, status: paid >= x.amount ? "Paid" : "Partial" }, msg: `Payment of Rs ${a.toLocaleString()} recorded` };
    } }] },
  lms: { title: "Learning materials & assignments", single: "Item", col: "lms", fields: [
    f("title", "Title"), sel("type", "Type", ["Study material", "Assignment", "Lecture video"]), ref("course", "Course", "academics"), f("due", "Due date", { t: "date", req: false }), S(["Draft", "Published"])],
    actions: [{ l: "Publish", show: (x) => x.status === "Draft", run: () => ({ patch: { status: "Published" }, msg: "Published to enrolled students" }) }] },
  admissions: { title: "Admissions", single: "Application", col: "admissions", fields: [
    f("appNo", "Application no.", { def: () => `AP-2026-${Date.now() % 10000}` }), f("applicant", "Applicant"), ref("program", "Program", "programs"), f("email", "Email", { t: "email" }),
    S(["Submitted", "Under Review", "Documents Required", "Approved", "Rejected", "Enrolled"])],
    actions: [
      { l: "Review", show: (x) => x.status === "Submitted", run: () => ({ patch: { status: "Under Review" } }) },
      { l: "Approve", show: (x) => ["Submitted", "Under Review", "Documents Required"].includes(x.status), run: () => ({ patch: { status: "Approved" } }) },
      { l: "Request documents", show: (x) => ["Submitted", "Under Review"].includes(x.status), run: () => ({ patch: { status: "Documents Required" } }) },
      { l: "Reject", show: (x) => !["Rejected", "Enrolled"].includes(x.status), run: () => ({ patch: { status: "Rejected" } }) },
      { l: "Enroll", show: (x) => x.status === "Approved", run: (x) => ({ patch: { status: "Enrolled" }, msg: `${x.applicant} enrolled and added to Students`,
        add: USE_MOCK && ["students", { admissionNo: `ADM-2026-${Date.now() % 10000}`, name: x.applicant, program: x.program, semester: 1, phone: "", joined: today(), status: "Active" }] }) },
    ] },
  inquiries: { title: "Website inquiries", single: "Inquiry", col: "inquiries", fields: [
    f("name", "Name"), f("email", "Email", { t: "email" }), f("message", "Message", { t: "textarea", hide: true }), S(["New", "Replied", "Closed"])],
    actions: [{ l: "Mark replied", show: (x) => x.status === "New", run: () => ({ patch: { status: "Replied" } }) }, { l: "Close", show: (x) => x.status !== "Closed", run: () => ({ patch: { status: "Closed" } }) }] },
  stories: { title: "Success stories", single: "Story", col: "stories", fields: [
    f("name", "Name"), sel("department", "Department", D), f("year", "Graduation year", { t: "number" }), f("title", "Achievement"),
    sel("category", "Category", ["Academic", "Scholarship", "Sports", "Career"]), f("story", "Story", { t: "textarea", hide: true }), sel("featured", "Featured", ["No", "Yes"]), S(["Pending", "Published", "Rejected"])],
    actions: [{ l: "Publish", show: (x) => x.status !== "Published", run: () => ({ patch: { status: "Published" } }) }, { l: "Reject", show: (x) => x.status === "Pending", run: () => ({ patch: { status: "Rejected" } }) },
      { l: "Feature", show: (x) => x.featured === "No", run: () => ({ patch: { featured: "Yes" } }) }] },
  announcements: { title: "Announcements", single: "Announcement", col: "announcements", fields: [
    f("title", "Title"), sel("audience", "Audience", ["All", "Students", "Teachers", "Parents"]), f("date", "Date", { t: "date", def: today }), f("body", "Message", { t: "textarea", hide: true })] },
};
