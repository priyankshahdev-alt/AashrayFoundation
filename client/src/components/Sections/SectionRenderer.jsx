import { useState } from "react";
import { Link } from "react-router-dom";
import Partners from "../Partners/Partners";
import { submitForm } from "../../lib/api";
import "./SectionRenderer.css";

/**
 * Maps a CMS section type to markup.
 *
 * The class names intentionally match the original static pages so the CMS
 * output is visually identical to the design that shipped.
 */

function asObject(value) {
  if (!value) return {};
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }
  return value;
}

function imageOf(entity) {
  return entity?.image_thumb_url || entity?.image_url || entity?.mobile_image_url || null;
}

function altOf(section) {
  return section?.image_alt_text || section?.image_alt || "";
}

function Cta({ cta, className = "btn-primary-glass", icon }) {
  if (!cta?.label) return null;
  const content = (
    <>
      {icon && <span className="material-symbol">{icon}</span>}
      {cta.label}
    </>
  );
  return cta.to?.startsWith("http") ? (
    <a href={cta.to} className={className} target="_blank" rel="noreferrer">
      {content}
    </a>
  ) : (
    <Link to={cta.to || "#"} className={className}>
      {content}
    </Link>
  );
}

/* -------------------------------------------------------------------------- */

function Banner({ section }) {
  const src = section.image_url;
  const mobile = section.mobile_image_url;
  if (!src) return null;
  return (
    <section className="bsct-home-hero-section">
      <picture>
        {mobile ? <source media="(max-width: 768px)" srcSet={mobile} /> : null}
        <img src={src} alt={altOf(section)} />
      </picture>
    </section>
  );
}

function Hero({ section }) {
  const settings = asObject(section.settings);
  const prefix = settings.headingPrefix;
  const accent = settings.headingAccent;
  const image = section.image_url;

  if (settings.variant === "page" || settings.centered) {
    return (
      <section className="about-hero">
        <div className="section-container">
          <div className="about-hero-content">
            {section.eyebrow ? <span className="about-hero-badge glass">{section.eyebrow}</span> : null}
            <h1>{section.heading}</h1>
            {section.subheading ? <p>{section.subheading}</p> : null}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="home-hero">
      <div className="hero-container">
        <div className="hero-text-col">
          {section.eyebrow ? <span className="hero-badge">{section.eyebrow}</span> : null}
          <h1 className="hero-title">
            {prefix || (accent ? "" : section.heading)}
            {accent ? <span className="hero-title-accent">{accent}</span> : null}
          </h1>
          {section.subheading ? <p className="hero-desc">{section.subheading}</p> : null}
          <div className="hero-btns">
            <Cta cta={settings.primaryCta} icon={settings.primaryCta?.icon} />
            <Cta cta={settings.secondaryCta} className="btn-secondary-glass" />
          </div>
        </div>
        {image ? (
          <div className="hero-image-col">
            <div className="hero-image-frame">
              <img src={image} alt={altOf(section)} loading="lazy" />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Stats({ section }) {
  const settings = asObject(section.settings);
  const cards = Array.isArray(settings.cards) ? settings.cards : [];

  return (
    <section className="stats-section">
      <div className="section-container">
        <div className="stats-grid">
          <div className="stats-text-col">
            {section.heading ? <h2 className="stats-title">{section.heading}</h2> : null}
            {section.body ? <p className="stats-desc">{section.body}</p> : null}
            <div className="stats-numbers">
              {section.items.map((item) => (
                <div className="stat-card glass" key={item.id}>
                  <span className="stat-value">{item.data?.value}</span>
                  <span className="stat-label">{item.data?.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="stats-cards-col">
            {cards.map((card, index) => (
              <div
                className={`stat-feature-card ${card.variant === "dark" ? "glass-dark" : "glass"}`}
                key={`${card.title}-${index}`}
              >
                {card.icon ? (
                  <div className="feature-icon">
                    <span className="material-symbol">{card.icon}</span>
                  </div>
                ) : null}
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Projects({ section }) {
  const settings = asObject(section.settings);
  const all = section.items;
  const limit = Number(settings.limit) > 0 ? Number(settings.limit) : all.length;
  const items = all.slice(0, limit);
  if (!items.length) return null;

  const loop = [...items, ...items];

  return (
    <section className="projects-section">
      <div className="section-container">
        <div className="projects-header">
          <div>
            {section.heading ? <h2 className="projects-title">{section.heading}</h2> : null}
            {section.subheading ? <p className="projects-subtitle">{section.subheading}</p> : null}
          </div>
        </div>
        <div className="projects-grid">
          <div
            className="projects-track"
            style={{ animationDuration: `${Math.max(20, items.length * 11.5)}s` }}
          >
            {loop.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                className="project-card-wrapper"
                aria-hidden={index >= items.length}
              >
                <div className="project-card glass">
                  <div className="project-card-image">
                    <img src={imageOf(item)} alt={item.data?.title || ""} loading="lazy" />
                  </div>
                  <h3 className="project-card-title">{item.data?.title}</h3>
                  <p className="project-card-desc">{item.data?.description}</p>
                  <span className="project-card-tag">{item.data?.tag}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function MissionVision({ section }) {
  const settings = asObject(section.settings);
  const image = section.image_url;

  return (
    <section className="mv-section-new">
      <div className="mv-container-new">
        <div>
          <h2 className="mv-heading-new">
            <span className="mv-heading-white">{settings.headingWhite || ""}</span>
            <span className="mv-heading-sun">{settings.headingAccent || section.heading}</span>
          </h2>
          <div className="mv-blocks-new">
            {section.items.map((item) => (
              <div className="reveal" key={item.id}>
                <div className="mv-icon-new">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 12l2 2 4-4M12 21a9 9 0 110-18 9 9 0 010 18z" />
                  </svg>
                </div>
                <h3 className="mv-block-title-new">{item.data?.title}</h3>
                <p className="mv-block-text-new">{item.data?.body}</p>
              </div>
            ))}
          </div>
        </div>
        {image ? (
          <div className="reveal mv-image-wrap-new">
            <img src={image} alt={altOf(section)} loading="lazy" />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Involved({ section }) {
  return (
    <section className="involved-section">
      <div className="section-container">
        {section.heading ? <h2 className="involved-title">{section.heading}</h2> : null}
        <div className="involved-grid">
          {section.items.map((item) => (
            <div className="involved-card glass" key={item.id}>
              {item.data?.icon ? (
                <div className="feature-icon">
                  <span className="material-symbol">{item.data.icon}</span>
                </div>
              ) : null}
              <h3>{item.data?.title}</h3>
              <p>{item.data?.body}</p>
              <Cta
                cta={{ label: item.data?.ctaLabel, to: item.data?.ctaTo }}
                icon={item.data?.ctaIcon}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stories({ section }) {
  return (
    <section className="stories-section">
      <div className="section-container">
        {section.heading ? <h2 className="stories-main-title">{section.heading}</h2> : null}
        <div className="stories-grid-new">
          {section.items.map((item) => (
            <article key={item.id} className="story-article">
              <div className="story-image-wrap asymmetric-card">
                <img src={imageOf(item)} alt={item.data?.title || ""} loading="lazy" />
                <div className="story-image-overlay" />
              </div>
              <div className="story-content">
                <div className="story-meta">
                  <span className="story-tag">{item.data?.tag}</span>
                  <span className="story-date">{item.data?.date}</span>
                </div>
                <h3 className="story-title">{item.data?.title}</h3>
                <p className="story-desc">{item.data?.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Testimonials({ section }) {
  return (
    <section className="tm-section">
      <div className="section-container">
        <div className="tm-header">
          {section.eyebrow ? <span className="tm-eyebrow">{section.eyebrow}</span> : null}
          {section.heading ? <h2 className="tm-title">{section.heading}</h2> : null}
          {section.subheading ? <p className="tm-subtitle">{section.subheading}</p> : null}
        </div>
        <div className="tm-grid">
          {section.items.map((item, index) => (
            <article
              key={item.id}
              className={`tm-card tm-card--${item.data?.color || "accent"}`}
              style={{ "--i": index }}
            >
              <div className="tm-quote-mark" aria-hidden="true">
                "
              </div>
              <p className="tm-quote">{item.data?.quote}</p>
              <div className="tm-author">
                <div className="tm-avatar">{item.data?.initials}</div>
                <div className="tm-author-info">
                  <h3 className="tm-name">{item.data?.name}</h3>
                  <p className="tm-role">{item.data?.role}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Celebrities({ section }) {
  if (!section.items.length) return null;

  return (
    <section className="involved-section">
      <div className="section-container">
        {section.heading ? <h2 className="involved-title">{section.heading}</h2> : null}
        {section.subheading ? <p className="section-subtitle">{section.subheading}</p> : null}
        <div className="involved-grid">
          {section.items.map((item) => (
            <div className="involved-card glass" key={item.id}>
              {imageOf(item) ? (
                <div className="celebrity-photo">
                  <img src={imageOf(item)} alt={item.data?.name || ""} loading="lazy" />
                </div>
              ) : null}
              <h3>{item.data?.name}</h3>
              {item.data?.role ? <span className="celebrity-role">{item.data.role}</span> : null}
              <p>{item.data?.message}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PartnersSection({ section }) {
  const logos = section.items.map(imageOf).filter(Boolean);
  return (
    <Partners
      logos={logos}
      heading={section.heading || undefined}
      subheading={section.subheading || undefined}
    />
  );
}

function RichText({ section }) {
  const paragraphs = String(section.body || "")
    .split(/\n{2,}/)
    .filter(Boolean);

  return (
    <section className="rich-text-section">
      <div className="section-container">
        {section.eyebrow ? <span className="detail-section-tag">{section.eyebrow}</span> : null}
        {section.heading ? <h2>{section.heading}</h2> : null}
        {paragraphs.map((text, index) => (
          <p key={index}>{text}</p>
        ))}
      </div>
    </section>
  );
}

function CardsGrid({ section }) {
  return (
    <section className="about-sectors">
      <div className="section-container">
        {section.heading ? <h2>{section.heading}</h2> : null}
        {section.subheading ? <p className="about-sectors-subtitle">{section.subheading}</p> : null}
        <div className="about-sectors-grid">
          {section.items.map((item) => (
            <div className="about-sector-card glass" key={item.id}>
              {item.data?.icon ? <span className="material-symbol">{item.data.icon}</span> : null}
              <h3>{item.data?.name || item.data?.title}</h3>
              {item.data?.body ? <p>{item.data.body}</p> : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Founder({ section }) {
  const settings = asObject(section.settings);
  const paragraphs = String(section.body || "")
    .split(/\n{2,}/)
    .filter(Boolean);

  return (
    <section className="about-founder">
      <div className="section-container">
        <div className="about-founder-grid">
          {imageOf(section) ? (
            <div className="about-founder-image">
              <div className="about-founder-frame glass">
                <img src={imageOf(section)} alt={section.heading || ""} loading="lazy" />
              </div>
            </div>
          ) : null}
          <div className="about-founder-text">
            {section.eyebrow ? <span className="about-founder-tag">{section.eyebrow}</span> : null}
            {section.heading ? <h2>{section.heading}</h2> : null}
            {paragraphs.map((text, index) => (
              <p key={index}>{text}</p>
            ))}
            {settings.cta ? (
              <Link to={settings.cta.to || "#"} className="btn-primary-glass">
                {settings.cta.label}
                <span className="material-symbol">arrow_forward</span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function Team({ section }) {
  return (
    <section className="management-team">
      <div className="section-container">
        {section.heading ? <h1>{section.heading}</h1> : null}
        {section.subheading ? <p className="management-subtitle">{section.subheading}</p> : null}
        <div className="management-grid">
          {section.items.map((item) => {
            const name = item.data?.name || "";
            const initials = name
              .replace(/^(Mr|Mrs|Ms|Miss)\.\s*/, "")
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2);
            return (
              <div className="management-card glass" key={item.id}>
                <div className="management-card-photo">
                  {imageOf(item) ? (
                    <img
                      src={imageOf(item)}
                      alt={name}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="management-card-initials">{initials}</div>
                  )}
                </div>
                <div className="management-card-info">
                  <h2>{name.replace(/^(Mr|Mrs|Ms|Miss)\.\s*/, "")}</h2>
                  <span className="management-card-role">{item.data?.role}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Documents({ section }) {
  return (
    <section className="legal-docs">
      <div className="section-container">
        {section.heading ? <h1>{section.heading}</h1> : null}
        {section.subheading ? <p className="legal-subtitle">{section.subheading}</p> : null}
        <div className="legal-grid">
          {section.items.map((item) => {
            const file = item.data?.file || item.image_url;
            return (
              <a
                key={item.id}
                className="legal-card glass"
                href={file}
                target="_blank"
                rel="noreferrer"
              >
                <div className="legal-card-icon" style={{ background: "#eef1fa", color: "#2e2c8a" }}>
                  <span className="material-symbol">description</span>
                </div>
                <div className="legal-card-body">
                  {item.data?.type ? <span className="legal-card-type">{item.data.type}</span> : null}
                  <h2>{item.data?.title}</h2>
                  <p>{item.data?.description}</p>
                  <span className="legal-card-link">View document →</span>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function DetailHero({ section }) {
  const image = imageOf(section);
  return (
    <section
      className="detail-hero"
      style={image ? { "--hero-img": `url(${image})` } : undefined}
    >
      <div className="detail-hero-shape detail-hero-shape--1" />
      <div className="detail-hero-shape detail-hero-shape--2" />
      <div className="section-container">
        <div className="detail-hero-content">
          {section.eyebrow ? <span className="detail-hero-badge glass">{section.eyebrow}</span> : null}
          <h1>{section.heading}</h1>
          {section.subheading ? <p>{section.subheading}</p> : null}
        </div>
      </div>
    </section>
  );
}

function DetailIntro({ section }) {
  const paragraphs = String(section.body || "")
    .split(/\n{2,}/)
    .filter(Boolean);

  return (
    <section className="detail-intro">
      <div className="section-container">
        <div className="detail-intro-grid">
          <div className="detail-intro-text">
            {section.eyebrow ? <span className="detail-section-tag">{section.eyebrow}</span> : null}
            {section.heading ? <h2>{section.heading}</h2> : null}
            {paragraphs.map((text, index) => (
              <p key={index}>{text}</p>
            ))}
          </div>
          {imageOf(section) ? (
            <div className="detail-intro-image">
              <div className="detail-image-frame glass">
                <img src={imageOf(section)} alt={section.heading || ""} loading="lazy" />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function DetailStats({ section }) {
  return (
    <section className="detail-stats">
      <div className="detail-stats-grid">
        {section.items.map((item) => (
          <div className="detail-stat glass" key={item.id}>
            <span className="detail-stat-number">{item.data?.value}</span>
            <span className="detail-stat-label">{item.data?.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Gallery({ section }) {
  const settings = asObject(section.settings);
  const items = section.items;

  if (settings.variant === "page") {
    return (
      <section className="gallery-content">
        {section.heading ? <h2>{section.heading}</h2> : null}
        <div className={`img-grid ${items.length >= 4 ? "four" : "three"}`}>
          {items.map((item) => (
            <div key={item.id}>
              <img src={imageOf(item)} alt={item.data?.title || ""} loading="lazy" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="detail-gallery">
      <div className="section-container">
        {section.heading ? <h2>{section.heading}</h2> : null}
        {section.subheading ? <p className="detail-section-subtitle">{section.subheading}</p> : null}
        <div className="detail-gallery-grid">
          {items.map((item) => (
            <div className="detail-gallery-item glass" key={item.id}>
              <img src={imageOf(item)} alt={item.data?.title || ""} loading="lazy" />
              <div className="detail-gallery-overlay">
                <span>{item.data?.title}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const RAZORPAY_KEY = "rzp_live_T1vEMMkRqw3jrw";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function Donation({ section, siteSettings }) {
  const settings = asObject(section.settings);
  const site = asObject(siteSettings?.donation);
  const presets = Array.isArray(settings.presets) && settings.presets.length
    ? settings.presets
    : site.presets || [500, 1000, 2500, 5000];
  const [amount, setAmount] = useState(presets[0]);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const qr = site.qrImage || "https://res.cloudinary.com/dtd7q0yi/image/upload/f_auto,q_auto,w_1600,c_limit/v1797246550/ashray/qr-code.jpg";

  async function handleDonate() {
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 1) {
      setStatus({ type: "error", message: "Please enter a valid donation amount." });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setStatus({ type: "error", message: "Unable to load the payment gateway. Please try again." });
        return;
      }

      const rzp = new window.Razorpay({
        key: RAZORPAY_KEY,
        amount: Math.round(value * 100),
        currency: "INR",
        name: "Ashray for Life Foundation",
        description: "Donation to Ashray for Life Foundation",
        image: "https://res.cloudinary.com/dtd7q0yi/image/upload/f_auto,q_auto,w_1600,c_limit/v1797246342/ashray/Ashray-Foundation-logo.png",
        theme: { color: "#2e2c8a" },
        handler: function () {
          setStatus({ type: "ok", message: "Thank you for your donation!" });
        },
        modal: {
          ondismiss: function () {},
        },
      });
      rzp.open();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="cms-donation">
      <div className="section-container">
        {section.heading ? <h2>{section.heading}</h2> : null}
        {section.subheading ? <p className="cms-donation-sub">{section.subheading}</p> : null}

        <div className="cms-donation-grid">
          <div className="cms-donation-card glass">
            <span className="cms-donation-label">Choose an amount</span>
            <div className="cms-donation-presets">
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`cms-amount ${Number(amount) === Number(preset) ? "is-active" : ""}`}
                  onClick={() => setAmount(preset)}
                >
                  ₹{Number(preset).toLocaleString("en-IN")}
                </button>
              ))}
            </div>

            <label className="cms-donation-label" htmlFor="cms-amount-input">
              Or enter an amount
            </label>
            <div className="cms-amount-input">
              <span>₹</span>
              <input
                id="cms-amount-input"
                type="number"
                min="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>

            <p className="cms-donation-note">
              {site.note || "Every rupee is audited and reported to donors."}
            </p>

            {site.upiId ? (
              <p className="cms-donation-upi">
                UPI: <strong>{site.upiId}</strong>
              </p>
            ) : null}

            <button
              type="button"
              className="cms-donate-btn"
              onClick={handleDonate}
              disabled={busy}
            >
              {busy ? "Opening…" : settings.ctaLabel || "Donate Now"}
            </button>
            {status ? (
              <p className={`cms-donation-status ${status.type === "error" ? "is-error" : "is-ok"}`}>
                {status.message}
              </p>
            ) : null}
          </div>

          <div className="cms-donation-card glass cms-donation-qr">
            <span className="cms-donation-label">Scan to donate</span>
            <img src={qr} alt="Donation QR code" loading="lazy" />
            <span className="cms-donation-note">
              Pay ₹{Number(amount || 0).toLocaleString("en-IN")} via any UPI app
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactInfo({ section, siteSettings }) {
  const org = asObject(siteSettings?.org);
  const bank = asObject(org.bank);

  return (
    <section className="contact-info-section">
      <div className="section-container">
        {section.heading ? <h2>{section.heading}</h2> : null}
        <div className="contact-info-card">
          <div className="contact-info-item glass">
            <div>
              <h3>Address</h3>
              <p>{org.address}</p>
            </div>
          </div>
          <div className="contact-info-item glass">
            <div>
              <h3>Phone</h3>
              <p>{org.phone}</p>
            </div>
          </div>
          <div className="contact-info-item glass">
            <div>
              <h3>Email</h3>
              <p>{org.email}</p>
            </div>
          </div>
          <div className="contact-info-item glass">
            <div>
              <h3>Bank Details</h3>
              <p>
                <strong>Account Name:</strong> {bank.accountName}
                <br />
                <strong>Bank:</strong> {bank.bank}
                <br />
                <strong>Account No:</strong> {bank.accountNumber}
                <br />
                <strong>IFSC:</strong> {bank.ifsc}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FORM_FIELDS = {
  name: { label: "Full Name", type: "text", required: true, placeholder: "Your full name" },
  email: { label: "Email Address", type: "email", required: true, placeholder: "your@email.com" },
  phone: { label: "Phone", type: "tel", placeholder: "+91 …" },
  city: { label: "City", type: "text" },
  availability: { label: "Availability", type: "text", placeholder: "e.g. weekends" },
  organisation: { label: "Organisation", type: "text" },
  subject: { label: "Subject", type: "text", placeholder: "How can we help?" },
  message: { label: "Message", type: "textarea", required: true, rows: 5 },
};

function FormBlock({ section }) {
  const settings = asObject(section.settings);
  const formType = settings.formType || "contact";
  const fields = Array.isArray(settings.fields) && settings.fields.length
    ? settings.fields
    : formType === "newsletter"
      ? ["email"]
      : formType === "volunteer"
        ? ["name", "email", "phone", "city", "availability", "message"]
        : ["name", "email", "subject", "message"];

  const [values, setValues] = useState({});
  const [status, setStatus] = useState(null); // { type: "ok" | "error", message }
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const result = await submitForm(formType, { ...values, website: "" });
      setStatus({ type: "ok", message: result.message || "Thank you!" });
      setValues({});
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  }

  if (status?.type === "ok") {
    return (
      <section className="contact-info-section">
        <div className="section-container">
          <div className="contact-success" style={{ padding: 40, textAlign: "center" }}>
            <h3>Thank You!</h3>
            <p>{status.message}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="contact-info-section">
      <div className="section-container">
        <div className="contact-form-wrapper glass" style={{ maxWidth: 760, margin: "0 auto" }}>
          <form className="contact-form" onSubmit={handleSubmit}>
            <h2>{section.heading || "Send Us a Message"}</h2>
            {section.subheading ? <p className="detail-section-subtitle">{section.subheading}</p> : null}
            {status?.type === "error" ? <div className="admin-error">{status.message}</div> : null}

            {fields.map((key) => {
              const meta = FORM_FIELDS[key] || { label: key, type: "text" };
              const value = values[key] ?? "";
              return (
                <div className="form-group" key={key}>
                  <label htmlFor={`cms-${formType}-${key}`}>{meta.label}</label>
                  {meta.type === "textarea" ? (
                    <textarea
                      id={`cms-${formType}-${key}`}
                      rows={meta.rows || 4}
                      placeholder={meta.placeholder}
                      required={meta.required}
                      value={value}
                      onChange={(event) => setValues({ ...values, [key]: event.target.value })}
                    />
                  ) : (
                    <input
                      id={`cms-${formType}-${key}`}
                      type={meta.type}
                      placeholder={meta.placeholder}
                      required={meta.required}
                      value={value}
                      onChange={(event) => setValues({ ...values, [key]: event.target.value })}
                    />
                  )}
                </div>
              );
            })}

            <button className="contact-submit" type="submit" disabled={busy}>
              {busy ? "Sending…" : settings.submitLabel || "Send Message"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function CallToAction({ section }) {
  const settings = asObject(section.settings);
  return (
    <section className="detail-cta">
      <div className="section-container">
        {section.heading ? <h2>{section.heading}</h2> : null}
        {section.subheading ? <p>{section.subheading}</p> : null}
        <div className="detail-cta-btns">
          <Cta cta={settings.primaryCta} />
          <Cta cta={settings.secondaryCta} className="btn-secondary-glass" />
        </div>
      </div>
    </section>
  );
}

const RENDERERS = {
  banner: Banner,
  hero: Hero,
  stats: Stats,
  projects: Projects,
  missionVision: MissionVision,
  involved: Involved,
  stories: Stories,
  testimonials: Testimonials,
  celebrities: Celebrities,
  partners: PartnersSection,
  gallery: Gallery,
  team: Team,
  documents: Documents,
  cardsGrid: CardsGrid,
  richText: RichText,
  founder: Founder,
  cta: CallToAction,
  donation: Donation,
  contactInfo: ContactInfo,
  form: FormBlock,
  detailHero: DetailHero,
  detailIntro: DetailIntro,
  detailStats: DetailStats,
};

export default function SectionRenderer({ sections, siteSettings = {} }) {
  return (
    <>
      {sections.map((section) => {
        const Component = RENDERERS[section.type];
        if (!Component) {
          console.warn(`[cms] no renderer for section type "${section.type}"`);
          return null;
        }
        return (
          <div key={section.id} data-section-id={section.id} style={{ scrollMarginTop: 90 }}>
            <Component section={section} siteSettings={siteSettings} />
          </div>
        );
      })}
    </>
  );
}
