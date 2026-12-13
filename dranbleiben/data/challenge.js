/* =========================================================================
   تحدي الـ ٧ أيام المجاني — المحتوى كله هنا، عدّل براحتك.
   كل يوم: موضوع + جملة اليوم + ٥ كلمات + ٤ تاسكات (٣٠ دقيقة).
   ⚠ متغيّرش عدد أو ترتيب التاسكات بعد ما ناس تبدأ، لأن العلامات متسجلة بالترتيب.
   ========================================================================= */
window.CHALLENGE = {
  title: "تحدي الـ ٧ أيام",
  minutesPerDay: 30,
  // شهادة الإتمام بتتفتح لما يخلّص النسبة دي من التاسكات
  certificateAt: 80,
  days: [
    {
      de: "Hallo! Ich bin …", ar: "عرّف نفسك",
      phrase: { de: "Ich heiße Ali und ich komme aus Ägypten.", ar: "اسمي علي وأنا من مصر." },
      words: [["heißen", "اسمه"], ["kommen aus", "جاي من"], ["wohnen in", "ساكن في"], ["sprechen", "يتكلم"], ["lernen", "يتعلم"]],
      write: "اكتب ٣ جمل عن نفسك: اسمك، إنت منين، وساكن فين."
    },
    {
      de: "Meine Familie", ar: "عيلتي",
      phrase: { de: "Ich habe einen Bruder und zwei Schwestern.", ar: "عندي أخ واحد وأختين." },
      words: [["die Mutter", "الأم"], ["der Vater", "الأب"], ["der Bruder", "الأخ"], ["die Schwester", "الأخت"], ["die Eltern", "الأهل (الأب والأم)"]],
      write: "اكتب ٣ جمل عن عيلتك: عندك إخوات كام، وأهلك بيشتغلوا إيه."
    },
    {
      de: "Mein Tag", ar: "يومي",
      phrase: { de: "Ich stehe um sieben Uhr auf.", ar: "أنا بصحى الساعة ٧." },
      words: [["aufstehen", "يصحى"], ["frühstücken", "يفطر"], ["arbeiten", "يشتغل"], ["schlafen", "ينام"], ["um … Uhr", "الساعة …"]],
      write: "اكتب ٣ جمل عن يومك: بتصحى إمتى، بتعمل إيه، وبتنام إمتى."
    },
    {
      de: "Essen & Trinken", ar: "الأكل والشرب",
      phrase: { de: "Ich trinke morgens Kaffee.", ar: "أنا بشرب قهوة الصبح." },
      words: [["das Brot", "العيش"], ["der Kaffee", "القهوة"], ["das Wasser", "المية"], ["essen", "ياكل"], ["trinken", "يشرب"]],
      write: "اكتب ٣ جمل: بتاكل إيه الصبح، وبتحب تشرب إيه."
    },
    {
      de: "Meine Stadt", ar: "مدينتي",
      phrase: { de: "Ich wohne in Kairo. Die Stadt ist groß.", ar: "أنا ساكن في القاهرة. المدينة كبيرة." },
      words: [["die Stadt", "المدينة"], ["die Wohnung", "الشقة"], ["groß", "كبير"], ["klein", "صغير"], ["schön", "حلو / جميل"]],
      write: "اكتب ٣ جمل عن مدينتك وشقتك."
    },
    {
      de: "Hobbys", ar: "هواياتي",
      phrase: { de: "Am Wochenende spiele ich gern Fußball.", ar: "في الويك إند بحب ألعب كورة." },
      words: [["spielen", "يلعب"], ["lesen", "يقرا"], ["gern", "بحب (أعمل حاجة)"], ["das Wochenende", "الويك إند"], ["der Sport", "الرياضة"]],
      write: "اكتب ٣ جمل عن هواياتك وبتعمل إيه في الويك إند."
    },
    {
      de: "Wiederholung", ar: "المراجعة الكبيرة",
      phrase: { de: "Ich lerne jeden Tag Deutsch!", ar: "أنا بتعلم ألماني كل يوم!" },
      words: [["jeden Tag", "كل يوم"], ["weitermachen", "يكمّل"], ["schaffen", "ينجح في / يقدر يعمل"], ["stolz", "فخور"], ["dranbleiben", "يفضل مكمّل"]],
      write: "اكتب فقرة من ٥ جمل عن نفسك، من كل اللي اتعلمته في الأسبوع.",
      final: true
    }
  ]
};
