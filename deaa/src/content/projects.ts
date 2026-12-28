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
  /** The owner's own words for the piece, as he posted it: shown under the
      print in place of its name (the name stays the page title). */
  quote?: string;
  /** One or two sentences for the grid and the page intro. */
  summary: Bilingual;
  /** One short line for the Work page; the summary is on the work's own page. */
  line?: Bilingual;
  /**
   * Light that plays on the picture where it opens the Work page (featured.tsx):
   * lamps that glow (centres and radius in the picture's own pixels) and a
   * sheen that runs across the shape in `mask` (white where it falls).
   */
  glints?: { mask: string; lights: { x: number; y: number; r: number }[] };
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
  /**
   * The figure alone, its background taken out (and the edges where the
   * picture cut it faded away): it stands in its own scene on the Work
   * page, lit in its colour (src/components/stages.tsx). The cover stays
   * the whole piece, on its page and in the zoom.
   */
  cutout?: ProjectImage & {
    /** Labels for what is visible, each pointing at a spot on the figure (fractions of its width and height). */
    marks?: { x: number; y: number; label: Bilingual }[];
  };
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
/** The work given the first screen of the Work page (its slug); null for none. */
export const featured: string | null = "rwb";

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
    quote: "Humans are the most dangerous animal on earth",
    category: "posters",
    year: "2023",
    summary: {
      en: "A 3D poster: a cracked stone head in chains under golden orbits, beside a jackal-headed statue. “Humans are the most dangerous animal on earth.”",
      ar: "ملصق ثلاثي الأبعاد: رأس حجري متشقق مكبّل بالسلاسل تحت مدارات ذهبية، بجانب تمثال برأس ابن آوى. «الإنسان أخطر حيوان على الأرض».",
    },
    line: { en: "A stone head in chains, and the statue that holds them.", ar: "رأس حجري مكبّل، والتمثال الذي يمسك سلاسله." },
    cover: poster("zoo", "Poster ZOO: a stone head in chains, golden spheres and a jackal-headed statue.", "ملصق ZOO: رأس حجري مكبّل، وكرات ذهبية، وتمثال برأس ابن آوى."),
    cutout: { src: "/assets/projects/zoo/cutout.webp", width: 1266, height: 900, alt: { en: "", ar: "" },
      marks: [{ x: 0.36, y: 0.52, label: { en: "A stone head", ar: "رأس حجري" } }, { x: 0.62, y: 0.78, label: { en: "Chains", ar: "سلاسل" } }, { x: 0.85, y: 0.13, label: { en: "A jackal-headed statue", ar: "تمثال برأس ابن آوى" } }],
    },
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "horns",
    tint: [220, 30, 28],
    title: { en: "魔鬼妓女", ar: "魔鬼妓女" },
    quote: "Beauty is the oldest trap",
    category: "posters",
    summary: {
      en: "A 3D portrait on red: curved horns, glowing red eyes, and the title set in large characters.",
      ar: "بورتريه ثلاثي الأبعاد على الأحمر: قرنان مقوّسان، وعينان حمراوان متوهجتان، والعنوان بحروف كبيرة.",
    },
    line: { en: "Horns and glowing red eyes, on red.", ar: "قرنان وعينان متوهجتان، على الأحمر." },
    cover: poster("horns", "A 3D portrait of a woman with horns and glowing red eyes on a red background.", "بورتريه ثلاثي الأبعاد لامرأة بقرنين وعينين حمراوين على خلفية حمراء."),
    cutout: { src: "/assets/projects/horns/cutout.webp", width: 1162, height: 1252, alt: { en: "", ar: "" },
      marks: [{ x: 0.22, y: 0.14, label: { en: "Horns", ar: "قرنان" } }, { x: 0.6, y: 0.48, label: { en: "Glowing red eyes", ar: "عينان حمراوان" } }],
    },
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "masked",
    tint: [110, 150, 160],
    title: { en: "蒙面的", ar: "蒙面的" },
    quote: "The face you\u2019ll never see",
    category: "posters",
    summary: {
      en: "A 3D portrait: a masked figure under a woven hat covered in spikes.",
      ar: "بورتريه ثلاثي الأبعاد: شخص ملثّم تحت قبعة منسوجة مغطاة بالأشواك.",
    },
    line: { en: "A masked face under a hat of spikes.", ar: "وجه ملثّم تحت قبعة من الأشواك." },
    cover: poster("masked", "A masked figure in a spiked hat and a leather coat.", "شخص ملثّم بقبعة مسننة ومعطف جلدي."),
    cutout: { src: "/assets/projects/masked/cutout.webp", width: 1303, height: 1233, alt: { en: "", ar: "" },
      marks: [{ x: 0.5, y: 0.08, label: { en: "A woven hat", ar: "قبعة محبوكة" } }, { x: 0.14, y: 0.26, label: { en: "Spikes", ar: "أشواك معدنية" } }, { x: 0.52, y: 0.46, label: { en: "A mask", ar: "لثام" } }, { x: 0.3, y: 0.84, label: { en: "A coat", ar: "معطف" } }],
    },
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "overthinking",
    tint: [190, 190, 192],
    title: { en: "過度思考", ar: "過度思考" },
    quote: "Too loud inside my head",
    category: "posters",
    summary: {
      en: "A 3D figure hiding its face behind many hands, wrapped in tangled cords, in black and grey.",
      ar: "شخص ثلاثي الأبعاد يخفي وجهه خلف أيادٍ كثيرة، تلتف حوله حبال متشابكة، بالأسود والرمادي.",
    },
    line: { en: "A face hidden behind many hands.", ar: "وجه مختبئ خلف أيادٍ كثيرة." },
    cover: poster("overthinking", "A dark figure covering its face with many hands.", "شخص داكن يغطي وجهه بأيادٍ كثيرة.", 1970),
    cutout: { src: "/assets/projects/overthinking/cutout.webp", width: 1229, height: 1204, alt: { en: "", ar: "" },
      marks: [{ x: 0.5, y: 0.32, label: { en: "Hands over the face", ar: "أيادٍ على الوجه" } }, { x: 0.28, y: 0.74, label: { en: "Woven cords", ar: "حبال متشابكة" } }],
    },
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "rwb",
    tint: [168, 92, 168],
    // Working title (the piece has none of its own): rename it here.
    title: { en: "Porsche RWB — 3D", ar: "بورشه RWB — 3D" },
    category: "3d-motion",
    brands: true,
    summary: {
      en: "A 3D still of a purple widebody Porsche with a RAUH-Welt banner, parked in a field of pale flowers under a dark sky.",
      ar: "لقطة ثلاثية الأبعاد لسيارة بورشه بنفسجية بهيكل عريض وشعار RAUH-Welt، في حقل من الزهور الباهتة تحت سماء داكنة.",
    },
    line: { en: "A purple widebody Porsche in a field of flowers.", ar: "بورشه بنفسجية بهيكل عريض في حقل زهور." },
    cover: {
      src: "/assets/projects/rwb/poster.jpg",
      width: 1125,
      height: 2000,
      alt: { en: "A purple widebody Porsche among pale flowers at night.", ar: "بورشه بنفسجية بهيكل عريض بين زهور باهتة في الليل." },
    },
    glints: {
      mask: "/assets/projects/rwb/car-mask.webp",
      lights: [{ x: 14, y: 1010, r: 70 }, { x: 275, y: 1021, r: 70 }],
    },
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "red-eyes",
    tint: [232, 44, 20],
    // Working title (the piece has none of its own): rename it here.
    title: { en: "Red Eyes", ar: "عينان حمراوان" },
    quote: "Don\u2019t try this at home",
    category: "posters",
    summary: {
      en: "A 3D portrait: a black head with glowing red eyes, its top lifted open by many black fingers, splashed with red.",
      ar: "بورتريه ثلاثي الأبعاد: رأس أسود بعينين حمراوين متوهجتين، يرفع أعلاه أصابع سوداء كثيرة، ورذاذ أحمر حوله.",
    },
    line: { en: "A black head, opened by black fingers.", ar: "رأس أسود تفتحه أصابع سوداء." },
    cover: {
      src: "/assets/projects/red-eyes/poster.jpg",
      width: 1979,
      height: 1979,
      alt: { en: "A black head with glowing red eyes, hands opening its top.", ar: "رأس أسود بعينين حمراوين متوهجتين، وأيادٍ تفتح أعلاه." },
    },
    cutout: { src: "/assets/projects/red-eyes/cutout.webp", width: 1118, height: 1349, alt: { en: "", ar: "" },
      marks: [{ x: 0.47, y: 0.12, label: { en: "Black fingers", ar: "أصابع سوداء" } }, { x: 0.8, y: 0.13, label: { en: "Red splash", ar: "رذاذ أحمر" } }, { x: 0.66, y: 0.47, label: { en: "Glowing eyes", ar: "عيون متوهجة" } }],
    },
    gallery: [],
    details: [],
    process: [],
  },
  {
    slug: "cage",
    tint: [200, 186, 186],
    // Working title (the piece has none of its own): rename it here.
    title: { en: "The Cage", ar: "القفص" },
    quote: "free your happiness",
    category: "posters",
    summary: {
      en: "A 3D figure of cracked marble and dark stone, hugging its knees, with a cage on its head and a small dancer inside it. Three views.",
      ar: "شخص ثلاثي الأبعاد من رخام متشقق وحجر داكن، يضم ركبتيه، وعلى رأسه قفص فيه راقصة صغيرة. ثلاث لقطات.",
    },
    line: { en: "Cracked marble, a dancer caged on its head.", ar: "رخام متشقق، وراقصة في قفص فوق رأسه." },
    cover: {
      src: "/assets/projects/cage/poster.jpg",
      width: 1440,
      height: 1440,
      alt: { en: "A marble figure hugging its knees, a cage with a dancer on its head.", ar: "شخص من رخام يضم ركبتيه، وعلى رأسه قفص فيه راقصة." },
    },
    cutout: { src: "/assets/projects/cage/cutout.webp", width: 1207, height: 1280, alt: { en: "", ar: "" },
      marks: [{ x: 0.47, y: 0.09, label: { en: "A dancer in a cage", ar: "راقصة في قفص" } }, { x: 0.62, y: 0.6, label: { en: "Cracked marble", ar: "رخام متشقق" } }],
    },
    gallery: [
      {
        src: "/assets/projects/cage/still-1.jpg",
        width: 1500,
        height: 1500,
        alt: { en: "Close-up: the marble face, white eyes, and the dancer in the cage.", ar: "عن قرب: الوجه الرخامي، والعينان البيضاوان، والراقصة في القفص." },
      },
      {
        src: "/assets/projects/cage/still-2.jpg",
        width: 1500,
        height: 1500,
        alt: { en: "The same figure seen from behind, from below.", ar: "الشخص نفسه من الخلف ومن الأسفل." },
      },
    ],
    details: [],
    process: [],
  },
  {
    slug: "two-heads",
    tint: [212, 170, 70],
    // Working title (the piece has none of its own): rename it here.
    title: { en: "Two Heads", ar: "رأسان" },
    quote: "Love Obstacles",
    category: "posters",
    summary: {
      en: "Two black heads face to face in 3D: one open, with a golden brain and small figures climbing on it; the other held by golden hands, one over its mouth.",
      ar: "رأسان أسودان وجهاً لوجه بالأبعاد الثلاثية: الأول مفتوح، فيه دماغ ذهبي تتسلقه أشخاص صغيرة؛ والثاني تمسكه أيادٍ ذهبية، إحداها على فمه.",
    },
    line: { en: "Two black heads, a golden brain, golden hands.", ar: "رأسان أسودان، دماغ ذهبي وأيادٍ ذهبية." },
    cover: {
      src: "/assets/projects/two-heads/poster.jpg",
      width: 1920,
      height: 1080,
      alt: { en: "Two black heads facing each other, golden hands over one's mouth.", ar: "رأسان أسودان متقابلان، وأيادٍ ذهبية على فم أحدهما." },
    },
    cutout: { src: "/assets/projects/two-heads/cutout.webp", width: 1344, height: 747, alt: { en: "", ar: "" },
      marks: [{ x: 0.22, y: 0.06, label: { en: "Golden brain", ar: "دماغ ذهبي" } }, { x: 0.7, y: 0.72, label: { en: "Golden hands", ar: "أيادٍ ذهبية" } }],
    },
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
