import { useEffect, useRef, useState } from "react";
import { getPageContent, getSiteContent } from "./api";

/**
 * Loads a published page from the CMS, keeping the current hardcoded content
 * as a fallback so the site still renders if the API is unavailable.
 *
 *   const { page, sections } = usePageContent("/", fallbackPage);
 */
export function usePageContent(route, fallback = null) {
  const [state, setState] = useState({ data: fallback, loading: true, error: null });
  const fallbackRef = useRef(fallback);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const preview =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("preview");

    setState((current) => ({ ...current, loading: true }));

    getPageContent(route, controller.signal, preview)
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (!active || error.name === "AbortError") return;
        console.warn(`[cms] falling back to built-in content for ${route}:`, error.message);
        setState({ data: fallbackRef.current, loading: false, error });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [route]);

  return {
    page: state.data?.page ?? null,
    sections: state.data?.sections ?? [],
    version: state.data?.version ?? null,
    loading: state.loading,
    error: state.error,
  };
}

let siteCache = null;

function loadSite() {
  if (!siteCache) {
    siteCache = getSiteContent().catch((error) => {
      siteCache = null;
      throw error;
    });
  }
  return siteCache;
}

export function useSiteContent() {
  const [state, setState] = useState({ settings: {}, loading: true, error: null });

  useEffect(() => {
    let active = true;

    loadSite()
      .then((data) => {
        if (active) setState({ settings: data.settings ?? {}, loading: false, error: null });
      })
      .catch((error) => {
        if (!active || error.name === "AbortError") return;
        setState({ settings: {}, loading: false, error });
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}

/** Resolve the fields every section item carries for its image. */
export function itemImage(item) {
  return item?.image_thumb_url || item?.image_url || item?.mobile_image_url || null;
}

export function sectionImage(section) {
  return section?.image_url || section?.image_thumb_url || null;
}
