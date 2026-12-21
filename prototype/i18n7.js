/* UNYDE prototype v7 text: quality and polish. Merged into window.UNYDE_I18N. */
(() => {
  const en = {
    q7: { saveFail: "This device is out of space for the demo, so new changes may not be kept.", repaired: "Some saved demo data could not be read, so it was reset. A copy was kept.",
      present: "Present this page", presentOn: "Presentation mode. Press Esc to leave.", presentOff: "Leave presentation",
      uicons: "UNYDE icons (off: plain outline icons)", stars: "Stars in the dark theme",
      badgeK: "Badge earned", shareFoot: "Private study badge · UNYDE demo",
      offLink: "What works offline?", backOnline: "You're back online",
      offT: "What works offline", offB: "This demo keeps everything on your device, so most of it keeps working without the internet.",
      offOk: ["Every page, your plan, cards, timer, notes and settings", "Icons (they are stored with the app)", "Changes you make are saved on this device"],
      offNo: ["Voice input (your browser needs its online service)", "Web fonts, if they were not loaded before (plain fonts are used instead)"] }
  };
  const ar = {
    q7: { saveFail: "لا توجد مساحة كافية على هذا الجهاز للنسخة التجريبية، فقد لا تُحفظ التغييرات الجديدة.", repaired: "تعذّرت قراءة بعض بيانات التجربة المحفوظة، فأُعيد ضبطها. واحتفظنا بنسخة منها.",
      present: "اعرض هذه الصفحة", presentOn: "وضع العرض. اضغط Esc للخروج.", presentOff: "الخروج من العرض",
      uicons: "أيقونات UNYDE (عند الإيقاف: أيقونات خطية عادية)", stars: "نجوم في الوضع الداكن",
      badgeK: "وسام جديد", shareFoot: "وسام دراسي خاص · نسخة UNYDE التجريبية",
      offLink: "ماذا يعمل بدون إنترنت؟", backOnline: "عاد الاتصال بالإنترنت",
      offT: "ماذا يعمل بدون إنترنت", offB: "هذه النسخة التجريبية تحفظ كل شيء على جهازك، لذلك يبقى أغلبها يعمل بدون إنترنت.",
      offOk: ["كل الصفحات، وخطتك، والبطاقات، والمؤقّت، والملاحظات، والإعدادات", "الأيقونات (محفوظة مع التطبيق)", "التغييرات التي تقوم بها تُحفظ على هذا الجهاز"],
      offNo: ["الإدخال الصوتي (يحتاج متصفحك خدمته على الإنترنت)", "خطوط الويب إن لم تكن حُمّلت من قبل (تُستخدم خطوط الجهاز بدلها)"] }
  };
  const merge = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k] && typeof a[k] === "object") merge(a[k], b[k]); else a[k] = b[k]; } };
  merge(window.UNYDE_I18N.en, en); merge(window.UNYDE_I18N.ar, ar);
})();
