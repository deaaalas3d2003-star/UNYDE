/* UNYDE prototype v4 — text for the design layer: greetings, seasons, personalisation, sharing. */
(() => {
  const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) ? merge(a[k] || {}, b[k]) : b[k]; return a; };
  const I = window.UNYDE_I18N;
  merge(I.en, {
    greet: { morning: "Good morning, {name}", day: "Good afternoon, {name}", evening: "Good evening, {name}", night: "Studying late, {name}?" },
    season: {
      title: "Seasonal look", b: "Optional. Changes the highlight colour and the greeting only.",
      none: "None", exam: "Exam season", grad: "Graduation season", ramadan: "Ramadan",
      badge: { exam: "Exam season · calm colours", grad: "Graduation season · congratulations, graduates", ramadan: "Ramadan Kareem" }
    },
    week: { title: "Your week", private: "Only you", sum: "{n} study actions in the last 7 days.", none: "Practice, review or ask a tutor and your week fills up.", aria: "Study actions over the last 7 days: {n}" },
    share: { btn: "Share as image", self: "Self-reported · not verified by the university · UNYDE demo", done: "Image downloaded", fail: "Couldn't create the image" },
    homecfg: { title: "Customize home", sub: "Reorder or hide the cards on your home page.", up: "Move up", down: "Move down", show: "Show {w}", reset: "Reset", done: "Done",
      w: { stories: "My courses", tools: "Streak and tools", progress: "Degree progress", week: "Your week", day: "Your day", comms: "Discover communities" } },
    rx: { add: "Add a reaction", remove: "Remove reaction" },
    fx: { test: "Nice work!", examReady: "All chapters covered. You're ready!", courseDone: "Course completed. Well done!", cardsDone: "Today's review is done!", covered: "{n}% of chapters covered" },
    look: {
      personal: "Personalize", oled: "Pure black (OLED)",
      accents: { dusk: "Dusk", ocean: "Ocean", teal: "Teal", rose: "Rose" },
      digits: "Numbers in Arabic", digitsB: "Applies when the app is in Arabic. Course codes and times keep Western digits.", latn: "123", arab: "١٢٣",
      contrast: "High contrast", spacing: "Wider line spacing", sound: "Sounds (timer, celebrations)", haptics: "Vibration on phone", celebrate: "Try a celebration"
    },
    me: { cover: "Cover" }
  });
  merge(I.ar, {
    greet: { morning: "صباح الخير، {name}", day: "طاب يومك، {name}", evening: "مساء الخير، {name}", night: "سهران على الدراسة يا {name}؟" },
    season: {
      title: "مظهر الموسم", b: "اختياري. يغيّر لون اللمسات والترحيب فقط.",
      none: "بدون", exam: "موسم الامتحانات", grad: "موسم التخرج", ramadan: "رمضان",
      badge: { exam: "موسم الامتحانات · ألوان هادئة", grad: "موسم التخرج · مبروك للخريجين", ramadan: "رمضان كريم" }
    },
    week: { title: "أسبوعك", private: "أنت فقط", sum: "نشاطات دراسية في آخر ٧ أيام: {n}.", none: "تدرّب أو راجع أو اسأل المساعد وسيمتلئ أسبوعك.", aria: "النشاطات الدراسية في آخر ٧ أيام: {n}" },
    share: { btn: "شارك كصورة", self: "مُدخل من الطالب · غير موثّق من الجامعة · نسخة UNYDE التجريبية", done: "تم تنزيل الصورة", fail: "تعذّر إنشاء الصورة" },
    homecfg: { title: "تخصيص الرئيسية", sub: "رتّب بطاقات صفحتك الرئيسية أو أخفِها.", up: "للأعلى", down: "للأسفل", show: "إظهار {w}", reset: "إعادة الضبط", done: "تم",
      w: { stories: "موادي", tools: "السلسلة والأدوات", progress: "التقدم في الخطة", week: "أسبوعك", day: "يومك", comms: "اكتشف المجتمعات" } },
    rx: { add: "أضف تفاعلاً", remove: "إزالة التفاعل" },
    fx: { test: "أحسنت!", examReady: "غطّيت كل الفصول. أنت جاهز!", courseDone: "أكملت المادة. أحسنت!", cardsDone: "انتهت مراجعة اليوم!", covered: "غطّيت {n}% من الفصول" },
    look: {
      personal: "التخصيص", oled: "أسود كامل (OLED)",
      accents: { dusk: "الغروب", ocean: "المحيط", teal: "تركوازي", rose: "وردي" },
      digits: "شكل الأرقام", digitsB: "يُطبّق عندما تكون الواجهة بالعربية. رموز المواد والأوقات تبقى بالأرقام الغربية.", latn: "123", arab: "١٢٣",
      contrast: "تباين عالٍ", spacing: "مسافات أوسع بين الأسطر", sound: "أصوات (المؤقت والاحتفالات)", haptics: "اهتزاز في الجوال", celebrate: "جرّب الاحتفال"
    },
    me: { cover: "الغلاف" }
  });
})();
