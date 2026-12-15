import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminActivity } from "../lib/api";
import { EmptyState, Icon, Skeleton, formatDateTime, formatRelative } from "./ui";

const ACTION_META = {
  update: { icon: "edit", label: "Updated", tone: "bg-wash text-indigo" },
  create: { icon: "add", label: "Added", tone: "bg-successBg text-success" },
  delete: { icon: "delete", label: "Removed", tone: "bg-dangerBg text-danger" },
  replace: { icon: "swap_horiz", label: "Image replaced", tone: "bg-[#fdf3df] text-sunStrong" },
  restore: { icon: "history", label: "Restored", tone: "bg-wash text-indigo" },
};

export default function Activity() {
  const [state, setState] = useState({ loading: true, items: [], error: "" });

  useEffect(() => {
    let active = true;
    adminActivity(100)
      .then((data) => {
        if (active) setState({ loading: false, items: data.activity || [], error: "" });
      })
      .catch((error) => {
        if (active) setState({ loading: false, items: [], error: error.message });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <p className="s-eyebrow">Activity</p>
      <h1 className="s-title mt-2 text-[30px] sm:text-[36px]">Change history</h1>
      <p className="s-help mt-2 max-w-[560px] text-[13px]">
        Every update made from the studio is recorded here with a link back to the section.
      </p>

      <div className="s-card mt-7 p-5 sm:p-6">
        {state.loading ? (
          <div className="space-y-3">
            <Skeleton className="h-[64px]" />
            <Skeleton className="h-[64px]" />
            <Skeleton className="h-[64px]" />
          </div>
        ) : null}

        {state.error ? (
          <div className="rounded-[14px] border border-dangerLine bg-dangerBg px-4 py-3 text-[12.5px] text-danger">
            {state.error}
          </div>
        ) : null}

        {!state.loading && !state.error && state.items.length === 0 ? (
          <EmptyState
            icon="history"
            title="No activity yet"
            text="Open a section and press Save & publish — changes will appear here."
          />
        ) : null}

        {!state.loading && state.items.length > 0 ? (
          <div className="divide-y divide-line">
            {state.items.map((entry) => {
              const meta = ACTION_META[entry.action] || {
                icon: "edit",
                label: entry.action,
                tone: "bg-soft text-muted",
              };
              const canOpen = Boolean(entry.page_id);
              const to = entry.section_id
                ? `/admin/pages/${entry.page_id}/sections/${entry.section_id}`
                : `/admin/pages/${entry.page_id}`;

              return (
                <div key={entry.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span className={`s-icon-circle h-9 w-9 ${meta.tone}`}>
                    <Icon name={meta.icon} style={{ fontSize: 18 }} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[13px] font-semibold text-ink">
                        {entry.label || meta.label}
                      </p>
                      {entry.version ? (
                        <span className="s-pill s-pill-muted tabular">v{entry.version}</span>
                      ) : null}
                      <span className="s-pill s-pill-accent">{meta.label}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted">
                      {entry.page_name ? `${entry.page_name} · ` : ""}
                      {formatDateTime(entry.created_at)}
                    </p>
                  </div>

                  <span className="hidden text-[11.5px] text-muted sm:block">
                    {formatRelative(entry.created_at)}
                  </span>

                  {canOpen ? (
                    <Link to={to} className="s-btn s-btn-sm shrink-0">
                      Open
                      <Icon name="arrow_forward" style={{ fontSize: 14 }} />
                    </Link>
                  ) : (
                    <span className="s-btn s-btn-sm shrink-0 opacity-40">Open</span>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
