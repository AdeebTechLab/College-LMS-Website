import { motion } from "motion/react";
import { GraduationCap, Users, CalendarCheck, Wallet, ClipboardList, FileText } from "lucide-react";

const icons = { students: GraduationCap, teachers: Users, attendance: CalendarCheck, fees: Wallet, admissions: ClipboardList, exams: FileText };

export default function StatCard({ label, value, note, icon, index = 0 }) {
  const Icon = icons[icon] || Users;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04, duration: 0.25 }}
      className="flex items-start justify-between rounded-xl border border-accent/60 bg-surface p-5"
    >
      <div>
        <p className="text-sm text-secondary">{label}</p>
        <p className="mt-1 font-serif text-3xl font-semibold text-primary">{value}</p>
        <p className="mt-1 text-sm text-secondary">{note}</p>
      </div>
      <span className="grid size-10 place-items-center rounded-lg bg-accent/50 text-primary"><Icon size={20} aria-hidden /></span>
    </motion.div>
  );
}
