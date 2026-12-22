/**
 * Human-readable definitions for the admin panel.
 * Everything here is about turning internal section types into plain language
 * and showing only the fields that matter for each block.
 */

export const SECTION_META = {
  banner: { label: "Top banner image", hint: "The large photo at the very top." },
  hero: { label: "Hero section", hint: "The first headline, text and photo." },
  stats: { label: "Who we are + numbers", hint: "Intro text, key numbers and feature cards." },
  projects: { label: "Projects / missions", hint: "The project cards shown on the page." },
  missionVision: { label: "Mission & vision", hint: "Two text blocks with an optional photo." },
  involved: { label: "Get involved cards", hint: "Volunteer, donate and partner cards." },
  stories: { label: "Stories of change", hint: "Story articles with a photo." },
  testimonials: { label: "Testimonials", hint: "Quotes from donors and supporters." },
  partners: { label: "Partner logos", hint: "Logos shown in the scrolling strip." },
  celebrities: { label: "Celebrity supporters", hint: "Photos, names and messages." },
  gallery: { label: "Photo gallery", hint: "A grid of photos." },
  team: { label: "Team members", hint: "Photos, names and roles." },
  documents: { label: "Documents", hint: "PDFs and certificates." },
  cardsGrid: { label: "Icon cards", hint: "Small cards with an icon and text." },
  richText: { label: "Text block", hint: "A heading and paragraphs of text." },
  founder: { label: "Founder", hint: "Photo, name and message." },
  cta: { label: "Call to action", hint: "A heading, text and buttons." },
  donation: { label: "Donation", hint: "Amount choices and the QR code." },
  contactInfo: { label: "Contact details", hint: "Address, phone, email and bank." },
  form: { label: "Form", hint: "A form that sends messages to the inbox." },
  detailHero: { label: "Program hero", hint: "The top of a program page." },
  detailIntro: { label: "Program intro", hint: "Text and a photo." },
  detailStats: { label: "Program numbers", hint: "Large numbers with labels." },
};

export const SECTION_LABEL = (type) => SECTION_META[type]?.label || type;
export const SECTION_HINT = (type) => SECTION_META[type]?.hint || "";

/** Sidebar label: album/heading names where duplicates would be confusing. */
export function sectionNavLabel(section) {
  const type = section?.type;
  const heading = (section?.heading || "").trim();
  if (type === "gallery") return heading || "Photo gallery";
  if (type === "richText") return heading || "Text block";
  if (type === "cardsGrid") return heading || "Icon cards";
  if (type === "testimonials") return heading || "Testimonials";
  return SECTION_LABEL(type);
}

export const SECTION_GROUPS = [
  { title: "Basics", types: ["hero", "banner", "richText", "cta"] },
  { title: "Content", types: ["projects", "stories", "missionVision", "involved", "stats", "cardsGrid"] },
  { title: "People", types: ["testimonials", "team", "partners", "celebrities"] },
  { title: "Photos & files", types: ["gallery", "documents"] },
  { title: "Giving & forms", types: ["donation", "contactInfo", "form"] },
  { title: "Program pages", types: ["detailHero", "detailIntro", "detailStats"] },
];

/** Standard text fields shown on the section itself. */
export const SECTION_FIELDS = {
  banner: [],
  hero: ["eyebrow", "heading", "subheading"],
  stats: ["heading", "body"],
  projects: ["heading", "subheading"],
  missionVision: [],
  involved: ["heading"],
  stories: ["heading"],
  testimonials: ["eyebrow", "heading", "subheading"],
  partners: ["heading", "subheading"],
  celebrities: ["heading", "subheading"],
  gallery: ["heading"],
  team: ["heading", "subheading"],
  documents: ["heading", "subheading"],
  cardsGrid: ["heading", "subheading"],
  richText: ["eyebrow", "heading", "body"],
  founder: ["eyebrow", "heading", "body"],
  cta: ["heading", "subheading"],
  donation: ["heading", "subheading"],
  contactInfo: ["heading"],
  form: ["heading", "subheading"],
  detailHero: ["eyebrow", "heading", "subheading"],
  detailIntro: ["eyebrow", "heading", "body"],
  detailStats: [],
};

/** Extra options stored in section.settings, shown as normal inputs. */
export const SECTION_SETTINGS = {
  hero: [
    { path: "headingPrefix", label: "Homepage title — first part" },
    { path: "headingAccent", label: "Homepage title — highlighted words" },
    { path: "primaryCta.label", label: "Primary button text" },
    { path: "primaryCta.to", label: "Primary button link" },
    { path: "secondaryCta.label", label: "Secondary button text" },
    { path: "secondaryCta.to", label: "Secondary button link" },
  ],
  stats: [{ path: "cards", label: "", type: "cards" }],
  projects: [{ path: "limit", label: "How many to show (blank = all)", type: "number" }],
  missionVision: [
    { path: "headingWhite", label: "Heading — first part" },
    { path: "headingAccent", label: "Heading — highlighted words" },
  ],
  founder: [
    { path: "cta.label", label: "Button text" },
    { path: "cta.to", label: "Button link" },
  ],
  cta: [
    { path: "primaryCta.label", label: "Primary button text" },
    { path: "primaryCta.to", label: "Primary button link" },
    { path: "secondaryCta.label", label: "Secondary button text" },
    { path: "secondaryCta.to", label: "Secondary button link" },
  ],
  donation: [
    { path: "presets", label: "Amount choices (comma separated)", type: "list" },
    { path: "ctaLabel", label: "Button text" },
  ],
  form: [
    { path: "formType", label: "What kind of form?", type: "select", options: ["contact", "volunteer", "partner", "newsletter"] },
    { path: "submitLabel", label: "Button text" },
    { path: "fields", label: "Fields to show", type: "checkboxes", options: ["name", "email", "phone", "city", "availability", "organisation", "subject", "message"] },
  ],
};

/** Item fields, by section type. Order = display order. */
export const ITEM_FIELDS = {
  projects: [
    { key: "title", label: "Project name" },
    { key: "description", label: "Short description", type: "textarea" },
    { key: "tag", label: "Category" },
    { key: "link", label: "Page link" },
  ],
  stories: [
    { key: "title", label: "Story title" },
    { key: "tag", label: "Label", placeholder: "Impact story" },
    { key: "date", label: "Date", placeholder: "Oct 12, 2024" },
    { key: "description", label: "Story text", type: "textarea" },
  ],
  testimonials: [
    { key: "quote", label: "Quote", type: "textarea" },
    { key: "name", label: "Name" },
    { key: "role", label: "Role / relationship" },
    { key: "initials", label: "Initials (avatar)" },
    { key: "color", label: "Card colour", type: "select", options: ["accent", "primary"] },
  ],
  partners: [{ key: "name", label: "Partner name" }, { key: "link", label: "Website link" }],
  celebrities: [
    { key: "name", label: "Name" },
    { key: "role", label: "Who they are" },
    { key: "message", label: "Message", type: "textarea" },
  ],
  team: [
    { key: "name", label: "Name" },
    { key: "role", label: "Role" },
    { key: "bio", label: "Short bio", type: "textarea" },
  ],
  gallery: [
    { key: "title", label: "Caption" },
    { key: "description", label: "Description", type: "textarea" },
  ],
  documents: [
    { key: "title", label: "Document name" },
    { key: "type", label: "Category", placeholder: "Certificate" },
    { key: "description", label: "Description", type: "textarea" },
    { key: "file", label: "PDF link", type: "url", placeholder: "https://… or /documents/…" },
  ],
  stats: [{ key: "value", label: "Number" }, { key: "label", label: "Label" }],
  detailStats: [{ key: "value", label: "Number" }, { key: "label", label: "Label" }],
  involved: [
    { key: "title", label: "Card title" },
    { key: "body", label: "Text", type: "textarea" },
    { key: "icon", label: "Icon name" },
    { key: "ctaLabel", label: "Button text" },
    { key: "ctaTo", label: "Button link" },
  ],
  cardsGrid: [
    { key: "name", label: "Card title" },
    { key: "body", label: "Text", type: "textarea" },
    { key: "icon", label: "Icon name" },
  ],
  missionVision: [{ key: "title", label: "Heading" }, { key: "body", label: "Text", type: "textarea" }],
};

/** Section types whose items have a photo/logo. */
export const ITEM_HAS_IMAGE = new Set([
  "projects",
  "stories",
  "partners",
  "celebrities",
  "team",
  "gallery",
]);

/** Starting values when the admin adds a new item. */
export const ITEM_DEFAULTS = {
  projects: { title: "New project", description: "", tag: "", link: "" },
  stories: { title: "New story", tag: "", date: "", description: "" },
  testimonials: { quote: "", name: "", role: "", initials: "", color: "accent" },
  partners: { name: "New partner", link: "" },
  celebrities: { name: "", role: "", message: "" },
  team: { name: "New member", role: "", bio: "" },
  gallery: { title: "New photo", description: "" },
  documents: { title: "New document", type: "", description: "", file: "" },
  stats: { value: "0", label: "Label" },
  detailStats: { value: "0", label: "Label" },
  involved: { title: "New card", body: "", icon: "", ctaLabel: "", ctaTo: "" },
  cardsGrid: { name: "New card", body: "", icon: "" },
  missionVision: { title: "New block", body: "" },
};

/** Section types that show an image on the section itself. */
export const SECTION_HAS_IMAGE = new Set([
  "banner",
  "hero",
  "missionVision",
  "founder",
  "detailHero",
  "detailIntro",
]);

export function itemFieldsFor(type, data = {}) {
  if (ITEM_FIELDS[type]) return ITEM_FIELDS[type];
  return Object.keys(data).map((key) => ({
    key,
    label: key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
    type: typeof data[key] === "string" && data[key].length > 80 ? "textarea" : "text",
  }));
}

export function itemSummary(item, type) {
  const data = item.data || {};
  const fields = itemFieldsFor(type, data);
  for (const field of fields) {
    const value = data[field.key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return data.title || data.name || "Untitled";
}

/** Per-section item limits (UI counter + prevent adding more). */
export const SECTION_MAX_ITEMS = {
  projects: 12,
  stories: 12,
  testimonials: 12,
  partners: 24,
  celebrities: 12,
  team: 24,
  gallery: 8,
  documents: 24,
  stats: 8,
  detailStats: 8,
  involved: 6,
  cardsGrid: 12,
  missionVision: 4,
};

export const ITEMS_LABEL = {
  projects: "Projects",
  stories: "Stories",
  testimonials: "Testimonials",
  partners: "Partner logos",
  celebrities: "Celebrity supporters",
  team: "Team members",
  gallery: "Gallery photos",
  documents: "Documents",
  stats: "Numbers",
  detailStats: "Numbers",
  involved: "Cards",
  cardsGrid: "Cards",
  missionVision: "Blocks",
};

/** Material Symbols names used in the sidebar / activity feed. */
export const SECTION_ICONS = {
  banner: "image",
  hero: "view_carousel",
  stats: "bar_chart",
  projects: "volunteer_activism",
  missionVision: "flag",
  involved: "handshake",
  stories: "auto_stories",
  testimonials: "format_quote",
  partners: "handshake",
  celebrities: "star",
  gallery: "photo_library",
  team: "group",
  documents: "description",
  cardsGrid: "grid_view",
  richText: "article",
  founder: "person",
  cta: "campaign",
  donation: "volunteer_activism",
  contactInfo: "contact_page",
  form: "mail",
  detailHero: "web_asset",
  detailIntro: "article",
  detailStats: "bar_chart",
};

export const PAGE_ICONS = {
  "/": "home",
  "/about": "info",
  "/programs": "diversity_3",
  "/gallery": "photo_library",
  "/donate": "favorite",
  "/volunteer": "handshake",
  "/contact": "mail",
};

export const PAGE_GROUP_LABELS = {
  "/": "Home Page",
  "/about": "About Us",
  "/programs": "Programs",
  "/gallery": "Gallery",
  "/donate": "Donate",
  "/volunteer": "Get Involved",
  "/contact": "Contact",
  "/about/management-team": "Management Team",
  "/about/legal-documents": "Legal Documents",
  "/appeals/medical": "Medical Appeals",
};

/* -------------------------------------------------------------------------- */
/* Small helpers for dotted settings paths                                   */
/* -------------------------------------------------------------------------- */

export function getPath(object, path) {
  return path.split(".").reduce((value, key) => (value == null ? undefined : value[key]), object);
}

export function setPath(object, path, value) {
  const keys = path.split(".");
  const next = { ...(object || {}) };
  let cursor = next;
  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      cursor[key] = value;
    } else {
      cursor[key] = { ...(cursor[key] || {}) };
      cursor = cursor[key];
    }
  });
  return next;
}
