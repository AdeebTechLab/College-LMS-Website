import { useState } from "react";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  Link,
} from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Menu,
  Bell,
  Search,
  ChevronDown,
  LogOut,
  ChevronsLeft,
  X,
  GraduationCap,
} from "lucide-react";
import { useAuth, portalFor } from "../../context/AuthContext";
import { navByRole, routeMap } from "../../config/nav";
import { modules } from "../../config/modules";
import { useData } from "../../context/DataContext";

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { db, update, reset, notify } = useData();
  const [term, setTerm] = useState("");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(null); // "bell" | "profile" | null

  const portal = portalFor(user.role);
  const items = navByRole[portal].filter(
    (i) => !i.superOnly || user.role === "super_admin",
  );
  const crumbs = pathname.split("/").filter(Boolean);

  const Nav = ({ compact }) => (
    <nav
      className="flex-1 space-y-1 overflow-y-auto px-3 py-4 no-scrollbar"
      aria-label="Main"
    >
      {items.map(({ label, to, icon: Icon, end }) => (
        <NavLink
          key={label}
          to={`/${portal}/${to}`}
          end={end}
          onClick={() => setDrawer(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? "bg-accent text-primary" : "text-white/80 hover:bg-accent/20 hover:text-white"}`
          }
        >
          <Icon size={19} aria-hidden className="shrink-0" />
          {!compact && <span className="truncate">{label}</span>}
        </NavLink>
      ))}
    </nav>
  );

  const Brand = ({ compact }) => (
    <Link to="/" className="flex h-16 items-center gap-3 px-5 text-white">
      <GraduationCap size={26} className="shrink-0 text-accent" aria-hidden />
      {!compact && (
        <span className="font-serif text-lg font-semibold">
          Meridian College
        </span>
      )}
    </Link>
  );

  return (
    <div className="flex min-h-screen">
      <motion.aside
        animate={{ width: collapsed ? 76 : 264 }}
        transition={{ duration: 0.2 }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col bg-primary lg:flex"
      >
        <Brand compact={collapsed} />
        <Nav compact={collapsed} />
        <button
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="m-3 flex items-center justify-center rounded-lg py-2 text-white/70 hover:bg-accent/20 hover:text-white"
        >
          <ChevronsLeft size={18} className={collapsed ? "rotate-180" : ""} />
        </button>
      </motion.aside>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-primary/40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-primary lg:hidden"
              initial={{ x: -288 }}
              animate={{ x: 0 }}
              exit={{ x: -288 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex items-center justify-between pr-3">
                <Brand />
                <button
                  onClick={() => setDrawer(false)}
                  aria-label="Close menu"
                  className="text-white"
                >
                  <X />
                </button>
              </div>
              <Nav />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-accent/60 bg-surface/95 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setDrawer(true)}
            aria-label="Open menu"
            className="text-primary lg:hidden"
          >
            <Menu />
          </button>
          <label className="relative hidden max-w-sm flex-1 sm:block">
            <span className="sr-only">Search</span>
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary"
              aria-hidden
            />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || !term.trim()) return;
                const t = term.trim().toLowerCase();
                const hit = items.find((i) => {
                  const m = modules[routeMap[portal][i.to]];
                  return (
                    m &&
                    db[m.col].some((r) =>
                      Object.values(r).join(" ").toLowerCase().includes(t),
                    )
                  );
                });
                if (hit) {
                  navigate(
                    `/${portal}/${hit.to}?q=${encodeURIComponent(term.trim())}`,
                  );
                  setTerm("");
                } else notify(`No results for "${term.trim()}"`);
              }}
              placeholder="Search, then press Enter"
              className="w-full rounded-lg border border-accent bg-background py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setMenu(menu === "bell" ? null : "bell")}
                aria-label="Notifications"
                className="relative grid size-10 place-items-center rounded-lg text-primary hover:bg-accent/40"
              >
                <Bell size={20} />
                {db.notifications.some((n) => !n.read) && (
                  <span className="absolute right-2 top-2 size-2 rounded-full bg-primary" />
                )}
              </button>
              <Pop open={menu === "bell"} className="w-72">
                <p className="px-3 py-2 text-sm font-semibold text-primary">
                  Notifications
                </p>
                {db.notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() =>
                      update("notifications", n.id, { read: true })
                    }
                    className={`block w-full border-t border-accent/50 px-3 py-2.5 text-left text-sm ${n.read ? "text-secondary" : "font-medium text-ink"}`}
                  >
                    {n.title}
                  </button>
                ))}
                <button
                  onClick={() =>
                    db.notifications.forEach((n) =>
                      update("notifications", n.id, { read: true }),
                    )
                  }
                  className="w-full border-t border-accent/50 px-3 py-2.5 text-sm text-primary hover:bg-accent/40"
                >
                  Mark all as read
                </button>
              </Pop>
            </div>
            <div className="relative">
              <button
                onClick={() => setMenu(menu === "profile" ? null : "profile")}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent/40"
              >
                <span className="grid size-8 place-items-center rounded-full bg-primary text-sm font-semibold text-white">
                  {user.name[0]}
                </span>
                <span className="hidden text-left text-sm sm:block">
                  <span className="block font-medium text-primary">
                    {user.name}
                  </span>
                  <span className="block text-xs capitalize text-secondary">
                    {user.role.replace("_", " ")}
                  </span>
                </span>
                <ChevronDown size={16} className="text-secondary" />
              </button>
              <Pop open={menu === "profile"} className="w-56">
                <button
                  onClick={() => {
                    reset();
                    setMenu(null);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-primary hover:bg-accent/40"
                >
                  Restore sample data
                </button>
                <button
                  onClick={() => {
                    logout();
                    navigate("/login");
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-primary hover:bg-accent/40"
                >
                  <LogOut size={16} />
                  Log out
                </button>
              </Pop>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-secondary">
            {crumbs.map((c, i) => (
              <span key={i} className="capitalize">
                {i > 0 && " / "}
                {c}
              </span>
            ))}
          </nav>
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function Pop({ open, className = "", children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.12 }}
          className={`absolute right-0 top-12 z-50 overflow-hidden rounded-xl border border-accent bg-surface shadow-lg ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
