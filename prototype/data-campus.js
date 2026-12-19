/*
 * UNYDE prototype — DEMO CAMPUS DATA ONLY.
 * Study rooms, availability, marketplace listings, events and projects are
 * fictional sample content. No real club, seller, event or team is implied.
 * Dates are relative to today (inDays) so the demo always looks current.
 */
Object.assign(window.UNYDE_DATA, {
  rooms: [
    { id: "rm1", course: "HM302", host: "s1", at: "21:00", live: true, members: ["s1", "s4", "s3"], title: { en: "Revenue management: chapters 1–3", ar: "إدارة الإيرادات: الفصول ١–٣" } },
    { id: "rm2", course: "HM301", host: "s4", at: "18:30", live: false, members: ["s4", "s6"], title: { en: "Marketing mix assignment, quiet work", ar: "واجب المزيج التسويقي، عمل بهدوء" } },
    { id: "rm3", course: "F104", host: "s6", at: "16:00", live: true, members: ["s6", "s2", "s1", "s4", "s3"], title: { en: "Statistics past papers", ar: "أسئلة الإحصاء السابقة" } }
  ],

  /* Free times: day index 0–4 (Sun–Thu) + part m/a/e. */
  avail: {
    s1: { courses: ["HM302", "HM301", "HM305"], slots: ["0e", "2e", "3a", "4m"] },
    s3: { courses: ["HM302", "HM303"], slots: ["1a", "3a", "3e"] },
    s4: { courses: ["HM301", "HM302", "HM205"], slots: ["0a", "2e", "4m", "4a"] },
    s6: { courses: ["F104", "BA301", "BA302"], slots: ["0e", "1e", "2a"] },
    s2: { courses: ["F104", "BA203"], slots: ["0e", "3m"] }
  },

  listings: [
    { id: "l1", by: "s3", kind: "book", course: "HM302", price: 6, cond: "good", ago: 5, title: { en: "Revenue Management textbook (used, 2nd edition)", ar: "كتاب إدارة الإيرادات (مستعمل، الطبعة الثانية)" } },
    { id: "l2", by: "s1", kind: "notes", course: "HM301", price: 0, cond: "new", ago: 20, title: { en: "My handwritten notes, chapters 1–2", ar: "ملاحظاتي المكتوبة بخط اليد، الفصلان ١–٢" } },
    { id: "l3", by: "s6", kind: "tools", course: "F104", price: 8, cond: "good", ago: 30, title: { en: "Scientific calculator", ar: "آلة حاسبة علمية" } },
    { id: "l4", by: "s4", kind: "book", course: "HM201", price: 4, cond: "used", ago: 60, title: { en: "Introduction to Hospitality (used)", ar: "كتاب مقدمة في صناعة الضيافة (مستعمل)" } }
  ],

  events: [
    { id: "e1", inDays: 1, at: "11:00", end: "14:00", going: 84, kind: "fair", icon: "concierge-bell", title: { en: "Hospitality Day exhibition", ar: "معرض يوم الضيافة" }, org: { en: "Events club (demo)", ar: "نادي الفعاليات (تجريبي)" }, place: { en: "Exhibition hall", ar: "قاعة المعارض" } },
    { id: "e2", inDays: 3, at: "12:30", end: "13:30", going: 41, kind: "talk", icon: "mic", title: { en: "Talk: getting your first internship", ar: "محاضرة: كيف تحصل على أول تدريب" }, org: { en: "Training & careers community", ar: "مجتمع التدريب والوظائف" }, place: { en: "Faculty of Business, room A-101", ar: "كلية الأعمال، قاعة A-101" } },
    { id: "e3", inDays: 5, at: "16:00", end: "18:00", going: 27, kind: "workshop", icon: "file-spreadsheet", title: { en: "Excel for business workshop", ar: "ورشة Excel للأعمال" }, org: { en: "Business club (demo)", ar: "نادي الأعمال (تجريبي)" }, place: { en: "Lab 3", ar: "المختبر ٣" } },
    { id: "e4", inDays: 9, at: "10:00", end: "12:00", going: 63, kind: "sport", icon: "trophy", title: { en: "Faculty football match", ar: "مباراة كرة قدم بين الكليات" }, org: { en: "Sports office (demo)", ar: "مكتب الرياضة (تجريبي)" }, place: { en: "Main field", ar: "الملعب الرئيسي" } }
  ],

  projects: [
    { id: "pj1", course: "HM403", inDays: 40, members: ["me", "s3", "s4"], name: { en: "Graduation project: revenue plan for a boutique hotel", ar: "مشروع التخرج: خطة إيرادات لفندق بوتيك" },
      files: [{ en: "Project proposal.pdf", ar: "مقترح المشروع.pdf" }, { en: "Competitor rates.xlsx", ar: "أسعار المنافسين.xlsx" }],
      tasks: [
        { id: "k1", col: "done", who: "s3", inDays: -3, en: "Agree on the hotel case", ar: "الاتفاق على الفندق المدروس" },
        { id: "k2", col: "doing", who: "me", inDays: 4, en: "Collect competitor room rates", ar: "جمع أسعار غرف المنافسين" },
        { id: "k3", col: "doing", who: "s4", inDays: 6, en: "Draft the market analysis", ar: "مسودة تحليل السوق" },
        { id: "k4", col: "todo", who: "s3", inDays: 12, en: "Build the pricing model", ar: "بناء نموذج التسعير" },
        { id: "k5", col: "todo", who: "me", inDays: 20, en: "Prepare presentation slides", ar: "تجهيز شرائح العرض" }
      ] }
  ],

  /* The university dashboard's faculty activity is demo aggregate data. */
  facultyActivity: [
    { en: "Business", ar: "الأعمال", n: 386 }, { en: "Engineering", ar: "الهندسة", n: 512 }, { en: "Medicine", ar: "الطب", n: 298 }, { en: "Arts", ar: "الآداب", n: 241 }
  ]
});

window.UNYDE_DATA.posts.splice(3, 0, {
  id: "poll1", type: "poll", by: "p1", ago: 10, course: "HM301", comm: "hm301", helpful: 4,
  en: "Which topic should we review in Tuesday's office hours?", ar: "أي موضوع نراجع في الساعات المكتبية يوم الثلاثاء؟",
  options: [{ en: "Segmentation", ar: "تجزئة السوق" }, { en: "Service marketing mix", ar: "المزيج التسويقي للخدمات" }, { en: "Pricing", ar: "التسعير" }],
  votes: [12, 19, 7], comments: []
});
