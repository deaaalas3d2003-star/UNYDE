/* UNYDE prototype v3 — text for tools, campus life, appearance, trust and moderation. */
(() => {
  const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) ? merge(a[k] || {}, b[k]) : b[k]; return a; };
  const I = window.UNYDE_I18N;
  merge(I.en, {
    nav: { more: "More", path: "Graduation path", cards: "Review cards", rooms: "Study rooms", partners: "Study partners", market: "Marketplace", events: "Events", projects: "Projects", uni: "University dashboard", cv: "My CV", focus: "Focus mode" },
    navg: { main: "Main", study: "Study", campus: "Campus life", me: "You" },
    more: { title: "Everything in UNYDE", sub: "Tools for studying, working together and campus life.", tools: "Your tools" },
    home: { streak: "{n}-day streak", streak0: "Start a streak today", streakB: "Review, practice or ask the tutor once a day. Only you see this.", due: "{n} cards due", tools: "Your tools" },
    path: {
      title: "Graduation path", sub: "A suggested next semester and an estimate of when you graduate.",
      max: "Credit hours per semester", skip: "What if I postpone…", skipNone: "Nothing",
      next: "Suggested next semester", cr: "{n} credit hours", why: "Unlocks {n}", clash: "Left out: timetable clash with {c}",
      grad: "Estimated graduation", sems: "{n} semesters left", delay: "Postponing {c} delays graduation by {n} semester(s).", noDelay: "Postponing {c} does not delay graduation.",
      timeline: "Semester by semester", sem: "Semester {n}", adopt: "Save as my next semester", adopted: "Saved as your next semester plan",
      saved: "Your next semester", note: "An estimate from the sample plan. Real course offerings and timetables can differ.", done: "All courses completed. Congratulations!"
    },
    exam: {
      tab: "Exam night", title: "Exam night", in: "Exam in {d} days and {h} hours", soon: "Exam soon", date: "Demo exam date",
      chapters: "Chapters to cover", progress: "{n} of {t} covered", sums: "Chapter summaries", practice: "Practice 10 questions", cards: "Review cards for this course",
      top: "Most asked in the course community", none: "No questions yet.", tips: "Sleep matters more than one more hour. Review summaries, then practice."
    },
    cards: {
      title: "Review cards", sub: "Short daily reviews. Cards you struggle with come back sooner.",
      due: "Due", fresh: "New", learned: "Learned", all: "All courses",
      show: "Show answer", again: "Again", hard: "Hard", good: "Good", easy: "Easy",
      doneT: "Today's review is done", doneB: "Come back tomorrow. Wrong answers in practice become cards automatically.",
      from: "Made from the sample questions of {c}", flip: "Tap the card to flip it", left: "{n} left today"
    },
    ai: { slide: "Lecture {l}, slide {s}", repeat: "You asked about “{ch}” {n} times. Try 5 practice questions on it?", repeatGo: "Practice this chapter", notFound: "This is a simulated answer.\n\nThe course files don't seem to cover “{q}”. In UNYDE the tutor says so instead of guessing, and suggests asking classmates or your professor.", askComm: "Ask in the course community", aiTrust: "AI · check the sources" },
    cv: { title: "My CV", sub: "Made from your profile. Choose “Save as PDF” in the print window.", print: "Download PDF", edu: "Education", ach: "Achievements", courses: "Completed courses", self: "Achievements are self-reported unless marked verified by the university.", none: "No achievements yet." },
    rooms: {
      title: "Study rooms", sub: "Join a room, study together on one focus timer.", live: "Live", at: "Starts {t}", members: "{n} studying",
      create: "Open a room", topic: "Topic", time: "Start time", open: "Open room", join: "Join", leave: "Leave room",
      focus: "Focus", brk: "Break", start: "Start", pause: "Pause", reset: "Reset", doneFocus: "Focus session done. Take a 5-minute break.", doneBreak: "Break over. Ready for another round?",
      voice: "Voice", voiceNote: "Voice needs the server and isn't available in the demo.", chat: "Room chat", ph: "Say something to the room…", empty: "No rooms yet."
    },
    partners: {
      title: "Study partners", sub: "Find classmates in the same course who are free at the same time.",
      off: "Partner matching is off", offB: "Turn it on to be matched. Others only see the times you share, never your whole timetable.", on: "Turn on matching", stop: "Turn off",
      course: "Course", slots: "When are you free?", days: ["Sun", "Mon", "Tue", "Wed", "Thu"], parts: { m: "Morning", a: "Afternoon", e: "Evening" },
      matches: "Matches", none: "No matches yet. Add more free times.", shared: "Free together: {s}", msg: "Message"
    },
    market: {
      title: "Marketplace", sub: "Used books, your own notes and study tools from students at your university.",
      all: "All", book: "Books", notes: "Notes", tools: "Tools", free: "Free",
      sell: "Sell something", item: "Title", kind: "Type", price: "Price (JOD)", cond: "Condition", conds: { new: "Like new", good: "Good", used: "Used" },
      own: "These are my own notes, not my professor's materials.", ownErr: "Confirm the notes are your own.", titleErr: "Add a title.",
      contact: "Message seller", sold: "Mark as sold", soldL: "Sold", remove: "Remove", posted: "Listing added on this device (demo).",
      safety: "Meet on campus. Payment happens outside UNYDE; the app never takes card details.", priceFree: "Free", jod: "{n} JOD"
    },
    events: {
      title: "Events", sub: "Clubs, talks and campus activities.", upcoming: "Upcoming", going: "I'm going", goingN: "{n} going",
      remind: "Remind me", reminded: "Reminder set", ics: "Add to calendar", none: "No events here.", remindNote: "Reminder for “{e}”"
    },
    projects: {
      title: "Projects", sub: "A shared space for your project team.", new: "New project", name: "Project name",
      todo: "To do", doing: "In progress", done: "Done", task: "New task", taskPh: "What needs doing?", who: "Assigned to", due: "Due",
      add: "Add", files: "Files", members: "Team", deadline: "Final deadline", moveL: "Move back", moveR: "Move forward", del: "Delete task",
      created: "Project created on this device (demo)."
    },
    onb: {
      skip: "Skip", next: "Next", back: "Back", finish: "Start using UNYDE", step: "Step {n} of 3",
      t1: "What do you study?", b1: "We use this to build your degree map and course tutors.",
      t2: "Which courses have you completed?", b2: "Tick what you have passed. You can change this later on your plan.",
      t3: "Join your communities", b3: "Start with your university. You can join others later.",
      privacy: "Your progress stays private unless you choose to show it."
    },
    cmd: { ph: "Search or jump to… (try “HM302” or “ask RevPAR”)", hint: "Ctrl K", go: "Go to", ask: "Ask the {c} tutor: “{q}”", actions: "Actions", none: "No matches.", open: "Quick search" },
    look: { title: "Appearance", accent: "Accent color", accents: { blue: "Blue", violet: "Violet", teal: "Teal", rose: "Rose" }, size: "Text size", sizes: { normal: "Normal", large: "Large" }, time: "Dark at night (7 pm–6 am)", uniTheme: "University themes are possible only with the university's official approval." },
    gest: { title: "Phone gestures", b: "Swipe a post sideways to save it · swipe from the screen edge to go back · press and hold a course for quick actions.", saved: "Saved by swipe" },
    quick: { title: "Quick actions" },
    pwa: { title: "Install the app", b: "Add UNYDE to your home screen to open it like an app.", btn: "Install", manual: "In your browser menu choose “Add to Home Screen” or “Install app”. This works when the link is opened directly in the browser.", offline: "You're offline. Pages you already opened still work.", notif: "Allow notifications", notifOk: "Notifications allowed", notifNo: "Notifications aren't available here" },
    faq: { title: "Frequently asked", add: "Add to FAQ", added: "Added to the course FAQ", rm: "Remove from FAQ" },
    poll: { new: "New poll", q: "Question", opt: "Option {n}", vote: "Vote", votes: "{n} votes", anon: "Anonymous poll", create: "Create poll", err: "Add a question and at least two options.", done: "Poll posted (demo)." },
    post: { type: { poll: "Poll" } },
    uni: { title: "University dashboard", sub: "Aggregated and anonymous. No individual student data, and no group smaller than 5.", students: "Students (demo)", comms: "Active communities", qs: "Questions this week", answered: "Answered", reports: "Reports to review", hardest: "Where students ask the most", byFac: "Activity by faculty", enter: "University" },
    trust: { title: "Trust labels", official: "Official", prof: "Professor", student: "Student", ai: "AI", unverified: "Not verified", demo: "Sample data", self: "Self-reported", b: "Every piece of information in UNYDE shows where it comes from." },
    focus: { on: "Focus mode is on", onB: "Social feeds and notifications are hidden. Your courses, tutor and reviews stay.", off: "Turn off", toggle: "Focus mode", blocked: "This page is hidden while focus mode is on." },
    mod: { phoneT: "This includes a phone number or email", phoneB: "Sharing contact details publicly can put you at risk. Edit it, or post anyway.", leakT: "This looks like an exam leak", leakB: "Sharing exam questions or answer keys breaks academic integrity rules, so UNYDE doesn't allow it.", edit: "Edit", anyway: "Post anyway", ok: "OK" },
    set: { roles: { uni: "University" } }
  });

  merge(I.ar, {
    nav: { more: "المزيد", path: "مسار التخرج", cards: "بطاقات المراجعة", rooms: "غرف الدراسة", partners: "شركاء الدراسة", market: "السوق", events: "الفعاليات", projects: "المشاريع", uni: "لوحة الجامعة", cv: "سيرتي الذاتية", focus: "وضع التركيز" },
    navg: { main: "الأساس", study: "الدراسة", campus: "الحياة الجامعية", me: "أنا" },
    more: { title: "كل ما في UNYDE", sub: "أدوات للدراسة والعمل المشترك والحياة الجامعية.", tools: "أدواتك" },
    home: { streak: "أيام متتالية: {n}", streak0: "ابدأ سلسلتك اليوم", streakB: "راجع أو تدرّب أو اسأل المساعد مرة يومياً. أنت فقط من يرى هذا.", due: "{n} بطاقة للمراجعة", tools: "أدواتك" },
    path: {
      title: "مسار التخرج", sub: "اقتراح للفصل القادم وتقدير لموعد تخرجك.",
      max: "الساعات في الفصل", skip: "ماذا لو أجّلت…", skipNone: "لا شيء",
      next: "الفصل القادم المقترح", cr: "{n} ساعة معتمدة", why: "تفتح {n}", clash: "استُبعدت: تعارض في الجدول مع {c}",
      grad: "التخرج المتوقع", sems: "الفصول المتبقية: {n}", delay: "تأجيل {c} يؤخر تخرجك. عدد فصول التأخير: {n}.", noDelay: "تأجيل {c} لا يؤخر تخرجك.",
      timeline: "فصلاً بعد فصل", sem: "الفصل {n}", adopt: "احفظها كخطة الفصل القادم", adopted: "حُفظت كخطة الفصل القادم",
      saved: "خطتك للفصل القادم", note: "تقدير مبني على الخطة التجريبية. مواعيد طرح المواد الحقيقية وجداولها قد تختلف.", done: "أكملت كل المواد. مبروك!"
    },
    exam: {
      tab: "ليلة الامتحان", title: "ليلة الامتحان", in: "الوقت المتبقي للامتحان: {d} يوم و{h} ساعة", soon: "الامتحان قريب", date: "موعد امتحان تجريبي",
      chapters: "الفصول المطلوبة", progress: "أنهيت {n} من {t}", sums: "ملخصات الفصول", practice: "تدرّب على ١٠ أسئلة", cards: "بطاقات مراجعة هذه المادة",
      top: "الأكثر سؤالاً في مجتمع المادة", none: "لا أسئلة بعد.", tips: "النوم أهم من ساعة دراسة إضافية. راجع الملخصات ثم تدرّب."
    },
    cards: {
      title: "بطاقات المراجعة", sub: "مراجعة يومية قصيرة. البطاقات الصعبة عليك تعود أسرع.",
      due: "للمراجعة", fresh: "جديدة", learned: "متقنة", all: "كل المواد",
      show: "أظهر الإجابة", again: "مرة أخرى", hard: "صعبة", good: "جيدة", easy: "سهلة",
      doneT: "انتهت مراجعة اليوم", doneB: "عد غداً. الإجابات الخاطئة في التدريب تتحول إلى بطاقات تلقائياً.",
      from: "مأخوذة من الأسئلة التجريبية لمادة {c}", flip: "اضغط على البطاقة لقلبها", left: "بقي {n} اليوم"
    },
    ai: { slide: "المحاضرة {l}، الشريحة {s}", repeat: "سألت عن «{ch}» {n} مرات. هل تجرب ٥ أسئلة تدريبية عنه؟", repeatGo: "تدرّب على هذا الفصل", notFound: "هذه إجابة محاكاة.\n\nيبدو أن ملفات المادة لا تغطي «{q}». في UNYDE يقول المساعد ذلك بوضوح بدل أن يخمّن، ويقترح سؤال زملائك أو أستاذك.", askComm: "اسأل في مجتمع المادة", aiTrust: "ذكاء اصطناعي · تحقق من المصادر" },
    cv: { title: "سيرتي الذاتية", sub: "مأخوذة من ملفك. اختر «حفظ كملف PDF» في نافذة الطباعة.", print: "تنزيل PDF", edu: "التعليم", ach: "الإنجازات", courses: "المواد المكتملة", self: "الإنجازات يُدخلها الطالب بنفسه ما لم تحمل وسم التوثيق من الجامعة.", none: "لا توجد إنجازات بعد." },
    rooms: {
      title: "غرف الدراسة", sub: "انضم إلى غرفة وادرس مع زملائك على مؤقت تركيز واحد.", live: "مباشر", at: "تبدأ {t}", members: "يدرسون الآن: {n}",
      create: "افتح غرفة", topic: "الموضوع", time: "وقت البدء", open: "فتح الغرفة", join: "انضمام", leave: "مغادرة الغرفة",
      focus: "تركيز", brk: "استراحة", start: "ابدأ", pause: "إيقاف مؤقت", reset: "إعادة", doneFocus: "انتهت جلسة التركيز. خذ استراحة ٥ دقائق.", doneBreak: "انتهت الاستراحة. جاهز لجولة أخرى؟",
      voice: "الصوت", voiceNote: "الصوت يحتاج الخادم وغير متاح في النسخة التجريبية.", chat: "دردشة الغرفة", ph: "اكتب شيئاً للغرفة…", empty: "لا توجد غرف بعد."
    },
    partners: {
      title: "شركاء الدراسة", sub: "اعثر على زملاء في نفس المادة متفرغين في نفس الوقت.",
      off: "المطابقة متوقفة", offB: "فعّلها لتظهر للآخرين. يرون فقط الأوقات المشتركة بينكم، وليس جدولك كاملاً.", on: "تفعيل المطابقة", stop: "إيقاف",
      course: "المادة", slots: "متى تكون متفرغاً؟", days: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"], parts: { m: "صباحاً", a: "ظهراً", e: "مساءً" },
      matches: "المطابقات", none: "لا مطابقات بعد. أضف أوقات فراغ أكثر.", shared: "متفرغان معاً: {s}", msg: "مراسلة"
    },
    market: {
      title: "السوق", sub: "كتب مستعملة وملاحظاتك الخاصة وأدوات دراسة من طلاب جامعتك.",
      all: "الكل", book: "كتب", notes: "ملاحظات", tools: "أدوات", free: "مجاناً",
      sell: "اعرض شيئاً للبيع", item: "العنوان", kind: "النوع", price: "السعر (دينار)", cond: "الحالة", conds: { new: "شبه جديد", good: "جيد", used: "مستعمل" },
      own: "هذه ملاحظاتي الخاصة وليست مواد الأستاذ.", ownErr: "أكّد أن الملاحظات خاصة بك.", titleErr: "أضف عنواناً.",
      contact: "راسل البائع", sold: "تحديد كمُباع", soldL: "مُباع", remove: "حذف", posted: "أضيف الإعلان على جهازك فقط (تجريبي).",
      safety: "التقوا داخل الحرم الجامعي. الدفع يتم خارج UNYDE، والتطبيق لا يطلب بيانات بطاقات أبداً.", priceFree: "مجاناً", jod: "{n} دينار"
    },
    events: {
      title: "الفعاليات", sub: "النوادي والمحاضرات العامة وأنشطة الحرم الجامعي.", upcoming: "القادمة", going: "سأحضر", goingN: "سيحضر: {n}",
      remind: "ذكّرني", reminded: "تم ضبط التذكير", ics: "أضف إلى التقويم", none: "لا فعاليات هنا.", remindNote: "تذكير بـ «{e}»"
    },
    projects: {
      title: "المشاريع", sub: "مساحة مشتركة لفريق مشروعك.", new: "مشروع جديد", name: "اسم المشروع",
      todo: "للتنفيذ", doing: "قيد العمل", done: "منجزة", task: "مهمة جديدة", taskPh: "ما المطلوب؟", who: "المسؤول", due: "الموعد",
      add: "إضافة", files: "الملفات", members: "الفريق", deadline: "موعد التسليم النهائي", moveL: "إرجاع", moveR: "تقديم", del: "حذف المهمة",
      created: "أنشئ المشروع على جهازك فقط (تجريبي)."
    },
    onb: {
      skip: "تخطي", next: "التالي", back: "رجوع", finish: "ابدأ باستخدام UNYDE", step: "الخطوة {n} من 3",
      t1: "ماذا تدرس؟", b1: "نستخدم هذا لبناء خريطة خطتك ومساعدي موادك.",
      t2: "ما المواد التي أكملتها؟", b2: "حدّد ما نجحت فيه. يمكنك تعديله لاحقاً من خطتك.",
      t3: "انضم إلى مجتمعاتك", b3: "ابدأ بجامعتك، ويمكنك الانضمام لغيرها لاحقاً.",
      privacy: "تقدمك يبقى خاصاً ما لم تختر إظهاره."
    },
    cmd: { ph: "ابحث أو انتقل إلى… (جرّب «HM302» أو «اسأل RevPAR»)", hint: "Ctrl K", go: "انتقل إلى", ask: "اسأل مساعد {c}: «{q}»", actions: "إجراءات", none: "لا نتائج.", open: "بحث سريع" },
    look: { title: "المظهر", accent: "اللون الأساسي", accents: { blue: "أزرق", violet: "بنفسجي", teal: "تركوازي", rose: "وردي" }, size: "حجم الخط", sizes: { normal: "عادي", large: "كبير" }, time: "داكن ليلاً (٧ مساءً–٦ صباحاً)", uniTheme: "ثيم خاص بالجامعة ممكن فقط بموافقة رسمية من الجامعة." },
    gest: { title: "إيماءات الهاتف", b: "اسحب المنشور جانباً لحفظه · اسحب من حافة الشاشة للرجوع · اضغط مطولاً على المادة لإجراءات سريعة.", saved: "حُفظ بالسحب" },
    quick: { title: "إجراءات سريعة" },
    pwa: { title: "ثبّت التطبيق", b: "أضف UNYDE إلى شاشتك الرئيسية ليفتح كتطبيق.", btn: "تثبيت", manual: "من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق». يعمل هذا عند فتح الرابط مباشرة في المتصفح.", offline: "أنت غير متصل. الصفحات التي فتحتها سابقاً ما زالت تعمل.", notif: "السماح بالإشعارات", notifOk: "تم السماح بالإشعارات", notifNo: "الإشعارات غير متاحة هنا" },
    faq: { title: "الأسئلة الشائعة", add: "أضف للأسئلة الشائعة", added: "أضيف إلى الأسئلة الشائعة للمادة", rm: "إزالة من الأسئلة الشائعة" },
    poll: { new: "استطلاع جديد", q: "السؤال", opt: "الخيار {n}", vote: "صوّت", votes: "الأصوات: {n}", anon: "استطلاع مجهول الهوية", create: "نشر الاستطلاع", err: "أضف سؤالاً وخيارين على الأقل.", done: "نُشر الاستطلاع (تجريبي)." },
    post: { type: { poll: "استطلاع" } },
    uni: { title: "لوحة الجامعة", sub: "أرقام مجمّعة ومجهولة. لا بيانات فردية لأي طالب، ولا مجموعة أصغر من ٥.", students: "الطلاب (تجريبي)", comms: "مجتمعات نشطة", qs: "أسئلة هذا الأسبوع", answered: "نسبة الإجابة", reports: "بلاغات للمراجعة", hardest: "أين يسأل الطلاب أكثر", byFac: "النشاط حسب الكلية", enter: "الجامعة" },
    trust: { title: "وسوم الثقة", official: "رسمي", prof: "أستاذ", student: "طالب", ai: "ذكاء اصطناعي", unverified: "غير متحقق منه", demo: "بيانات تجريبية", self: "مُدخل من الطالب", b: "كل معلومة في UNYDE تُظهر مصدرها." },
    focus: { on: "وضع التركيز مفعّل", onB: "أُخفيت المنشورات والإشعارات الاجتماعية. موادك ومساعدك ومراجعاتك باقية.", off: "إيقاف", toggle: "وضع التركيز", blocked: "هذه الصفحة مخفية أثناء وضع التركيز." },
    mod: { phoneT: "المنشور يحتوي رقم هاتف أو بريداً إلكترونياً", phoneB: "نشر بيانات التواصل علناً قد يعرّضك للخطر. عدّله أو انشره على أي حال.", leakT: "يبدو هذا تسريباً لامتحان", leakB: "مشاركة أسئلة الامتحانات أو إجاباتها تخالف قواعد النزاهة الأكاديمية، لذلك لا يسمح بها UNYDE.", edit: "تعديل", anyway: "انشر على أي حال", ok: "حسناً" },
    set: { roles: { uni: "الجامعة" } }
  });
})();
