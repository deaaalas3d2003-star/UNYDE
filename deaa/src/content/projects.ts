/**
 * Portfolio data. Add a project object to `projects` and it appears on the
 * Work page, gets its own page at /[lang]/work/[slug], joins the
 * sitemap, and is linked to its previous and next neighbours.
 *
 * Images go in /public/assets/projects/<slug>/ and are referenced by path.
 * Only real work belongs here. If a piece is a concept or a study, set
 * `conceptual: true` and it is labelled "Conceptual work" in the interface.
 */

export const categories = [
  "brand-identity",
  "logo-design",
  "visual-identity-systems",
  "packaging",
  "editorial",
  "posters",
  "advertising",
  "social-media",
  "digital-experiences",
  "ai-visual-concepts",
  "photography",
  "3d-motion",
] as const;

export type Category = (typeof categories)[number];

/** Text that has both languages. */
export interface Bilingual {
  en: string;
  ar: string;
}

export interface ProjectImage {
  src: string;
  width: number;
  height: number;
  alt: Bilingual;
  caption?: Bilingual;
}

export interface Project {
  slug: string;
  title: Bilingual;
  category: Category;
  /** Only when known. */
  year?: string;
  /** One or two sentences for the grid and the page intro. */
  summary: Bilingual;
  /** Longer description shown on the project page. */
  description?: Bilingual;
  /**
   * A 3D film: `src` is the full film (with its sound), played in the
   * reels and on the project page on larger screens; `small` the same film
   * at 540 × 960 for phones (about half the size); `thumb` a small first
   * frame. Vertical, 9:16.
   */
  video?: {
    src: string;
    small: string;
    thumb: string;
    width: number;
    height: number;
    /** When each gallery still happens in the film, in seconds (the scene buttons on its page). */
    scenes: number[];
  };
  /** The work's own light, as RGB: the page's light takes it as the work scrolls into view. */
  tint: [number, number, number];
  /** Shows real brands or products: labelled as personal work, not affiliated. */
  brands?: boolean;
  cover: ProjectImage;
  gallery: ProjectImage[];
  /** The idea and direction behind the visuals. */
  creativeDirection?: Bilingual;
  /** Tools actually used, e.g. ["Blender", "Photoshop"]. Brand names stay as written. */
  tools?: string[];
  /** Optional credits, e.g. photographer or collaborator. */
  credits?: { role: Bilingual; name: string }[];
  /** Other short facts. Only real values. */
  details: { label: Bilingual; value: Bilingual }[];
  /** Ordered steps of the creative process. */
  process: { title: Bilingual; body: Bilingual }[];
  conceptual?: boolean;
}


const still = (slug: string, n: number, en: string, ar: string): ProjectImage => ({
  src: `/assets/projects/${slug}/still-${n}.jpg`,
  width: 1080,
  height: 1920,
  alt: { en, ar },
});

const film = (slug: string, scenes: number[]) => ({
  scenes,
  src: `/assets/projects/${slug}/film.mp4`,
  small: `/assets/projects/${slug}/film-sm.mp4`,
  thumb: `/assets/projects/${slug}/poster-sm.jpg`,
  width: 720,
  height: 1280,
});

const poster = (slug: string, en: string, ar: string, height = 2000): ProjectImage => ({
  src: `/assets/projects/${slug}/poster.jpg`,
  width: 2000,
  height,
  alt: { en, ar },
});

const filmCover = (slug: string, en: string, ar: string): ProjectImage => ({
  src: `/assets/projects/${slug}/poster.jpg`,
  width: 1080,
  height: 1920,
  alt: { en, ar },
});

/**
 * DEAA's own 3D work. Titles are the ones on the pieces themselves; the
 * summaries only describe what is visible. No year is given where none
 * was supplied. Films with real cars or products are personal studies,
 * labelled as such and as not affiliated with the brands.
 */
export const projects: Project[] = [
  {
    slug: "supra",
    tint: [226, 228, 232],
    title: { en: "Toyota Supra — 3D", ar: "تويوتا سوبرا — 3D" },
    category: "3d-motion",
    summary: {
      en: "A 3D film of a widebody Toyota Supra in a white studio: the wheels, the wing and the details, shot by shot.",
      ar: "فيلم ثلاثي الأبعاد لسيارة تويوتا سوبرا بهيكل عريض في استوديو أبيض: العجلات والجناح والتفاصيل، لقطة بعد لقطة.",
    },
    video: film("supra", [18.5, 37.5, 43.5]),
    cover: filmCover("supra", "Close-up of the Supra's wheel in a white studio.", "لقطة قريبة لعجلة السوبرا في استوديو أبيض."),
    gallery: [
      still("supra", 1, "The front wheel and its tyre lettering.", "العجلة الأمامية وكتابة الإطار."),
      still("supra", 2, "The car from above, with its rear wing.", "السيارة من الأعلى مع الجناح الخلفي."),
      still("supra", 3, "The rear of the car under the wing.", "مؤخرة السيارة تحت الجناح."),
    ],
    details: [],
    process: [],
    conceptual: true,
    brands: true,
  },
  {
    slug: "mustang",
    tint: [200, 34, 44],
    title: { en: "Ford Mustang — 3D", ar: "فورد موستانج — 3D" },
    category: "3d-motion",
    summary: {
      en: "A 3D film of a classic Mustang in red and black, coming out of the dark: headlights, the running horse, the stripes.",
      ar: "فيلم ثلاثي الأبعاد لموستانج كلاسيكية بالأحمر والأسود تخرج من العتمة: الأضواء، والحصان الراكض، والخطوط.",
    },
    video: film("mustang", [4.5, 8.5, 21.5]),
    cover: filmCover("mustang", "A classic Mustang lit in the dark.", "موستانج كلاسيكية تضيء في العتمة."),
    gallery: [
      still("mustang", 1, "The front of the car with its lights on.", "مقدمة السيارة وأضواؤها مشتعلة."),
      still("mustang", 2, "The grille and the running horse.", "الشبك الأمامي والحصان الراكض."),
      still("mustang", 3, "The rear lights in the dark.", "الأضواء الخلفية في العتمة."),
    ],
    details: [],
    process: [],
    conceptual: true,
    brands: true,
  },
  {
    slug: "amg",
    tint: [96, 232, 64],
    title: { en: "Mercedes-AMG — 3D", ar: "مرسيدس AMG — 3D" },
    category: "3d-motion",
    summary: {
      en: "A night-time 3D film of a Mercedes-AMG in silver and green light: brakes, grille, badge and cabin.",
      ar: "فيلم ليلي ثلاثي الأبعاد لمرسيدس AMG بالفضي والضوء الأخضر: المكابح، والشبك، والشعار، والمقصورة.",
    },
    video: film("amg", [2.5, 10.5, 20.5]),
    cover: filmCover("amg", "The car on a dark road in green light.", "السيارة على طريق مظلم بضوء أخضر."),
    gallery: [
      still("amg", 1, "The wheel and the green brake caliper.", "العجلة ومكبح أخضر."),
      still("amg", 2, "The front of the car over green road lines.", "مقدمة السيارة فوق خطوط طريق خضراء."),
      still("amg", 3, "The AMG badge on the silver body.", "شعار AMG على الهيكل الفضي."),
    ],
    details: [],
    process: [],
    conceptual: true,
    brands: true,
  },
  {
    slug: "zoo",
    tint: [120, 176, 184],
    title: { en: "ZOO", ar: "ZOO" },
    category: "posters",
    year: "2023",
    summary: {
      en: "A 3D poster: a cracked stone head in chains under golden orbits, beside a jackal-headed statue. “Humans are the most dangerous animal on earth.”",
      ar: "ملصق ثلاثي الأبعاد: رأس حجري متشقق مكبّل بالسلاسل تحت مدارات ذهبية، بجانب تمثال برأس ابن آوى. «الإنسان أخطر حيوان على الأرض».",
    },
    cover: poster("zoo", "Poster ZOO: a stone head in chains, golden spheres and a jackal-headed statue.", "ملصق ZOO: رأس حجري مكبّل، وكرات ذهبية، وتمثال برأس ابن آوى."),
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "horns",
    tint: [220, 30, 28],
    title: { en: "魔鬼妓女", ar: "魔鬼妓女" },
    category: "posters",
    summary: {
      en: "A 3D portrait on red: curved horns, glowing red eyes, and the title set in large characters.",
      ar: "بورتريه ثلاثي الأبعاد على الأحمر: قرنان مقوّسان، وعينان حمراوان متوهجتان، والعنوان بحروف كبيرة.",
    },
    cover: poster("horns", "A 3D portrait of a woman with horns and glowing red eyes on a red background.", "بورتريه ثلاثي الأبعاد لامرأة بقرنين وعينين حمراوين على خلفية حمراء."),
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "masked",
    tint: [110, 150, 160],
    title: { en: "蒙面的", ar: "蒙面的" },
    category: "posters",
    summary: {
      en: "A 3D portrait: a masked figure under a woven hat covered in spikes.",
      ar: "بورتريه ثلاثي الأبعاد: شخص ملثّم تحت قبعة منسوجة مغطاة بالأشواك.",
    },
    cover: poster("masked", "A masked figure in a spiked hat and a leather coat.", "شخص ملثّم بقبعة مسننة ومعطف جلدي."),
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "overthinking",
    tint: [190, 190, 192],
    title: { en: "過度思考", ar: "過度思考" },
    category: "posters",
    summary: {
      en: "A 3D figure hiding its face behind many hands, wrapped in tangled cords, in black and grey.",
      ar: "شخص ثلاثي الأبعاد يخفي وجهه خلف أيادٍ كثيرة، تلتف حوله حبال متشابكة، بالأسود والرمادي.",
    },
    cover: poster("overthinking", "A dark figure covering its face with many hands.", "شخص داكن يغطي وجهه بأيادٍ كثيرة.", 1970),
    gallery: [],
    details: [],
    process: [],
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

export function getNeighbours(slug: string) {
  const i = projects.findIndex((p) => p.slug === slug);
  if (i === -1 || projects.length < 2) return { prev: undefined, next: undefined };
  return {
    prev: projects[(i - 1 + projects.length) % projects.length],
    next: projects[(i + 1) % projects.length],
  };
}

/** Categories that have at least one project, in canonical order. */
export function usedCategories(): Category[] {
  return categories.filter((c) => projects.some((p) => p.category === c));
}
