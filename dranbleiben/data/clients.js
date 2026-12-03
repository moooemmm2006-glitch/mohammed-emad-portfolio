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
     عميل حقيقي — انسخ البلوك ده، شيل علامات الكومنت اللي حواليه وعدّل.
     المعرّف (هنا ahmed) هو اللي بيظهر في اللينك، خليه إنجليزي من غير مسافات.
     ---------------------------------------------------------------------
  ,
  ahmed: {
    name: "أحمد",
    emoji: "🐻",
    level: "A1",
    target: "A2",
    goal: "...",
    exam: "",
    dailyTime: "ساعتين يوميًا",
    startDate: "2026-12-06",
    blockers: [ "..." ],
    resources: [ { title: "...", type: "كتاب" } ],
    notionUrl: "",
    coachNote: "...",
    month: { title: "الشهر الأول", goals: [ "..." ] },
    weeks: [
      { id: "w1", title: "الأسبوع ١", start: "2026-12-06", focus: "...",
        days: [ [ { t: "...", min: 30, tag: "Lesen" } ], [], [], [], [], [], [] ] }
    ]
  }
  */
};
