import { useEffect, useState } from "react";
import { NavLink, Link, Outlet, useLocation } from "react-router-dom";
import { GraduationCap, Menu, X } from "lucide-react";

const links = [["About", "/about"], ["Departments", "/departments"], ["Programs", "/programs"], ["Faculty", "/faculty"], ["Success stories", "/success-stories"], ["News", "/news"], ["Contact", "/contact"]];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  const cls = ({ isActive }) => `rounded-md px-2.5 py-1.5 text-sm font-medium ${isActive ? "bg-accent text-primary" : "text-primary hover:bg-accent/40"}`;
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-primary focus:p-3 focus:text-white">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-accent/60 bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <Link to="/" className="flex items-center gap-2 font-serif text-xl font-semibold text-primary"><GraduationCap />Meridian College</Link>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">{links.map(([l, to]) => <NavLink key={to} to={to} className={cls}>{l}</NavLink>)}</nav>
          <div className="flex items-center gap-2">
            <Link to="/admissions" className="hidden rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 sm:block">Apply</Link>
            <Link to="/login" className="rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-accent/40">Portal login</Link>
            <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu" className="text-primary lg:hidden">{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {open && <nav aria-label="Mobile" className="flex flex-col gap-1 border-t border-accent/60 px-5 py-3 lg:hidden">{[...links, ["Apply", "/admissions"]].map(([l, to]) => <NavLink key={to} to={to} className={cls}>{l}</NavLink>)}</nav>}
      </header>
      <div className="flex-1"><Outlet /></div>
      <footer className="bg-primary text-sm text-accent">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 sm:grid-cols-3">
          <div><p className="font-serif text-lg text-white">Meridian College</p><p className="mt-2">12 University Road<br />admissions@meridian.edu</p></div>
          <div><p className="font-medium text-white">Explore</p><ul className="mt-2 space-y-1">{links.slice(0, 4).map(([l, to]) => <li key={to}><Link to={to} className="hover:underline">{l}</Link></li>)}</ul></div>
          <div><p className="font-medium text-white">Students and staff</p><ul className="mt-2 space-y-1"><li><Link to="/admissions" className="hover:underline">Apply online</Link></li><li><Link to="/login" className="hover:underline">Portal login</Link></li></ul></div>
        </div>
      </footer>
    </div>
  );
}
