/* =========================================================================
   إعدادات موقع كوتش فتحي خالد — عدّل هنا بس
   ========================================================================= */
window.FK_CONFIG = {
  coachName: "فتحي خالد",
  coachNameEn: "Coach Fathy Khaled",
  title: "كوتش تغذية وتدريب أونلاين",
  yearsExperience: 3,

  // رقم الواتساب بالصيغة الدولية من غير + ولا مسافات (غيّره لرقم الكوتش)
  whatsapp: "201094529338",

  social: {
    instagram: "",
    facebook: "",
    tiktok: ""
  },

  // الباقات: سيب السعر فاضي "" عشان يظهر "اسأل عن السعر"
  packages: [
    { name: "باقة الشهر", months: 1, price: "", features: ["خطة تمرين", "نظام غذائي", "متابعة أسبوعية"] },
    { name: "باقة التحوّل", months: 3, price: "", featured: true, features: ["خطة تمرين بتتحدّث كل شهر", "نظام غذائي مرن", "متابعة أسبوعية + واتساب", "قياسات وجراف تقدّم"] },
    { name: "باقة الـ 5 شهور", months: 5, price: "", features: ["كل مميزات باقة التحوّل", "هدف واضح لآخر المدة", "أولوية في الرد"] }
  ],
  currency: "ج.م",

  /* ---------- قاعدة البيانات (Supabase) ----------
     لو سبتهم فاضيين الموقع بيشتغل "وضع تجريبي": البيانات بتتحفظ على الجهاز بس.
     لما تحطهم (شوف README.md) الكوتش والعملاء يشوفوا نفس البيانات من أي مكان. */
  supabaseUrl: "https://pfglqqbvzxajjnpxgcya.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmZ2xxcWJ2enhhampucHhnY3lhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNjY0NTUsImV4cCI6MjExMjg0MjQ1NX0.2PTIO2wkVyiMfdqLVghPrAVONz3e9rlcPqtnWyADDh0"
};
