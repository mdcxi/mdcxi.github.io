/* ==========================================================================
   Game layer: Press Start screen, custom cursor, XP / level bar,
   achievements and 8-bit sound effects.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var isHome = document.body.classList.contains("page-home");
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("hc_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("hc_" + k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------------- 8-bit sound (WebAudio, no files) ---------------- */
  var ctx = null;
  var soundOn = store.get("sound", false);
  function blip(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(vol || 0.05, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch (e) {}
  }
  function jingle(notes) {
    notes.forEach(function (n, i) { setTimeout(function () { blip(n, 0.12, "square", 0.05); }, i * 90); });
  }
  var sfx = {
    click: function () { blip(880, 0.07); },
    hover: function () { blip(1320, 0.03, "square", 0.02); },
    levelUp: function () { jingle([523, 659, 784, 1047]); },
    achievement: function () { jingle([784, 988, 1175, 1568, 1175, 1568]); },
    start: function () { jingle([392, 523, 659, 784]); }
  };

  /* ---------------- HUD: XP bar + sound toggle ---------------- */
  var hud = document.createElement("div");
  hud.className = "hud";
  hud.innerHTML =
    '<div class="hud-xp" aria-hidden="true">' +
      '<span class="hud-lv">LV <b>1</b></span>' +
      '<span class="hud-bar"><i></i></span>' +
      '<span class="hud-pct">0%</span>' +
    '</div>' +
    '<button class="hud-sound" type="button" aria-pressed="false"></button>';
  document.body.appendChild(hud);
  var lvEl = hud.querySelector(".hud-lv b");
  var barEl = hud.querySelector(".hud-bar i");
  var pctEl = hud.querySelector(".hud-pct");
  var soundBtn = hud.querySelector(".hud-sound");

  function renderSound() {
    soundBtn.textContent = soundOn ? "♪ SFX ON" : "♪ SFX OFF";
    soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    soundBtn.setAttribute("aria-label", soundOn ? "Turn sound effects off" : "Turn sound effects on");
  }
  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    store.set("sound", soundOn);
    renderSound();
    if (soundOn) sfx.start();
  });
  renderSound();

  function onScrollXP() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
    barEl.style.width = (p * 100).toFixed(1) + "%";
    pctEl.textContent = Math.round(p * 100) + "%";
  }
  window.addEventListener("scroll", onScrollXP, { passive: true });
  window.addEventListener("resize", onScrollXP);
  onScrollXP();

  /* ---------------- Toasts (level up / achievement) ---------------- */
  var toastBox = document.createElement("div");
  toastBox.className = "toasts";
  toastBox.setAttribute("aria-live", "polite");
  document.body.appendChild(toastBox);
  function toast(kind, title, text) {
    var t = document.createElement("div");
    t.className = "toast toast-" + kind;
    t.innerHTML = '<span class="toast-icon" aria-hidden="true">' + (kind === "level" ? "▲" : "★") + "</span>" +
      '<span><small></small><strong></strong></span>';
    t.querySelector("small").textContent = kind === "level" ? "LEVEL UP!" : "ACHIEVEMENT UNLOCKED";
    t.querySelector("strong").textContent = title + (text ? " — " + text : "");
    toastBox.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 400); }, 3600);
  }

  /* ---------------- Levels (home sections) ---------------- */
  var level = 1;
  var levelSections = document.querySelectorAll("[data-level]");
  if ("IntersectionObserver" in window && levelSections.length) {
    var lio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var lv = parseInt(e.target.getAttribute("data-level"), 10);
        if (lv > level) {
          level = lv;
          lvEl.textContent = lv === 5 ? "MAX" : lv;
          hud.classList.remove("pulse"); void hud.offsetWidth; hud.classList.add("pulse");
          toast("level", "LV " + (lv === 5 ? "MAX" : lv), e.target.getAttribute("data-level-name"));
          sfx.levelUp();
        }
      });
    }, { threshold: 0.25 });
    levelSections.forEach(function (s) { lio.observe(s); });
  }

  /* ---------------- Achievements ---------------- */
  var unlocked = store.get("achievements", {});
  function unlock(id, title, text) {
    if (unlocked[id]) return;
    unlocked[id] = Date.now();
    store.set("achievements", unlocked);
    setTimeout(function () { toast("achievement", title, text); sfx.achievement(); }, 600);
  }
  var total = parseInt(document.body.getAttribute("data-total-games") || "18", 10);
  var slug = document.body.getAttribute("data-game");
  var seen = store.get("seen", []);
  if (slug && seen.indexOf(slug) === -1) { seen.push(slug); store.set("seen", seen); }
  if (seen.length >= 1) unlock("explorer", "Explorer", "opened your first game");
  if (seen.length >= 5) unlock("collector", "Collector", "viewed 5 games");
  if (seen.length >= total) unlock("completionist", "Completionist", "viewed all " + total + " projects");

  var counter = document.querySelector("[data-seen-counter]");
  if (counter) counter.textContent = Math.min(seen.length, total) + "/" + total;
  document.querySelectorAll(".card[data-slug]").forEach(function (c) {
    if (seen.indexOf(c.getAttribute("data-slug")) !== -1) c.classList.add("is-seen");
  });

  var form = document.querySelector("#contact-form");
  if (form) form.addEventListener("submit", function () {
    setTimeout(function () {
      if (document.querySelector(".form-status.ok")) unlock("party", "Party Invite", "sent a message");
    }, 50);
  });

  /* ---------------- Sound on interactions ---------------- */
  document.addEventListener("click", function (e) {
    if (e.target.closest("a, button") && !e.target.closest(".hud-sound")) sfx.click();
  });
  document.querySelectorAll(".card, .dl-btn, .play-btn").forEach(function (el) {
    el.addEventListener("mouseenter", sfx.hover);
  });

  /* ---------------- Custom cursor + click sparks ---------------- */
  if (finePointer && !reduceMotion) {
    document.documentElement.classList.add("has-cursor");
    var dot = document.createElement("div"); dot.className = "cursor-dot";
    var ring = document.createElement("div"); ring.className = "cursor-ring";
    document.body.appendChild(dot); document.body.appendChild(ring);
    var mx = -100, my = -100, rx = -100, ry = -100;
    document.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = "translate(" + mx + "px," + my + "px)";
      var t = e.target;
      var hot = t.closest && t.closest("a, button:not(:disabled), [data-lightbox], label");
      var text = t.closest && t.closest("input, textarea");
      ring.classList.toggle("hot", !!hot);
      ring.classList.toggle("hide", !!text);
      dot.classList.toggle("hide", !!text);
    });
    document.addEventListener("mouseleave", function () { ring.classList.add("hide"); dot.classList.add("hide"); });
    document.addEventListener("mouseenter", function () { ring.classList.remove("hide"); dot.classList.remove("hide"); });
    (function loop() {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ring.style.transform = "translate(" + rx + "px," + ry + "px)";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mousedown", function (e) {
      ring.classList.add("down");
      for (var i = 0; i < 6; i++) {
        var s = document.createElement("span");
        s.className = "spark"; s.textContent = "✧";
        var a = (Math.PI * 2 * i) / 6 + Math.random() * 0.5, d = 26 + Math.random() * 18;
        s.style.left = e.clientX + "px"; s.style.top = e.clientY + "px";
        s.style.setProperty("--dx", Math.cos(a) * d + "px");
        s.style.setProperty("--dy", Math.sin(a) * d + "px");
        document.body.appendChild(s);
        setTimeout(function (el) { el.remove(); }.bind(null, s), 650);
      }
    });
    document.addEventListener("mouseup", function () { ring.classList.remove("down"); });
  }

  /* ---------------- Press Start screen (home, once per session) ---------------- */
  var loader = document.querySelector(".press-start");
  if (loader) {
    var seenIntro = false;
    try {
      // show on the first visit in a tab and on every reload (F5); skip when coming back from another page
      var nav = performance.getEntriesByType("navigation")[0];
      seenIntro = sessionStorage.getItem("hc_intro") === "1" && !(nav && nav.type === "reload");
    } catch (e) {}
    if (seenIntro || reduceMotion) {
      loader.remove();
    } else {
      document.documentElement.classList.add("is-loading");
      var fill = loader.querySelector(".ps-fill");
      var pct = loader.querySelector(".ps-pct");
      var ready = false, p = 0;
      var timer = setInterval(function () {
        p = Math.min(100, p + 4 + Math.random() * 9);
        fill.style.width = p + "%";
        pct.textContent = Math.round(p) + "%";
        if (p >= 100) {
          clearInterval(timer);
          ready = true;
          loader.classList.add("ready");
          setTimeout(start, 2600);   // auto-start if the visitor waits
        }
      }, 70);
      function start() {
        if (!loader.isConnected) return;
        try { sessionStorage.setItem("hc_intro", "1"); } catch (e) {}
        sfx.start();
        loader.classList.add("leave");
        document.documentElement.classList.remove("is-loading");
        setTimeout(function () { loader.remove(); }, 650);
      }
      function onInput(e) {
        if (!ready) return;
        if (e.type === "keydown" && (e.metaKey || e.ctrlKey)) return;
        document.removeEventListener("keydown", onInput);
        loader.removeEventListener("click", onInput);
        start();
      }
      document.addEventListener("keydown", onInput);
      loader.addEventListener("click", onInput);
    }
  }
})();
