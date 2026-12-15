import { useRef, useState } from "react";
import { uploadMedia } from "../lib/api";
import { Icon } from "./ui";

export default function ImageField({
  label,
  required = false,
  imageId,
  imageUrl,
  dimensions,
  helper,
  alt,
  onAltChange,
  showAlt = true,
  onChange,
  onClear,
  height = 190,
}) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function handleFile(file) {
    if (!file) return;
    setError("");
    setBusy(true);
    setProgress(0);
    try {
      const media = await uploadMedia(file, {
        title: file.name,
        onProgress: (ratio) => setProgress(Math.round(ratio * 100)),
      });
      onChange(media);
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setBusy(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="s-label mb-0">
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </label>
        {dimensions ? <span className="s-help tabular shrink-0">{dimensions}</span> : null}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFile(event.dataTransfer.files?.[0]);
        }}
        className={`relative flex items-center justify-center overflow-hidden rounded-[16px] border transition-colors ${
          dragging ? "border-indigo bg-wash" : "border-line bg-soft"
        }`}
        style={{ minHeight: height }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={alt || ""}
            className="max-h-full max-w-full object-contain p-2"
            style={{ maxHeight: height - 12 }}
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center text-muted">
            <Icon name="add_photo_alternate" style={{ fontSize: 30 }} />
            <span className="s-help">Drop an image here, or click Replace to upload</span>
          </div>
        )}

        {!busy ? (
          <div className="absolute right-2.5 top-2.5 flex items-center gap-2">
            {imageId ? (
              <button
                type="button"
                onClick={onClear}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted shadow-soft hover:text-danger"
                title="Remove image"
                aria-label="Remove image"
              >
                <Icon name="delete" style={{ fontSize: 16 }} />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="s-btn s-btn-sm bg-white shadow-soft"
            >
              <Icon name="upload" style={{ fontSize: 15 }} />
              Replace
            </button>
          </div>
        ) : null}

        {busy ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 backdrop-blur-[1px]">
            <Icon name="cloud_upload" className="text-indigo" style={{ fontSize: 26 }} />
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-soft">
              <div
                className="h-full rounded-full bg-indigo transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="s-help tabular font-semibold text-ink">Uploading {progress}%</span>
          </div>
        ) : null}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </div>

      {error ? <p className="mt-2 text-[12px] font-medium text-danger">{error}</p> : null}
      {helper ? <p className="s-help mt-2">{helper}</p> : null}

      {showAlt ? (
        <div className="mt-3">
          <label className="s-label mb-1.5 text-[12px]">Alt text (for accessibility)</label>
          <input
            className="s-input"
            value={alt || ""}
            placeholder="Describe the image briefly"
            onChange={(event) => onAltChange?.(event.target.value)}
          />
        </div>
      ) : null}
    </div>
  );
}
