import { useEffect, useRef, useState } from "react";
import {
  adminCreateItem,
  adminDeleteMedia,
  adminListGalleries,
  adminListMedia,
  adminPatchMedia,
  replaceMediaFile,
  uploadMedia,
} from "../lib/api";
import { EmptyState, Icon, Modal, ConfirmModal, Skeleton, toast } from "./ui";

export default function MediaLibrary() {
  const [items, setItems] = useState([]);
  const [galleries, setGalleries] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [galleryFor, setGalleryFor] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef(null);

  function load(search = query) {
    setLoading(true);
    adminListMedia({ q: search, limit: 200 })
      .then((data) => setItems(data.media || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load("");
    adminListGalleries()
      .then((data) => setGalleries(data.galleries || []))
      .catch(() => setGalleries([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addToGallery(media, album) {
    try {
      await adminCreateItem({
        section_id: album.id,
        data: { title: media.title || "" },
        image_id: media.id,
      });
      setGalleries((current) =>
        current.map((entry) =>
          entry.id === album.id ? { ...entry, item_count: entry.item_count + 1 } : entry,
        ),
      );
      setGalleryFor(null);
      toast(`Added to “${album.heading || album.page_name}”`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const media = await uploadMedia(file, { title: file.name });
      setItems((current) => [media, ...current]);
      toast("Image uploaded");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function saveDetails(event) {
    event.preventDefault();
    try {
      const { media } = await adminPatchMedia(editing);
      setItems((current) => current.map((item) => (item.id === media.id ? media : item)));
      setEditing(null);
      toast("Details saved");
    } catch (err) {
      setError(err.message);
    }
  }

  async function replaceImage(file) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const media = await replaceMediaFile(editing.id, file);
      setItems((current) => current.map((item) => (item.id === media.id ? media : item)));
      setEditing(media);
      toast("Image replaced everywhere it is used");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteEditing() {
    setDeleting(true);
    try {
      await adminDeleteMedia(editing.id);
      setItems((current) => current.filter((item) => item.id !== editing.id));
      setEditing(null);
      setConfirmDelete(false);
      toast("Image deleted");
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="s-eyebrow">Media</p>
          <h1 className="s-title mt-2 text-[30px] sm:text-[36px]">Media library</h1>
          <p className="s-help mt-2 max-w-[560px] text-[13px]">
            Upload a photo, then click <strong>Gallery</strong> to place it in an album. Open{" "}
            <strong>Details</strong> to replace the file, rename it or delete it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              style={{ fontSize: 18 }}
            />
            <input
              className="s-input w-[190px] pl-10"
              placeholder="Search…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && load()}
            />
          </div>
          <button type="button" className="s-btn" onClick={() => load()}>
            Search
          </button>
          <label className="s-btn s-btn-primary">
            {busy ? "Uploading…" : "Upload"}
            <Icon name="upload" style={{ fontSize: 16 }} />
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              hidden
              onChange={handleUpload}
              disabled={busy}
            />
          </label>
        </div>
      </div>

      {error ? (
        <div className="mt-5 rounded-[14px] border border-dangerLine bg-dangerBg px-4 py-3 text-[12.5px] text-danger">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <Skeleton key={index} className="aspect-[4/5]" />
          ))}
        </div>
      ) : null}

      {!loading && items.length === 0 ? (
        <div className="s-card mt-7 p-8">
          <EmptyState
            icon="add_photo_alternate"
            title="No media yet"
            text="Upload your first image to start building the library."
          />
        </div>
      ) : null}

      {!loading && items.length > 0 ? (
        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((media) => (
            <div
              key={media.id}
              className="overflow-hidden rounded-[18px] border border-line bg-white shadow-soft"
            >
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-soft">
                {media.kind === "pdf" ? (
                  <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">
                    PDF
                  </span>
                ) : (
                  <img
                    src={media.thumb_url || media.url}
                    alt={media.alt || ""}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="p-3">
                <p className="truncate text-[12px] font-medium text-ink" title={media.title || media.storage_key}>
                  {media.title || media.storage_key}
                </p>
                <div className="mt-2.5 flex gap-1.5">
                  {media.kind !== "pdf" ? (
                    <button
                      type="button"
                      className="s-btn s-btn-sm flex-1"
                      onClick={() => setGalleryFor(media)}
                    >
                      Gallery
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="s-btn s-btn-sm flex-1"
                    onClick={() => setEditing(media)}
                  >
                    Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {galleryFor ? (
        <Modal
          title="Add this photo to a gallery"
          subtitle="Pick the album where the photo should appear."
          onClose={() => setGalleryFor(null)}
          width={520}
        >
          <div className="space-y-2">
            {galleries.length === 0 ? (
              <p className="s-help">No gallery albums found. Create one from a page first.</p>
            ) : null}
            {galleries.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => addToGallery(galleryFor, album)}
                className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-line bg-white px-4 py-3 text-left transition-colors hover:border-indigo hover:bg-wash"
              >
                <span>
                  <span className="block text-[13px] font-semibold text-ink">
                    {album.heading || "Gallery"}
                  </span>
                  <span className="block text-[11.5px] text-muted">
                    {album.page_name} · {album.item_count} photo{album.item_count === 1 ? "" : "s"}
                  </span>
                </span>
                <Icon name="add_circle" className="text-indigo" style={{ fontSize: 20 }} />
              </button>
            ))}
          </div>
        </Modal>
      ) : null}

      {editing ? (
        <Modal title="Media details" onClose={() => setEditing(null)} width={560}>
          <form onSubmit={saveDetails}>
            <div className="mb-4 flex min-h-[170px] items-center justify-center overflow-hidden rounded-[16px] bg-soft p-3">
              {editing.kind === "pdf" ? (
                <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">
                  PDF document
                </span>
              ) : (
                <img
                  src={editing.url}
                  alt={editing.alt || ""}
                  className="max-h-[240px] max-w-full object-contain"
                />
              )}
            </div>

            <div className="mb-5 flex flex-wrap items-center gap-2.5">
              <label className="s-btn s-btn-primary s-btn-sm">
                {busy ? "Uploading…" : "Replace image"}
                <Icon name="swap_horiz" style={{ fontSize: 16 }} />
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  disabled={busy}
                  onChange={(event) => {
                    replaceImage(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
              <span className="s-help">
                Upload a new file to use instead of this image. Pages that use it update
                automatically.
              </span>
            </div>

            <div className="mb-4">
              <label className="s-label">Title</label>
              <input
                className="s-input"
                value={editing.title || ""}
                onChange={(event) => setEditing({ ...editing, title: event.target.value })}
              />
            </div>
            <div className="mb-4">
              <label className="s-label">Alt text (for accessibility)</label>
              <input
                className="s-input"
                value={editing.alt || ""}
                onChange={(event) => setEditing({ ...editing, alt: event.target.value })}
              />
            </div>

            <p className="s-help mb-5">
              {editing.width && editing.height ? `${editing.width} × ${editing.height}px · ` : ""}
              {editing.size_bytes ? `${(editing.size_bytes / 1024).toFixed(0)} KB · ` : ""}
              {editing.mime}
            </p>

            <div className="flex flex-wrap gap-2.5">
              <button type="submit" className="s-btn s-btn-primary" disabled={busy}>
                Save details
              </button>
              <button
                type="button"
                className="s-btn s-btn-danger"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
              >
                Delete image
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {confirmDelete && editing ? (
        <ConfirmModal
          title="Delete this image?"
          message="It will be removed from the website and deleted from Cloudinary. This cannot be undone."
          confirmLabel="Delete image"
          cancelLabel="Keep image"
          danger
          busy={deleting}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={deleteEditing}
        />
      ) : null}
    </div>
  );
}
