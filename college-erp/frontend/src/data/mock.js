export const demoUsers = [
  { email: "super@meridian.edu", password: "Password@123", name: "Amna Raza", role: "super_admin" },
  { email: "admin@meridian.edu", password: "Password@123", name: "Bilal Ahmed", role: "admin" },
  { email: "teacher@meridian.edu", password: "Password@123", name: "Sara Khan", role: "teacher" },
  { email: "student@meridian.edu", password: "Password@123", name: "Hamza Ali", role: "student" },
  { email: "parent@meridian.edu", password: "Password@123", name: "Nadia Ali", role: "parent" },
];
const F = ["Hamza","Ayesha","Usman","Fatima","Zain","Maryam","Ali","Hira","Bilal","Sana","Omar","Iqra","Daniyal","Noor","Saad","Laiba"];
const L = ["Ali","Khan","Raza","Sheikh","Malik","Ahmed","Butt","Chaudhry"];
const D = ["Computer Science","Business","Engineering","Sciences","Humanities"];
const C = ["CS-101","BA-102","EE-103","PH-104","EN-105"];
const T = ["Monthly test","Midterm","Final","Practical","Internal"];
const PR = [["BS Computer Science",0],["BS Software Engineering",0],["BBA",1],["MBA",1],["BS Electrical Engineering",2],["BS Physics",3],["BS English",4],["BS Psychology",4]];
const p = (a, i) => a[i % a.length];
const nm = (i) => `${p(F, i)} ${p(L, i * 3 + 1)}`;
const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

export const seed = () => {
  const mk = (n, f) => Array.from({ length: n }, (_, i) => ({ id: crypto.randomUUID(), ...f(i) }));
  const departments = D.map((name, i) => ({ id: crypto.randomUUID(), code: ["CS","BA","EE","SC","HU"][i], name, head: `Dr. ${nm(i + 5)}`, status: "Active" }));
  const programs = PR.map(([name, d], i) => ({ id: crypto.randomUUID(), code: `P-${100 + i}`, name, department: departments[d].id, degree: name === "MBA" ? "Master" : "Bachelor", duration: name === "MBA" ? 2 : 4, status: "Active" }));
  const teachers = mk(20, (i) => ({ employeeId: `EMP-${200 + i}`, name: `${i % 2 ? "Ms." : "Dr."} ${nm(i + 5)}`, department: departments[i % 5].id, qualification: p(["PhD","MPhil","MSc","MBA"], i), email: `teacher${i}@meridian.edu`, status: i % 9 === 0 ? "On leave" : "Active" }));
  const data = {
    departments, programs, teachers,
    students,

    academics,
    attendance: mk(90, (i) => ({ date: day(i % 6), student: students[i % 60].id, course: academics[i % academics.length].id, status: p(["Present","Present","Present","Absent","Late","Leave"], i * 7) })),
    exams: mk(12, (i) => ({ title: `${p(T, i)}: ${p(C, i)}`, type: p(T, i), course: academics[i % academics.length].id, date: day(i % 2 ? -i * 3 : i * 4), maxMarks: 100, passMarks: 40, status: i % 3 === 0 ? "Published" : i % 2 ? "Scheduled" : "Marks entered" })),
    fees: mk(50, (i) => { const a = 12000 + (i % 5) * 8000, paid = i % 3 === 0 ? a : i % 3 === 1 ? a / 2 : 0; return { invoice: `INV-${9000 + i}`, student: students[i % 60].id, category: p(["Tuition","Library","Laboratory","Transport","Examination"], i), amount: a, paid, due: day(-10 + (i % 25)), date: day(i * 5), status: paid >= a ? "Paid" : paid > 0 ? "Partial" : "Unpaid" }; }),
    lms: mk(16, (i) => ({ title: `${p(["Week 1 notes","Assignment 1","Lecture recording","Lab manual"], i)} (${p(C, i)})`, type: p(["Study material","Assignment","Lecture video","Study material"], i), course: academics[i % academics.length].id, due: day(-i), status: i % 4 === 3 ? "Draft" : "Published" })),
    admissions: mk(25, (i) => ({ appNo: `AP-2026-${400 + i}`, applicant: nm(i + 20), program: programs[i % 8].id, email: `applicant${i}@mail.com`, status: p(["Submitted","Under Review","Documents Required","Approved","Rejected","Enrolled"], i * 5) })),
    stories: mk(10, (i) => ({ name: nm(i + 2), department: p(D, i), year: 2018 + (i % 8), title: p(["Full scholarship to a top lab","Founded a logistics startup","National science olympiad champion","Hired as a lead engineer"], i), category: p(["Scholarship","Career","Academic","Sports"], i), story: "Shared by the graduate and reviewed by the college.", featured: i < 3 ? "Yes" : "No", status: i % 5 === 4 ? "Pending" : "Published" })),
    announcements: mk(8, (i) => ({ title: p(["Winter break schedule","Fee deadline reminder","Midterm datesheet","Library hours extended"], i), audience: p(["All","Students","Teachers","Parents"], i), date: day(i * 3), body: "Details are available at the college office." })),
    inquiries: mk(3, (i) => ({ name: nm(i + 9), email: `parent${i}@mail.com`, message: "Do you offer evening classes?", status: "New" })),
    notifications: [["Low attendance: 14 students below 75%"],["Result approval pending: Business 101"],["New admission application received"],["Invoice INV-9031 paid"]].map(([title]) => ({ id: crypto.randomUUID(), title, read: false })),
  };
  // Point attendance, fees and exams at real records (mirrors backend/src/seed.js).
  data.attendance.forEach((a, i) => Object.assign(a, { student: data.students[i % 60].id, course: data.academics[i % 5].id }));
  data.exams.forEach((e, i) => (e.course = data.academics[i % 5].id));
  data.fees.forEach((f, i) => (f.student = data.students[i].id));
  data.lms.forEach((m, i) => (m.course = data.academics[i % 5].id));
  return data;
};
