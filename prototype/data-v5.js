/* UNYDE prototype v5: fictional mentors (older students and graduates) and course tips.
   No real person. Every name and tip is demo content. Tips are about courses, never about professors. */
Object.assign(window.UNYDE_DATA.people, {
  m1: { role: "student", hue: 205, uni: "home", spec: "hm", year: 4, name: { en: "Rami Khalil", ar: "رامي خليل" },
    title: { en: "Hotel Management · year 4 (demo)", ar: "إدارة فنادق · سنة رابعة (تجريبي)" }, bio: { en: "Happy to help with revenue and front office courses.", ar: "يسعدني المساعدة في مواد الإيرادات والمكتب الأمامي." },
    messages: "university", helps: ["HM302", "HM202", "HM305", "F104"] },
  a1: { role: "student", hue: 215, uni: "home", spec: "hm", year: 4, alum: true, grad: 2024, name: { en: "Dana Yousef", ar: "دانة يوسف" },
    title: { en: "Graduate · works in a hotel front office (demo)", ar: "خريجة · تعمل في مكتب أمامي لفندق (تجريبي)" }, bio: { en: "I graduated in 2024. Ask me about field training.", ar: "تخرجت عام ٢٠٢٤. اسألوني عن التدريب الميداني." },
    messages: "university", helps: ["HM402", "HM301", "HM303", "HM403"] },
  m2: { role: "student", hue: 200, uni: "home", spec: "ba", year: 4, name: { en: "Lina Saeed", ar: "لينا سعيد" },
    title: { en: "Business Administration · year 4 (demo)", ar: "إدارة أعمال · سنة رابعة (تجريبي)" }, bio: { en: "I like explaining statistics and operations.", ar: "أحب شرح الإحصاء والعمليات." },
    messages: "university", helps: ["BA301", "BA302", "F104", "BA303"] },
  a2: { role: "student", hue: 220, uni: "home", spec: "ba", year: 4, alum: true, grad: 2023, name: { en: "Omar Haddad", ar: "عمر حداد" },
    title: { en: "Graduate · runs a small business (demo)", ar: "خريج · يدير مشروعاً صغيراً (تجريبي)" }, bio: { en: "Graduation project and entrepreneurship questions welcome.", ar: "أرحّب بأسئلة مشروع التخرج وريادة الأعمال." },
    messages: "university", helps: ["BA304", "BA403", "BA401", "BA204"] }
});
window.UNYDE_DATA.tips = [
  { c: "HM302", by: "m1", en: "Practise the RevPAR and ADR formulas until you can do them without notes.", ar: "تدرّب على قوانين RevPAR وADR حتى تحلّها بدون ملاحظات." },
  { c: "HM302", by: "a1", en: "Chapter 3 builds on chapter 2. Don't skip the forecasting examples.", ar: "الفصل الثالث مبني على الثاني. لا تتجاوز أمثلة التنبؤ." },
  { c: "HM301", by: "a1", en: "Bring a real hotel's website to class and map its marketing mix.", ar: "اختر موقع فندق حقيقي وحلّل مزيجه التسويقي، يفيدك كثيراً." },
  { c: "HM202", by: "m1", en: "Learn the check-in and check-out steps in order. Most questions follow them.", ar: "احفظ خطوات تسجيل الدخول والخروج بالترتيب. معظم الأسئلة تتبعها." },
  { c: "F104", by: "m2", en: "Do every practice set. Statistics is learned by solving, not reading.", ar: "حلّ كل تمارين التدريب. الإحصاء يُتعلّم بالحل لا بالقراءة." },
  { c: "BA301", by: "m2", en: "Draw the process maps yourself. Copying them does not stick.", ar: "ارسم خرائط العمليات بنفسك، نسخها لا يثبت في الذاكرة." }
];
