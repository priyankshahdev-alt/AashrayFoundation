import { useEffect, useRef, useState } from "react";
import { Icon } from "./ui";

const DEVICES = [
  { key: "desktop", label: "Desktop", icon: "computer", width: 1280, height: 920 },
  { key: "tablet", label: "Tablet", icon: "tablet_mac", width: 834, height: 1020 },
  { key: "mobile", label: "Mobile", icon: "smartphone", width: 390, height: 820 },
];

export default function PreviewFrame({ pagePath, sectionId, reloadKey, onReload }) {
  const [device, setDevice] = useState("desktop");
  const [scale, setScale] = useState(0.4);
  const stageRef = useRef(null);
  const frameRef = useRef(null);

  const current = DEVICES.find((entry) => entry.key === device) || DEVICES[0];

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return undefined;

    const update = () => {
      const available = Math.max(200, element.clientWidth - 24);
      setScale(Math.min(1, available / current.width));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [current.width]);

  function scrollToSection() {
    const frame = frameRef.current;
    if (!frame || !sectionId) return;
    try {
      const doc = frame.contentDocument;
      const target = doc?.querySelector(`[data-section-id="${sectionId}"]`);
      if (target) target.scrollIntoView({ block: "start" });
    } catch {
      /* same-origin iframe; ignore if not ready */
    }
  }

  useEffect(() => {
    if (!sectionId) return undefined;
    const timer = setTimeout(scrollToSection, 900);
    return () => clearTimeout(timer);
  }, [device, reloadKey, sectionId]);

  return (
    <div className="s-card overflow-hidden p-3">
      <div className="flex items-center justify-between gap-2 px-1 pb-3">
        <div className="flex rounded-full bg-soft p-1">
          {DEVICES.map((entry) => (
            <button
              key={entry.key}
              type="button"
              onClick={() => setDevice(entry.key)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                device === entry.key
                  ? "bg-white text-ink shadow-soft"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Icon name={entry.icon} style={{ fontSize: 15 }} />
              <span className="hidden sm:inline">{entry.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-[11px] font-medium text-muted sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-successDot" />
            Draft preview
          </span>
          <button
            type="button"
            onClick={onReload}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted hover:bg-soft hover:text-ink"
            title="Reload preview"
            aria-label="Reload preview"
          >
            <Icon name="refresh" style={{ fontSize: 17 }} />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[18px] border border-line bg-white shadow-soft">
        <div className="flex items-center gap-2 border-b border-line bg-[#f8f9fc] px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-[#f2a3a3]" />
          <span className="h-2 w-2 rounded-full bg-[#f6d38b]" />
          <span className="h-2 w-2 rounded-full bg-[#a8dfb8]" />
          <span className="ml-1 flex-1 truncate rounded-full border border-line bg-white px-3 py-1 text-[10px] text-muted">
            {pagePath}
          </span>
        </div>

        <div ref={stageRef} className="bg-stage p-3">
          <div
            className="overflow-hidden rounded-[12px] bg-white shadow-soft"
            style={{ height: Math.round(current.height * scale) }}
          >
            <iframe
              ref={frameRef}
              key={`${pagePath}-${reloadKey}`}
              src={`${pagePath}?preview=${reloadKey}`}
              title="Live preview"
              onLoad={scrollToSection}
              style={{
                width: current.width,
                height: current.height,
                border: 0,
                background: "#ffffff",
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            />
          </div>
        </div>
      </div>

      <p className="s-help mt-3 px-1">
        Images upload straight to Cloudinary. Saving stores your changes in Neon and publishes
        immediately.
      </p>
    </div>
  );
}
