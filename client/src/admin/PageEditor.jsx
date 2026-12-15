import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  adminCreateSection,
  adminDeleteSection,
  adminDuplicateSection,
  adminGetPage,
  adminPatchSection,
  adminReorderSections,
  adminUpdatePage,
} from "../lib/api";
import {
  PAGE_GROUP_LABELS,
  SECTION_GROUPS,
  SECTION_HINT,
  SECTION_ICONS,
  SECTION_LABEL,
} from "./blocks";
import { EmptyState, Icon, Modal, Skeleton, toast } from "./ui";

function sectionImage(section) {
  return (
    section.image_thumb_url ||
    section.image_url ||
    section.items?.find((item) => item.image_thumb_url || item.image_url)?.image_thumb_url ||
    section.items?.find((item) => item.image_url)?.image_url ||
    null
  );
}

function sectionPreview(section) {
  if (section.heading) return section.heading;
  if (section.subheading) return section.subheading;
  if (section.items?.length) {
    return `${section.items.length} item${section.items.length === 1 ? "" : "s"}`;
  }
  if (section.image_url) return "Photo";
  return "No content yet";
}

export default function PageEditor() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pageForm, setPageForm] = useState(null);

  function load() {
    setLoading(true);
    adminGetPage({ id: pageId })
      .then((payload) => {
        setData(payload);
        setPageForm({
          name: payload.page.name,
          path: payload.page.path,
          nav_label: payload.page.nav_label || "",
          seo_title: payload.page.seo_title || "",
          seo_description: payload.page.seo_description || "",
          is_published: payload.page.is_published,
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  async function addSection(type) {
    setBusy(true);
    try {
      const { section } = await adminCreateSection({
        page_id: data.page.id,
        type,
        settings: {},
      });
      setShowAdd(false);
      toast(`${SECTION_LABEL(type)} added`);
      navigate(`/admin/pages/${pageId}/sections/${section.id}`);
    } catch (err) {
      toast(err.message || "Could not add section", "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleVisible(section) {
    try {
      await adminPatchSection({ id: section.id, is_visible: !section.is_visible });
      load();
    } catch (err) {
      toast(err.message || "Could not update", "error");
    }
  }

  async function removeSection(section) {
    if (!window.confirm(`Remove the "${SECTION_LABEL(section.type)}" section?`)) return;
    try {
      await adminDeleteSection(section.id);
      toast("Section removed");
      load();
    } catch (err) {
      toast(err.message || "Could not remove", "error");
    }
  }

  async function duplicateSection(section) {
    try {
      await adminDuplicateSection(section.id);
      toast("Section duplicated");
      load();
    } catch (err) {
      toast(err.message || "Could not duplicate", "error");
    }
  }

  async function moveSection(index, direction) {
    const target = index + direction;
    if (!data || target < 0 || target >= data.sections.length) return;
    const next = [...data.sections];
    [next[index], next[target]] = [next[target], next[index]];
    setData({ ...data, sections: next });
    try {
      await adminReorderSections(next.map((section) => section.id));
    } catch (err) {
      toast(err.message || "Could not reorder", "error");
      load();
    }
  }

  async function savePageSettings(event) {
    event.preventDefault();
    try {
      await adminUpdatePage({ id: data.page.id, ...pageForm });
      setShowSettings(false);
      toast("Page settings saved");
      load();
    } catch (err) {
      toast(err.message || "Could not save", "error");
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-[420px]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-[16px] border border-dangerLine bg-dangerBg px-4 py-3 text-[13px] text-danger">
        {error || "Page not found"}
      </div>
    );
  }

  const page = data.page;
  const pageLabel = PAGE_GROUP_LABELS[page.path] || page.name;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="s-eyebrow">Page</p>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="s-title text-[28px] sm:text-[34px]">{pageLabel}</h1>
            {page.is_published ? (
              <span className="s-pill s-pill-ok">
                <span className="h-1.5 w-1.5 rounded-full bg-successDot" />
                Published
              </span>
            ) : (
              <span className="s-pill s-pill-warn">Hidden</span>
            )}
          </div>
          <p className="s-help mt-2">
            {data.sections.length} sections · <code className="text-[11px]">{page.path}</code>
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <Link to="/admin" className="s-btn">
            <Icon name="arrow_back" style={{ fontSize: 16 }} />
            Dashboard
          </Link>
          <button type="button" className="s-btn" onClick={() => setShowSettings(true)}>
            <Icon name="settings" style={{ fontSize: 16 }} />
            Page settings
          </button>
          <a href={page.path} target="_blank" rel="noreferrer" className="s-btn">
            <Icon name="open_in_new" style={{ fontSize: 16 }} />
            View page
          </a>
        </div>
      </div>

      <div className="mt-7 s-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="s-title text-[20px]">Sections</h2>
            <p className="s-help mt-1">Open a section to edit its text, photos and order.</p>
          </div>
          <button type="button" className="s-btn s-btn-primary" onClick={() => setShowAdd(true)}>
            <Icon name="add" style={{ fontSize: 17 }} />
            Add section
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {data.sections.length === 0 ? (
            <EmptyState
              icon="view_agenda"
              title="No sections yet"
              text="Add the first section to build this page."
            >
              <button type="button" className="s-btn s-btn-primary" onClick={() => setShowAdd(true)}>
                <Icon name="add" style={{ fontSize: 17 }} />
                Add section
              </button>
            </EmptyState>
          ) : null}

          {data.sections.map((section, index) => (
            <div
              key={section.id}
              className="flex flex-wrap items-center gap-3 rounded-[18px] border border-line bg-paper/50 p-3.5 transition-colors hover:border-lineStrong"
            >
              <div className="flex h-[64px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-white">
                {sectionImage(section) ? (
                  <img
                    src={sectionImage(section)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Icon
                    name={SECTION_ICONS[section.type] || "view_agenda"}
                    className="text-indigo"
                    style={{ fontSize: 24 }}
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-ink">
                  {SECTION_LABEL(section.type)}
                </p>
                <p className="truncate text-[11.5px] text-muted">{sectionPreview(section)}</p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className={`s-pill ${section.is_visible ? "s-pill-ok" : "s-pill-muted"}`}
                  onClick={() => toggleVisible(section)}
                  title={section.is_visible ? "Hide section" : "Show section"}
                >
                  {section.is_visible ? "Live" : "Hidden"}
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted hover:text-ink disabled:opacity-30"
                  onClick={() => moveSection(index, -1)}
                  disabled={index === 0}
                  title="Move up"
                >
                  <Icon name="arrow_upward" style={{ fontSize: 16 }} />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted hover:text-ink disabled:opacity-30"
                  onClick={() => moveSection(index, 1)}
                  disabled={index === data.sections.length - 1}
                  title="Move down"
                >
                  <Icon name="arrow_downward" style={{ fontSize: 16 }} />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted hover:text-ink"
                  onClick={() => duplicateSection(section)}
                  title="Duplicate"
                >
                  <Icon name="content_copy" style={{ fontSize: 16 }} />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted hover:border-dangerLine hover:text-danger"
                  onClick={() => removeSection(section)}
                  title="Remove"
                >
                  <Icon name="delete" style={{ fontSize: 16 }} />
                </button>
                {section.type === "gallery" ? (
                  <Link
                    to={`/admin/pages/${page.id}/sections/${section.id}`}
                    className="s-btn s-btn-sm"
                    title="Upload photos to this album"
                  >
                    <Icon name="add_photo_alternate" style={{ fontSize: 15 }} />
                    Add photos
                  </Link>
                ) : null}
                <Link
                  to={`/admin/pages/${page.id}/sections/${section.id}`}
                  className="s-btn s-btn-primary s-btn-sm ml-1"
                >
                  Edit
                  <Icon name="arrow_forward" style={{ fontSize: 15 }} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showAdd ? (
        <Modal
          title="Add a section"
          subtitle={`Choose what you want to add to ${pageLabel}.`}
          onClose={() => setShowAdd(false)}
          width={760}
        >
          <div className="space-y-5">
            {SECTION_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  {group.title}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {group.types.map((type) => (
                    <button
                      key={type}
                      type="button"
                      disabled={busy}
                      onClick={() => addSection(type)}
                      className="rounded-[16px] border border-line bg-white p-3.5 text-left transition-colors hover:border-indigo hover:bg-wash"
                    >
                      <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                        <Icon
                          name={SECTION_ICONS[type] || "view_agenda"}
                          className="text-indigo"
                          style={{ fontSize: 18 }}
                        />
                        {SECTION_LABEL(type)}
                      </span>
                      <span className="s-help mt-1 block">{SECTION_HINT(type)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Modal>
      ) : null}

      {showSettings && pageForm ? (
        <Modal
          title="Page settings"
          subtitle="Name, menu label, search description and visibility."
          onClose={() => setShowSettings(false)}
          width={560}
        >
          <form onSubmit={savePageSettings}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="s-label">Page name</label>
                <input
                  className="s-input"
                  value={pageForm.name}
                  onChange={(event) => setPageForm({ ...pageForm, name: event.target.value })}
                />
              </div>
              <div>
                <label className="s-label">Menu label</label>
                <input
                  className="s-input"
                  value={pageForm.nav_label}
                  onChange={(event) => setPageForm({ ...pageForm, nav_label: event.target.value })}
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="s-label">Browser title (SEO)</label>
              <input
                className="s-input"
                value={pageForm.seo_title}
                onChange={(event) => setPageForm({ ...pageForm, seo_title: event.target.value })}
              />
            </div>
            <div className="mt-4">
              <label className="s-label">Search description (SEO)</label>
              <textarea
                className="s-input"
                rows={3}
                value={pageForm.seo_description}
                onChange={(event) =>
                  setPageForm({ ...pageForm, seo_description: event.target.value })
                }
              />
            </div>
            <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-[13px] text-textmid">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2e2c8a]"
                checked={pageForm.is_published}
                onChange={(event) =>
                  setPageForm({ ...pageForm, is_published: event.target.checked })
                }
              />
              Show this page on the website
            </label>
            <div className="mt-4">
              <label className="s-label">Page address (advanced)</label>
              <input
                className="s-input"
                value={pageForm.path}
                onChange={(event) => setPageForm({ ...pageForm, path: event.target.value })}
              />
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button type="button" className="s-btn" onClick={() => setShowSettings(false)}>
                Cancel
              </button>
              <button type="submit" className="s-btn s-btn-primary">
                Save settings
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
