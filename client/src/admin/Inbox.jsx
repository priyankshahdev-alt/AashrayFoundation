import { useEffect, useState } from "react";
import { adminListSubmissions, adminUpdateSubmission } from "../lib/api";
import { EmptyState, Icon, Skeleton, toast } from "./ui";

const STATUSES = ["new", "read", "replied", "archived"];

const TYPE_LABELS = {
  contact: "Contact",
  volunteer: "Volunteer",
  partner: "Partner",
  newsletter: "Newsletter",
};

export default function Inbox() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState({ type: "", status: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function load(next = filter) {
    setLoading(true);
    adminListSubmissions({ type: next.type, status: next.status, limit: 100 })
      .then((data) => setItems(data.submissions || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function setStatus(id, status) {
    try {
      await adminUpdateSubmission(id, status);
      setItems((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
      toast("Status updated");
    } catch (err) {
      toast(err.message || "Could not update", "error");
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="s-eyebrow">Inbox</p>
          <h1 className="s-title mt-2 text-[30px] sm:text-[36px]">Form submissions</h1>
          <p className="s-help mt-2 max-w-[560px] text-[13px]">
            Messages sent through the contact, volunteer and partner forms on the website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="s-input w-[140px]"
            value={filter.type}
            onChange={(event) => {
              const next = { ...filter, type: event.target.value };
              setFilter(next);
              load(next);
            }}
          >
            <option value="">All forms</option>
            <option value="contact">Contact</option>
            <option value="volunteer">Volunteer</option>
            <option value="partner">Partner</option>
            <option value="newsletter">Newsletter</option>
          </select>
          <select
            className="s-input w-[140px]"
            value={filter.status}
            onChange={(event) => {
              const next = { ...filter, status: event.target.value };
              setFilter(next);
              load(next);
            }}
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <button type="button" className="s-btn" onClick={() => load()}>
            <Icon name="refresh" style={{ fontSize: 16 }} />
            Refresh
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-5 rounded-[14px] border border-dangerLine bg-dangerBg px-4 py-3 text-[12.5px] text-danger">
          {error}
        </div>
      ) : null}

      <div className="mt-7">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-[110px]" />
            <Skeleton className="h-[110px]" />
            <Skeleton className="h-[110px]" />
          </div>
        ) : null}

        {!loading && items.length === 0 ? (
          <div className="s-card p-8">
            <EmptyState
              icon="mail"
              title="No messages yet"
              text="When someone submits a form on the website, it will appear here."
            />
          </div>
        ) : null}

        {!loading && items.length > 0 ? (
          <div className="space-y-3">
            {items.map((item) => (
              <article key={item.id} className="s-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`s-pill ${
                      item.status === "new" ? "s-pill-warn" : "s-pill-muted"
                    }`}
                  >
                    {TYPE_LABELS[item.form_type] || item.form_type}
                  </span>
                  <p className="text-[13.5px] font-semibold text-ink">
                    {item.name || item.email || "Anonymous"}
                  </p>
                  {item.email ? <span className="s-help">{item.email}</span> : null}
                  {item.phone ? <span className="s-help">{item.phone}</span> : null}
                  <span className="s-help ml-auto">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>

                {item.subject ? (
                  <p className="s-help mt-2">
                    <strong>Subject:</strong> {item.subject}
                  </p>
                ) : null}
                {item.message ? (
                  <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-textmid">
                    {item.message}
                  </p>
                ) : null}

                {item.payload && Object.keys(item.payload).length > 2 ? (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[11.5px] font-semibold text-muted">
                      All fields
                    </summary>
                    <pre className="s-input mt-2 overflow-auto font-mono text-[11px]">
                      {JSON.stringify(item.payload, null, 2)}
                    </pre>
                  </details>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <select
                    className="s-input w-[150px]"
                    value={item.status}
                    onChange={(event) => setStatus(item.id, event.target.value)}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  {item.email ? (
                    <a className="s-btn s-btn-sm" href={`mailto:${item.email}`}>
                      <Icon name="reply" style={{ fontSize: 15 }} />
                      Reply by email
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
