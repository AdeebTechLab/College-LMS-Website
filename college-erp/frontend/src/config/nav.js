import { LayoutDashboard, Landmark, Layers, Mail, Users, GraduationCap, Building2, CalendarCheck, FileText, Wallet, BookOpen, Trophy, ClipboardList, Megaphone, BarChart3, Settings, Clock, ShieldCheck } from "lucide-react";

// `end: true` marks the portal home. Paths are relative to the portal root.
export const navByRole = {
  admin: [
    { label: "Dashboard", to: "", icon: LayoutDashboard, end: true },
    { label: "Students", to: "students", icon: GraduationCap },
    { label: "Teachers & staff", to: "teachers", icon: Users },
    { label: "Departments", to: "departments", icon: Landmark },
    { label: "Programs", to: "programs", icon: Layers },
    { label: "Courses", to: "academics", icon: Building2 },
    { label: "Attendance", to: "attendance", icon: CalendarCheck },
    { label: "Examinations", to: "exams", icon: FileText },
    { label: "Fees", to: "fees", icon: Wallet },
    { label: "Learning (LMS)", to: "lms", icon: BookOpen },
    { label: "Admissions", to: "admissions", icon: ClipboardList },
    { label: "Success stories", to: "stories", icon: Trophy },
    { label: "Announcements", to: "announcements", icon: Megaphone },
    { label: "Inquiries", to: "inquiries", icon: Mail },
    { label: "Reports", to: "reports", icon: BarChart3 },
    { label: "Roles & settings", to: "settings", icon: ShieldCheck, superOnly: true },
  ],
  teacher: [
    { label: "Dashboard", to: "", icon: LayoutDashboard, end: true },
    { label: "My classes", to: "classes", icon: Building2 },
    { label: "Attendance", to: "attendance", icon: CalendarCheck },
    { label: "Materials", to: "materials", icon: BookOpen },
    { label: "Assignments", to: "assignments", icon: ClipboardList },
    { label: "Marks entry", to: "marks", icon: FileText },
  ],
  student: [
    { label: "Dashboard", to: "", icon: LayoutDashboard, end: true },
    { label: "Attendance", to: "attendance", icon: CalendarCheck },
    { label: "Results", to: "results", icon: FileText },
    { label: "Materials", to: "materials", icon: BookOpen },
    { label: "Assignments", to: "assignments", icon: ClipboardList },
    { label: "Timetable", to: "timetable", icon: Clock },
    { label: "Fees", to: "fees", icon: Wallet },
    { label: "My success story", to: "stories", icon: Trophy },
  ],
  parent: [
    { label: "Dashboard", to: "", icon: LayoutDashboard, end: true },
    { label: "My children", to: "children", icon: Users },
    { label: "Attendance", to: "attendance", icon: CalendarCheck },
    { label: "Results", to: "results", icon: FileText },
    { label: "Fees & payments", to: "fees", icon: Wallet },
    { label: "Announcements", to: "announcements", icon: Megaphone },
  ],
};
export const portalRoles = { admin: ["super_admin", "admin"], teacher: ["teacher"], student: ["student"], parent: ["parent"] };
export const portalIcon = Settings;

// Maps each portal route to the module (data collection) it shows.
export const routeMap = {
  admin: { departments: "departments", programs: "programs", students: "students", teachers: "teachers", academics: "academics", attendance: "attendance", exams: "exams", fees: "fees", lms: "lms", admissions: "admissions", stories: "stories", announcements: "announcements", inquiries: "inquiries" },
  teacher: { classes: "academics", attendance: "attendance", materials: "lms", assignments: "lms", marks: "exams" },
  student: { attendance: "attendance", results: "exams", materials: "lms", assignments: "lms", timetable: "academics", fees: "fees", stories: "stories" },
  parent: { children: "students", attendance: "attendance", results: "exams", fees: "fees", announcements: "announcements" },
};
