import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { adminLogout, adminOverview } from "../lib/api";
import {
  BRAND,
  Icon,
} from "./ui";
import {
  PAGE_GROUP_LABELS,
  PAGE_ICONS,
  SECTION_ICONS,
  SECTION_LABEL,
  sectionNavLabel,
} from "./blocks";

const MAIN_PATHS = ["/", "/about", "/programs", "/gallery", "/donate", "/volunteer", "/contact"];

function SidebarLink({ to, children, end = false }) {
  return (
    <NavLink
      to={to}
      end={end}
      title={typeof children === "string" ? children : undefined}
      className={({ isActive }) =>
        `group flex items-center justify-between gap-2 rounded-full px-3.5 py-2 text-[13px] leading-snug transition-colors duration-150 ${
          isActive
            ? "bg-indigo font-semibold text-white shadow-[0_6px_18px_rgba(46,44,138,0.45)] ring-1 ring-white/25"
            : "text-white/80 hover:bg-white/[0.07] hover:text-white"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className="truncate">{children}</span>
          {isActive ? (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
          ) : null}
        </>
      )}
    </NavLink>
  );
}

function GroupTitle({ icon, children }) {
  return (
    <p className="mb-1.5 mt-6 flex items-center gap-2 px-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/55">
      {icon ? <Icon name={icon} style={{ fontSize: 14 }} /> : null}
      {children}
    </p>
  );
}

function SidebarContent({ pages, user, onLogout }) {
  const mainPages = MAIN_PATHS.map((path) => pages.find((page) => page.path === path)).filter(Boolean);
  const programPages = pages.filter((page) => page.path.startsWith("/programs/"));
  const otherPages = pages.filter(
    (page) => !MAIN_PATHS.includes(page.path) && !page.path.startsWith("/programs/"),
  );

  return (
    <>
      <div className="flex shrink-0 items-center gap-2.5 border-b border-white/10 px-1.5 pb-4">
        <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[12px] bg-white shadow-[0_4px_14px_rgba(0,0,0,0.25)]">
          <img src={BRAND.logo} alt="" className="h-8 w-8 object-contain" />
        </span>
        <div className="min-w-0">
          <p className="s-title truncate text-[16px] font-bold leading-tight text-white">
            {BRAND.name}
          </p>
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/60">
            {BRAND.studio}
          </p>
        </div>
      </div>

      <div className="studio-scroll studio-scroll-dark mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="flex flex-col gap-1">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-[12px] px-3.5 py-2.5 text-[12.5px] font-medium transition-colors ${
                isActive
                  ? "bg-white/[0.1] font-semibold text-white"
                  : "text-white/85 hover:bg-white/[0.06] hover:text-white"
              }`
            }
          >
            <Icon name="dashboard" style={{ fontSize: 17 }} />
            Dashboard
          </NavLink>
          <NavLink
            to="/admin/activity"
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-[12px] px-3.5 py-2.5 text-[12.5px] font-medium transition-colors ${
                isActive
                  ? "bg-white/[0.1] font-semibold text-white"
                  : "text-white/85 hover:bg-white/[0.06] hover:text-white"
              }`
            }
          >
            <Icon name="history" style={{ fontSize: 17 }} />
            Activity
          </NavLink>
        </div>

        <GroupTitle icon="tune">Brand &amp; Global</GroupTitle>
        <div className="flex flex-col gap-0.5">
          <SidebarLink to="/admin/settings">Logo, QR &amp; footer icons</SidebarLink>
          <SidebarLink to="/admin/media">Media library</SidebarLink>
          <SidebarLink to="/admin/inbox">Form inbox</SidebarLink>
        </div>

        {mainPages.map((page) => (
          <div key={page.id}>
            <GroupTitle icon={PAGE_ICONS[page.path] || "web"}>{PAGE_GROUP_LABELS[page.path] || page.name}</GroupTitle>
            <div className="flex flex-col gap-0.5">
              {page.sections.length === 0 ? (
                <SidebarLink to={`/admin/pages/${page.id}`}>Manage sections</SidebarLink>
              ) : (
                page.sections.map((section) => (
                  <SidebarLink
                    key={section.id}
                    to={`/admin/pages/${page.id}/sections/${section.id}`}
                  >
                    {sectionNavLabel(section)}
                  </SidebarLink>
                ))
              )}
            </div>
          </div>
        ))}

        {otherPages.length ? (
          <>
            <GroupTitle icon="description">Other pages</GroupTitle>
            <div className="flex flex-col gap-0.5">
              {otherPages.map((page) => (
                <SidebarLink key={page.id} to={`/admin/pages/${page.id}`}>
                  {page.name}
                </SidebarLink>
              ))}
            </div>
          </>
        ) : null}

        {programPages.length ? (
          <>
            <GroupTitle icon="diversity_3">Program pages</GroupTitle>
            <div className="flex flex-col gap-0.5">
              {programPages.map((page) => (
                <SidebarLink key={page.id} to={`/admin/pages/${page.id}`}>
                  {page.name}
                </SidebarLink>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <div className="mt-3 shrink-0 space-y-2 border-t border-white/10 pt-3">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between gap-2 rounded-[14px] border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-[12.5px] font-medium text-white/90 transition-colors hover:border-white/20 hover:bg-white/[0.1]"
        >
          <span className="flex items-center gap-2">
            <Icon name="open_in_new" style={{ fontSize: 16 }} />
            View live website
          </span>
          <Icon name="chevron_right" style={{ fontSize: 16 }} className="text-white/60" />
        </a>

        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo text-[12px] font-bold text-white ring-2 ring-white/10">
            {(user?.name || user?.email || "A").slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-white">{user?.email}</p>
            <p className="text-[9px] uppercase tracking-[0.16em] text-white/60">Administrator</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <Icon name="logout" style={{ fontSize: 18 }} />
          </button>
        </div>
      </div>
    </>
  );
}

export default function AdminLayout({ user, onLogout, children }) {
  const [pages, setPages] = useState([]);
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    adminOverview()
      .then((data) => {
        if (active) setPages(data.pages || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    setDrawer(false);
  }, [location.pathname]);

  async function handleLogout() {
    try {
      await adminLogout();
    } catch {
      /* session may already be gone */
    }
    onLogout();
  }

  return (
    <div className="studio-root min-h-screen bg-paper">
      {/* Desktop sidebar */}
      <aside className="studio-sidebar-bg fixed left-0 top-0 z-30 hidden h-screen w-[268px] flex-col p-4 lg:flex">
        <SidebarContent pages={pages} user={user} onLogout={handleLogout} />
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setDrawer(true)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink"
          aria-label="Open menu"
        >
          <Icon name="menu" />
        </button>
        <button
          type="button"
          onClick={() => navigate("/admin")}
          className="flex items-center gap-2"
        >
          <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-[10px] border border-line bg-white">
            <img src={BRAND.logo} alt="" className="h-6 w-6 object-contain" />
          </span>
          <span className="s-font text-[13px] font-bold text-ink">{BRAND.name}</span>
        </button>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo text-[11px] font-bold text-white">
          {(user?.email || "A").slice(0, 1).toUpperCase()}
        </span>
      </header>

      {/* Mobile drawer */}
      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#141233]/60"
            onClick={() => setDrawer(false)}
          />
          <aside className="studio-sidebar-bg relative flex h-full w-[290px] flex-col p-4 shadow-2xl">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10"
                aria-label="Close menu"
              >
                <Icon name="close" />
              </button>
            </div>
            <SidebarContent pages={pages} user={user} onLogout={handleLogout} />
          </aside>
        </div>
      ) : null}

      {/* Main */}
      <div className="min-h-screen lg:pl-[268px]">
        <main className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-20 sm:px-7 lg:px-9 lg:pt-7">
          {children}
        </main>
      </div>
    </div>
  );
}
