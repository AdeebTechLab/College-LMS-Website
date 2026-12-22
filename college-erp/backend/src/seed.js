import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { models, User } from "./models.js";

const F = ["Hamza","Ayesha","Usman","Fatima","Zain","Maryam","Ali","Hira","Bilal","Sana","Omar","Iqra","Daniyal","Noor","Saad","Laiba"];
const L = ["Ali","Khan","Raza","Sheikh","Malik","Ahmed","Butt","Chaudhry"];
const D = ["Computer Science","Business","Engineering","Sciences","Humanities"];
const C = ["CS-101","BA-102","EE-103","PH-104","EN-105"];
const p = (a, i) => a[i % a.length];
const nm = (i) => `${p(F, i)} ${p(L, i * 3 + 1)}`;
const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const mk = (n, f) => Array.from({ length: n }, (_, i) => f(i));

await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/college_erp");
await Promise.all([User.deleteMany(), ...Object.values(models).map((m) => m.deleteMany())]);
const password = await bcrypt.hash("Password@123", 12);
await User.insertMany([
  { name: "Amna Raza", email: "super@meridian.edu", role: "super_admin" }, { name: "Bilal Ahmed", email: "admin@meridian.edu", role: "admin" },
  { name: "Sara Khan", email: "teacher@meridian.edu", role: "teacher" }, { name: nm(0), email: "student@meridian.edu", role: "student" },
  { name: "Nadia Ali", email: "parent@meridian.edu", role: "parent" },
].map((u) => ({ ...u, password })));

const depts = await models.departments.insertMany(D.map((name, i) => ({ code: ["CS","BA","EE","SC","HU"][i], name, head: `Dr. ${nm(i + 5)}`, status: "Active" })));
const PR = [["BS Computer Science",0],["BS Software Engineering",0],["BBA",1],["MBA",1],["BS Electrical Engineering",2],["BS Physics",3],["BS English",4],["BS Psychology",4]];
const progs = await models.programs.insertMany(PR.map(([name, d], i) => ({ code: `P-${100 + i}`, name, department: depts[d]._id, degree: name === "MBA" ? "Master" : "Bachelor", duration: name === "MBA" ? 2 : 4, status: "Active" })));
const students = await models.students.insertMany(mk(40, (i) => ({ admissionNo: `ADM-2026-${1000 + i}`, name: nm(i), program: progs[i % 8]._id, semester: (i % 8) + 1, phone: `0300-${1000000 + i * 137}`, joined: day(i * 5), status: i % 13 === 0 ? "Suspended" : "Active" })));
const teachers = await models.teachers.insertMany(mk(10, (i) => ({ employeeId: `EMP-${200 + i}`, name: `${i % 2 ? "Ms." : "Dr."} ${nm(i + 5)}`, department: depts[i % 5]._id, qualification: p(["PhD","MPhil","MSc"], i), email: `teacher${i}@meridian.edu`, status: "Active" })));
const courses = await models.academics.insertMany(mk(10, (i) => ({ code: `${p(["CS","BA","EE","PH","EN"], i)}-${101 + (i % 5)}`, title: p(["Programming Fundamentals","Marketing","Circuit Analysis","Mechanics","Technical Writing"], i), program: progs[i % 8]._id, teacher: teachers[i % 10]._id, credits: 3, semester: (i % 8) + 1, room: `B-${10 + i}`, slot: p(["Mon 9:00","Tue 11:00","Wed 10:00"], i) })));
await models.attendance.insertMany(mk(60, (i) => ({ date: day(i % 6), student: students[i % 40]._id, course: courses[i % 5]._id, status: p(["Present","Present","Present","Absent","Late","Leave"], i * 7) })));
await models.exams.insertMany(mk(8, (i) => ({ title: `${p(["Midterm","Final","Monthly test"], i)}: ${p(C, i)}`, type: p(["Midterm","Final","Monthly test"], i), course: courses[i % 5]._id, date: day(i % 2 ? -i * 3 : i * 4), maxMarks: 100, passMarks: 40, status: i % 3 === 0 ? "Published" : "Scheduled" })));
await models.fees.insertMany(mk(40, (i) => { const a = 12000 + (i % 5) * 8000, paid = i % 3 === 0 ? a : i % 3 === 1 ? a / 2 : 0; return { invoice: `INV-${9000 + i}`, student: students[i]._id, category: p(["Tuition","Library","Laboratory"], i), amount: a, paid, due: day(-10 + (i % 25)), date: day(i * 5), status: paid >= a ? "Paid" : paid > 0 ? "Partial" : "Unpaid" }; }));
await models.lms.insertMany(mk(10, (i) => ({ title: `${p(["Week 1 notes","Assignment 1","Lab manual"], i)} (${p(C, i)})`, type: p(["Study material","Assignment","Study material"], i), course: courses[i % 5]._id, due: day(-i), status: i % 4 === 3 ? "Draft" : "Published" })));
await models.admissions.insertMany(mk(15, (i) => ({ appNo: `AP-2026-${400 + i}`, applicant: nm(i + 20), program: progs[i % 8]._id, email: `applicant${i}@mail.com`, status: p(["Submitted","Under Review","Approved","Rejected"], i) })));
await models.stories.insertMany(mk(6, (i) => ({ name: nm(i + 2), department: p(D, i), year: 2018 + i, title: p(["Full scholarship to a top lab","Founded a logistics startup","National olympiad champion"], i), category: p(["Scholarship","Career","Academic"], i), story: "Shared by the graduate.", featured: i < 2 ? "Yes" : "No", status: i === 5 ? "Pending" : "Published" })));
await models.announcements.insertMany(mk(5, (i) => ({ title: p(["Winter break schedule","Fee deadline reminder","Midterm datesheet"], i), audience: "All", date: day(i * 3), body: "Details at the college office." })));
const admin = await User.findOne({ email: "admin@meridian.edu" });
await models.notifications.insertMany(["Low attendance: 14 students below 75%", "Result approval pending", "New admission application received"].map((title) => ({ title, read: false, user: admin._id })));

await User.updateOne({ email: "student@meridian.edu" }, { students: [students[0]._id] });
await User.updateOne({ email: "parent@meridian.edu" }, { students: [students[0]._id, students[1]._id] });
console.log("Seeded. Log in with admin@meridian.edu / Password@123 (also super@, teacher@, student@, parent@).");
await mongoose.disconnect();
