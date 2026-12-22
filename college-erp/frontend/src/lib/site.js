import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";
import { api, USE_MOCK } from "./api";

export function useTitle(title, description) {
  useEffect(() => {
    document.title = `${title} | Meridian College`;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}

// Public site content: from the browser data in sample mode, from one public API call otherwise.
export function usePublic() {
  const { db } = useData();
  const [remote, setRemote] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => { if (!USE_MOCK) api.get("/public/site").then(({ data }) => setRemote(data)).catch(() => setError(true)); }, []);
  if (USE_MOCK) {
    return {
      ready: true, error: false,
      departments: db.departments.filter((d) => d.status === "Active"), programs: db.programs.filter((p) => p.status === "Active"),
      faculty: db.teachers.filter((t) => t.status === "Active"), stories: db.stories.filter((s) => s.status === "Published"),
      news: db.announcements.filter((a) => a.audience === "All").slice(0, 6),
    };
  }
  return { ready: !!remote, error, departments: remote?.departments ?? [], programs: remote?.programs ?? [], faculty: remote?.faculty ?? [], stories: remote?.stories ?? [], news: remote?.news ?? [] };
}
