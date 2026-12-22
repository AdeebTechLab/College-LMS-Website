import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth, portalFor } from "./context/AuthContext";
import { navByRole, portalRoles, routeMap } from "./config/nav";
import DashboardLayout from "./components/layout/DashboardLayout";
import Home from "./pages/public/Home";
import PublicLayout from "./components/layout/PublicLayout";
import { About, Departments, Programs, Faculty, Stories, Story, News, Contact } from "./pages/public/Site";
import Apply from "./pages/public/Apply";
import Login from "./pages/auth/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import RoleDashboard from "./pages/RoleDashboard";
import ResourcePage from "./pages/ResourcePage";
import { Reports, Settings } from "./pages/admin/Extra";

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={`/${portalFor(user.role)}`} replace />;
  return children;
}

const pageFor = (portal, item) => {
  if (item.end) return portal === "admin" ? <AdminDashboard /> : <RoleDashboard portal={portal} />;
  if (item.to === "reports") return <Reports />;
  if (item.to === "settings") return <Settings />;
  const readOnly = ((portal === "student" || portal === "parent") && item.to !== "stories") || (portal === "teacher" && item.to === "classes");
  return <ResourcePage key={`${portal}/${item.to}`} name={routeMap[portal][item.to]} readOnly={readOnly} />;
};

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/departments" element={<Departments />} />
        <Route path="/programs" element={<Programs />} />
        <Route path="/faculty" element={<Faculty />} />
        <Route path="/success-stories" element={<Stories />} />
        <Route path="/success-stories/:id" element={<Story />} />
        <Route path="/news" element={<News />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admissions" element={<Apply />} />
      </Route>
      <Route path="/login" element={<Login />} />
      {Object.entries(navByRole).map(([portal, items]) => (
        <Route key={portal} path={`/${portal}`} element={<Protected roles={portalRoles[portal]}><DashboardLayout /></Protected>}>
          {items.map((i) => (i.end ? <Route key="home" index element={pageFor(portal, i)} /> : <Route key={i.to} path={i.to} element={pageFor(portal, i)} />))}
        </Route>
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
