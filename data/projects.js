/* =========================================================================
   المشاريع — Projects
   لإضافة مشروع جديد: انسخ مشروعًا كاملًا من { إلى } والصقه في أول القائمة
   (أول مشروع في القائمة يظهر أولًا في الموقع)، ثم عدّل البيانات.
   صفحة دراسة الحالة تُنشأ تلقائيًا على الرابط: project.html?p=slug

   ملاحظات:
   - slug: اسم قصير بالإنجليزي بدون مسافات (يُستخدم في الرابط وفي اسم مجلد الصور)
   - أي نص يمكن كتابته بلغة واحدة فقط "نص" أو بلغتين { ar: "...", en: "..." }
   - url: رابط الموقع الحقيقي. لو تركته فارغًا "" سيختفي زر "زيارة الموقع"
   - brief و year اختياريان: لو تركتهما "" لن يظهرا في صفحة المشروع
   - الصور: ضعها في assets/projects/<slug>/ (التفاصيل في README.md)
   - mobile: صورة 1600×1000 تعرض الموقع على الموبايل (اختيارية)
   ========================================================================= */
window.PROJECTS = [
  {
    slug: "coach-fathy-khaled",
    service: "business",
    name: "Coach Fathy Khaled",
    url: "https://coachfathykhaled.vercel.app/",
    year: "",
    color: "#C6F432",

    type: { ar: "منصة تدريب ومتابعة أونلاين لمدرب لياقة", en: "Online coaching & client-tracking platform" },
    summary: {
      ar: "موقع ومنصة متابعة للكوتش فتحي خالد: تدريب وتغذية أونلاين، ولوحة خاصة لكل عميل بأرقامه.",
      en: "A website and tracking platform for Coach Fathy Khaled: online training and nutrition, with a private dashboard for every client."
    },

    idea: {
      ar: "يقدّم الكوتش فتحي خالد تدريبًا وتغذية أونلاين، واحتاج إلى أكثر من صفحة تعريفية: مكان يقنع العميل الجديد بنتائج حقيقية، ويتابع منه كل عميل أسبوعًا بأسبوع. بنيت له موقعًا داكنًا وقويًا بطابع رياضي، يعرض نتائج عملائه من رسائل الواتساب كما هي، والباقات، ولوحة خاصة لكل عميل بكود سري يرى فيها وزنه ونسبة وصوله للهدف وخطته، ولوحة للكوتش يدير منها عملاءه.",
      en: "Coach Fathy Khaled offers online training and nutrition, and he needed more than a simple landing page: a place that convinces new clients with real results, and lets him follow every client week by week. I built him a bold, dark, sporty site with his clients’ real WhatsApp results, his packages, a private dashboard for each client behind a secret code — weight graph, progress to goal and the plan — and a coach panel to manage everyone."
    },
    brief: "",
    built: {
      ar: [
        "تصميم داكن بطابع رياضي ولون مميز للعلامة",
        "واجهة تحكي قصة «قبل وبعد» بالأرقام والرسوم البيانية",
        "قسم نتائج حقيقية من رسائل العملاء على الواتساب",
        "لوحة متابعة خاصة لكل عميل بكود سري: الوزن، نسبة الوصول للهدف، الخطة، والمتابعة الأسبوعية",
        "صفحة دخول للكوتش لإدارة العملاء وكتابة الملاحظات",
        "الباقات وخطوات الاشتراك، والتواصل المباشر عبر واتساب",
        "متجاوب بالكامل ومصمّم للموبايل أولًا"
      ],
      en: [
        "Dark, sporty design with a signature brand color",
        "A “before & after” hero told with numbers and charts",
        "Real results section from clients’ WhatsApp messages",
        "Private client dashboard behind a secret code: weight, progress to goal, the plan and weekly check-ins",
        "Coach login to manage clients and leave notes",
        "Packages, how-it-works steps and direct WhatsApp contact",
        "Fully responsive, designed mobile-first"
      ]
    },

    cover: "assets/projects/coach-fathy-khaled/cover.jpg",
    screenshots: [
      "assets/projects/coach-fathy-khaled/shot-1.jpg",
      "assets/projects/coach-fathy-khaled/shot-2.jpg",
      "assets/projects/coach-fathy-khaled/shot-3.jpg"
    ],
    mobile: "assets/projects/coach-fathy-khaled/mobile.jpg"
  },

  {
    slug: "dranbleiben",
    service: "landing",
    name: "Dranbleiben",
    url: "https://mohammed-emad-portfolio-dranbleiben.vercel.app/",
    year: "",
    color: "#1F4D3A",

    type: { ar: "موقع خدمة متابعة لتعلّم الألمانية", en: "German accountability-coaching website" },
    summary: {
      ar: "موقع لخدمة متابعة يومية في تعلّم الألمانية: نظام واضح، وتقويم حيّ، وصفحة خاصة لكل عميل.",
      en: "A site for a daily German accountability service: a clear system, a live calendar and a private page for every client."
    },

    idea: {
      ar: "كلمة Dranbleiben بالألمانية تعني «استمر ولا تتوقف». الفكرة أن مشكلة أغلب المتعلمين ليست في المحتوى، بل في الاستمرار. لذلك كان على الموقع أن يشرح هذه المشكلة بالأرقام، ويعرض نظام متابعة واضحًا يوميًا وأسبوعيًا وشهريًا، ويمنح كل عميل صفحة خاصة يتابع فيها تقدّمه. والنتيجة: هوية خضراء دافئة، ورسوم بيانية ثلاثية الأبعاد، وتقويم يبدأ الخطة من اليوم، وتراكر على طريقة Notion مصمّم للألمانية.",
      en: "Dranbleiben is German for “keep going.” The idea: most learners don’t lack content, they lack consistency. So the site had to prove that with numbers, present a clear daily, weekly and monthly follow-up system, and give every client a private page to track their progress. The result is a warm green identity with 3D charts, a live calendar that starts the plan from today, and a Notion-style tracker built for German."
    },
    brief: "",
    built: {
      ar: [
        "هوية بصرية خاصة ورسوم بيانية ثلاثية الأبعاد تشرح المشكلة",
        "مقارنة «لوحدك» و«مع متابعة» واقتباسات ملهمة",
        "نظام متابعة بثلاث طبقات: يومي وأسبوعي وشهري",
        "تقويم حيّ يبدأ الخطة من يوم زيارة العميل",
        "تراكر مذاكرة على طريقة Notion مع صفحة تجريبية",
        "صفحة خاصة لكل عميل بكود، ودليل للعملاء",
        "قسم فيديو، وباقة واحدة واضحة بالسعر، وأسئلة شائعة"
      ],
      en: [
        "Custom visual identity with 3D charts that explain the problem",
        "“Alone vs. with follow-up” comparison and motivating quotes",
        "A three-layer follow-up system: daily, weekly and monthly",
        "A live calendar that starts the plan on the day the client visits",
        "A Notion-style study tracker with a demo page",
        "A private page for every client behind a code, plus a clients directory",
        "Video section, one clear package with pricing, and FAQ"
      ]
    },

    cover: "assets/projects/dranbleiben/cover.jpg",
    screenshots: [
      "assets/projects/dranbleiben/shot-1.jpg",
      "assets/projects/dranbleiben/shot-2.jpg",
      "assets/projects/dranbleiben/shot-3.jpg"
    ],
    mobile: "assets/projects/dranbleiben/mobile.jpg"
  },

  {
    slug: "mad-watches",
    service: "business",
    name: "Mad Watches",
    url: "https://mad-watches.vercel.app/",
    year: "",
    color: "#2B5A8C",        // لون خلفية الصورة المؤقتة فقط (يظهر لو صورة ناقصة)

    type: { ar: "متجر إلكتروني", en: "E-commerce store" },
    summary: {
      ar: "متجر إلكتروني للساعات في مصر — «⁨Beauty & Simplicity⁩».",
      en: "Online watch store in Egypt — “Beauty & Simplicity.”"
    },

    idea: {
      ar: "متجر إلكتروني للساعات في مصر، مبني حول شعار العلامة «⁨Beauty & Simplicity⁩»: تصميم هادئ ونظيف يجعل الساعة هي البطل، وطلب سهل من السلة أو عبر واتساب.",
      en: "An online watch store in Egypt, built around the brand’s tagline, “Beauty & Simplicity”: a calm, clean design that lets the watch take center stage, with easy ordering from the cart or on WhatsApp."
    },
    brief: "",
    built: {
      ar: [
        "تصميم نظيف وهادئ يعبّر عن شعار العلامة",
        "صفحة المتجر لتصفّح الساعات",
        "صفحة لكل منتج بالصور والسعر والتفاصيل",
        "سلة مشتريات",
        "الطلب والتواصل عبر واتساب",
        "دعم اللغتين العربية والإنجليزية"
      ],
      en: [
        "Clean, calm design that reflects the brand’s tagline",
        "Shop page to browse the watches",
        "A page for every product with photos, price, and details",
        "Shopping cart",
        "WhatsApp ordering and chat",
        "Arabic and English support"
      ]
    },

    cover: "assets/projects/mad-watches/cover.jpg",
    screenshots: [
      "assets/projects/mad-watches/shot-1.jpg",
      "assets/projects/mad-watches/shot-2.jpg",
      "assets/projects/mad-watches/shot-3.jpg"
    ],
    mobile: "assets/projects/mad-watches/mobile.jpg"
  },

  {
    slug: "ahmed-ark",
    service: "portfolio",
    name: "Ahmed Ark",
    url: "https://motion-portfolio-umber.vercel.app/",
    year: "",
    color: "#7C4DFF",

    type: { ar: "موقع شخصي لمونتير وموشن ديزاينر", en: "Portfolio for a video editor & motion designer" },
    summary: {
      ar: "بورتفوليو سينمائي لأحمد آرك، مونتير وموشن ديزاينر متخصص في After Effects.",
      en: "A cinematic portfolio for Ahmed Ark, a video editor and motion designer specializing in After Effects."
    },

    idea: {
      ar: "بورتفوليو سينمائي لأحمد آرك، المونتير والموشن ديزاينر المتخصص في After Effects، يعرض أعماله في الفيديو لعملاء من كل أنحاء العالم — بتصميم داكن مستوحى من السينما يترك الأعمال تتحدث عن نفسها.",
      en: "A cinematic portfolio for Ahmed Ark, a video editor and motion designer specializing in After Effects, built to showcase his video work to clients worldwide — with a dark, film-inspired design that lets the work speak for itself."
    },
    brief: "",
    built: {
      ar: [
        "تصميم داكن وسينمائي يناسب عالم الموشن والفيديو",
        "معرض فيديو مع تصفية الأعمال حسب الفئة (موشن جرافيك، إعلانات، ريلز للسوشيال ميديا)",
        "صفحة مخصصة لكل مشروع",
        "قسم «عنّي» مع أدواته (After Effects، Premiere، DaVinci Resolve وغيرها)",
        "قسم الخدمات",
        "نموذج تواصل يرسل الطلب مباشرة إلى واتساب، مع خانات لنوع المشروع والميزانية",
        "دعم اللغتين العربية والإنجليزية"
      ],
      en: [
        "Dark, cinematic design that fits the motion and video industry",
        "Video showcase with work filtered by category (Motion Graphics, Commercials / Ads, Social Media Reels)",
        "A dedicated page for each project",
        "About section with his toolkit (After Effects, Premiere, DaVinci Resolve, and more)",
        "Services section",
        "Contact form that sends the inquiry straight to WhatsApp, with project type and budget fields",
        "Arabic and English support"
      ]
    },

    cover: "assets/projects/ahmed-ark/cover.jpg",
    screenshots: [
      "assets/projects/ahmed-ark/shot-1.jpg",
      "assets/projects/ahmed-ark/shot-2.jpg",
      "assets/projects/ahmed-ark/shot-3.jpg"
    ],
    mobile: "assets/projects/ahmed-ark/mobile.jpg"
  }
];
