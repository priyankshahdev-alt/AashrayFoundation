import { useEffect } from "react";
import SectionRenderer from "./SectionRenderer";
import { usePageContent, useSiteContent } from "../../lib/useContent";

function PageLoading({ className }) {
  return (
    <main className={className}>
      <div className="cms-page-loading" role="status" aria-live="polite">
        <span className="cms-page-spinner" aria-hidden="true" />
        <span>Loading…</span>
      </div>
    </main>
  );
}

/**
 * Renders a page from the CMS and falls back to the original static component
 * when the API is unavailable or the page has no sections.
 */
export default function CmsPage({ route, fallback: Fallback, loadingFallback, className }) {
  const { sections, loading } = usePageContent(route);
  const { settings } = useSiteContent();

  useEffect(() => {
    if (!sections.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, index) => {
          if (!entry.isIntersecting) return;
          if (entry.target.classList.contains("reveal")) {
            setTimeout(() => entry.target.classList.add("visible"), index * 100);
          } else {
            entry.target.classList.add("animate-in");
          }
        });
      },
      { threshold: 0.15 },
    );

    document.querySelectorAll(".reveal, .observe-fade").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  if (!sections.length) {
    if (loading) return loadingFallback ?? <PageLoading className={className} />;
    return <Fallback />;
  }

  return (
    <main className={className}>
      <SectionRenderer sections={sections} siteSettings={settings} />
    </main>
  );
}
