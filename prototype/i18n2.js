/* UNYDE prototype v2 — interface text for sign-in, social, messages, professor and privacy.
   Merged into window.UNYDE_I18N. The product name UNYDE is never translated. */
(() => {
  const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) ? merge(a[k] || {}, b[k]) : b[k]; return a; };
  const I = window.UNYDE_I18N;
  merge(I.en, {
    nav: { home: "Home", community: "Communities", messages: "Messages", courses: "My courses", plan: "My plan", planShort: "Plan", profile: "Profile", privacy: "Privacy", settings: "Settings", prof: "Professor view", create: "Create", search: "Search" },
    theme: { toggle: "Switch light or dark mode", light: "Light", dark: "Dark", system: "Match device" },
    auth: {
      title: "Welcome back", sub: "Sign in to continue",
      id: "University ID", idPh: "e.g. 2026001", pw: "Password", pwPh: "Your password",
      show: "Show password", hide: "Hide password",
      remember: "Remember me", forgot: "Forgot password?",
      forgotToast: "In UNYDE, passwords are reset through your university. This demo has no real accounts.",
      login: "Sign in", loading: "Signing in…", or: "or", demo: "Continue as demo student",
      errId: "Enter your university ID (digits only).", errPw: "Enter your password.",
      honest: "Demo: no account is checked, nothing is sent and the password is never stored.",
      v1: "Your degree as a map", v2: "A tutor for every course", v3: "Your university's community"
    },
    ago: { now: "now", m: "{n} min", h: "{n} h", d: "{n} d" },
    role: { prof: "Professor", student: "Student", you: "You" },
    feed: {
      compose: "Ask, share an achievement or a photo…",
      q: "Question", ach: "Achievement", photo: "Photo", post: "Post",
      all: "All", questions: "Questions", achievements: "Achievements", photos: "Photos", mycourses: "My courses", saved: "Saved",
      order: "Newest first. UNYDE never ranks posts by likes.",
      empty: "Nothing here yet.", emptySaved: "Posts you save appear here.",
      myCourses: "This semester · tap a course to chat with its tutor",
      demoNote: "Demo community: every person and post is fictional sample content."
    },
    post: {
      type: { question: "Question", achievement: "Achievement", photo: "Photo", announcement: "Announcement", post: "Post" },
      helpful: "Helpful", comments: "{n} comments", comment: "Comment", answers: "{n} answers", answer: "Answer",
      save: "Save", saved: "Saved", unsave: "Remove from saved",
      more: "More options", hide: "Hide this post", report: "Report", del: "Delete my post",
      askAI: "Ask the course tutor", accepted: "Accepted answer", accept: "Accept answer", profAnswer: "Professor's answer",
      writeComment: "Write a comment…", writeAnswer: "Write an answer…", send: "Post",
      showAll: "Show all {n}", hidden: "Post hidden", deleted: "Post deleted",
      imgGone: "Photos you add in the demo stay only until you reload the page.",
      selfReported: "Self-reported by the student. UNYDE does not verify it.",
      in: "in {c}", you: "You"
    },
    comp: {
      title: "Create", titleAch: "Add an achievement", titleAnn: "New announcement",
      text: "What would you like to share?", textQ: "Write your question clearly…", textAnn: "Write the announcement…",
      course: "Course", noCourse: "No course", where: "Share in",
      achTitle: "Achievement title", achKind: "Type", achOrg: "Organization (optional)",
      kinds: { cert: "Certificate", award: "Award", project: "Project", intern: "Internship or training", volunteer: "Volunteering" },
      addPhoto: "Choose a photo", changePhoto: "Change photo", photoHint: "JPG or PNG, up to 8 MB. Stays on this device.",
      errText: "Write something first.", errTitle: "Give the achievement a title.", errPhoto: "Choose a photo first.", errBig: "This photo is larger than 8 MB.", errType: "Choose a JPG, PNG or WebP image.",
      publish: "Publish", cancel: "Cancel",
      done: "Published on this device only (demo).",
      announce: "Announcement"
    },
    comm: {
      title: "Communities", sub: "Your university, faculty, courses and interests.",
      mine: "My communities", courses: "My course communities", discover: "Discover",
      members: "{n} members", join: "Join", joined: "Joined", leave: "Leave",
      kind: { university: "University", faculty: "Faculty", major: "Major", course: "Course", interest: "Interest", cross: "All universities" },
      rulesT: "Community rules", r1: "Be respectful. Disagree with ideas, not people.", r2: "No personal information about anyone, including yourself.", r3: "Academic answers should point to a source or a lecture.",
      tutor: "Course tutor", materials: "Materials", group: "Group chat",
      crossT: "Join a community open to all universities?", crossB: "Students from other universities will see your name, major and posts in this community. Your progress and courses stay hidden.",
      crossOk: "Join", courseAuto: "You're a member because this course is in your plan.",
      courseDesc: "Questions, answers and announcements for {c}."
    },
    msg: {
      title: "Messages", search: "Search messages", requests: "Message requests", empty: "Select a conversation.",
      none: "No conversations yet.", ph: "Write a message…", send: "Send",
      local: "Saved on this device · not sent in the demo",
      group: "{n} members", course: "Course group", officeHint: "For academic questions. Expect replies during office hours.",
      reqT: "Message request", reqB: "{name} is from another university. They won't know you've seen this unless you accept.",
      accept: "Accept", decline: "Decline", declined: "Request declined", acceptedT: "Request accepted",
      start: "Message", blocked: "Doesn't accept direct messages. Ask in the course community instead.",
      back: "All messages"
    },
    me: {
      edit: "Edit profile", viewAs: "View as others see it", viewAsOff: "Back to my view",
      viewAsNote: "This is how a student at another university sees your profile.",
      about: "About", aboutEmpty: "Add a short bio so classmates know what you're working on.",
      ach: "Achievements", achAdd: "Add", achEmpty: "Certificates, awards, projects and training you add appear here.",
      skills: "From completed courses", skillsNote: "Taken from your demo plan.",
      posts: "Posts", postsEmpty: "No posts yet.",
      teaches: "Teaches", headline: "Headline", headlinePh: "e.g. Hotel Management student interested in revenue",
      bio: "Bio", privateProgress: "Only you can see this.",
      hiddenByPrivacy: "Hidden by privacy settings",
      share: "Copy profile link"
    },
    prof: {
      title: "Professor view", demo: "Demo: you are a demo professor teaching {c}.",
      privacy: "You never see a student's grades, progress, AI chats or practice results. Topic insights are anonymous and appear only when at least 5 students asked.",
      unanswered: "Unanswered questions", unansweredN: "{n} waiting", allAnswered: "Every question has an answer. Nice.",
      topics: "What students ask the tutor about", topicsNote: "Anonymous, aggregated counts per chapter (demo numbers plus this device).",
      few: "Fewer than 5 · hidden", ask: "{n} questions",
      announce: "Post an announcement", answered: "Answer posted", answerAs: "Answer as professor…",
      stats: { q: "Open questions", a: "Answers this week", ann: "Announcements" },
      enter: "Try the professor view", exit: "Back to student view"
    },
    priv: {
      title: "Privacy", sub: "You decide who sees what. These settings work in the demo.",
      profile: "Who can see my profile", pUni: "My university", pAll: "All universities on UNYDE", pMe: "Only me",
      messages: "Who can message me", mCourses: "Classmates in my courses", mUni: "My university", mAll: "Anyone", mNone: "No one",
      showCourses: "Show completed courses on my profile", showProgress: "Show my degree progress on my profile",
      online: "Show when I'm online", receipts: "Send read receipts", cross: "Appear in communities open to all universities",
      never: "Professors never see", n1: "Your grades and degree progress", n2: "Your AI tutor chats", n3: "Your practice results", n4: "Which files you opened",
      principles: "UNYDE principles", pr1: "No targeted ads.", pr2: "Your data is never sold.", pr3: "No ranking of professors.",
      data: "Your data", export: "Download my demo data", exported: "Download started", del: "Delete my demo data",
      saved: "Privacy setting saved"
    },
    course: { about: "About", community: "Community", ai: "Course tutor", chatWith: "Chat with the {c} tutor" },
    set: { appearance: "Appearance", role: "Demo view", roleB: "Switch between the student and the professor side of UNYDE." },
    day: {
      title: "Your day", today: "Today", next: "Next class day", weekend: "Weekend. Next classes on Sunday.",
      none: "No classes today.", now: "Now", deadlines: "Coming up", inDays: "in {n} days", tomorrow: "tomorrow",
      sample: "Demo timetable", room: "Room {r}"
    },
    search: { placeholder: "Search courses, people, posts and materials…", people: "People", posts: "Posts", comms: "Communities" },
    report: { title: "Report this post", why: "Why are you reporting it?", r1: "Harassment or bullying", r2: "Personal information", r3: "Cheating or exam leaks", r4: "Spam", r5: "Something else", send: "Report", done: "Thanks. In UNYDE, moderators review reports. Demo: nothing was sent and the post is hidden for you." }
  });

  merge(I.ar, {
    nav: { home: "الرئيسية", community: "المجتمعات", messages: "الرسائل", courses: "موادي", plan: "خطتي", planShort: "الخطة", profile: "حسابي", privacy: "الخصوصية", settings: "الإعدادات", prof: "واجهة الأستاذ", create: "نشر", search: "البحث" },
    theme: { toggle: "التبديل بين الوضع الفاتح والداكن", light: "فاتح", dark: "داكن", system: "حسب الجهاز" },
    auth: {
      title: "أهلاً بك من جديد", sub: "سجّل دخولك للمتابعة",
      id: "الرقم الجامعي", idPh: "مثال: 2026001", pw: "كلمة المرور", pwPh: "كلمة المرور",
      show: "إظهار كلمة المرور", hide: "إخفاء كلمة المرور",
      remember: "تذكّرني", forgot: "نسيت كلمة المرور؟",
      forgotToast: "في UNYDE تُستعاد كلمة المرور عبر جامعتك. لا توجد حسابات حقيقية في النسخة التجريبية.",
      login: "تسجيل الدخول", loading: "جارٍ الدخول…", or: "أو", demo: "الدخول كطالب تجريبي",
      errId: "أدخل رقمك الجامعي (أرقام فقط).", errPw: "أدخل كلمة المرور.",
      honest: "نسخة تجريبية: لا يتم التحقق من أي حساب، ولا يُرسل شيء، ولا تُحفظ كلمة المرور.",
      v1: "خطتك الدراسية كخريطة", v2: "مساعد ذكي لكل مادة", v3: "مجتمع جامعتك"
    },
    ago: { now: "الآن", m: "{n} د", h: "{n} س", d: "{n} يوم" },
    role: { prof: "أستاذ", student: "طالب", you: "أنت" },
    feed: {
      compose: "اسأل، شارك إنجازاً أو صورة…",
      q: "سؤال", ach: "إنجاز", photo: "صورة", post: "منشور",
      all: "الكل", questions: "أسئلة", achievements: "إنجازات", photos: "صور", mycourses: "موادي", saved: "المحفوظة",
      order: "الأحدث أولاً. لا يرتّب UNYDE المنشورات حسب الإعجابات.",
      empty: "لا يوجد شيء هنا بعد.", emptySaved: "المنشورات التي تحفظها تظهر هنا.",
      myCourses: "هذا الفصل · اضغط على المادة لتحادث مساعدها",
      demoNote: "مجتمع تجريبي: كل الأشخاص والمنشورات محتوى تجريبي غير حقيقي."
    },
    post: {
      type: { question: "سؤال", achievement: "إنجاز", photo: "صورة", announcement: "إعلان", post: "منشور" },
      helpful: "مفيد", comments: "{n} تعليقات", comment: "تعليق", answers: "{n} إجابات", answer: "أجب",
      save: "حفظ", saved: "محفوظ", unsave: "إزالة من المحفوظة",
      more: "خيارات أخرى", hide: "إخفاء المنشور", report: "إبلاغ", del: "حذف منشوري",
      askAI: "اسأل مساعد المادة", accepted: "الإجابة المعتمدة", accept: "اعتماد الإجابة", profAnswer: "إجابة الأستاذ",
      writeComment: "اكتب تعليقاً…", writeAnswer: "اكتب إجابتك…", send: "نشر",
      showAll: "عرض الكل ({n})", hidden: "تم إخفاء المنشور", deleted: "تم حذف المنشور",
      imgGone: "الصور التي تضيفها في النسخة التجريبية تبقى حتى إعادة تحميل الصفحة فقط.",
      selfReported: "يُدخلها الطالب بنفسه، ولا يتحقق منها UNYDE.",
      in: "في {c}", you: "أنت"
    },
    comp: {
      title: "منشور جديد", titleAch: "إضافة إنجاز", titleAnn: "إعلان جديد",
      text: "ماذا تريد أن تشارك؟", textQ: "اكتب سؤالك بوضوح…", textAnn: "اكتب نص الإعلان…",
      course: "المادة", noCourse: "بدون مادة", where: "النشر في",
      achTitle: "عنوان الإنجاز", achKind: "النوع", achOrg: "الجهة (اختياري)",
      kinds: { cert: "شهادة", award: "جائزة", project: "مشروع", intern: "تدريب ميداني", volunteer: "تطوع" },
      addPhoto: "اختر صورة", changePhoto: "تغيير الصورة", photoHint: "JPG أو PNG حتى 8 ميغابايت. تبقى على جهازك.",
      errText: "اكتب شيئاً أولاً.", errTitle: "اكتب عنواناً للإنجاز.", errPhoto: "اختر صورة أولاً.", errBig: "حجم الصورة أكبر من 8 ميغابايت.", errType: "اختر صورة بصيغة JPG أو PNG أو WebP.",
      publish: "نشر", cancel: "إلغاء",
      done: "نُشر على جهازك فقط (تجريبي).",
      announce: "إعلان"
    },
    comm: {
      title: "المجتمعات", sub: "جامعتك وكليتك وموادك واهتماماتك.",
      mine: "مجتمعاتي", courses: "مجتمعات موادي", discover: "اكتشف",
      members: "{n} عضو", join: "انضمام", joined: "منضم", leave: "مغادرة",
      kind: { university: "الجامعة", faculty: "الكلية", major: "التخصص", course: "مادة", interest: "اهتمام", cross: "كل الجامعات" },
      rulesT: "قواعد المجتمع", r1: "الاحترام أولاً: ناقش الأفكار لا الأشخاص.", r2: "لا معلومات شخصية عن أي أحد، ولا عن نفسك.", r3: "الإجابات الأكاديمية تذكر مصدراً أو محاضرة.",
      tutor: "مساعد المادة", materials: "المواد", group: "مجموعة الدردشة",
      crossT: "الانضمام إلى مجتمع مفتوح لكل الجامعات؟", crossB: "سيرى طلاب الجامعات الأخرى اسمك وتخصصك ومنشوراتك في هذا المجتمع. تقدمك وموادك تبقى مخفية.",
      crossOk: "انضمام", courseAuto: "أنت عضو لأن هذه المادة ضمن خطتك.",
      courseDesc: "أسئلة وإجابات وإعلانات مادة {c}."
    },
    msg: {
      title: "الرسائل", search: "ابحث في الرسائل", requests: "طلبات المراسلة", empty: "اختر محادثة.",
      none: "لا توجد محادثات بعد.", ph: "اكتب رسالة…", send: "إرسال",
      local: "محفوظة على جهازك · لا تُرسل في النسخة التجريبية",
      group: "{n} عضو", course: "مجموعة المادة", officeHint: "للأسئلة الأكاديمية. الرد يكون خلال الساعات المكتبية.",
      reqT: "طلب مراسلة", reqB: "{name} من جامعة أخرى. لن تعرف أنك قرأت الرسالة إلا إذا قبلت.",
      accept: "قبول", decline: "رفض", declined: "تم رفض الطلب", acceptedT: "تم قبول الطلب",
      start: "مراسلة", blocked: "لا يستقبل رسائل مباشرة. اسأل في مجتمع المادة بدلاً من ذلك.",
      back: "كل الرسائل"
    },
    me: {
      edit: "تعديل الملف", viewAs: "عرض كما يراه الآخرون", viewAsOff: "العودة إلى عرضي",
      viewAsNote: "هكذا يرى ملفك طالب من جامعة أخرى.",
      about: "نبذة", aboutEmpty: "أضف نبذة قصيرة ليعرف زملاؤك ما تعمل عليه.",
      ach: "الإنجازات", achAdd: "إضافة", achEmpty: "الشهادات والجوائز والمشاريع والتدريب التي تضيفها تظهر هنا.",
      skills: "من المواد المكتملة", skillsNote: "مأخوذة من خطتك التجريبية.",
      posts: "المنشورات", postsEmpty: "لا توجد منشورات بعد.",
      teaches: "يدرّس", headline: "العنوان التعريفي", headlinePh: "مثال: طالب إدارة فنادق مهتم بالإيرادات",
      bio: "نبذة", privateProgress: "أنت فقط من يرى هذا.",
      hiddenByPrivacy: "مخفي حسب إعدادات الخصوصية",
      share: "نسخ رابط الملف"
    },
    prof: {
      title: "واجهة الأستاذ", demo: "تجريبي: أنت أستاذ تجريبي تدرّس {c}.",
      privacy: "لا ترى أبداً علامات الطالب أو تقدمه أو محادثاته مع المساعد أو نتائج تدريبه. إحصاءات المواضيع مجهولة الهوية ولا تظهر إلا إذا سأل ٥ طلاب على الأقل.",
      unanswered: "أسئلة بلا إجابة", unansweredN: "{n} بانتظارك", allAnswered: "كل الأسئلة لها إجابات. أحسنت.",
      topics: "عمّ يسأل الطلاب مساعد المادة", topicsNote: "أعداد مجمّعة ومجهولة لكل فصل (أرقام تجريبية مع ما على هذا الجهاز).",
      few: "أقل من ٥ · مخفي", ask: "{n} سؤال",
      announce: "نشر إعلان", answered: "تم نشر الإجابة", answerAs: "أجب بصفتك الأستاذ…",
      stats: { q: "أسئلة مفتوحة", a: "إجابات هذا الأسبوع", ann: "إعلانات" },
      enter: "جرّب واجهة الأستاذ", exit: "العودة إلى واجهة الطالب"
    },
    priv: {
      title: "الخصوصية", sub: "أنت تقرر من يرى ماذا. هذه الإعدادات تعمل في النسخة التجريبية.",
      profile: "من يرى ملفي", pUni: "جامعتي", pAll: "كل الجامعات على UNYDE", pMe: "أنا فقط",
      messages: "من يستطيع مراسلتي", mCourses: "زملائي في موادي", mUni: "جامعتي", mAll: "الجميع", mNone: "لا أحد",
      showCourses: "إظهار المواد المكتملة في ملفي", showProgress: "إظهار تقدمي الدراسي في ملفي",
      online: "إظهار أنني متصل", receipts: "إرسال إشعار القراءة", cross: "الظهور في المجتمعات المفتوحة لكل الجامعات",
      never: "ما لا يراه أساتذتك أبداً", n1: "علاماتك وتقدمك الدراسي", n2: "محادثاتك مع مساعد المواد", n3: "نتائج تدريبك", n4: "الملفات التي فتحتها",
      principles: "مبادئ UNYDE", pr1: "لا إعلانات موجّهة.", pr2: "لا تُباع بياناتك أبداً.", pr3: "لا تقييم ولا ترتيب للأساتذة.",
      data: "بياناتك", export: "تنزيل بياناتي التجريبية", exported: "بدأ التنزيل", del: "حذف بياناتي التجريبية",
      saved: "تم حفظ إعداد الخصوصية"
    },
    course: { about: "عن المادة", community: "المجتمع", ai: "مساعد المادة", chatWith: "تحدث مع مساعد {c}" },
    set: { appearance: "المظهر", role: "طريقة العرض التجريبية", roleB: "بدّل بين واجهة الطالب وواجهة الأستاذ في UNYDE." },
    day: {
      title: "يومك", today: "اليوم", next: "يوم المحاضرات القادم", weekend: "عطلة نهاية الأسبوع. المحاضرات القادمة يوم الأحد.",
      none: "لا محاضرات اليوم.", now: "الآن", deadlines: "قريباً", inDays: "بعد {n} أيام", tomorrow: "غداً",
      sample: "جدول تجريبي", room: "قاعة {r}"
    },
    search: { placeholder: "ابحث في المواد والأشخاص والمنشورات والملفات…", people: "الأشخاص", posts: "المنشورات", comms: "المجتمعات" },
    report: { title: "الإبلاغ عن المنشور", why: "لماذا تبلّغ عنه؟", r1: "تنمّر أو إساءة", r2: "معلومات شخصية", r3: "غش أو تسريب امتحان", r4: "رسائل مزعجة", r5: "سبب آخر", send: "إبلاغ", done: "شكراً. في UNYDE يراجع المشرفون البلاغات. تجريبي: لم يُرسل شيء وأُخفي المنشور عندك." }
  });
})();
