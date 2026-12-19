/*
 * UNYDE prototype — DEMO SOCIAL DATA ONLY.
 * Every person, post, message, community and schedule entry here is fictional
 * sample content written for the prototype. None of it is a real account, a real
 * university record or a real conversation. "Demo University B" stands in for any
 * other university; no partnership with any institution is implied.
 */
Object.assign(window.UNYDE_DATA, {
  otherUni: { en: "Demo University B", ar: "جامعة تجريبية (ب)" },

  people: {
    p1: { role: "prof", hue: 222, uni: "home", name: { en: "Dr. Layla Haddad", ar: "د. ليلى حدّاد" },
      title: { en: "Associate Professor, Hospitality", ar: "أستاذ مشارك، الضيافة" }, teaches: ["HM301", "HM302"],
      office: { en: "Office hours: Sun & Tue, 12:00–14:00 · Room B-310", ar: "الساعات المكتبية: الأحد والثلاثاء ١٢:٠٠–١٤:٠٠ · غرفة B-310" },
      bio: { en: "Teaches marketing and revenue management. Answers course questions in the course communities.", ar: "تدرّس التسويق وإدارة الإيرادات، وتجيب عن أسئلة المواد في مجتمعاتها." },
      messages: "courses", ach: [] },
    p2: { role: "prof", hue: 262, uni: "home", name: { en: "Dr. Omar Khalil", ar: "د. عمر خليل" },
      title: { en: "Assistant Professor, Quantitative Methods", ar: "أستاذ مساعد، الأساليب الكمية" }, teaches: ["F104", "BA204", "HM305"],
      office: { en: "Office hours: Mon & Wed, 10:00–11:30 · Room A-112", ar: "الساعات المكتبية: الاثنين والأربعاء ١٠:٠٠–١١:٣٠ · غرفة A-112" },
      bio: { en: "Statistics and finance. Prefers questions in the course community so everyone benefits.", ar: "الإحصاء والمالية. يفضّل الأسئلة في مجتمع المادة ليستفيد الجميع." },
      messages: "none", ach: [] },
    s1: { role: "student", hue: 330, uni: "home", spec: "hm", year: 3, name: { en: "Sara Nasser", ar: "سارة ناصر" },
      title: { en: "Hotel Management · interested in revenue analytics", ar: "إدارة فنادق · مهتمة بتحليلات الإيرادات" },
      bio: { en: "Third-year student. I share summaries before every exam.", ar: "طالبة سنة ثالثة، أشارك الملخصات قبل كل امتحان." },
      messages: "everyone",
      ach: [{ kind: "cert", year: 2026, title: { en: "Digital marketing fundamentals (online course)", ar: "أساسيات التسويق الرقمي (دورة عبر الإنترنت)" }, org: { en: "Self-reported", ar: "مُدخل من الطالبة" } }] },
    s2: { role: "student", hue: 160, uni: "home", spec: "ba", year: 2, name: { en: "Yazan Saleh", ar: "يزن صالح" },
      title: { en: "Business Administration · year 2", ar: "إدارة أعمال · سنة ثانية" }, bio: { en: "Learning to love statistics.", ar: "أحاول أن أحب الإحصاء." }, messages: "everyone", ach: [] },
    s3: { role: "student", hue: 28, uni: "home", spec: "hm", year: 4, name: { en: "Rama Odeh", ar: "رامة عودة" },
      title: { en: "Hotel Management · final year", ar: "إدارة فنادق · سنة أخيرة" }, bio: { en: "Field training done, graduation project next.", ar: "أنهيت التدريب الميداني، والآن مشروع التخرج." }, messages: "courses",
      ach: [{ kind: "intern", year: 2026, title: { en: "Field training, front office (8 weeks)", ar: "تدريب ميداني في المكاتب الأمامية (٨ أسابيع)" }, org: { en: "A hotel in Aqaba", ar: "فندق في العقبة" } }] },
    s4: { role: "student", hue: 200, uni: "home", spec: "hm", year: 3, name: { en: "Khaled Mansour", ar: "خالد منصور" },
      title: { en: "Hotel Management · events club", ar: "إدارة فنادق · نادي الفعاليات" }, bio: { en: "Organizing Hospitality Day this year.", ar: "أنظّم يوم الضيافة هذا العام." }, messages: "everyone", ach: [] },
    s5: { role: "student", hue: 290, uni: "b", spec: "hm", year: 3, name: { en: "Noor Ali", ar: "نور علي" },
      title: { en: "Hospitality student at another university", ar: "طالبة ضيافة في جامعة أخرى" }, bio: { en: "Building a cross-university case-study team.", ar: "أكوّن فريق دراسة حالة بين الجامعات." }, messages: "everyone", ach: [] },
    s6: { role: "student", hue: 110, uni: "home", spec: "ba", year: 3, name: { en: "Ahmad Zaid", ar: "أحمد زيد" },
      title: { en: "Business Administration · entrepreneurship", ar: "إدارة أعمال · ريادة أعمال" }, bio: { en: "Startups, coffee and spreadsheets.", ar: "شركات ناشئة وقهوة وجداول." }, messages: "everyone",
      ach: [{ kind: "award", year: 2026, title: { en: "First place, faculty business-plan competition", ar: "المركز الأول، مسابقة خطط الأعمال في الكلية" }, org: { en: "Faculty of Business (demo)", ar: "كلية الأعمال (تجريبي)" } }] }
  },

  communities: [
    { id: "uni", kind: "university", icon: "landmark", members: 1240, name: { en: "Hashemite University students", ar: "طلاب الجامعة الهاشمية" }, desc: { en: "Campus news, events and questions for everyone at your university.", ar: "أخبار الحرم الجامعي وفعالياته وأسئلة لكل طلاب جامعتك." } },
    { id: "fac", kind: "faculty", icon: "building-2", members: 386, name: { en: "Faculty of Business", ar: "كلية الأعمال" }, desc: { en: "Students and professors of the Faculty of Business.", ar: "طلاب وأساتذة كلية الأعمال." } },
    { id: "hm", kind: "major", icon: "concierge-bell", members: 142, name: { en: "Hotel Management", ar: "إدارة الفنادق" }, desc: { en: "Your major: plans, training, and advice from older students.", ar: "تخصصك: الخطط والتدريب ونصائح الطلاب الأقدم." } },
    { id: "ba", kind: "major", icon: "briefcase", members: 211, name: { en: "Business Administration", ar: "إدارة الأعمال" }, desc: { en: "Your major: plans, training, and advice from older students.", ar: "تخصصك: الخطط والتدريب ونصائح الطلاب الأقدم." } },
    { id: "careers", kind: "interest", icon: "rocket", members: 508, name: { en: "Training & careers", ar: "التدريب والوظائف" }, desc: { en: "Internships, CV reviews and interview practice.", ar: "فرص التدريب ومراجعة السيرة الذاتية والتحضير للمقابلات." } },
    { id: "study", kind: "interest", icon: "users-round", members: 274, name: { en: "Study partners", ar: "شركاء الدراسة" }, desc: { en: "Find people to revise with before exams.", ar: "اعثر على من يراجع معك قبل الامتحانات." } },
    { id: "housing", kind: "university", icon: "bus", members: 190, name: { en: "Housing & transport", ar: "السكن والمواصلات" }, desc: { en: "Shared rides, rooms and campus transport.", ar: "مشاركة المواصلات والسكن وحافلات الجامعة." } },
    { id: "hospx", kind: "cross", icon: "globe-2", members: 63, name: { en: "Hospitality across universities", ar: "الضيافة بين الجامعات" }, desc: { en: "Hospitality students from different universities. Open to all universities.", ar: "طلاب ضيافة من جامعات مختلفة. مفتوح لكل الجامعات." } }
  ],

  /* ago = hours. Posts are shown newest first, never ranked by reactions. */
  posts: [
    { id: "q1", type: "question", by: "s1", ago: 3, course: "HM302", comm: "hm302", helpful: 14,
      en: "How do I calculate RevPAR when the number of available rooms changes in the middle of the month (renovation)?",
      ar: "كيف أحسب RevPAR إذا تغيّر عدد الغرف المتاحة في منتصف الشهر بسبب الصيانة؟",
      comments: [
        { id: "q1c1", by: "s4", ago: 2, en: "I think you use room-nights available, not rooms. So sum the available rooms for each day.", ar: "أعتقد أنك تستخدم ليالي الغرف المتاحة وليس عدد الغرف، أي تجمع الغرف المتاحة لكل يوم." },
        { id: "q1c2", by: "p1", ago: 1, en: "Correct. RevPAR = room revenue ÷ room-nights available. Count each day's available rooms and add them up. Lecture 2, slide 14 has a worked example.", ar: "صحيح. RevPAR = إيراد الغرف ÷ ليالي الغرف المتاحة. احسب الغرف المتاحة لكل يوم واجمعها. المثال المحلول في المحاضرة ٢، الشريحة ١٤." }
      ], accepted: "q1c2" },
    { id: "q4", type: "question", by: "s3", ago: 6, course: "HM302", comm: "hm302", helpful: 6,
      en: "How do hotels decide how much to overbook? Is there a formula or is it experience?",
      ar: "كيف تقرر الفنادق نسبة الحجز الزائد (Overbooking)؟ هل توجد معادلة أم أنها خبرة؟", comments: [] },
    { id: "a1", type: "achievement", by: "s3", ago: 9, comm: "hm", helpful: 41, ach: { kind: "intern", title: { en: "Completed 8 weeks of field training in front office", ar: "أنهيت ٨ أسابيع تدريب ميداني في المكاتب الأمامية" }, org: { en: "A hotel in Aqaba", ar: "فندق في العقبة" } },
      en: "Grateful for everything I learned about check-in peaks and guest recovery. Happy to answer questions from anyone applying next term.",
      ar: "ممتنة لكل ما تعلمته عن ذروة تسجيل الوصول وإرضاء الضيوف. أجيب بكل سرور عن أسئلة من سيتقدم الفصل القادم.",
      comments: [{ id: "a1c1", by: "s1", ago: 8, en: "Congrats! How did you apply?", ar: "مبروك! كيف قدّمتِ؟" }] },
    { id: "ann1", type: "announcement", by: "p1", ago: 12, course: "HM301", comm: "hm301", helpful: 22,
      en: "Chapter 3 slides are now in the materials. Next week's quiz covers chapters 1–3. Bring your questions to office hours on Tuesday.",
      ar: "شرائح الفصل الثالث أصبحت في المواد. اختبار الأسبوع القادم يشمل الفصول ١–٣. أحضروا أسئلتكم إلى الساعات المكتبية يوم الثلاثاء.", comments: [] },
    { id: "ph1", type: "photo", by: "s4", ago: 20, comm: "uni", helpful: 35, art: "poster",
      en: "Our team's poster for Hospitality Day is finally printed. See you at the exhibition hall on Thursday!",
      ar: "طُبع أخيراً ملصق فريقنا ليوم الضيافة. نراكم في قاعة المعارض يوم الخميس!", comments: [] },
    { id: "q2", type: "question", by: "s2", ago: 26, course: "F104", comm: "f104", helpful: 9,
      en: "What is the practical difference between variance and standard deviation? When do I report which?",
      ar: "ما الفرق العملي بين التباين والانحراف المعياري؟ ومتى أستخدم كلاً منهما؟",
      comments: [
        { id: "q2c1", by: "s6", ago: 25, en: "SD is in the same units as your data, so it is easier to read.", ar: "الانحراف المعياري بنفس وحدة البيانات، لذلك أسهل في التفسير." },
        { id: "q2c2", by: "p2", ago: 24, en: "Both measure spread. Report the standard deviation for interpretation; variance is mostly used inside formulas such as ANOVA.", ar: "كلاهما يقيس التشتت. استخدم الانحراف المعياري عند التفسير، أما التباين فيُستخدم غالباً داخل المعادلات مثل ANOVA." }
      ], accepted: "q2c2" },
    { id: "x1", type: "post", by: "s5", ago: 40, comm: "hospx", helpful: 12,
      en: "Looking for hospitality students from other universities to form a joint case-study team for the spring competition. Comment if interested!",
      ar: "أبحث عن طلاب ضيافة من جامعات أخرى لتكوين فريق دراسة حالة مشترك لمسابقة الربيع. علّقوا إن كنتم مهتمين!", comments: [] },
    { id: "ph2", type: "photo", by: "s6", ago: 50, comm: "study", helpful: 18, art: "study",
      en: "Library study group before the statistics exam. Two seats left for tomorrow at 4 pm.",
      ar: "مجموعة دراسة في المكتبة قبل امتحان الإحصاء. بقي مقعدان لغدٍ الساعة ٤ عصراً.", comments: [] },
    { id: "q3", type: "question", by: "s4", ago: 60, course: "HM301", comm: "hm301", helpful: 7,
      en: "For hotels, should we use the 4Ps or the 7Ps of the service marketing mix in the assignment?",
      ar: "في الواجب، هل نستخدم عناصر المزيج التسويقي الأربعة أم السبعة الخاصة بالخدمات للفنادق؟",
      comments: [{ id: "q3c1", by: "s3", ago: 58, en: "Last year we used the 7Ps because hotels are services.", ar: "في العام الماضي استخدمنا السبعة لأن الفنادق خدمات." }] },
    { id: "a3", type: "achievement", by: "s6", ago: 72, comm: "fac", helpful: 53, ach: { kind: "award", title: { en: "First place, faculty business-plan competition", ar: "المركز الأول في مسابقة خطط الأعمال في الكلية" }, org: { en: "Faculty of Business (demo)", ar: "كلية الأعمال (تجريبي)" } },
      en: "Our idea: a booking tool for small guesthouses. Thank you to my team and our mentor.",
      ar: "فكرتنا: أداة حجز لبيوت الضيافة الصغيرة. شكراً لفريقي ولمرشدنا.", comments: [] }
  ],

  /* Pre-written demo conversations. Nothing is ever sent from the prototype. */
  convos: [
    { id: "g-hm302", kind: "group", course: "HM302", members: 38, msgs: [
      { by: "s4", ago: 5, en: "Does anyone have the chapter 2 summary?", ar: "هل عند أحد ملخص الفصل الثاني؟" },
      { by: "s1", ago: 4.5, en: "It's in the materials tab, under chapter 2.", ar: "موجود في تبويب المواد تحت الفصل الثاني." },
      { by: "s3", ago: 3, en: "Reminder: office hours moved to Tuesday this week.", ar: "تذكير: الساعات المكتبية نُقلت إلى الثلاثاء هذا الأسبوع." } ] },
    { id: "d-s1", kind: "dm", with: "s1", msgs: [
      { by: "s1", ago: 7, en: "Shall we revise revenue management together on Thursday?", ar: "نراجع إدارة الإيرادات معاً يوم الخميس؟" } ] },
    { id: "d-p1", kind: "dm", with: "p1", msgs: [
      { by: "me", ago: 30, en: "Dr. Layla, could you clarify how ADR differs from RevPAR?", ar: "دكتورة ليلى، هل يمكن توضيح الفرق بين ADR و RevPAR؟" },
      { by: "p1", ago: 28, en: "ADR is room revenue ÷ rooms sold. RevPAR divides by rooms available. Lecture 2, slide 14.", ar: "ADR هو إيراد الغرف ÷ الغرف المباعة، أما RevPAR فيقسم على الغرف المتاحة. المحاضرة ٢، الشريحة ١٤." } ] },
    { id: "g-study", kind: "group", name: { en: "Stats revision group", ar: "مجموعة مراجعة الإحصاء" }, members: 6, msgs: [
      { by: "s6", ago: 50, en: "Library, tomorrow 4 pm. Bring past papers.", ar: "المكتبة، غداً الساعة ٤. أحضروا الأسئلة السابقة." } ] },
    { id: "r-s5", kind: "request", with: "s5", msgs: [
      { by: "s5", ago: 39, en: "Hi! Saw you in Hospitality across universities. Interested in the case competition?", ar: "مرحباً! رأيتك في مجتمع الضيافة بين الجامعات. هل أنت مهتم بمسابقة دراسة الحالة؟" } ] }
  ],

  /* Demo weekly timetable. day: 0 = Sunday … 4 = Thursday. */
  schedule: [
    { code: "HM205", days: [0, 2], at: "09:00", end: "10:30", room: "B-104" },
    { code: "HM301", days: [0, 2], at: "11:00", end: "12:30", room: "B-204" },
    { code: "HM302", days: [1, 3], at: "10:00", end: "11:30", room: "B-210" },
    { code: "HM305", days: [1, 3], at: "12:30", end: "14:00", room: "A-018" },
    { code: "HM303", days: [4], at: "09:00", end: "12:00", room: "B-118" },
    { code: "BA203", days: [0, 2], at: "09:30", end: "11:00", room: "A-201" },
    { code: "BA301", days: [1, 3], at: "11:00", end: "12:30", room: "A-305" },
    { code: "BA302", days: [0, 2], at: "12:30", end: "14:00", room: "Lab 3" },
    { code: "BA303", days: [4], at: "10:00", end: "13:00", room: "A-110" }
  ],
  deadlines: [
    { code: "HM301", inDays: 2, en: "Marketing mix assignment", ar: "واجب المزيج التسويقي" },
    { code: "HM302", inDays: 5, en: "Quiz: chapters 1–3", ar: "اختبار قصير: الفصول ١–٣" },
    { code: "HM305", inDays: 9, en: "Case brief", ar: "ملخص قضية" },
    { code: "BA301", inDays: 3, en: "Process map exercise", ar: "تمرين خريطة العمليات" },
    { code: "BA302", inDays: 6, en: "Database mini-project", ar: "مشروع قاعدة بيانات مصغّر" }
  ],

  /* Baseline counts of AI-chat questions per chapter, as a professor would see them:
     aggregated and anonymous, shown only when at least 5 students asked. */
  topicCounts: { HM301: [4, 11, 17, 6], HM302: [9, 21, 13, 3] }
});

window.UNYDE_DATA.notifications.unshift(
  { id: "s1n", icon: "message-circle-reply", post: "q1", ago: 1, en: "Dr. Layla Haddad answered a question in Hotel Revenue Management", ar: "أجابت د. ليلى حدّاد عن سؤال في مادة إدارة الإيرادات الفندقية" },
  { id: "s2n", icon: "user-plus", conv: "r-s5", ago: 39, en: "Noor Ali sent you a message request", ar: "أرسلت لك نور علي طلب مراسلة" }
);
