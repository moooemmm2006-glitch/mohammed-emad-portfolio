/* Speaking-rule section: a 3D word card that flips from the English "bridge" word
   to the German word, one everyday word after another. Click to flip by hand. */
(function () {
  "use strict";
  var card = document.getElementById("flipCard");
  var stage = document.getElementById("flipStage");
  if (!card || !stage) return;
  var WORDS = [
    { en: "appointment", say: "Ich hatte ein … appointment?", de: "der Termin", ok: "Ich hatte einen Termin um 10 Uhr. ✓" },
    { en: "rent", say: "Die … rent ist zu hoch.", de: "die Miete", ok: "Die Miete ist zu hoch. ✓" },
    { en: "to apply", say: "Ich will … apply als Pflegekraft.", de: "sich bewerben", ok: "Ich bewerbe mich als Pflegekraft. ✓" },
    { en: "deadline", say: "Die … deadline ist am Freitag.", de: "die Frist", ok: "Die Frist endet am Freitag. ✓" },
    { en: "landlord", say: "Mein … landlord antwortet nicht.", de: "der Vermieter", ok: "Mein Vermieter antwortet nicht. ✓" },
    { en: "receipt", say: "Kann ich ein … receipt haben?", de: "die Quittung", ok: "Kann ich eine Quittung haben? ✓" }
  ];
  var front = card.querySelector(".front"), back = card.querySelector(".back");
  var countEl = document.getElementById("flipCount");
  var i = 0, learned = 0, flipped = false;
  function fill(face, w, keys) { keys.forEach(function (k) { face.querySelector('[data-k="' + k + '"]').textContent = w[k]; }); }
  function flip() {
    flipped = !flipped;
    card.classList.toggle("is-flipped", flipped);
    if (flipped) {
      learned++;
      if (countEl) countEl.textContent = "+" + learned;
      // front is hidden now: load the next English word on it
      setTimeout(function () { i = (i + 1) % WORDS.length; fill(front, WORDS[i], ["en", "say"]); }, 450);
    } else {
      setTimeout(function () { fill(back, WORDS[i], ["de", "ok"]); }, 450);
    }
  }
  card.addEventListener("click", function () { flip(); restart(); });

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timer = null;
  function restart() { if (reduce) return; clearInterval(timer); timer = setInterval(flip, 2600); }
  // only run while visible
  if ("IntersectionObserver" in window && !reduce) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) restart(); else clearInterval(timer); });
    }, { threshold: 0.2 }).observe(stage);
  } else restart();

  // pointer tilt
  if (!reduce && window.matchMedia && matchMedia("(pointer: fine)").matches) {
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      stage.style.setProperty("--rx", (-y * 14).toFixed(2) + "deg");
      stage.style.setProperty("--ry", (x * 18).toFixed(2) + "deg");
    });
    stage.addEventListener("pointerleave", function () { stage.style.removeProperty("--rx"); stage.style.removeProperty("--ry"); });
  }
})();
