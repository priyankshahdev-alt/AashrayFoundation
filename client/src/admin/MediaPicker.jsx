import { useEffect, useRef, useState } from "react";
import { adminListMedia, uploadMedia } from "../lib/api";
import { EmptyState, Icon, Modal, Skeleton } from "./ui";

export default function MediaPicker({ title = "Choose an image", selectedId, onSelect, onClose }) {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  function load(search = query) {
    setLoading(true);
    adminListMedia({ q: search, limit: 120 })
      .then((data) => setItems(data.media || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const media = await uploadMedia(file, { title: file.name });
      setItems((current) => [media, ...current]);
      onSelect(media);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <Modal title={title} subtitle="Pick from your Cloudinary library or upload a new file." onClose={onClose} width={820}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Icon
            name="search"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            style={{ fontSize: 18 }}
          />
          <input
            className="s-input pl-10"
            placeholder="Search images…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && load()}
          />
        </div>
        <button type="button" className="s-btn" onClick={() => load()}>
          Search
        </button>
        <label className="s-btn s-btn-primary">
          {busy ? "Uploading…" : "Upload new"}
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

      {error ? (
        <div className="mb-4 rounded-[12px] border border-dangerLine bg-dangerBg px-3.5 py-2.5 text-[12.5px] text-danger">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="aspect-[4/3]" />
          ))}
        </div>
      ) : null}

      {!loading && items.length === 0 ? (
        <EmptyState
          icon="add_photo_alternate"
          title="No media yet"
          text="Upload an image or PDF to get started."
        />
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((media) => (
          <button
            key={media.id}
            type="button"
            onClick={() => {
              onSelect(media);
              onClose();
            }}
            className={`overflow-hidden rounded-[14px] border bg-white text-left transition-all hover:border-indigo ${
              media.id === selectedId ? "border-indigo ring-2 ring-indigo/20" : "border-line"
            }`}
          >
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-soft">
              {media.kind === "pdf" ? (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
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
            <p className="truncate px-2.5 py-2 text-[11px] text-muted">
              {media.title || media.storage_key}
            </p>
          </button>
        ))}
      </div>
    </Modal>
  );
}
