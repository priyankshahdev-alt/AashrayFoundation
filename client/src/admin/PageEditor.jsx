import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  adminCreateSection,
  adminDeleteSection,
  adminDuplicateSection,
  adminGetPage,
  adminPatchSection,
  adminReorderSections,
  adminUpdatePage,
} from "../lib/api";
import SectionEditor from "./SectionEditor";
import MediaPicker from "./MediaPicker";
import { SECTION_GROUPS, SECTION_HINT, SECTION_LABEL } from "./blocks";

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
  if (section.items?.length) return `${section.items.length} item${section.items.length === 1 ? "" : "s"}`;
  if (section.image_url) return "Photo";
  return "No content yet";
}

export default function PageEditor() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pageForm, setPageForm] = useState(null);
  const [picker, setPicker] = useState(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewMode, setPreviewMode] = useState("desktop");
  const [showPreview, setShowPreview] = useState(false);
  const resolveRef = useRef(null);

  function load() {
    setLoading(true);
    adminGetPage({ id })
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
        setPreviewKey((value) => value + 1);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function pickImage(currentId) {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setPicker({ currentId });
    });
  }

  function closePicker(media) {
    if (resolveRef.current) resolveRef.current(media || null);
    resolveRef.current = null;
    setPicker(null);
  }

  async function addSection(type) {
    setBusy(true);
    try {
      const { section } = await adminCreateSection({
        page_id: data.page.id,
        type,
        settings: {},
      });
      setShowAdd(false);
      setOpenId(section.id);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleVisible(section) {
    try {
      await adminPatchSection({ id: section.id, is_visible: !section.is_visible });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteSection(section) {
    if (!window.confirm(`Remove the "${SECTION_LABEL(section.type)}" block?`)) return;
    try {
      await adminDeleteSection(section.id);
      if (openId === section.id) setOpenId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function duplicateSection(section) {
    try {
      await adminDuplicateSection(section.id);
      load();
    } catch (err) {
      setError(err.message);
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
      setError(err.message);
      load();
    }
  }

  async function savePageSettings(event) {
    event.preventDefault();
    setError("");
    try {
      await adminUpdatePage({ id: data.page.id, ...pageForm });
      load();
      setShowSettings(false);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading && !data) return <div className="admin-loading">Loading page…</div>;
  if (!data) return <div className="admin-error">{error || "Page not found"}</div>;

  return (
    <div className="admin-edit-layout">
      <div className="admin-edit-main">
      <div className="admin-page-head">
        <div>
          <h1>{data.page.name}</h1>
          <p className="admin-muted">
            {data.page.is_published ? "Live on the website" : "Hidden from the website"} · {data.sections.length} blocks
          </p>
        </div>
        <div className="admin-row">
          <a className="admin-btn" href={data.page.path} target="_blank" rel="noreferrer">
            View page ↗
          </a>
          <button className="admin-btn admin-preview-toggle" type="button" onClick={() => setShowPreview((value) => !value)}>
            {showPreview ? "Hide preview" : "Preview"}
          </button>
          <button className="admin-btn" type="button" onClick={() => setShowSettings((value) => !value)}>
            Page settings
          </button>
        </div>
      </div>

      <p className="admin-tip">
        Click <strong>Edit</strong> on a block, change the text or photo, then press <strong>Save changes</strong>.
        The website updates immediately.
      </p>

      {error ? <div className="admin-error">{error}</div> : null}

      {showSettings && pageForm ? (
        <form className="admin-card" onSubmit={savePageSettings} style={{ marginBottom: 16 }}>
          <div className="admin-section-head">
            <h2>Page settings</h2>
          </div>
          <div className="admin-two-col">
            <div className="admin-field">
              <label>Page name</label>
              <input
                className="admin-input"
                value={pageForm.name}
                onChange={(event) => setPageForm({ ...pageForm, name: event.target.value })}
              />
            </div>
            <div className="admin-field">
              <label>Menu label</label>
              <input
                className="admin-input"
                value={pageForm.nav_label}
                onChange={(event) => setPageForm({ ...pageForm, nav_label: event.target.value })}
              />
            </div>
          </div>
          <div className="admin-field">
            <label>Browser title (SEO)</label>
            <input
              className="admin-input"
              value={pageForm.seo_title}
              onChange={(event) => setPageForm({ ...pageForm, seo_title: event.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Search description (SEO)</label>
            <textarea
              className="admin-textarea"
              value={pageForm.seo_description}
              onChange={(event) => setPageForm({ ...pageForm, seo_description: event.target.value })}
            />
          </div>
          <label className="admin-row admin-check" style={{ marginBottom: 14 }}>
            <input
              type="checkbox"
              checked={pageForm.is_published}
              onChange={(event) => setPageForm({ ...pageForm, is_published: event.target.checked })}
            />
            Show this page on the website
          </label>
          <div className="admin-field">
            <label>Page address (advanced)</label>
            <input
              className="admin-input"
              value={pageForm.path}
              onChange={(event) => setPageForm({ ...pageForm, path: event.target.value })}
            />
          </div>
          <button className="admin-btn admin-btn--primary" type="submit">
            Save page settings
          </button>
        </form>
      ) : null}

      <div className="admin-block-list">
        {data.sections.map((section, index) => (
          <div className="admin-block" key={section.id}>
            <div className="admin-block-head">
              <div className="admin-block-thumb">
                {sectionImage(section) ? (
                  <img src={sectionImage(section)} alt="" />
                ) : (
                  <span>{SECTION_LABEL(section.type).slice(0, 2).toUpperCase()}</span>
                )}
              </div>

              <div className="admin-block-main">
                <strong>{SECTION_LABEL(section.type)}</strong>
                <span>{sectionPreview(section)}</span>
              </div>

              <div className="admin-block-actions">
                <button
                  className={`admin-toggle ${section.is_visible ? "is-on" : ""}`}
                  type="button"
                  title={section.is_visible ? "Hide block" : "Show block"}
                  onClick={() => toggleVisible(section)}
                >
                  {section.is_visible ? "Shown" : "Hidden"}
                </button>
                <button className="admin-btn admin-btn--sm" type="button" onClick={() => moveSection(index, -1)}>
                  ↑
                </button>
                <button className="admin-btn admin-btn--sm" type="button" onClick={() => moveSection(index, 1)}>
                  ↓
                </button>
                <button
                  className="admin-btn admin-btn--primary admin-btn--sm"
                  type="button"
                  onClick={() => setOpenId(openId === section.id ? null : section.id)}
                >
                  {openId === section.id ? "Close" : "Edit"}
                </button>
              </div>
            </div>

            {openId === section.id ? (
              <SectionEditor
                key={`${section.id}-${section.updated_at}`}
                section={section}
                pagePath={data.page.path}
                onSaved={load}
                onPickImage={pickImage}
              />
            ) : null}

            <div className="admin-block-more">
              <button className="admin-btn admin-btn--ghost admin-btn--sm" type="button" onClick={() => duplicateSection(section)}>
                Duplicate block
              </button>
              <button
                className="admin-btn admin-btn--ghost admin-btn--sm admin-btn--danger"
                type="button"
                onClick={() => deleteSection(section)}
              >
                Remove block
              </button>
            </div>
          </div>
        ))}

        {data.sections.length === 0 ? (
          <p className="admin-muted">This page has no blocks yet. Add one below.</p>
        ) : null}
      </div>

      <button className="admin-add-block" type="button" onClick={() => setShowAdd(true)}>
        + Add a block to this page
      </button>
      </div>

      <aside className={`admin-preview ${showPreview ? "is-open" : ""}`}>
        <div className="admin-preview-head">
          <div>
            <strong>Live preview</strong>
            <span className="admin-muted">Refreshes after you save</span>
          </div>
          <div className="admin-row">
            <button
              className={`admin-btn admin-btn--sm ${previewMode === "desktop" ? "admin-btn--primary" : ""}`}
              type="button"
              onClick={() => setPreviewMode("desktop")}
            >
              Desktop
            </button>
            <button
              className={`admin-btn admin-btn--sm ${previewMode === "mobile" ? "admin-btn--primary" : ""}`}
              type="button"
              onClick={() => setPreviewMode("mobile")}
            >
              Mobile
            </button>
            <button className="admin-btn admin-btn--sm" type="button" onClick={() => setPreviewKey((value) => value + 1)}>
              Refresh
            </button>
          </div>
        </div>
        <div className={`admin-preview-frame is-${previewMode}`}>
          <iframe key={previewKey} src={`${data.page.path}?preview=${previewKey}`} title="Live preview" />
        </div>
        <a className="admin-preview-link" href={data.page.path} target="_blank" rel="noreferrer">
          Open in a new tab ↗
        </a>
      </aside>

      {showAdd ? (
        <div className="admin-modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="admin-modal" onClick={(event) => event.stopPropagation()}>
            <div className="admin-modal-head">
              <h2>What would you like to add?</h2>
              <button className="admin-btn admin-btn--sm" type="button" onClick={() => setShowAdd(false)}>
                Close
              </button>
            </div>
            <div className="admin-modal-body">
              {SECTION_GROUPS.map((group) => (
                <div key={group.title} style={{ marginBottom: 22 }}>
                  <h3 className="admin-picker-title">{group.title}</h3>
                  <div className="admin-picker-grid">
                    {group.types.map((type) => (
                      <button
                        key={type}
                        className="admin-picker-item"
                        type="button"
                        disabled={busy}
                        onClick={() => addSection(type)}
                      >
                        <strong>{SECTION_LABEL(type)}</strong>
                        <span>{SECTION_HINT(type)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {picker ? (
        <MediaPicker
          selectedId={picker.currentId}
          onSelect={(media) => closePicker(media)}
          onClose={() => closePicker(null)}
        />
      ) : null}
    </div>
  );
}
