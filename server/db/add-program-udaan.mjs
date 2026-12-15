/**
 * Adds the "Project Udaan" program with full detail-page content (hero, intro,
 * stats, gallery, CTA), appends it to the Programs list / Home projects and
 * adds it to the navigation menu + footer.
 *
 *   npm run db:add-program
 */
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

const PATH = "/programs/udaan";

async function mediaIdByKey(storageKey) {
  const [row] = await sql`
    select id from media where storage_key = ${storageKey} limit 1
  `;
  if (!row) throw new Error(`Media not found: ${storageKey}`);
  return row.id;
}

async function main() {
  const [existing] = await sql`select id from pages where path = ${PATH}`;
  if (existing) {
    console.log("Project Udaan already exists — nothing to do.");
    return;
  }

  const media = {
    hero: await mediaIdByKey("ashray/NariTarang/img3"),
    intro: await mediaIdByKey("ashray/education/Education78"),
    gallery: [
      await mediaIdByKey("ashray/NariTarang/img1"),
      await mediaIdByKey("ashray/NariTarang/img5"),
      await mediaIdByKey("ashray/NariTarang/img6"),
      await mediaIdByKey("ashray/education/Education4"),
      await mediaIdByKey("ashray/education/Education5"),
      await mediaIdByKey("ashray/NariTarang/img4"),
    ],
    card: await mediaIdByKey("ashray/NariTarang/img1"),
  };

  const [maxSort] = await sql`select coalesce(max(sort_order), 0) + 1 as next from pages`;

  const [page] = await sql`
    insert into pages (path, name, nav_label, seo_title, seo_description, is_published, sort_order)
    values (
      ${PATH}, ${"Project Udaan"}, ${"Project Udaan"},
      ${"Project Udaan — Ashray for Life Foundation"},
      ${"Project Udaan empowers youth and women with vocational skills, mentorship and livelihood opportunities."},
      true, ${maxSort.next}
    )
    returning id
  `;

  async function addSection(index, section) {
    const [row] = await sql`
      insert into sections (page_id, type, eyebrow, heading, subheading, body,
        image_id, sort_order, is_visible, settings)
      values (${page.id}, ${section.type}, ${section.eyebrow ?? null},
        ${section.heading ?? null}, ${section.subheading ?? null}, ${section.body ?? null},
        ${section.image_id ?? null}, ${index}, true,
        ${JSON.stringify(section.settings ?? {})}::jsonb)
      returning id
    `;
    for (const [i, item] of (section.items ?? []).entries()) {
      await sql`
        insert into section_items (section_id, data, image_id, sort_order, is_visible)
        values (${row.id}, ${JSON.stringify(item.data ?? {})}::jsonb,
          ${item.image_id ?? null}, ${i}, true)
      `;
    }
    return row.id;
  }

  await addSection(0, {
    type: "detailHero",
    eyebrow: "PROJECT UDAAN",
    heading: "Skills Today, Self-Reliance Tomorrow",
    subheading:
      "Empowering youth and women with vocational skills, mentorship and livelihood opportunities.",
    image_id: media.hero,
  });

  await addSection(1, {
    type: "detailIntro",
    eyebrow: "Welcome to",
    heading: "Project Udaan",
    body:
      "Project Udaan is our skill-development and livelihood initiative for young people and women from underserved communities. We combine practical vocational training with mentoring, financial literacy and placement support so that every participant can build an independent future.\n\nFrom tailoring and computer basics to spoken English, resume writing and interview preparation, our free courses are designed around the jobs and enterprises that actually exist in the community. Every batch is led by trained volunteers and local professionals.",
    image_id: media.intro,
  });

  await addSection(2, {
    type: "detailStats",
    items: [
      { data: { value: "1,200+", label: "Youth Trained" } },
      { data: { value: "150+", label: "Job Placements" } },
      { data: { value: "25", label: "Skill Centres" } },
      { data: { value: "100%", label: "Free Program" } },
    ],
  });

  await addSection(3, {
    type: "gallery",
    heading: "Moments of Learning",
    subheading: "Every picture tells a story of hope and transformation.",
    items: media.gallery.map((imageId) => ({
      data: { title: "Project Udaan" },
      image_id: imageId,
    })),
  });

  await addSection(4, {
    type: "cta",
    heading: "Support Our Mission",
    subheading:
      "Your support can help us train more young people and transform more lives through skills and opportunity.",
    settings: {
      primaryCta: { label: "Donate Now", to: "/donate" },
      secondaryCta: { label: "Become a Volunteer", to: "/volunteer" },
    },
  });

  // Append a card to the Programs page and the Home page project lists.
  async function addProjectCard(pagePath, imageId) {
    const [projSection] = await sql`
      select s.id from sections s
      join pages p on p.id = s.page_id
      where p.path = ${pagePath} and s.type = 'projects'
      order by s.sort_order limit 1
    `;
    if (!projSection) return;
    const [maxItem] = await sql`
      select coalesce(max(sort_order), 0) + 1 as next
      from section_items where section_id = ${projSection.id}
    `;
    await sql`
      insert into section_items (section_id, data, image_id, sort_order, is_visible)
      values (${projSection.id},
        ${JSON.stringify({
          title: "Project Udaan",
          description:
            "Skill development, mentorship and livelihood support for youth and women.",
          tag: "Youth & Livelihood",
          link: PATH,
        })}::jsonb,
        ${imageId}, ${maxItem.next}, true)
    `;
  }

  await addProjectCard("/programs", media.card);
  await addProjectCard("/", media.card);

  // Add to navigation and footer settings.
  const [navRow] = await sql`select value from app_settings where key = 'nav'`;
  if (navRow) {
    const nav = navRow.value;
    const projects = Array.isArray(nav) ? nav.find((item) => item.label === "Our Projects") : null;
    if (projects) {
      projects.children = projects.children || [];
      if (!projects.children.some((child) => child.path === PATH)) {
        projects.children.push({ label: "Project Udaan", path: PATH });
        await sql`
          update app_settings set value = ${JSON.stringify(nav)}::jsonb, updated_at = now()
          where key = 'nav'
        `;
      }
    }
  }

  const [footerRow] = await sql`select value from app_settings where key = 'footer'`;
  if (footerRow && footerRow.value?.columns) {
    const footer = footerRow.value;
    const column = footer.columns.find((entry) => entry.title === "Our Projects");
    if (column) {
      column.links = column.links || [];
      if (!column.links.some((link) => link.path === PATH)) {
        column.links.push({ label: "Project Udaan", path: PATH });
        await sql`
          update app_settings set value = ${JSON.stringify(footer)}::jsonb, updated_at = now()
          where key = 'footer'
        `;
      }
    }
  }

  await sql`
    insert into content_meta (key, value)
    values ('version', '{"value":1}'::jsonb)
    on conflict (key) do update
      set value = jsonb_build_object('value', coalesce((content_meta.value ->> 'value')::int, 0) + 1),
          updated_at = now()
  `;

  console.log("Added Project Udaan (/programs/udaan) with 5 sections and 10 gallery photos.");
}

main().catch((error) => {
  console.error("Failed:", error.message);
  process.exit(1);
});
