import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CityCombobox from "../../components/Common/CityCombobox";
import { submitForm } from "../../lib/api";
import "./Volunteer.css";

const IMG = {
  heroMain: "/images/volunteer/hero-main.webp",
  heroInset: "/images/volunteer/hero-inset.webp",
  why: "/images/volunteer/why-volunteer.webp",
  quote: "/images/volunteer/quote-volunteer.webp",
};

const STATS = [
  { value: "500+", label: "volunteers nationwide" },
  { value: "7", label: "key causes" },
  { value: "12", label: "cities reached" },
];

const WAYS_TO_HELP = [
  {
    icon: "volunteer_activism",
    title: "On the ground",
    text: "Distribution drives, learning sessions, health camps and community events.",
  },
  {
    icon: "inventory_2",
    title: "Behind a desk",
    text: "Documentation, coordination, data entry and event planning.",
  },
  {
    icon: "language",
    title: "From anywhere",
    text: "Social media, design, content, fundraising and remote mentoring.",
  },
];

const opportunities = [
  {
    title: "Field Volunteer",
    location: "Mumbai, Gujarat",
    type: "Part-time",
    icon: "volunteer_activism",
    desc: "Work directly with communities on education, hunger relief and water conservation projects. Help distribute supplies and organise on-ground activities.",
  },
  {
    title: "Administrative Support",
    location: "Remote / Mumbai",
    type: "Flexible",
    icon: "inventory_2",
    desc: "Assist with documentation, data entry, coordination and day-to-day operations. Help keep our programmes running smoothly behind the scenes.",
  },
  {
    title: "Digital & Social Media",
    location: "Remote",
    type: "Flexible",
    icon: "share",
    desc: "Manage our social media presence, create content, design graphics and help spread awareness about our projects and initiatives.",
  },
  {
    title: "Fundraising & Events",
    location: "Mumbai",
    type: "Project-based",
    icon: "campaign",
    desc: "Organise fundraising events, reach out to potential donors and help build partnerships with corporates and individuals.",
  },
  {
    title: "Teaching & Mentoring",
    location: "Mumbai",
    type: "Part-time",
    icon: "school",
    desc: "Conduct classes and mentor children under Project Vidhyalay, and support skill-development sessions for women under Nari Tarang.",
  },
  {
    title: "Medical Outreach",
    location: "Mumbai, Thane",
    type: "On-call",
    icon: "medical_services",
    desc: "Support medical camps and health awareness drives, and help Project Life-Line reach patients who need critical care.",
  },
];

const benefits = [
  {
    icon: "workspace_premium",
    title: "Certificate of Service",
    desc: "A recognised record of your contribution and hours served.",
  },
  {
    icon: "groups",
    title: "Community Impact",
    desc: "Be part of a passionate team making real, measurable change in society.",
  },
  {
    icon: "school",
    title: "Skill Development",
    desc: "Hands-on experience in social work, project management and community outreach.",
  },
  {
    icon: "handshake",
    title: "Networking",
    desc: "Connect with like-minded people, corporates and professionals across sectors.",
  },
  {
    icon: "favorite",
    title: "Personal Fulfilment",
    desc: "Experience the joy of giving back and making a difference in someone's life.",
  },
  {
    icon: "trending_up",
    title: "Growth Opportunities",
    desc: "Outstanding volunteers can take on leadership roles and paid positions.",
  },
];

const STEPS = [
  {
    title: "Share your details",
    text: "Tell us how you would like to help and when you are available.",
  },
  {
    title: "We review your application",
    text: "Our volunteer coordinator looks at your interests, location and hours.",
  },
  {
    title: "We find your fit",
    text: "We get in touch to match you with the role that suits you best.",
  },
];

const TIME_SLOTS = [
  {
    key: "morning",
    id: "vol-timeslot-morning",
    value: "Morning (9:00 AM – 12:00 PM)",
    label: "Morning",
    time: "9:00 AM – 12:00 PM",
    icon: "wb_sunny",
  },
  {
    key: "afternoon",
    id: "vol-timeslot-afternoon",
    value: "Afternoon (12:00 PM – 4:00 PM)",
    label: "Afternoon",
    time: "12:00 PM – 4:00 PM",
    icon: "light_mode",
  },
  {
    key: "evening",
    id: "vol-timeslot-evening",
    value: "Evening (4:00 PM – 8:00 PM)",
    label: "Evening",
    time: "4:00 PM – 8:00 PM",
    icon: "wb_twilight",
  },
  {
    key: "flexible",
    id: "vol-timeslot-flexible",
    value: "Flexible (open to any slot)",
    label: "Flexible",
    time: "Open to any slot",
    icon: "schedule",
  },
];

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  city: "",
  age: "",
  profession: "",
  collegeName: "",
  course: "",
  division: "",
  interest: "",
  totalHours: "",
  startDate: "",
  timeSlot: "",
  message: "",
  website: "",
};

const FIELD_IDS = {
  name: "vol-name",
  email: "vol-email",
  phone: "vol-phone",
  city: "vol-city",
  age: "vol-age",
  profession: "vol-profession-student",
  collegeName: "vol-college",
  course: "vol-course",
  division: "vol-division",
  interest: "vol-interest",
  totalHours: "vol-total-hours",
  startDate: "vol-start-date",
  timeSlot: "vol-timeslot-morning",
  message: "vol-message",
};

const FIELD_ORDER = [
  "name",
  "email",
  "phone",
  "city",
  "age",
  "profession",
  "collegeName",
  "course",
  "division",
  "interest",
  "totalHours",
  "startDate",
  "timeSlot",
  "message",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function todayISO() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value || !DATE_RE.test(value)) return value;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function scrollBehavior() {
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

function validateField(name, values) {
  const value = String(values[name] ?? "").trim();

  switch (name) {
    case "name":
      return value.length < 2 ? "Please enter your full name." : "";
    case "email":
      return EMAIL_RE.test(value)
        ? ""
        : "Enter a valid email address, like you@example.com.";
    case "phone": {
      if (!value) return "Please enter your mobile number.";
      const digits = value.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15
        ? ""
        : "Enter a valid mobile number with 10 to 15 digits.";
    }
    case "city":
      return value ? "" : "Select your nearest Western Line station.";
    case "age": {
      if (!value) return "Please enter your age.";
      const age = Number(value);
      return Number.isInteger(age) && age >= 13 && age <= 100
        ? ""
        : "Enter an age between 13 and 100.";
    }
    case "profession":
      return value ? "" : "Choose student or working professional.";
    case "collegeName":
      if (values.profession !== "student") return "";
      return value ? "" : "Enter your college name.";
    case "course":
      if (values.profession !== "student") return "";
      return value ? "" : "Enter your course.";
    case "division":
      if (values.profession !== "student") return "";
      return value ? "" : "Enter your division.";
    case "interest":
      return value ? "" : "Select an area of interest.";
    case "totalHours": {
      if (!value) return "Enter your total hours.";
      const hours = Number(value);
      return Number.isFinite(hours) && hours >= 1 && hours <= 80
        ? ""
        : "Enter between 1 and 80 hours.";
    }
    case "startDate": {
      if (!value) return "Choose a start date.";
      if (!DATE_RE.test(value)) return "Enter a valid start date.";
      return value >= todayISO() ? "" : "Choose today or a later date.";
    }
    case "timeSlot":
      return value ? "" : "Select a time slot.";
    case "message":
      return value.length >= 10
        ? ""
        : "Please tell us a little more (at least 10 characters).";
    default:
      return "";
  }
}

function validateForm(values) {
  const next = {};
  FIELD_ORDER.forEach((field) => {
    const message = validateField(field, values);
    if (message) next[field] = message;
  });
  return next;
}

function RoleCard({ role, onChoose }) {
  return (
    <article className="vp-role-card">
      <div className="vp-role-top">
        <span className="vp-role-icon" aria-hidden="true">
          <span className="material-symbol">{role.icon}</span>
        </span>
        <span className="vp-role-type">{role.type}</span>
      </div>
      <h3>{role.title}</h3>
      <p className="vp-role-location">
        <span className="material-symbol" aria-hidden="true">
          location_on
        </span>
        {role.location}
      </p>
      <p className="vp-role-desc">{role.desc}</p>
      <button
        type="button"
        className="vp-role-link"
        onClick={() => onChoose(role.title)}
        aria-label={`Apply for the ${role.title} role`}
      >
        <span>Apply for this role</span>
        <span className="material-symbol" aria-hidden="true">
          arrow_forward
        </span>
      </button>
    </article>
  );
}

export default function Volunteer() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [roleAnnouncement, setRoleAnnouncement] = useState("");
  const successHeadingRef = useRef(null);
  const formCardRef = useRef(null);

  useEffect(() => {
    const previousTitle = document.title;
    const description = document.querySelector('meta[name="description"]');
    const previousDescription = description?.getAttribute("content");

    document.title = "Volunteer with Ashray for Life Foundation";
    description?.setAttribute(
      "content",
      "Volunteer with Ashray for Life Foundation in Mumbai, Thane, Gujarat or online. Explore six open roles and apply in about two minutes.",
    );

    return () => {
      document.title = previousTitle;
      if (description && previousDescription) {
        description.setAttribute("content", previousDescription);
      }
    };
  }, []);

  useEffect(() => {
    if (!submitted || !successHeadingRef.current) return;
    successHeadingRef.current.focus({ preventScroll: true });
    successHeadingRef.current.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
  }, [submitted]);

  const updateField = (name, value) => {
    const next = { ...form, [name]: value };
    setForm(next);

    if (name === "profession") {
      setErrors((currentErrors) => {
        const nextErrors = { ...currentErrors };
        const message = validateField("profession", next);
        if (message) nextErrors.profession = message;
        else delete nextErrors.profession;
        if (value !== "student") {
          delete nextErrors.collegeName;
          delete nextErrors.course;
          delete nextErrors.division;
        }
        return nextErrors;
      });
    } else if (errors[name]) {
      const message = validateField(name, next);
      setErrors((currentErrors) => {
        const nextErrors = { ...currentErrors };
        if (message) nextErrors[name] = message;
        else delete nextErrors[name];
        return nextErrors;
      });
    }

    if (formError) setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    updateField(name, value);
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    const nextValues = { ...form, [name]: value };
    const message = validateField(name, nextValues);
    setErrors((current) => {
      const next = { ...current };
      if (message) next[name] = message;
      else delete next[name];
      return next;
    });
  };

  const handleCityBlur = () => {
    const message = validateField("city", form);
    setErrors((current) => {
      const next = { ...current };
      if (message) next.city = message;
      else delete next.city;
      return next;
    });
  };

  const chooseRole = (title) => {
    setForm((current) => ({ ...current, interest: title }));
    setErrors((current) => {
      if (!current.interest) return current;
      const next = { ...current };
      delete next.interest;
      return next;
    });
    setRoleAnnouncement(`${title} selected as your area of interest.`);
    document.getElementById("apply")?.scrollIntoView({
      behavior: scrollBehavior(),
      block: "start",
    });
    window.setTimeout(
      () => {
        document.getElementById(FIELD_IDS.interest)?.focus({ preventScroll: true });
      },
      scrollBehavior() === "smooth" ? 450 : 60,
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateForm(form);
    setErrors(nextErrors);
    setFormError("");

    if (Object.keys(nextErrors).length) {
      setFormError("Please check the highlighted fields and try again.");
      const firstField = FIELD_ORDER.find((field) => nextErrors[field]);
      const target = document.getElementById(FIELD_IDS[firstField]);
      target?.focus();
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        age: Number(form.age),
        profession: form.profession,
        area: form.interest,
        ...(form.profession === "student"
          ? {
              collegeName: form.collegeName.trim(),
              course: form.course.trim(),
              division: form.division.trim(),
            }
          : {}),
        totalHours: Number(form.totalHours),
        startDate: form.startDate,
        timeSlot: form.timeSlot,
        message: form.message.trim(),
        website: form.website,
      };

      await submitForm("volunteer", payload);
      setSubmitted({
        name: payload.name,
        interest: payload.area,
        startDate: payload.startDate,
        timeSlot: payload.timeSlot,
      });
      setForm(EMPTY_FORM);
      setErrors({});
      setRoleAnnouncement("");
    } catch (error) {
      const serverFields = error?.details?.fieldErrors;
      if (serverFields && typeof serverFields === "object") {
        const mapped = {};
        Object.entries(serverFields).forEach(([key, messages]) => {
          const field = key === "area" ? "interest" : key;
          if (FIELD_IDS[field] && Array.isArray(messages) && messages.length) {
            mapped[field] = messages[0];
          }
        });
        if (Object.keys(mapped).length) {
          setErrors(mapped);
          const firstField = FIELD_ORDER.find((field) => mapped[field]);
          document.getElementById(FIELD_IDS[firstField])?.focus();
        }
      }
      setFormError(
        error?.message ||
          "We could not send your application right now. Please check your connection and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setFormError("");
    setRoleAnnouncement("");
    window.requestAnimationFrame(() => {
      formCardRef.current?.scrollIntoView({
        behavior: scrollBehavior(),
        block: "start",
      });
    });
  };

  const fieldError = (name) => errors[name] || "";
  const describedBy = (name, ...extra) =>
    [fieldError(name) ? `${FIELD_IDS[name]}-error` : null, ...extra].filter(Boolean).join(" ") ||
    undefined;

  return (
    <main className="volunteer-page">
      {/* ============================================================
          Hero — photo-led editorial split
          ============================================================ */}
      <section className="vp-hero" aria-labelledby="vp-hero-title">
        <div className="vp-wrap vp-hero-grid">
          <div className="vp-hero-copy">
            <p className="vp-eyebrow vp-enter vp-enter-1">
              Volunteer with Ashray for Life Foundation
            </p>
            <h1 id="vp-hero-title" className="vp-hero-title vp-enter vp-enter-2">
              Volunteer with Ashray.
              <span>Change a life.</span>
            </h1>
            <p className="vp-hero-lead vp-enter vp-enter-3">
              Give a few hours of your time — on the ground, behind a desk or online. Our volunteer
              coordinator will help you find a role that fits your skills, your city and your
              schedule.
            </p>
            <div className="vp-hero-actions vp-enter vp-enter-4">
              <a className="vp-btn vp-btn--primary" href="#apply">
                Apply to volunteer
                <span className="material-symbol" aria-hidden="true">
                  arrow_downward
                </span>
              </a>
              <a className="vp-btn vp-btn--secondary" href="#roles">
                See open roles
                <span className="material-symbol" aria-hidden="true">
                  arrow_downward
                </span>
              </a>
            </div>
            <dl className="vp-hero-stats vp-enter vp-enter-5" aria-label="Ashray at a glance">
              {STATS.map((stat) => (
                <div key={stat.label} className="vp-hero-stat">
                  <dt>{stat.value}</dt>
                  <dd>{stat.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="vp-hero-visual vp-enter vp-enter-media" aria-label="Ashray volunteers at work">
            <span className="vp-hero-sun" aria-hidden="true" />
            <figure className="vp-hero-photo vp-hero-photo--main">
              <img
                src={IMG.heroMain}
                alt="Ashray for Life Foundation volunteers serving butter-milk at a community drive"
                width="1000"
                height="800"
                fetchpriority="high"
                decoding="async"
              />
            </figure>
            <figure className="vp-hero-photo vp-hero-photo--inset">
              <img
                src={IMG.heroInset}
                alt="An Ashray volunteer sitting with a young student and a school bag"
                width="440"
                height="550"
                decoding="async"
              />
            </figure>
            <div className="vp-hero-chip">
              <span className="vp-hero-chip-dot" aria-hidden="true" />
              <span>
                <strong>Now welcoming</strong>
                <small>new volunteers</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          Why volunteer
          ============================================================ */}
      <section className="vp-why" aria-labelledby="vp-why-title">
        <div className="vp-wrap vp-why-grid">
          <div className="vp-why-copy">
            <p className="vp-eyebrow">Why volunteer</p>
            <h2 id="vp-why-title" className="vp-h2">
              A place for your time and skills.
            </h2>
            <p className="vp-lead">
              At Ashray for Life Foundation, change starts with people like you. Whether you can give
              a few hours or a few days a month, your time supports seven key causes — from
              education and hunger relief to clean water, medical aid and care for elders.
            </p>
            <p className="vp-body">
              Tell us what you enjoy and what you are good at. We will help you find where you fit,
              whether that is on the ground or from your own desk.
            </p>

            <ul className="vp-ways" aria-label="Ways to volunteer">
              {WAYS_TO_HELP.map((way) => (
                <li key={way.title}>
                  <span className="vp-ways-icon" aria-hidden="true">
                    <span className="material-symbol">{way.icon}</span>
                  </span>
                  <div>
                    <h3>{way.title}</h3>
                    <p>{way.text}</p>
                  </div>
                </li>
              ))}
            </ul>

            <a className="vp-text-link" href="#roles">
              Find a role that fits you
              <span className="material-symbol" aria-hidden="true">
                arrow_forward
              </span>
            </a>
          </div>

          <div className="vp-why-visual">
            <figure className="vp-why-photo">
              <img
                src={IMG.why}
                alt="Ashray volunteers pouring clean drinking water into a household water pot"
                width="960"
                height="720"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <div className="vp-why-note">
              <span className="material-symbol" aria-hidden="true">
                format_quote
              </span>
              <p>Seven causes. One team. Room for you.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          Current opportunities
          ============================================================ */}
      <section id="roles" className="vp-roles" aria-labelledby="vp-roles-title">
        <div className="vp-wrap">
          <div className="vp-section-head vp-section-head--split">
            <div>
              <p className="vp-eyebrow">Current opportunities</p>
              <h2 id="vp-roles-title" className="vp-h2">
                Find a role that fits your time and talents.
              </h2>
            </div>
            <p className="vp-section-note">
              Six open roles across Mumbai, Thane and remote. Choose one to pre-fill your application
              — you can still change it in the form.
            </p>
          </div>

          <div className="vp-roles-grid">
            {opportunities.map((role) => (
              <RoleCard key={role.title} role={role} onChoose={chooseRole} />
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================
          Volunteer quote — the one brand band and photo/type moment
          ============================================================ */}
      <section className="vp-quote" aria-labelledby="vp-quote-title">
        <div className="vp-wrap vp-quote-grid">
          <figure className="vp-quote-photo">
            <img
              src={IMG.quote}
              alt="Ashray volunteers and community members gathered at a support drive"
              width="1000"
              height="875"
              fetchpriority="low"
              decoding="async"
            />
          </figure>
          <div className="vp-quote-copy">
            <h2 id="vp-quote-title" className="vp-quote-heading">
              In a volunteer&rsquo;s words
            </h2>
            <span className="vp-quote-mark" aria-hidden="true">
              &ldquo;
            </span>
            <blockquote>
              <p>
                Volunteering with AFLF has been a life-changing experience. The team&rsquo;s
                dedication to holistic social service is inspiring, and every moment spent serving
                the community is deeply fulfilling.
              </p>
            </blockquote>
            <div className="vp-quote-author">
              <span className="vp-quote-initials" aria-hidden="true">
                RV
              </span>
              <div>
                <strong>Rohit Verma</strong>
                <span>Volunteer, Project Vidhyalay</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          Benefits
          ============================================================ */}
      <section className="vp-benefits" aria-labelledby="vp-benefits-title">
        <div className="vp-wrap vp-benefits-grid">
          <div className="vp-benefits-intro">
            <p className="vp-eyebrow">The volunteer experience</p>
            <h2 id="vp-benefits-title" className="vp-h2">
              You give your time. You gain a community.
            </h2>
            <p className="vp-lead">
              Volunteering with Ashray is a two-way street. You will be supported, learn on the job
              and join a team that shows up for one another.
            </p>
            <div className="vp-benefits-aside">
              <span className="material-symbol" aria-hidden="true">
                favorite
              </span>
              <p>
                Every role is different, but every volunteer gets a point of contact, a clear brief
                and a team that has their back.
              </p>
            </div>
          </div>

          <ul className="vp-benefits-list">
            {benefits.map((benefit, index) => (
              <li key={benefit.title} className="vp-benefit">
                <div className="vp-benefit-top">
                  <span className="vp-benefit-num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="vp-benefit-icon" aria-hidden="true">
                    <span className="material-symbol">{benefit.icon}</span>
                  </span>
                </div>
                <h3>{benefit.title}</h3>
                <p>{benefit.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ============================================================
          Application form
          ============================================================ */}
      <section id="apply" className="vp-apply" aria-labelledby="vp-apply-title">
        <div className="vp-wrap vp-apply-grid">
          <aside className="vp-apply-aside">
            <p className="vp-eyebrow">Apply now</p>
            <h2 id="vp-apply-title" className="vp-h2">
              Ready to make a difference?
            </h2>
            <p className="vp-lead">
              Tell us a little about yourself. Our volunteer coordinator will get back to you and
              help you find the right role.
            </p>

            <ol className="vp-steps">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className="vp-step-num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="vp-aside-note">
              <span className="material-symbol" aria-hidden="true">
                schedule
              </span>
              <p>
                <strong>Most roles are flexible.</strong> Choose a few hours, a weekend or a one-off
                event.
              </p>
            </div>

            <p className="vp-aside-contact">
              Prefer to talk first?{" "}
              <Link to="/ContactUs">
                Contact our team
                <span className="material-symbol" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </p>
          </aside>

          <div className="vp-form-card" ref={formCardRef}>
            <p className="sr-only" aria-live="polite">
              {roleAnnouncement}
            </p>

            {submitted ? (
              <div className="vp-success" role="status" aria-live="polite">
                <span className="vp-success-icon" aria-hidden="true">
                  <span className="material-symbol">check</span>
                </span>
                <p className="vp-success-kicker">Application received</p>
                <h3 ref={successHeadingRef} tabIndex={-1}>
                  Thank you, {submitted.name.split(" ")[0] || "friend"}.
                </h3>
                <p className="vp-success-text">
                  We have received your application
                  {submitted.interest ? (
                    <>
                      {" "}
                      for <strong>{submitted.interest}</strong>
                    </>
                  ) : null}
                  .{" "}
                  {submitted.startDate && submitted.timeSlot ? (
                    <>
                      Your preferred start is <strong>{formatDate(submitted.startDate)}</strong>,
                      during the <strong>{submitted.timeSlot}</strong> slot.{" "}
                    </>
                  ) : null}
                  Our volunteer coordinator will get back to you soon.
                </p>
                <div className="vp-success-next">
                  <span className="material-symbol" aria-hidden="true">
                    mail
                  </span>
                  <p>
                    Our volunteer coordinator will reach out using the email address or mobile
                    number you shared with us.
                  </p>
                </div>
                <button type="button" className="vp-btn vp-btn--secondary" onClick={resetForm}>
                  Submit another application
                  <span className="material-symbol" aria-hidden="true">
                    restart_alt
                  </span>
                </button>
              </div>
            ) : (
              <>
                <div className="vp-form-head">
                  <div>
                    <h3>Volunteer Application</h3>
                    <p>Takes about 2 minutes. Our volunteer coordinator will get back to you.</p>
                  </div>
                  <span className="vp-required-note">
                    <span aria-hidden="true">*</span> Required
                  </span>
                </div>

                {formError ? (
                  <div className="vp-form-alert" role="alert">
                    <span className="material-symbol" aria-hidden="true">
                      error
                    </span>
                    <p>{formError}</p>
                  </div>
                ) : null}

                <form className="vp-form" onSubmit={handleSubmit} noValidate>
                  {/* Honeypot for bots */}
                  <div className="vp-hp" aria-hidden="true">
                    <label htmlFor="vol-website">Leave this field empty</label>
                    <input
                      id="vol-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={handleChange}
                    />
                  </div>

                  {/* ---------- Personal details ---------- */}
                  <fieldset className="vp-fieldset">
                    <legend>Personal details</legend>

                    <div className="vp-form-row vp-form-row--two">
                      <div className={`vp-field${fieldError("name") ? " has-error" : ""}`}>
                        <label htmlFor={FIELD_IDS.name}>
                          Full name <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id={FIELD_IDS.name}
                          name="name"
                          type="text"
                          autoComplete="name"
                          maxLength={120}
                          placeholder="e.g. Asha Sharma"
                          value={form.name}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          aria-invalid={fieldError("name") ? "true" : undefined}
                          aria-describedby={describedBy("name")}
                        />
                        {fieldError("name") ? (
                          <p className="vp-field-error" id={`${FIELD_IDS.name}-error`}>
                            {fieldError("name")}
                          </p>
                        ) : null}
                      </div>

                      <div className={`vp-field${fieldError("email") ? " has-error" : ""}`}>
                        <label htmlFor={FIELD_IDS.email}>
                          Email address <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id={FIELD_IDS.email}
                          name="email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          maxLength={200}
                          placeholder="you@example.com"
                          value={form.email}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          aria-invalid={fieldError("email") ? "true" : undefined}
                          aria-describedby={describedBy("email")}
                        />
                        {fieldError("email") ? (
                          <p className="vp-field-error" id={`${FIELD_IDS.email}-error`}>
                            {fieldError("email")}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="vp-form-row vp-form-row--personal">
                      <div className={`vp-field${fieldError("phone") ? " has-error" : ""}`}>
                        <label htmlFor={FIELD_IDS.phone}>
                          Mobile number <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id={FIELD_IDS.phone}
                          name="phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          maxLength={40}
                          placeholder="+91 98765 43210"
                          value={form.phone}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          aria-invalid={fieldError("phone") ? "true" : undefined}
                          aria-describedby={describedBy("phone")}
                        />
                        {fieldError("phone") ? (
                          <p className="vp-field-error" id={`${FIELD_IDS.phone}-error`}>
                            {fieldError("phone")}
                          </p>
                        ) : null}
                      </div>

                      <div className={`vp-field${fieldError("city") ? " has-error" : ""}`}>
                        <label htmlFor={FIELD_IDS.city}>
                          City <span aria-hidden="true">*</span>
                        </label>
                        <CityCombobox
                          id={FIELD_IDS.city}
                          value={form.city}
                          onChange={(value) => updateField("city", value)}
                          onBlur={handleCityBlur}
                          invalid={Boolean(fieldError("city"))}
                          required
                          describedBy={
                            fieldError("city") ? `${FIELD_IDS.city}-error` : "vp-city-help"
                          }
                        />
                        {fieldError("city") ? (
                          <p className="vp-field-error" id={`${FIELD_IDS.city}-error`}>
                            {fieldError("city")}
                          </p>
                        ) : (
                          <p className="vp-field-help" id="vp-city-help">
                            Pick your nearest Western Line station
                          </p>
                        )}
                      </div>

                      <div className={`vp-field${fieldError("age") ? " has-error" : ""}`}>
                        <label htmlFor={FIELD_IDS.age}>
                          Age <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id={FIELD_IDS.age}
                          name="age"
                          type="number"
                          inputMode="numeric"
                          min="13"
                          max="100"
                          step="1"
                          placeholder="Years"
                          value={form.age}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          aria-invalid={fieldError("age") ? "true" : undefined}
                          aria-describedby={describedBy("age")}
                        />
                        {fieldError("age") ? (
                          <p className="vp-field-error" id={`${FIELD_IDS.age}-error`}>
                            {fieldError("age")}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </fieldset>

                  {/* ---------- Profession and interests ---------- */}
                  <fieldset className="vp-fieldset">
                    <legend>Profession and interests</legend>

                    <div
                      className={`vp-field${fieldError("profession") ? " has-error" : ""}`}
                      role="radiogroup"
                      aria-labelledby="vp-profession-label"
                      aria-invalid={fieldError("profession") ? "true" : undefined}
                      aria-describedby={
                        fieldError("profession") ? "vp-profession-error" : undefined
                      }
                    >
                      <p className="vp-label" id="vp-profession-label">
                        Are you a student or working professional?{" "}
                        <span aria-hidden="true">*</span>
                      </p>
                      <div className="vp-choice-grid">
                        <label className="vp-choice">
                          <input
                            id={FIELD_IDS.profession}
                            type="radio"
                            name="profession"
                            value="student"
                            checked={form.profession === "student"}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                          />
                          <span className="vp-choice-icon" aria-hidden="true">
                            <span className="material-symbol">school</span>
                          </span>
                          <span className="vp-choice-copy">
                            <strong>Student</strong>
                            <small>Currently studying</small>
                          </span>
                          <span className="vp-choice-radio" aria-hidden="true" />
                        </label>

                        <label className="vp-choice">
                          <input
                            id="vol-profession-working"
                            type="radio"
                            name="profession"
                            value="working"
                            checked={form.profession === "working"}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                          />
                          <span className="vp-choice-icon" aria-hidden="true">
                            <span className="material-symbol">work</span>
                          </span>
                          <span className="vp-choice-copy">
                            <strong>Working</strong>
                            <small>Working professional</small>
                          </span>
                          <span className="vp-choice-radio" aria-hidden="true" />
                        </label>
                      </div>
                      {fieldError("profession") ? (
                        <p className="vp-field-error" id="vp-profession-error">
                          {fieldError("profession")}
                        </p>
                      ) : null}
                    </div>

                    {form.profession === "student" ? (
                      <div className="vp-edu" role="group" aria-labelledby="vp-edu-title">
                        <div className="vp-edu-head">
                          <span className="vp-edu-icon" aria-hidden="true">
                            <span className="material-symbol">school</span>
                          </span>
                          <div>
                            <h4 className="vp-edu-title" id="vp-edu-title">
                              Education details
                            </h4>
                            <p className="vp-edu-sub">Tell us where you are studying.</p>
                          </div>
                        </div>

                        <div
                          className={`vp-field${fieldError("collegeName") ? " has-error" : ""}`}
                        >
                          <label htmlFor={FIELD_IDS.collegeName}>
                            College name <span aria-hidden="true">*</span>
                          </label>
                          <input
                            id={FIELD_IDS.collegeName}
                            name="collegeName"
                            type="text"
                            autoComplete="organization"
                            maxLength={160}
                            placeholder="e.g. K.C. College, Mumbai"
                            value={form.collegeName}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                            aria-invalid={fieldError("collegeName") ? "true" : undefined}
                            aria-describedby={describedBy("collegeName")}
                          />
                          {fieldError("collegeName") ? (
                            <p className="vp-field-error" id={`${FIELD_IDS.collegeName}-error`}>
                              {fieldError("collegeName")}
                            </p>
                          ) : null}
                        </div>

                        <div className="vp-form-row vp-form-row--two vp-edu-row">
                          <div className={`vp-field${fieldError("course") ? " has-error" : ""}`}>
                            <label htmlFor={FIELD_IDS.course}>
                              Course <span aria-hidden="true">*</span>
                            </label>
                            <input
                              id={FIELD_IDS.course}
                              name="course"
                              type="text"
                              maxLength={120}
                              placeholder="e.g. B.Com"
                              value={form.course}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              required
                              aria-invalid={fieldError("course") ? "true" : undefined}
                              aria-describedby={describedBy("course")}
                            />
                            {fieldError("course") ? (
                              <p className="vp-field-error" id={`${FIELD_IDS.course}-error`}>
                                {fieldError("course")}
                              </p>
                            ) : null}
                          </div>

                          <div className={`vp-field${fieldError("division") ? " has-error" : ""}`}>
                            <label htmlFor={FIELD_IDS.division}>
                              Division <span aria-hidden="true">*</span>
                            </label>
                            <input
                              id={FIELD_IDS.division}
                              name="division"
                              type="text"
                              maxLength={80}
                              placeholder="e.g. A / Commerce"
                              value={form.division}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              required
                              aria-invalid={fieldError("division") ? "true" : undefined}
                              aria-describedby={describedBy("division")}
                            />
                            {fieldError("division") ? (
                              <p className="vp-field-error" id={`${FIELD_IDS.division}-error`}>
                                {fieldError("division")}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ) : null}

                    <div className={`vp-field${fieldError("interest") ? " has-error" : ""}`}>
                      <label htmlFor={FIELD_IDS.interest}>
                        Area of interest <span aria-hidden="true">*</span>
                      </label>
                      <div className="vp-select-wrap">
                        <select
                          id={FIELD_IDS.interest}
                          name="interest"
                          value={form.interest}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          className={form.interest ? "" : "is-placeholder"}
                          aria-invalid={fieldError("interest") ? "true" : undefined}
                          aria-describedby={describedBy("interest")}
                        >
                          <option value="" disabled>
                            Select an area of interest
                          </option>
                          {opportunities.map((role) => (
                            <option key={role.title} value={role.title}>
                              {role.title}
                            </option>
                          ))}
                        </select>
                        <span className="vp-select-icon material-symbol" aria-hidden="true">
                          expand_more
                        </span>
                      </div>
                      {fieldError("interest") ? (
                        <p className="vp-field-error" id={`${FIELD_IDS.interest}-error`}>
                          {fieldError("interest")}
                        </p>
                      ) : null}
                    </div>
                  </fieldset>

                  {/* ---------- Availability and motivation ---------- */}
                  <fieldset className="vp-fieldset">
                    <legend>Availability and motivation</legend>

                    <div className="vp-form-row vp-form-row--two">
                      <div className={`vp-field${fieldError("totalHours") ? " has-error" : ""}`}>
                        <label htmlFor={FIELD_IDS.totalHours}>
                          Total hours <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id={FIELD_IDS.totalHours}
                          name="totalHours"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          max="80"
                          step="1"
                          placeholder="e.g. 20"
                          value={form.totalHours}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          aria-invalid={fieldError("totalHours") ? "true" : undefined}
                          aria-describedby={describedBy("totalHours", "vp-total-hours-help")}
                        />
                        {fieldError("totalHours") ? (
                          <p className="vp-field-error" id={`${FIELD_IDS.totalHours}-error`}>
                            {fieldError("totalHours")}
                          </p>
                        ) : (
                          <p className="vp-field-help" id="vp-total-hours-help">
                            Total hours you can contribute
                          </p>
                        )}
                      </div>

                      <div className={`vp-field${fieldError("startDate") ? " has-error" : ""}`}>
                        <label htmlFor={FIELD_IDS.startDate}>
                          Start date <span aria-hidden="true">*</span>
                        </label>
                        <div className={`vp-date-wrap${form.startDate ? "" : " is-empty"}`}>
                          <input
                            id={FIELD_IDS.startDate}
                            name="startDate"
                            type="date"
                            lang="en-IN"
                            min={todayISO()}
                            value={form.startDate}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            required
                            aria-invalid={fieldError("startDate") ? "true" : undefined}
                            aria-describedby={describedBy("startDate", "vp-start-date-help")}
                          />
                          {!form.startDate ? (
                            <span className="vp-date-placeholder" aria-hidden="true">
                              Select a start date
                            </span>
                          ) : null}
                          <span className="vp-date-icon material-symbol" aria-hidden="true">
                            calendar_month
                          </span>
                        </div>
                        {fieldError("startDate") ? (
                          <p className="vp-field-error" id={`${FIELD_IDS.startDate}-error`}>
                            {fieldError("startDate")}
                          </p>
                        ) : (
                          <p className="vp-field-help" id="vp-start-date-help">
                            When you can begin volunteering
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className={`vp-field${fieldError("timeSlot") ? " has-error" : ""}`}
                      role="radiogroup"
                      aria-labelledby="vp-timeslot-label"
                      aria-invalid={fieldError("timeSlot") ? "true" : undefined}
                      aria-describedby={
                        fieldError("timeSlot") ? "vp-timeslot-error" : "vp-timeslot-help"
                      }
                    >
                      <p className="vp-label" id="vp-timeslot-label">
                        Preferred time slot <span aria-hidden="true">*</span>
                      </p>
                      <div className="vp-slot-grid">
                        {TIME_SLOTS.map((slot) => (
                          <label key={slot.key} className="vp-slot">
                            <input
                              id={slot.id}
                              type="radio"
                              name="timeSlot"
                              value={slot.value}
                              checked={form.timeSlot === slot.value}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              required
                            />
                            <span className="vp-slot-icon" aria-hidden="true">
                              <span className="material-symbol">{slot.icon}</span>
                            </span>
                            <span className="vp-slot-copy">
                              <strong>{slot.label}</strong>
                              <small>{slot.time}</small>
                            </span>
                            <span className="vp-slot-radio" aria-hidden="true" />
                          </label>
                        ))}
                      </div>
                      {fieldError("timeSlot") ? (
                        <p className="vp-field-error" id="vp-timeslot-error">
                          {fieldError("timeSlot")}
                        </p>
                      ) : (
                        <p className="vp-field-help" id="vp-timeslot-help">
                          Choose one slot. We will confirm the exact timing with you.
                        </p>
                      )}
                    </div>

                    <div className={`vp-field${fieldError("message") ? " has-error" : ""}`}>
                      <label htmlFor={FIELD_IDS.message}>
                        Why do you want to join us? <span aria-hidden="true">*</span>
                      </label>
                      <textarea
                        id={FIELD_IDS.message}
                        name="message"
                        rows={4}
                        maxLength={5000}
                        placeholder="Tell us what motivates you and how you would like to contribute..."
                        value={form.message}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        required
                        aria-invalid={fieldError("message") ? "true" : undefined}
                        aria-describedby={describedBy("message")}
                      />
                      {fieldError("message") ? (
                        <p className="vp-field-error" id={`${FIELD_IDS.message}-error`}>
                          {fieldError("message")}
                        </p>
                      ) : null}
                    </div>
                  </fieldset>

                  <div className="vp-form-submit">
                    <button type="submit" className="vp-btn vp-btn--primary" disabled={submitting}>
                      {submitting ? (
                        <>
                          <span className="vp-spinner" aria-hidden="true" />
                          Sending application
                        </>
                      ) : (
                        <>
                          Submit application
                          <span className="material-symbol" aria-hidden="true">
                            arrow_forward
                          </span>
                        </>
                      )}
                    </button>
                    <p className="vp-form-privacy">
                      <span className="material-symbol" aria-hidden="true">
                        lock
                      </span>
                      Your details are only used to contact you about volunteering.
                    </p>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
