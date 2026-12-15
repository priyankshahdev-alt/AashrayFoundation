import { useEffect, useState } from "react";
import { adminGetSettings, adminSaveSettings } from "../lib/api";
import MediaPicker from "./MediaPicker";
import { getPath, setPath } from "./blocks";
import { Icon, Skeleton, toast } from "./ui";

const ORDER = ["org", "socials", "donation", "seo", "footer", "nav"];

const LABELS = {
  org: "Organisation details",
  socials: "Social links",
  donation: "Donation settings",
  seo: "Search & sharing",
  footer: "Footer",
  nav: "Menu navigation",
};

const DESCRIPTIONS = {
  org: "Name, contact details and bank information shown across the website.",
  socials: "Links used in the footer social icons.",
  donation: "UPI ID, QR image and the preset amount buttons.",
  seo: "Default title, description and sharing image for search and social.",
  footer: "Brand line, registration number, copyright and footer link columns.",
  nav: "Top navigation menu with dropdown links.",
};

const SCHEMAS = {
  org: [
    { path: "name", label: "Organisation name" },
    { path: "shortName", label: "Short name" },
    { path: "tagline", label: "Tagline" },
    { path: "founder", label: "Founder" },
    { path: "email", label: "Email address" },
    { path: "phone", label: "Phone number" },
    { path: "address", label: "Address", type: "textarea" },
    { path: "bank.accountName", label: "Bank account name" },
    { path: "bank.bank", label: "Bank" },
    { path: "bank.accountNumber", label: "Account number" },
    { path: "bank.ifsc", label: "IFSC code" },
  ],
  socials: [
    { path: "facebook", label: "Facebook page" },
    { path: "instagram", label: "Instagram profile" },
    { path: "youtube", label: "YouTube channel" },
  ],
  donation: [
    { path: "upiId", label: "UPI ID" },
    { path: "qrImage", label: "QR code image", type: "image" },
    { path: "presets", label: "Amount choices", type: "numberList" },
    { path: "note", label: "Short note under the amount" },
  ],
  seo: [
    { path: "defaultTitle", label: "Default page title" },
    { path: "defaultDescription", label: "Default description", type: "textarea" },
    { path: "ogImage", label: "Social sharing image", type: "image" },
  ],
  footer: [
    { path: "about", label: "Footer text", type: "textarea" },
    { path: "regNumber", label: "Registration line" },
    { path: "copyright", label: "Copyright line" },
  ],
};

function LinkRow({ link, onChange, onRemove, showRemove }) {
  return (
    <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
      <input
        className="s-input"
        placeholder="Label"
        value={link.label || ""}
        onChange={(event) => onChange({ ...link, label: event.target.value })}
      />
      <input
        className="s-input"
        placeholder="/page-address"
        value={link.path || ""}
        onChange={(event) => onChange({ ...link, path: event.target.value })}
      />
      {showRemove ? (
        <button
          type="button"
          className="s-btn s-btn-sm s-btn-danger"
          onClick={onRemove}
        >
          Remove
        </button>
      ) : null}
    </div>
  );
}

function NavEditor({ links, onChange }) {
  const list = Array.isArray(links) ? links : [];

  function update(index, next) {
    onChange(list.map((link, i) => (i === index ? next : link)));
  }

  return (
    <div className="space-y-3">
      {list.map((link, index) => (
        <div key={index} className="rounded-[16px] border border-line bg-paper/50 p-3.5">
          <LinkRow
            link={link}
            showRemove
            onChange={(next) => update(index, next)}
            onRemove={() => onChange(list.filter((_, i) => i !== index))}
          />

          {Array.isArray(link.children) && link.children.length ? (
            <div className="mb-2 ml-3 border-l-2 border-line pl-3">
              {link.children.map((child, childIndex) => (
                <LinkRow
                  key={childIndex}
                  link={child}
                  showRemove
                  onChange={(next) =>
                    update(index, {
                      ...link,
                      children: link.children.map((entry, i) => (i === childIndex ? next : entry)),
                    })
                  }
                  onRemove={() =>
                    update(index, {
                      ...link,
                      children: link.children.filter((_, i) => i !== childIndex),
                    })
                  }
                />
              ))}
            </div>
          ) : null}

          <button
            type="button"
            className="s-btn s-btn-sm s-btn-ghost"
            onClick={() =>
              update(index, {
                ...link,
                children: [...(link.children || []), { label: "", path: "" }],
              })
            }
          >
            <Icon name="add" style={{ fontSize: 16 }} />
            Add dropdown link
          </button>
        </div>
      ))}
      <button
        type="button"
        className="flex w-full items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-lineStrong bg-white px-4 py-3 text-[12.5px] font-semibold text-ink hover:border-indigo hover:text-indigo"
        onClick={() => onChange([...list, { label: "", path: "" }])}
      >
        <Icon name="add" style={{ fontSize: 18 }} />
        Add menu link
      </button>
    </div>
  );
}

function ColumnsEditor({ columns, onChange }) {
  const list = Array.isArray(columns) ? columns : [];

  function update(index, next) {
    onChange(list.map((column, i) => (i === index ? next : column)));
  }

  return (
    <div className="space-y-3">
      {list.map((column, index) => (
        <div key={index} className="rounded-[16px] border border-line bg-paper/50 p-3.5">
          <label className="s-label">Column title</label>
          <input
            className="s-input mb-3"
            value={column.title || ""}
            onChange={(event) => update(index, { ...column, title: event.target.value })}
          />

          {(column.links || []).map((link, linkIndex) => (
            <LinkRow
              key={linkIndex}
              link={link}
              showRemove
              onChange={(next) =>
                update(index, {
                  ...column,
                  links: column.links.map((entry, i) => (i === linkIndex ? next : entry)),
                })
              }
              onRemove={() =>
                update(index, {
                  ...column,
                  links: column.links.filter((_, i) => i !== linkIndex),
                })
              }
            />
          ))}

          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              className="s-btn s-btn-sm s-btn-ghost"
              onClick={() =>
                update(index, {
                  ...column,
                  links: [...(column.links || []), { label: "", path: "" }],
                })
              }
            >
              <Icon name="add" style={{ fontSize: 16 }} />
              Add link
            </button>
            <button
              type="button"
              className="s-btn s-btn-sm s-btn-ghost text-danger hover:text-danger"
              onClick={() => onChange(list.filter((_, i) => i !== index))}
            >
              Remove column
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="flex w-full items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-lineStrong bg-white px-4 py-3 text-[12.5px] font-semibold text-ink hover:border-indigo hover:text-indigo"
        onClick={() => onChange([...list, { title: "New column", links: [] }])}
      >
        <Icon name="add" style={{ fontSize: 18 }} />
        Add footer column
      </button>
    </div>
  );
}

export default function Settings() {
  const [items, setItems] = useState([]);
  const [values, setValues] = useState({});
  const [advanced, setAdvanced] = useState({});
  const [jsonText, setJsonText] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [picker, setPicker] = useState(null);
  const [saving, setSaving] = useState("");

  useEffect(() => {
    adminGetSettings()
      .then((data) => {
        const list = data.settings || [];
        setItems(list);
        setValues(Object.fromEntries(list.map((item) => [item.key, item.value])));
        setJsonText(
          Object.fromEntries(list.map((item) => [item.key, JSON.stringify(item.value, null, 2)])),
        );
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function update(key, path, value) {
    setValues((current) => ({
      ...current,
      [key]: path ? setPath(current[key] || {}, path, value) : value,
    }));
  }

  async function save(key) {
    setError("");
    let value = values[key];

    if (advanced[key]) {
      try {
        value = JSON.parse(jsonText[key]);
      } catch {
        toast(`${LABELS[key] || key}: the advanced JSON is not valid.`, "error");
        return;
      }
    }

    const item = items.find((entry) => entry.key === key);
    setSaving(key);
    try {
      await adminSaveSettings([{ key, value, is_public: item?.is_public }]);
      setValues((current) => ({ ...current, [key]: value }));
      setJsonText((current) => ({ ...current, [key]: JSON.stringify(value, null, 2) }));
      toast(`${LABELS[key] || key} saved`);
    } catch (err) {
      setError(err.message);
      toast(err.message || "Could not save", "error");
    } finally {
      setSaving("");
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-80" />
        <Skeleton className="h-[260px]" />
        <Skeleton className="h-[220px]" />
      </div>
    );
  }

  return (
    <div>
      <p className="s-eyebrow">Brand &amp; Global</p>
      <h1 className="s-title mt-2 text-[30px] sm:text-[36px]">Brand &amp; Global</h1>
      <p className="s-help mt-2 max-w-[600px] text-[13px]">
        Logo, contact details, donation settings, social links and menu navigation used across
        the whole website.
      </p>

      {error ? (
        <div className="mt-5 rounded-[14px] border border-dangerLine bg-dangerBg px-4 py-3 text-[12.5px] text-danger">
          {error}
        </div>
      ) : null}

      <div className="mt-7 space-y-5">
        {ORDER.map((key) => {
          const item = items.find((entry) => entry.key === key);
          if (!item) return null;
          const schema = SCHEMAS[key] || [];

          return (
            <section key={key} className="s-card p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="s-title text-[21px]">{LABELS[key]}</h2>
                  <p className="s-help mt-1">{DESCRIPTIONS[key]}</p>
                </div>
                <button
                  type="button"
                  className="s-btn s-btn-primary"
                  onClick={() => save(key)}
                  disabled={saving === key}
                >
                  {saving === key ? "Saving…" : "Save"}
                </button>
              </div>

              <div className="mt-5">
                {advanced[key] ? (
                  <div>
                    <label className="s-label">Advanced settings (JSON)</label>
                    <textarea
                      className="s-input font-mono text-[12px]"
                      rows={10}
                      spellCheck={false}
                      value={jsonText[key] || ""}
                      onChange={(event) =>
                        setJsonText({ ...jsonText, [key]: event.target.value })
                      }
                    />
                  </div>
                ) : (
                  <>
                    {key === "nav" ? (
                      <div>
                        <label className="s-label">Menu links</label>
                        <NavEditor
                          links={values.nav}
                          onChange={(next) => update("nav", "", next)}
                        />
                      </div>
                    ) : null}

                    {schema.map((field) => {
                      const value = getPath(values[key], field.path) ?? "";

                      if (field.type === "image") {
                        return (
                          <div key={field.path} className="mb-5">
                            <label className="s-label">{field.label}</label>
                            <div className="flex flex-wrap items-center gap-3">
                              {value ? (
                                <span className="flex h-[68px] w-[92px] items-center justify-center overflow-hidden rounded-[12px] border border-line bg-soft">
                                  <img
                                    src={value}
                                    alt=""
                                    className="h-full w-full object-contain"
                                  />
                                </span>
                              ) : null}
                              <input
                                className="s-input min-w-[200px] flex-1"
                                value={value}
                                onChange={(event) => update(key, field.path, event.target.value)}
                              />
                              <button
                                type="button"
                                className="s-btn"
                                onClick={() => setPicker({ key, path: field.path })}
                              >
                                <Icon name="photo_library" style={{ fontSize: 16 }} />
                                Choose
                              </button>
                            </div>
                          </div>
                        );
                      }

                      if (field.type === "numberList") {
                        return (
                          <div key={field.path} className="mb-5">
                            <label className="s-label">{field.label} (comma separated)</label>
                            <input
                              className="s-input"
                              value={Array.isArray(value) ? value.join(", ") : value}
                              onChange={(event) =>
                                update(
                                  key,
                                  field.path,
                                  event.target.value
                                    .split(",")
                                    .map((entry) => Number(entry.trim()))
                                    .filter((entry) => Number.isFinite(entry) && entry > 0),
                                )
                              }
                            />
                            <p className="s-help mt-1.5">
                              Example: 500, 1000, 2500, 5000
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div key={field.path} className="mb-5">
                          <label className="s-label">{field.label}</label>
                          {field.type === "textarea" ? (
                            <textarea
                              className="s-input"
                              rows={3}
                              value={value}
                              onChange={(event) => update(key, field.path, event.target.value)}
                            />
                          ) : (
                            <input
                              className="s-input"
                              type={field.type === "number" ? "number" : "text"}
                              value={value}
                              onChange={(event) =>
                                update(
                                  key,
                                  field.path,
                                  field.type === "number"
                                    ? Number(event.target.value)
                                    : event.target.value,
                                )
                              }
                            />
                          )}
                        </div>
                      );
                    })}

                    {key === "footer" ? (
                      <div>
                        <label className="s-label">Footer columns</label>
                        <ColumnsEditor
                          columns={getPath(values.footer, "columns")}
                          onChange={(next) => update("footer", "columns", next)}
                        />
                      </div>
                    ) : null}
                  </>
                )}

                <button
                  type="button"
                  className="s-btn s-btn-sm mt-5"
                  onClick={() => {
                    if (!advanced[key]) {
                      setJsonText({ ...jsonText, [key]: JSON.stringify(values[key], null, 2) });
                    }
                    setAdvanced({ ...advanced, [key]: !advanced[key] });
                  }}
                >
                  <Icon name="code" style={{ fontSize: 15 }} />
                  {advanced[key] ? "Back to the simple form" : "Advanced (JSON)"}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {picker ? (
        <MediaPicker
          title="Choose an image"
          selectedId={null}
          onSelect={(media) => {
            update(picker.key, picker.path, media.url);
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </div>
  );
}
