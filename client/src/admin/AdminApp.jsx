import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { adminMe } from "../lib/api";
import AdminLogin from "./AdminLogin";
import AdminLayout from "./AdminLayout";
import Dashboard from "./Dashboard";
import Activity from "./Activity";
import PageEditor from "./PageEditor";
import SectionEditor from "./SectionEditor";
import MediaLibrary from "./MediaLibrary";
import Settings from "./Settings";
import Inbox from "./Inbox";
import { ToastHost } from "./ui";
import "./studio.css";

export default function AdminApp() {
  const [user, setUser] = useState(undefined);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    document.body.classList.add("studio-body");
    return () => document.body.classList.remove("studio-body");
  }, []);

  useEffect(() => {
    if (document.getElementById("studio-fonts")) return;
    const link = document.createElement("link");
    link.id = "studio-fonts";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Playfair+Display:wght@500;600;700;800;900&display=swap";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        setUser(null);
        setAuthError("The admin service is taking too long to respond.");
      }
    }, 10000);

    adminMe()
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch((error) => {
        if (!active) return;
        setUser(null);
        if (error.status >= 500) {
          setAuthError(
            "The admin API returned a server error. Check the environment variables in Vercel (database and Cloudinary).",
          );
        } else if (error.status !== 401) {
          setAuthError(error.message || "Could not reach the admin service.");
        }
      })
      .finally(() => clearTimeout(timer));

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  if (user === undefined) {
    return (
      <div className="studio-root flex min-h-screen items-center justify-center bg-[#eef1fa] text-[13px] text-muted">
        Loading admin…
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AdminLogin onLogin={setUser} notice={authError} />
        <ToastHost />
      </>
    );
  }

  return (
    <AdminLayout user={user} onLogout={() => setUser(null)}>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="activity" element={<Activity />} />
        <Route path="pages/:pageId" element={<PageEditor />} />
        <Route path="pages/:pageId/sections/:sectionId" element={<SectionEditor />} />
        <Route path="media" element={<MediaLibrary />} />
        <Route path="settings" element={<Settings />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
      <ToastHost />
    </AdminLayout>
  );
}
