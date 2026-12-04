/* =========================================================================
   العملاء — كل عميل له صفحة خاصة:
     /dranbleiben/client.html?c=<المعرّف>
   مثال: العميل اللي معرّفه "demo" صفحته: client.html?c=demo

   أسهل طريقة تضيف أسبوع جديد: افتح coach.html (لوحة المدرب)،
   اكتب التاسكات، وانسخ الكود الجاهز والصقه هنا.

   شكل التاسك:  { t: "نص المهمة", min: 30, tag: "Hören" }
   min و tag اختياريين. الـ tags المتاحة:
     Hören · Lesen · Schreiben · Sprechen · Grammatik · Wortschatz · Review

   days = 7 قوايم بالترتيب: الأحد، الاتنين، التلات، الأربع، الخميس، الجمعة، السبت
   ⚠ متغيّرش ترتيب التاسكات في أسبوع العميل بدأه، لأن علامات "خلّصت" متسجّلة بالترتيب.
   ========================================================================= */
window.CLIENTS = {

  /* ---------------------------------------------------------------------
     عميل تجريبي — ده اللي بتعرضه على الإنستجرام.
     demo: true معناها إن التواريخ بتتحرك لوحدها مع الأسبوع الحالي،
     وإن الأسبوع اللي فات بيظهر متعبّي كمثال.
     --------------------------------------------------------------------- */
  demo: {
    demo: true,
    demoCurrentWeek: 1,            // رقم الأسبوع اللي يظهر على إنه "الأسبوع الحالي" (من 0)
    name: "تجريبية",
    emoji: "📘",
    age: 26,
    city: "القاهرة",
    job: "صيدلانية",
    story: "بتذاكر ألماني من سنة ونص على فترات. كل مرة بتبدأ بحماس وبتقف بعد أسبوعين، مش عشان المحتوى صعب، عشان مفيش حد بيتابع.",
    why: "عايزة تشتغل صيدلانية في ألمانيا، ومحتاجة B1 عشان تبدأ الـ Anerkennung.",
    about: [
      { k: "اللي جرّبته قبل كده", v: "كورس أونلاين + Duolingo" },
      { k: "أحسن وقت للمذاكرة", v: "بعد الشغل، من ٨ لـ ٩:٣٠" }
    ],
    plan: {
      title: "خطتك لحد B1 — ١٦ أسبوع",
      summary: "٤ مراحل. كل مرحلة ليها هدف واحد واضح، وبنراجعها مع بعض آخر كل شهر.",
      phases: [
        { title: "تثبيت العادة", from: 1, to: 4, goal: "٦ أيام مذاكرة من ٧ — من غير ما السلسلة تتكسر", items: ["Menschen A2 — Lektion 1–4", "Anki كل يوم", "أول ٤ تسجيلات Sprechen"] },
        { title: "نقفل A2", from: 5, to: 8, goal: "نخلّص A2 ونسد الثغرات في القواعد", items: ["Menschen A2 — Lektion 5–12", "Dativ / Nebensätze", "Modelltest A2"] },
        { title: "B1 الأساس", from: 9, to: 12, goal: "Menschen B1 + كتابة أسبوعية", items: ["رسالة/إيميل كل أسبوع", "Hören يومي ٢٠ دقيقة"] },
        { title: "التحضير للامتحان", from: 13, to: 16, goal: "Modelltests كاملة بالتوقيت", items: ["٤ Modelltests", "محاكاة Sprechen مع محمد"] }
      ]
    },
    level: "A2",
    target: "B1",
    goal: "تعدّي امتحان Goethe B1 وتبدأ إجراءات الـ Ausbildung",
    exam: "Goethe-Zertifikat B1 — بعد ٤ شهور",
    dailyTime: "ساعة ونص يوميًا (بعد الشغل)",
    startDate: "",                 // سيبه فاضي في الديمو
    blockers: [
      "بتبدأ بحماس وبتقف بعد أسبوعين",
      "مشتتة بين ١٠ مصادر في نفس الوقت",
      "بتخاف تتكلم فبتأجل الـ Sprechen"
    ],
    resources: [
      { title: "Menschen A2 — Kursbuch + Arbeitsbuch", type: "كتاب" },
      { title: "Nicos Weg A2 (DW)", type: "فيديو", url: "https://learngerman.dw.com/" },
      { title: "Easy German", type: "يوتيوب", url: "https://www.youtube.com/@EasyGerman" },
      { title: "Anki — مجموعة كلمات A2", type: "تطبيق" }
    ],
    notionUrl: "",                 // لو عامل له صفحة على Notion حط اللينك هنا
    coachNote: "الأسبوع ده هدفنا مش الكمية، هدفنا إنك متكسريش السلسلة. حتى لو يوم صعب، اعملي أصغر تاسك وخلاص. ولو ما عملتيش حاجة اكتبي السبب بصراحة، مفيش لوم. 💪",
    month: {
      title: "الشهر الأول — تثبيت العادة",
      goals: [
        "مذاكرة ٦ أيام من ٧ كل أسبوع",
        "خلصان Lektion 1–4 من Menschen A2",
        "أول ٤ تسجيلات صوتية Sprechen"
      ]
    },
    weeks: [
      {
        id: "w1",
        title: "الأسبوع ١ — البداية الصغيرة",
        start: "",
        focus: "نبني الروتين: نفس الميعاد كل يوم، ونمسك مصدر واحد بس.",
        days: [
          [ { t: "Menschen A2 — Lektion 1 (Kursbuch)", min: 40, tag: "Lesen" }, { t: "٢٠ كلمة جديدة على Anki", min: 15, tag: "Wortschatz" } ],
          [ { t: "Nicos Weg — حلقة ١ + كتابة ٥ جمل منها", min: 30, tag: "Hören" }, { t: "مراجعة Anki", min: 10, tag: "Review" } ],
          [ { t: "Perfekt mit haben/sein — شرح + تمارين", min: 40, tag: "Grammatik" } ],
          [ { t: "Arbeitsbuch Lektion 1", min: 35, tag: "Schreiben" }, { t: "مراجعة Anki", min: 10, tag: "Review" } ],
          [ { t: "تسجيل صوتي دقيقة: Mein Wochenende", min: 15, tag: "Sprechen" }, { t: "Easy German — حلقة واحدة", min: 20, tag: "Hören" } ],
          [ { t: "يوم خفيف: مراجعة Anki بس", min: 15, tag: "Review" } ],
          [ { t: "مراجعة الأسبوع + كتابة ملخص ٥ سطور", min: 30, tag: "Review" } ]
        ]
      },
      {
        id: "w2",
        title: "الأسبوع ٢ — نثبّت الإيقاع",
        start: "",
        focus: "نفس الروتين + أول تسجيل Sprechen حقيقي. الأولوية: ما نكسرش السلسلة.",
        days: [
          [ { t: "Menschen A2 — Lektion 2 (Kursbuch)", min: 40, tag: "Lesen" }, { t: "٢٠ كلمة جديدة على Anki", min: 15, tag: "Wortschatz" } ],
          [ { t: "Nicos Weg — حلقة ٢ + Shadowing ١٠ دقايق", min: 30, tag: "Hören" }, { t: "مراجعة Anki", min: 10, tag: "Review" } ],
          [ { t: "Dativ — شرح + ١٥ تمرين", min: 40, tag: "Grammatik" }, { t: "مراجعة Anki", min: 10, tag: "Review" } ],
          [ { t: "إيميل قصير: Einladung zum Geburtstag", min: 30, tag: "Schreiben" } ],
          [ { t: "تسجيل صوتي دقيقتين: Meine Familie", min: 20, tag: "Sprechen" }, { t: "Easy German — حلقة واحدة", min: 20, tag: "Hören" } ],
          [ { t: "يوم خفيف: مراجعة Anki بس", min: 15, tag: "Review" } ],
          [ { t: "المراجعة الأسبوعية (في تاب المراجعة)", min: 20, tag: "Review" }, { t: "Arbeitsbuch Lektion 2", min: 30, tag: "Schreiben" } ]
        ]
      }
    ]
  }

  /* ---------------------------------------------------------------------
     ✏️ عميل حقيقي — عدّل البيانات دي وخلاص.
     المعرّف (client1) هو اللي بيظهر في اللينك:  client.html?c=client1
     غيّره لاسم إنجليزي من غير مسافات (مثلًا: ahmed أو sara92).
     ⚠ أي حاجة هنا ممكن أي حد يشوفها لو عرف اللينك، فمتحطش أرقام تليفونات أو بيانات حساسة.
     --------------------------------------------------------------------- */
  ,
  client1: {
    name: "اسم العميل",            // ✏️
    emoji: "🐻",
    age: "",                       // ✏️ مثال: 24
    city: "",                      // ✏️
    job: "",                       // ✏️ شغله أو دراسته
    level: "A1",                   // ✏️ مستواه دلوقتي
    target: "B1",                  // ✏️ المستوى اللي عايز يوصله
    goal: "",                      // ✏️ هدفه في جملة
    exam: "",                      // ✏️ لو فيه امتحان وميعاده
    dailyTime: "",                 // ✏️ مثال: ساعة يوميًا
    startDate: "2026-12-06",       // ✏️ أول يوم متابعة (سنة-شهر-يوم)
    story: "",                     // ✏️ سطرين عنه وعن رحلته مع الألماني
    why: "",                       // ✏️ ليه الألماني
    about: [                       // ✏️ أي معلومات تانية (احذف أو زوّد براحتك)
      { k: "اللي جرّبه قبل كده", v: "" },
      { k: "أحسن وقت للمذاكرة", v: "" }
    ],
    blockers: [],                  // ✏️ الحاجات اللي بتوقّفه
    resources: [],                 // ✏️ { title: "...", type: "كتاب", url: "" }
    notionUrl: "",
    coachNote: "",
    plan: {                        // ✏️ الخطة الكاملة (المراحل)
      title: "خطتك",
      summary: "",
      phases: [
        { title: "المرحلة ١", from: 1, to: 4, goal: "", items: [] },
        { title: "المرحلة ٢", from: 5, to: 8, goal: "", items: [] }
      ]
    },
    month: { title: "الشهر الأول", goals: [] },
    weeks: []                      // ✏️ الأسابيع من coach.html — لحد ما تتحط بيظهر «محمد بيجهّز خطتك»
  }
};
