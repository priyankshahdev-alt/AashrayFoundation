import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminOverview } from "../lib/api";
import {
  EmptyState,
  Icon,
  Skeleton,
  formatDateTime,
  formatRelative,
} from "./ui";
import { PAGE_GROUP_LABELS, PAGE_ICONS } from "./blocks";

const ACTION_META = {
  update: { icon: "edit", label: "Updated" },
  create: { icon: "add", label: "Added" },
  delete: { icon: "delete", label: "Removed" },
  replace: { icon: "swap_horiz", label: "Image replaced" },
  restore: { icon: "history", label: "Restored" },
};

function PageIcon({ path }) {
  return PAGE_ICONS[path] || "web";
}

export default function Dashboard() {
  const [state, setState] = useState({ loading: true, data: null, error: "" });

  useEffect(() => {
    let active = true;
    adminOverview()
      .then((data) => {
        if (active) setState({ loading: false, data, error: "" });
      })
      .catch((error) => {
        if (active) setState({ loading: false, data: null, error: error.message });
      });
    return () => {
      active = false;
    };
  }, []);

  if (state.loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-80" />
          <Skeleton className="h-4 w-[420px]" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-[148px]" />
          <Skeleton className="h-[148px]" />
          <Skeleton className="h-[148px]" />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-[300px]" />
          <Skeleton className="h-[300px]" />
        </div>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="rounded-[16px] border border-dangerLine bg-dangerBg px-4 py-3 text-[13px] text-danger">
        {state.error}
      </div>
    );
  }

  const { stats, pages, recent } = state.data;
  const homePage = pages.find((page) => page.path === "/");
  const visibleCount = (page) => page.sections.filter((section) => section.is_visible).length;
  const pageGroups = pages.length;

  const statsCards = [
    {
      label: "Published sections",
      value: `${stats.published_sections}/${stats.total_sections}`,
      helper: `${pageGroups} page groups managed from this panel`,
      icon: "layers",
      tone: "bg-wash text-indigo",
    },
    {
      label: "Cloudinary images",
      value: stats.media_count,
      helper: "Live links stored in the Neon database",
      icon: "cloud_done",
      tone: "bg-successBg text-success",
    },
    {
      label: "Last published",
      value: formatRelative(stats.last_published),
      helper: stats.last_published ? formatDateTime(stats.last_published) : "No changes yet",
      icon: "schedule",
      tone: "bg-[#fdf3df] text-sunStrong",
    },
  ];

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="s-eyebrow">Dashboard</p>
          <h1 className="s-title mt-2 text-[30px] sm:text-[36px]">Content overview</h1>
          <p className="s-help mt-2 max-w-[560px] text-[13px]">
            Every photo shown on the public website is stored in Cloudinary and linked from
            Neon. Pick a section, change its content or photos and publish — open pages update
            live.
          </p>
        </div>
        <div className="flex shrink-0 gap-2.5">
          {homePage ? (
            <Link to={`/admin/pages/${homePage.id}`} className="s-btn s-btn-dark">
              <Icon name="edit" style={{ fontSize: 16 }} />
              Edit homepage
            </Link>
          ) : null}
          <a href="/" target="_blank" rel="noreferrer" className="s-btn">
            <Icon name="open_in_new" style={{ fontSize: 16 }} />
            View website
          </a>
        </div>
      </div>

      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {statsCards.map((card) => (
          <div key={card.label} className="s-card flex items-start justify-between gap-3 p-6">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                {card.label}
              </p>
              <p className="s-title tabular mt-2.5 text-[30px] leading-none">{card.value}</p>
              <p className="s-help mt-3">{card.helper}</p>
            </div>
            <span className={`s-icon-circle h-10 w-10 ${card.tone}`}>
              <Icon name={card.icon} style={{ fontSize: 20 }} />
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.05fr_1fr]">
        <section className="s-card p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="s-title text-[21px]">Recent changes</h2>
              <p className="s-help mt-1">Every save keeps the previous version so you can restore it.</p>
            </div>
            <Link
              to="/admin/activity"
              className="s-help flex shrink-0 items-center gap-1 font-semibold text-ink hover:text-indigo"
            >
              View all
              <Icon name="arrow_forward" style={{ fontSize: 15 }} />
            </Link>
          </div>

          <div className="mt-5">
            {recent.length === 0 ? (
              <EmptyState
                icon="history"
                title="No published changes yet"
                text='Replace an image and press "Save & publish". It will show up here with a restore option.'
              />
            ) : (
              <div className="space-y-2">
                {recent.map((entry) => {
                  const meta = ACTION_META[entry.action] || { icon: "edit", label: entry.action };
                  const to =
                    entry.section_id && entry.page_id
                      ? `/admin/pages/${entry.page_id}/sections/${entry.section_id}`
                      : entry.page_id
                        ? `/admin/pages/${entry.page_id}`
                        : "/admin/activity";
                  return (
                    <Link
                      key={entry.id}
                      to={to}
                      className="flex items-center gap-3 rounded-[16px] border border-line bg-paper/60 px-4 py-3 transition-colors hover:border-lineStrong hover:bg-soft"
                    >
                      <span className="s-icon-circle h-8 w-8 bg-white text-indigo shadow-soft">
                        <Icon name={meta.icon} style={{ fontSize: 16 }} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-ink">
                          {entry.label || meta.label}
                        </p>
                        <p className="text-[11.5px] text-muted">
                          {entry.page_name ? `${entry.page_name} · ` : ""}
                          {meta.label} · {formatRelative(entry.created_at)}
                        </p>
                      </div>
                      <Icon name="chevron_right" className="text-muted" style={{ fontSize: 17 }} />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="s-card p-6 sm:p-7">
          <h2 className="s-title text-[21px]">Pages</h2>
          <p className="s-help mt-1">Choose a page group to jump straight into its sections.</p>

          <div className="studio-scroll mt-5 max-h-[380px] space-y-2 overflow-y-auto pr-1">
            <Link
              to="/admin/settings"
              className="flex items-center gap-3 rounded-[16px] border border-line bg-paper/50 px-4 py-3 transition-colors hover:border-lineStrong hover:bg-soft"
            >
              <span className="s-icon-circle h-9 w-9 bg-white text-indigo shadow-soft">
                <Icon name="tune" style={{ fontSize: 18 }} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink">Brand &amp; Global</p>
                <p className="text-[11.5px] text-muted">Logo, QR, footer, contact &amp; menu</p>
              </div>
              <Icon name="chevron_right" className="text-muted" style={{ fontSize: 17 }} />
            </Link>

            {pages.map((page) => (
              <Link
                key={page.id}
                to={`/admin/pages/${page.id}`}
                className="flex items-center gap-3 rounded-[16px] border border-line bg-paper/50 px-4 py-3 transition-colors hover:border-lineStrong hover:bg-soft"
              >
                <span className="s-icon-circle h-9 w-9 bg-white text-indigo shadow-soft">
                  <Icon name={PageIcon(page)} style={{ fontSize: 18 }} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {PAGE_GROUP_LABELS[page.path] || page.name}
                  </p>
                  <p className="text-[11.5px] text-muted">
                    {visibleCount(page)}/{page.sections.length} sections live · {page.sections.length} editable
                  </p>
                </div>
                <Icon name="chevron_right" className="text-muted" style={{ fontSize: 17 }} />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="s-card mt-5 p-6 sm:p-7">
        <p className="s-eyebrow">Simple workflow</p>
        <h2 className="s-title mt-2 text-[21px]">Publishing is three simple steps</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            { n: "1", title: "Pick a section", text: "Use the sidebar to open any page section." },
            { n: "2", title: "Change content or photos", text: "Edit text, swap images and reorder items." },
            { n: "3", title: "Press Save & publish", text: "Changes go live immediately on the website." },
          ].map((step) => (
            <div key={step.n} className="rounded-[18px] border border-line bg-paper/60 p-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo text-[11px] font-bold text-white">
                {step.n}
              </span>
              <p className="s-font mt-3 text-[13.5px] font-semibold text-ink">{step.title}</p>
              <p className="s-help mt-1">{step.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
