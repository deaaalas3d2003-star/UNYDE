/**
 * DEMO academic structure. Course codes use the DEMO- prefix and every row is
 * flagged isDemo=true. Prerequisites below are illustrative, not official.
 */
export type DemoCourse = {
  code: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  credits: number;
  category: "university" | "faculty" | "major";
  level: number;
  /** each inner array = one "any N of" group; default min 1 */
  prereqs?: { ids: string[]; min?: number }[];
  coreqs?: string[][];
};

export const demoCourses: DemoCourse[] = [
  // University requirements
  { code: "DEMO-U101", nameEn: "Arabic Language Skills", nameAr: "مهارات اللغة العربية", descEn: "Reading, writing and communication skills in Arabic.", descAr: "مهارات القراءة والكتابة والتواصل باللغة العربية.", credits: 3, category: "university", level: 1 },
  { code: "DEMO-U102", nameEn: "English Language Skills", nameAr: "مهارات اللغة الإنجليزية", descEn: "Academic English for university study.", descAr: "اللغة الإنجليزية الأكاديمية للدراسة الجامعية.", credits: 3, category: "university", level: 1 },
  { code: "DEMO-U103", nameEn: "Computer Skills", nameAr: "مهارات الحاسوب", descEn: "Practical computing and office productivity skills.", descAr: "مهارات الحاسوب العملية وبرمجيات المكتب.", credits: 3, category: "university", level: 1 },
  // Faculty requirements
  { code: "DEMO-F101", nameEn: "Principles of Management", nameAr: "مبادئ الإدارة", descEn: "Introduction to management functions, roles and skills.", descAr: "مقدمة في وظائف الإدارة وأدوار المدير ومهاراته.", credits: 3, category: "faculty", level: 1 },
  { code: "DEMO-F102", nameEn: "Principles of Accounting", nameAr: "مبادئ المحاسبة", descEn: "The accounting equation, double entry and basic statements.", descAr: "المعادلة المحاسبية والقيد المزدوج والقوائم الأساسية.", credits: 3, category: "faculty", level: 1 },
  { code: "DEMO-F103", nameEn: "Principles of Microeconomics", nameAr: "مبادئ الاقتصاد الجزئي", descEn: "Supply, demand and market behavior.", descAr: "العرض والطلب وسلوك الأسواق.", credits: 3, category: "faculty", level: 1 },
  { code: "DEMO-F104", nameEn: "Business Statistics", nameAr: "الإحصاء في الأعمال", descEn: "Descriptive and inferential statistics for business decisions.", descAr: "الإحصاء الوصفي والاستدلالي لاتخاذ قرارات الأعمال.", credits: 3, category: "faculty", level: 2, prereqs: [{ ids: ["DEMO-U103"] }] },
  // Business Administration major
  { code: "DEMO-BA201", nameEn: "Organizational Behavior", nameAr: "السلوك التنظيمي", descEn: "Individual and group behavior in organizations.", descAr: "سلوك الأفراد والجماعات داخل المنظمات.", credits: 3, category: "major", level: 2, prereqs: [{ ids: ["DEMO-F101"] }] },
  { code: "DEMO-BA202", nameEn: "Principles of Marketing", nameAr: "مبادئ التسويق", descEn: "The marketing mix, segmentation, targeting and positioning.", descAr: "المزيج التسويقي والتجزئة والاستهداف والتموضع.", credits: 3, category: "major", level: 2, prereqs: [{ ids: ["DEMO-F101"] }] },
  { code: "DEMO-BA203", nameEn: "Human Resource Management", nameAr: "إدارة الموارد البشرية", descEn: "Recruitment, training, appraisal and compensation.", descAr: "الاستقطاب والتدريب وتقييم الأداء والتعويضات.", credits: 3, category: "major", level: 2, prereqs: [{ ids: ["DEMO-F101"] }] },
  { code: "DEMO-BA204", nameEn: "Financial Management", nameAr: "الإدارة المالية", descEn: "Time value of money, budgeting and financing decisions.", descAr: "القيمة الزمنية للنقود والموازنات وقرارات التمويل.", credits: 3, category: "major", level: 2, prereqs: [{ ids: ["DEMO-F102"] }] },
  { code: "DEMO-BA301", nameEn: "Operations Management", nameAr: "إدارة العمليات", descEn: "Designing and improving production and service processes.", descAr: "تصميم وتحسين عمليات الإنتاج والخدمات.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-F101"] }, { ids: ["DEMO-F104"] }] },
  { code: "DEMO-BA302", nameEn: "Management Information Systems", nameAr: "نظم المعلومات الإدارية", descEn: "Information systems that support management decisions.", descAr: "نظم المعلومات الداعمة للقرارات الإدارية.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-F101"] }, { ids: ["DEMO-U103"] }] },
  { code: "DEMO-BA303", nameEn: "Business Law and Ethics", nameAr: "قانون وأخلاقيات الأعمال", descEn: "Legal environment and ethical decision-making in business.", descAr: "البيئة القانونية واتخاذ القرار الأخلاقي في الأعمال.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-F101"] }] },
  { code: "DEMO-BA304", nameEn: "Entrepreneurship and Small Business", nameAr: "الريادة وإدارة المشاريع الصغيرة", descEn: "Starting and managing a new venture.", descAr: "تأسيس المشاريع الناشئة وإدارتها.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-BA202", "DEMO-BA204"], min: 1 }] },
  { code: "DEMO-BA401", nameEn: "Strategic Management", nameAr: "الإدارة الاستراتيجية", descEn: "Formulating and implementing organizational strategy.", descAr: "صياغة استراتيجية المنظمة وتنفيذها.", credits: 3, category: "major", level: 4, prereqs: [{ ids: ["DEMO-BA201"] }, { ids: ["DEMO-BA204"] }] },
  { code: "DEMO-BA402", nameEn: "International Business", nameAr: "الأعمال الدولية", descEn: "Managing business across national borders.", descAr: "إدارة الأعمال عبر الحدود الدولية.", credits: 3, category: "major", level: 4, prereqs: [{ ids: ["DEMO-BA202"] }] },
  // Hotel Management major
  { code: "DEMO-HM201", nameEn: "Introduction to Hospitality Industry", nameAr: "مقدمة في صناعة الضيافة", descEn: "Sectors, departments and key metrics of hospitality.", descAr: "قطاعات صناعة الضيافة وأقسامها ومؤشراتها الرئيسية.", credits: 3, category: "major", level: 2, prereqs: [{ ids: ["DEMO-F101"] }] },
  { code: "DEMO-HM202", nameEn: "Front Office Operations", nameAr: "عمليات المكاتب الأمامية", descEn: "Reservations, registration and the guest cycle.", descAr: "الحجوزات والتسجيل ودورة النزيل.", credits: 3, category: "major", level: 2, prereqs: [{ ids: ["DEMO-HM201"] }] },
  { code: "DEMO-HM203", nameEn: "Housekeeping Management", nameAr: "إدارة التدبير الفندقي", descEn: "Planning and controlling housekeeping operations.", descAr: "تخطيط عمليات التدبير الفندقي والرقابة عليها.", credits: 3, category: "major", level: 2, prereqs: [{ ids: ["DEMO-HM201"] }] },
  { code: "DEMO-HM204", nameEn: "Food and Beverage Management", nameAr: "إدارة الأغذية والمشروبات", descEn: "Menu planning, cost control and service operations.", descAr: "تخطيط القوائم وضبط التكاليف وعمليات الخدمة.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-HM201"] }] },
  { code: "DEMO-HM301", nameEn: "Hospitality Marketing", nameAr: "تسويق الضيافة", descEn: "Marketing services in hotels and restaurants.", descAr: "تسويق الخدمات في الفنادق والمطاعم.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-HM201"] }, { ids: ["DEMO-F103"] }] },
  { code: "DEMO-HM302", nameEn: "Hotel Revenue Management", nameAr: "إدارة الإيرادات الفندقية", descEn: "Pricing, forecasting and RevPAR optimization.", descAr: "التسعير والتنبؤ وتحسين العائد لكل غرفة متاحة.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-HM202"] }, { ids: ["DEMO-F104"] }] },
  { code: "DEMO-HM303", nameEn: "Human Resources in Hospitality", nameAr: "الموارد البشرية في الضيافة", descEn: "Staffing and training in service organizations.", descAr: "التوظيف والتدريب في منظمات الخدمة.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-HM201"] }] },
  { code: "DEMO-HM304", nameEn: "Event and Conference Management", nameAr: "إدارة الفعاليات والمؤتمرات", descEn: "Planning and running events and conferences.", descAr: "تخطيط الفعاليات والمؤتمرات وتنفيذها.", credits: 3, category: "major", level: 3, prereqs: [{ ids: ["DEMO-HM202", "DEMO-HM204"], min: 1 }] },
  { code: "DEMO-HM401", nameEn: "Strategic Management in Hospitality", nameAr: "الإدارة الاستراتيجية للضيافة", descEn: "Strategy for hotels and hospitality groups.", descAr: "الاستراتيجية في الفنادق ومجموعات الضيافة.", credits: 3, category: "major", level: 4, prereqs: [{ ids: ["DEMO-HM301"] }, { ids: ["DEMO-HM302"] }] },
  { code: "DEMO-HM402", nameEn: "Hotel Field Training", nameAr: "التدريب الميداني الفندقي", descEn: "Supervised practical training in a hotel.", descAr: "تدريب عملي تحت الإشراف في أحد الفنادق.", credits: 3, category: "major", level: 4, prereqs: [{ ids: ["DEMO-HM202"] }, { ids: ["DEMO-HM203"] }, { ids: ["DEMO-HM204"] }], coreqs: [["DEMO-HM401"]] },
];

const common = ["DEMO-U101", "DEMO-U102", "DEMO-U103", "DEMO-F101", "DEMO-F102", "DEMO-F103", "DEMO-F104"];
const ba = ["DEMO-BA201", "DEMO-BA202", "DEMO-BA203", "DEMO-BA204", "DEMO-BA301", "DEMO-BA302", "DEMO-BA303", "DEMO-BA304", "DEMO-BA401", "DEMO-BA402"];
const hm = ["DEMO-HM201", "DEMO-HM202", "DEMO-HM203", "DEMO-HM204", "DEMO-HM301", "DEMO-HM302", "DEMO-HM303", "DEMO-HM304", "DEMO-HM401", "DEMO-HM402"];

export const demoPlans = [
  {
    slug: "business-administration",
    nameEn: "Business Administration",
    nameAr: "إدارة الأعمال",
    courses: [...common, ...ba],
    electives: ["DEMO-BA402"],
  },
  {
    slug: "hotel-management",
    nameEn: "Hotel Management",
    nameAr: "إدارة الفنادق",
    courses: [...common, ...hm],
    electives: ["DEMO-HM304"],
  },
];

/** year/semester suggestion derived from level for the demo plan */
export function demoSchedule(level: number, index: number) {
  return { year: level, semester: (index % 2) + 1 };
}
