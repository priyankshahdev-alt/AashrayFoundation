import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  adminCreateItem,
  adminDeleteItem,
  adminGetPage,
  adminListVersions,
  adminPatchItem,
  adminPatchSection,
  adminReorderItems,
  adminRestoreVersion,
  uploadMedia,
} from "../lib/api";
import {
  ITEMS_LABEL,
  ITEM_DEFAULTS,
  ITEM_HAS_IMAGE,
  SECTION_FIELDS,
  SECTION_HAS_IMAGE,
  SECTION_HINT,
  SECTION_LABEL,
  SECTION_MAX_ITEMS,
  SECTION_SETTINGS,
  getPath,
  itemFieldsFor,
  itemSummary,
  setPath,
} from "./blocks";
import { PAGE_GROUP_LABELS } from "./blocks";
import ImageField from "./ImageField";
import PreviewFrame from "./PreviewFrame";
import {
  ConfirmModal,
  EmptyState,
  Icon,
  Modal,
  Skeleton,
  Spinner,
  formatDateTime,
  formatRelative,
  toast,
} from "./ui";

const FIELD_LABELS = {
  eyebrow: "Small label above the heading",
  heading: "Heading",
  subheading: "Short description",
  body: "Text",
};

const FIELD_HINTS = {
  eyebrow: "Optional. A short line displayed above the heading.",
  subheading: "One or two sentences shown under the heading.",
  body: "Leave a blank line to start a new paragraph.",
};

const FIELD_MAX = {
  eyebrow: 60,
  heading: 90,
  subheading: 220,
  body: 3000,
};

function CardsEditor({ cards, onChange }) {
  const list = Array.isArray(cards) ? cards : [];

  function update(index, key, value) {
    onChange(list.map((card, i) => (i === index ? { ...card, [key]: value } : card)));
  }

  return (
    <div className="space-y-2.5">
      {list.map((card, index) => (
        <div key={index} className="rounded-[16px] border border-line bg-paper/60 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="s-label">Card title</label>
              <input
                className="s-input"
                value={card.title || ""}
                onChange={(event) => update(index, "title", event.target.value)}
              />
            </div>
            <div>
              <label className="s-label">Icon name (optional)</label>
              <input
                className="s-input"
                value={card.icon || ""}
                placeholder="e.g. verified"
                onChange={(event) => update(index, "icon", event.target.value)}
              />
            </div>
          </div>
          <div className="mt-3">
            <label className="s-label">Card text</label>
            <textarea
              className="s-input"
              value={card.body || ""}
              onChange={(event) => update(index, "body", event.target.value)}
            />
          </div>
          <button
            type="button"
            className="s-btn s-btn-sm s-btn-danger mt-3"
            onClick={() => onChange(list.filter((_, i) => i !== index))}
          >
            <Icon name="delete" style={{ fontSize: 15 }} />
            Remove card
          </button>
        </div>
      ))}
      <button
        type="button"
        className="flex w-full items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-lineStrong bg-white px-4 py-3 text-[12.5px] font-semibold text-ink hover:border-indigo hover:text-indigo"
        onClick={() => onChange([...list, { title: "New card", body: "", icon: "" }])}
      >
        <Icon name="add" style={{ fontSize: 18 }} />
        Add card
      </button>
    </div>
  );
}

function defaultItemData(type) {
  return ITEM_DEFAULTS[type] || { title: "New item" };
}

function captionFromFile(name) {
  return String(name || "")
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function SectionEditor() {
  const { pageId, sectionId } = useParams();
  const navigate = useNavigate();

  const [pageData, setPageData] = useState(null);
  const [section, setSection] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [values, setValues] = useState({ eyebrow: "", heading: "", subheading: "", body: "", is_visible: true });
  const [settings, setSettings] = useState({});
  const [settingsJson, setSettingsJson] = useState("{}");
  const [advanced, setAdvanced] = useState(false);
  const [imageId, setImageId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [mobileId, setMobileId] = useState("");
  const [mobileUrl, setMobileUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [items, setItems] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewKey, setPreviewKey] = useState(1);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const galleryInputRef = useRef(null);
  const [uploading, setUploading] = useState(null);

  function applySection(next) {
    setSection(next);
    setValues({
      eyebrow: next.eyebrow || "",
      heading: next.heading || "",
      subheading: next.subheading || "",
      body: next.body || "",
      is_visible: next.is_visible !== false,
    });
    setSettings(next.settings || {});
    setSettingsJson(JSON.stringify(next.settings || {}, null, 2));
    setImageId(next.image_id || "");
    setImageUrl(next.image_url || "");
    setMobileId(next.mobile_image_id || "");
    setMobileUrl(next.mobile_image_url || "");
    setImageAlt(next.image_alt || "");
    setItems(next.items || []);
    setDirty(false);
  }

  async function loadVersions() {
    try {
      const data = await adminListVersions(sectionId);
      setVersions(data.versions || []);
    } catch {
      setVersions([]);
    }
  }

  async function loadPage(resetForm = true) {
    try {
      const payload = await adminGetPage({ id: pageId });
      setPageData(payload);
      const found = payload.sections.find((entry) => entry.id === sectionId) || null;
      if (!found) {
        setSection(null);
      } else if (resetForm) {
        applySection(found);
      } else {
        setSection(found);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    setError("");
    Promise.all([loadPage(true), loadVersions()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId, sectionId]);

  const type = section?.type || "";
  const page = pageData?.page;
  const pagePath = page?.path || "/";
  const isHome = pagePath === "/";

  const standardKeys = useMemo(
    () =>
      (SECTION_FIELDS[type] || []).filter(
        (key) => !(type === "hero" && key === "heading" && isHome),
      ),
    [type, isHome],
  );

  const settingFields = useMemo(
    () =>
      (SECTION_SETTINGS[type] || []).filter((field) => {
        if (type === "hero" && !isHome && field.path.startsWith("heading")) return false;
        return true;
      }),
    [type, isHome],
  );

  const hasImage = SECTION_HAS_IMAGE.has(type);
  const hasItems =
    itemFieldsFor(type, items?.[0]?.data || {}).length > 0 &&
    !["hero", "banner", "richText", "cta", "founder", "donation", "contactInfo", "form", "detailHero", "detailIntro"].includes(type);
  const itemFields = itemFieldsFor(type, items?.[0]?.data || {});
  const maxItems = SECTION_MAX_ITEMS[type] || 24;

  function setField(key, value) {
    setValues((current) => ({ ...current, [key]: value }));
    setDirty(true);
  }

  function updateSetting(path, value) {
    setSettings((current) => setPath(current, path, value));
    setDirty(true);
  }

  function handleImage(media) {
    setImageId(media.id);
    setImageUrl(media.url);
    setDirty(true);
  }

  function handleMobileImage(media) {
    setMobileId(media.id);
    setMobileUrl(media.url);
    setDirty(true);
  }

  async function save() {
    if (!section) return;
    setError("");
    let finalSettings = settings;

    if (advanced) {
      try {
        finalSettings = JSON.parse(settingsJson || "{}");
      } catch {
        setError("Advanced settings are not valid JSON.");
        toast("Advanced settings are not valid JSON", "error");
        return;
      }
    }

    setSaving(true);
    try {
      await adminPatchSection({
        id: section.id,
        eyebrow: values.eyebrow,
        heading: values.heading,
        subheading: values.subheading,
        body: values.body,
        is_visible: values.is_visible,
        image_id: imageId || null,
        mobile_image_id: mobileId || null,
        image_alt: imageAlt || null,
        settings: finalSettings,
      });
      await loadPage(true);
      await loadVersions();
      setPreviewKey((value) => value + 1);
      toast("Section published");
    } catch (err) {
      setError(err.message);
      toast(err.message || "Could not save", "error");
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    if (!dirty) return;
    setConfirm({ type: "discard" });
  }

  async function addItem() {
    if (!section || items.length >= maxItems) return;
    try {
      const { item } = await adminCreateItem({
        section_id: section.id,
        data: defaultItemData(type),
      });
      setItems((current) => [...current, item]);
      await loadVersions();
      setPreviewKey((value) => value + 1);
    } catch (err) {
      toast(err.message || "Could not add item", "error");
    }
  }

  async function uploadGalleryPhotos(fileList) {
    if (!section) return;
    const files = [...(fileList || [])].slice(0, Math.max(0, maxItems - items.length));
    if (!files.length) {
      toast(`Gallery is full (${maxItems} photos max)`, "error");
      return;
    }

    setUploading({ done: 0, total: files.length });
    let added = 0;

    for (const [index, file] of files.entries()) {
      try {
        const media = await uploadMedia(file, { title: file.name });
        const { item } = await adminCreateItem({
          section_id: section.id,
          data: { title: captionFromFile(file.name) },
          image_id: media.id,
        });
        setItems((current) => [...current, item]);
        added += 1;
      } catch (err) {
        toast(`${file.name}: ${err.message || "upload failed"}`, "error");
      }
      setUploading({ done: index + 1, total: files.length });
    }

    setUploading(null);
    if (added > 0) {
      toast(`${added} photo${added === 1 ? "" : "s"} added`);
      await loadVersions();
      setPreviewKey((value) => value + 1);
    }
  }

  async function patchItem(item, patch) {
    const nextData = patch.data ? { ...(item.data || {}), ...patch.data } : item.data;
    const nextItem = {
      ...item,
      ...patch,
      data: nextData,
      image_id: patch.image_id !== undefined ? patch.image_id : item.image_id,
    };
    setItems((current) => current.map((entry) => (entry.id === item.id ? nextItem : entry)));
    try {
      await adminPatchItem({
        id: item.id,
        data: nextData,
        image_id: nextItem.image_id || null,
      });
      await loadVersions();
      setPreviewKey((value) => value + 1);
    } catch (err) {
      toast(err.message || "Could not save item", "error");
    }
  }

  async function removeItem(item) {
    if (!window.confirm("Remove this item from the section?")) return;
    try {
      await adminDeleteItem(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      await loadVersions();
      setPreviewKey((value) => value + 1);
    } catch (err) {
      toast(err.message || "Could not remove item", "error");
    }
  }

  async function moveItem(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    try {
      await adminReorderItems(next.map((entry) => entry.id));
      await loadVersions();
      setPreviewKey((value) => value + 1);
    } catch (err) {
      toast(err.message || "Could not reorder", "error");
    }
  }

  async function confirmRestore() {
    if (!confirm || confirm.type !== "restore") return;
    setRestoring(true);
    try {
      await adminRestoreVersion(confirm.version.id);
      setConfirm(null);
      await loadPage(true);
      await loadVersions();
      setPreviewKey((value) => value + 1);
      toast(`Restored version ${confirm.version.version}`);
    } catch (err) {
      toast(err.message || "Could not restore", "error");
    } finally {
      setRestoring(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_540px]">
          <Skeleton className="h-[560px]" />
          <Skeleton className="h-[560px]" />
        </div>
      </div>
    );
  }

  if (error && !section) {
    return (
      <div className="rounded-[16px] border border-dangerLine bg-dangerBg px-4 py-3 text-[13px] text-danger">
        {error}
      </div>
    );
  }

  if (!section) {
    return (
      <div className="s-card p-8">
        <EmptyState
          icon="search_off"
          title="Section not found"
          text="It may have been removed from this page."
        >
          <Link to={`/admin/pages/${pageId}`} className="s-btn s-btn-primary">
            Back to page
          </Link>
        </EmptyState>
      </div>
    );
  }

  const pageLabel = PAGE_GROUP_LABELS[pagePath] || page?.name || "Page";
  const title = section.heading || SECTION_LABEL(type);
  const dimensions =
    section.image_width && section.image_height
      ? `${section.image_width} × ${section.image_height} px`
      : undefined;

  const canRestore = (index) => index > 0;

  return (
    <>
      <div className="sticky top-14 z-20 -mx-4 mb-5 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur sm:-mx-7 sm:px-7 lg:top-0 lg:-mx-9 lg:px-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted">
              <Link to={`/admin/pages/${pageId}`} className="hover:text-indigo">
                {pageLabel}
              </Link>
              <Icon name="chevron_right" style={{ fontSize: 13 }} />
              <span className="truncate text-sunStrong">{SECTION_LABEL(type)}</span>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="s-title text-[22px] sm:text-[25px]">{title}</h1>
              {dirty ? (
                <span className="s-pill s-pill-warn">
                  <span className="h-1.5 w-1.5 rounded-full bg-sunStrong" />
                  Unsaved changes
                </span>
              ) : (
                <span className="s-pill s-pill-ok">
                  <span className="h-1.5 w-1.5 rounded-full bg-successDot" />
                  Published
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="s-btn xl:hidden"
              onClick={() => setPreviewOpen(true)}
            >
              <Icon name="smartphone" style={{ fontSize: 16 }} />
              Preview
            </button>
            <button type="button" className="s-btn" onClick={discard} disabled={!dirty || saving}>
              Discard
            </button>
            <button
              type="button"
              className="s-btn s-btn-primary"
              onClick={save}
              disabled={saving}
            >
              {saving ? <Spinner /> : <Icon name="bolt" style={{ fontSize: 17 }} />}
              {saving ? "Saving…" : "Save & publish"}
            </button>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_540px]">
        <div className="min-w-0 space-y-5">
          <section className="s-card p-5 sm:p-7">
            {error ? (
              <div className="mb-4 rounded-[12px] border border-dangerLine bg-dangerBg px-3.5 py-2.5 text-[12.5px] text-danger">
                {error}
              </div>
            ) : null}

            <p className="mb-5 max-w-[620px] text-[13px] leading-relaxed text-muted">
              {SECTION_HINT(type)}
            </p>

            {standardKeys.map((key) => (
              <div key={key} className="mb-5">
                <div className="mb-1.5 flex items-end justify-between gap-3">
                  <label className="s-label mb-0" htmlFor={`field-${key}`}>
                    {FIELD_LABELS[key] || key}
                    {key === "heading" || key === "subheading" ? (
                      <span className="ml-0.5 text-danger">*</span>
                    ) : null}
                  </label>
                  <span className="s-help tabular shrink-0">
                    {(values[key] || "").length}/{FIELD_MAX[key] || 200}
                  </span>
                </div>
                {key === "body" || key === "subheading" ? (
                  <textarea
                    id={`field-${key}`}
                    className="s-input"
                    rows={key === "body" ? 5 : 3}
                    maxLength={FIELD_MAX[key] || 200}
                    value={values[key]}
                    onChange={(event) => setField(key, event.target.value)}
                  />
                ) : (
                  <input
                    id={`field-${key}`}
                    className="s-input"
                    maxLength={FIELD_MAX[key] || 200}
                    value={values[key]}
                    onChange={(event) => setField(key, event.target.value)}
                  />
                )}
                {FIELD_HINTS[key] ? <p className="s-help mt-1.5">{FIELD_HINTS[key]}</p> : null}
              </div>
            ))}

            {hasImage ? (
              <div className="mb-6">
                <ImageField
                  label={type === "banner" ? "Desktop banner image" : "Section image"}
                  required={type === "banner" || type === "hero"}
                  imageId={imageId}
                  imageUrl={imageUrl}
                  dimensions={dimensions}
                  helper={
                    type === "banner"
                      ? "Shown full-width at the top of the page. Use a landscape image."
                      : "Shown inside this section on the website."
                  }
                  alt={imageAlt}
                  onAltChange={(value) => {
                    setImageAlt(value);
                    setDirty(true);
                  }}
                  onChange={handleImage}
                  onClear={() => {
                    setImageId("");
                    setImageUrl("");
                    setDirty(true);
                  }}
                />

                {type === "banner" ? (
                  <div className="mt-5">
                    <ImageField
                      label="Mobile banner image (optional)"
                      imageId={mobileId}
                      imageUrl={mobileUrl}
                      helper="Shown on phones below 768px wide. Use a portrait image."
                      showAlt={false}
                      height={160}
                      onChange={handleMobileImage}
                      onClear={() => {
                        setMobileId("");
                        setMobileUrl("");
                        setDirty(true);
                      }}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {settingFields.map((field) => {
              const value = getPath(settings, field.path);

              if (field.type === "cards") {
                return (
                  <div key={field.path} className="mb-6">
                    <label className="s-label">Feature cards</label>
                    <CardsEditor
                      cards={value}
                      onChange={(next) => updateSetting(field.path, next)}
                    />
                  </div>
                );
              }

              if (field.type === "checkboxes") {
                const selected = Array.isArray(value) ? value : [];
                return (
                  <div key={field.path} className="mb-5">
                    <label className="s-label">{field.label}</label>
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      {field.options.map((option) => (
                        <label
                          key={option}
                          className="flex cursor-pointer items-center gap-2 text-[13px] text-textmid"
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-[#2e2c8a]"
                            checked={selected.includes(option)}
                            onChange={(event) => {
                              const next = event.target.checked
                                ? [...selected, option]
                                : selected.filter((entry) => entry !== option);
                              updateSetting(field.path, next);
                            }}
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              }

              if (field.type === "select") {
                return (
                  <div key={field.path} className="mb-5">
                    <label className="s-label">{field.label}</label>
                    <select
                      className="s-input"
                      value={value || ""}
                      onChange={(event) => updateSetting(field.path, event.target.value)}
                    >
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (field.type === "list") {
                const text = Array.isArray(value) ? value.join(", ") : value || "";
                return (
                  <div key={field.path} className="mb-5">
                    <label className="s-label">{field.label}</label>
                    <input
                      className="s-input"
                      value={text}
                      onChange={(event) =>
                        updateSetting(
                          field.path,
                          event.target.value
                            .split(",")
                            .map((entry) => Number(entry.trim()))
                            .filter((entry) => Number.isFinite(entry) && entry > 0),
                        )
                      }
                    />
                    <p className="s-help mt-1.5">Separate amounts with commas, e.g. 500, 1000, 2500</p>
                  </div>
                );
              }

              return (
                <div key={field.path} className="mb-5">
                  <label className="s-label">{field.label}</label>
                  <input
                    className="s-input"
                    type={field.type === "number" ? "number" : "text"}
                    value={value ?? ""}
                    onChange={(event) =>
                      updateSetting(
                        field.path,
                        field.type === "number" ? Number(event.target.value) : event.target.value,
                      )
                    }
                  />
                </div>
              );
            })}

            <details className="mb-5 rounded-[14px] border border-line bg-paper/60 px-4 py-3">
              <summary className="cursor-pointer text-[12px] font-semibold text-muted">
                Advanced settings (JSON)
              </summary>
              <textarea
                className="s-input mt-3 font-mono text-[12px]"
                rows={6}
                spellCheck={false}
                value={settingsJson}
                onChange={(event) => {
                  setSettingsJson(event.target.value);
                  setDirty(true);
                }}
              />
            </details>

            <label className="mb-6 flex cursor-pointer items-center gap-2.5 text-[13px] text-textmid">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2e2c8a]"
                checked={values.is_visible}
                onChange={(event) => setField("is_visible", event.target.checked)}
              />
              Show this section on the website
            </label>

            {hasItems ? (
              <div className="border-t border-line pt-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="s-title text-[19px]">{ITEMS_LABEL[type] || "Items"}</h2>
                      <span className="s-pill s-pill-muted tabular">
                        {items.length} / {maxItems}
                      </span>
                    </div>
                    <p className="s-help mt-1">
                      Use the arrow buttons to change the order. Changes save automatically.
                    </p>
                  </div>
                  {type === "gallery" ? (
                    <>
                      <button
                        type="button"
                        className="s-btn s-btn-primary s-btn-sm"
                        onClick={() => galleryInputRef.current?.click()}
                        disabled={items.length >= maxItems || Boolean(uploading)}
                      >
                        <Icon name="upload" style={{ fontSize: 15 }} />
                        {uploading ? `Uploading ${uploading.done}/${uploading.total}…` : "Upload photos"}
                      </button>
                      <input
                        ref={galleryInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        onChange={(event) => {
                          uploadGalleryPhotos(event.target.files);
                          event.target.value = "";
                        }}
                      />
                    </>
                  ) : (
                    <button
                      type="button"
                      className="s-btn s-btn-sm"
                      onClick={addItem}
                      disabled={items.length >= maxItems}
                    >
                      <Icon name="add" style={{ fontSize: 16 }} />
                      Add item
                    </button>
                  )}
                </div>

                <div className="mt-4 space-y-3">
                  {items.length === 0 ? (
                    <EmptyState
                      icon="add_photo_alternate"
                      title="Nothing here yet"
                      text="Add the first item to get started."
                    />
                  ) : null}

                  {items.map((item, index) => (
                    <div
                      key={item.id}
                      className="rounded-[18px] border border-line bg-paper/50 p-4"
                    >
                      <div className="mb-3 flex items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
                          {index + 1}
                        </span>
                        <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
                          {itemSummary(item, type)}
                        </p>
                        <button
                          type="button"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted hover:text-ink disabled:opacity-30"
                          onClick={() => moveItem(index, -1)}
                          disabled={index === 0}
                          title="Move up"
                        >
                          <Icon name="arrow_upward" style={{ fontSize: 16 }} />
                        </button>
                        <button
                          type="button"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted hover:text-ink disabled:opacity-30"
                          onClick={() => moveItem(index, 1)}
                          disabled={index === items.length - 1}
                          title="Move down"
                        >
                          <Icon name="arrow_downward" style={{ fontSize: 16 }} />
                        </button>
                        <button
                          type="button"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted hover:border-dangerLine hover:text-danger"
                          onClick={() => removeItem(item)}
                          title="Remove"
                        >
                          <Icon name="delete" style={{ fontSize: 16 }} />
                        </button>
                      </div>

                      {ITEM_HAS_IMAGE.has(type) ? (
                        <div className="mb-4">
                          <ImageField
                            label="Photo"
                            imageId={item.image_id}
                            imageUrl={item.image_url}
                            dimensions={
                              item.image_width && item.image_height
                                ? `${item.image_width} × ${item.image_height} px`
                                : undefined
                            }
                            showAlt={false}
                            height={150}
                            onChange={(media) =>
                              patchItem(item, { image_id: media.id, image_url: media.url })
                            }
                            onClear={() => patchItem(item, { image_id: null, image_url: "" })}
                          />
                        </div>
                      ) : null}

                      <div className="grid gap-3 sm:grid-cols-2">
                        {itemFields.map((field) => {
                          const value = item.data?.[field.key] ?? "";
                          const isWide = field.type === "textarea";
                          return (
                            <div key={field.key} className={isWide ? "sm:col-span-2" : ""}>
                              <label className="s-label text-[12px]">{field.label}</label>
                              {field.type === "textarea" ? (
                                <textarea
                                  key={`${item.id}-${field.key}-${value}`}
                                  className="s-input"
                                  rows={3}
                                  defaultValue={value}
                                  placeholder={field.placeholder}
                                  onBlur={(event) => {
                                    if (event.target.value !== value) {
                                      patchItem(item, { data: { [field.key]: event.target.value } });
                                    }
                                  }}
                                />
                              ) : field.type === "select" ? (
                                <select
                                  className="s-input"
                                  value={value}
                                  onChange={(event) =>
                                    patchItem(item, { data: { [field.key]: event.target.value } })
                                  }
                                >
                                  {(field.options || []).map((option) => (
                                    <option key={option} value={option}>
                                      {option}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  key={`${item.id}-${field.key}-${value}`}
                                  className="s-input"
                                  defaultValue={value}
                                  placeholder={field.placeholder}
                                  onBlur={(event) => {
                                    if (event.target.value !== value) {
                                      patchItem(item, { data: { [field.key]: event.target.value } });
                                    }
                                  }}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {items.length < maxItems ? (
                  <button
                    type="button"
                    onClick={() =>
                      type === "gallery" ? galleryInputRef.current?.click() : addItem()
                    }
                    disabled={type === "gallery" && Boolean(uploading)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-lineStrong bg-white px-4 py-3.5 text-[12.5px] font-semibold text-ink hover:border-indigo hover:text-indigo disabled:opacity-60"
                  >
                    <Icon name={type === "gallery" ? "upload" : "add"} style={{ fontSize: 18 }} />
                    {type === "gallery"
                      ? uploading
                        ? `Uploading ${uploading.done}/${uploading.total}…`
                        : "Upload more photos"
                      : "Add item"}
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="mt-7 flex flex-wrap items-center gap-2.5 border-t border-line pt-6">
              <button
                type="button"
                className="s-btn s-btn-primary"
                onClick={save}
                disabled={saving}
              >
                {saving ? <Spinner /> : <Icon name="bolt" style={{ fontSize: 17 }} />}
                {saving ? "Saving…" : "Save & publish"}
              </button>
              <button type="button" className="s-btn" onClick={discard} disabled={!dirty || saving}>
                Discard
              </button>
            </div>
          </section>

          <section className="s-card p-5 sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="s-title text-[19px]">Version history</h2>
                <p className="s-help mt-1">
                  Every save keeps a snapshot. Restore an older version if needed.
                </p>
              </div>
              <span className="s-pill s-pill-muted tabular">{versions.length} saves</span>
            </div>

            <div className="mt-4 space-y-2">
              {versions.length === 0 ? (
                <EmptyState
                  icon="history"
                  title="No versions yet"
                  text="Versions appear after the first save from this editor."
                />
              ) : null}

              {versions.map((version, index) => (
                <div
                  key={version.id}
                  className="flex items-center gap-3 rounded-[14px] border border-line bg-paper/50 px-4 py-3"
                >
                  <span
                    className={`s-pill tabular ${
                      index === 0 ? "s-pill-accent" : "s-pill-muted"
                    }`}
                  >
                    v{version.version}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink">
                      {version.label || "Section saved"}
                    </p>
                    <p className="text-[11px] text-muted">
                      {formatDateTime(version.created_at)} · {formatRelative(version.created_at)}
                    </p>
                  </div>
                  {index === 0 ? (
                    <span className="s-pill s-pill-ok">Current</span>
                  ) : (
                    <button
                      type="button"
                      className="s-btn s-btn-sm"
                      onClick={() => setConfirm({ type: "restore", version })}
                    >
                      <Icon name="history" style={{ fontSize: 15 }} />
                      Restore
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="hidden xl:sticky xl:top-[104px] xl:block">
          <PreviewFrame
            pagePath={pagePath}
            sectionId={sectionId}
            reloadKey={previewKey}
            onReload={() => setPreviewKey((value) => value + 1)}
          />
        </div>
      </div>

      {previewOpen ? (
        <Modal title="Live preview" subtitle="Draft preview of the page" onClose={() => setPreviewOpen(false)} width={760}>
          <PreviewFrame
            pagePath={pagePath}
            sectionId={sectionId}
            reloadKey={previewKey}
            onReload={() => setPreviewKey((value) => value + 1)}
          />
        </Modal>
      ) : null}

      {confirm?.type === "discard" ? (
        <ConfirmModal
          title="Discard unsaved changes?"
          message="Your edits to this section will be lost and the last published version will be restored."
          confirmLabel="Discard changes"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            applySection(section);
            setConfirm(null);
            toast("Changes discarded");
          }}
        />
      ) : null}

      {confirm?.type === "restore" ? (
        <ConfirmModal
          title={`Restore version ${confirm.version.version}?`}
          message="The current content of this section will be replaced with the selected version. A new version will be saved so nothing is lost."
          confirmLabel="Restore version"
          busy={restoring}
          onCancel={() => setConfirm(null)}
          onConfirm={confirmRestore}
        />
      ) : null}
    </>
  );
}
