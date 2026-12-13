(function () {
  "use strict";

  /* Let :active styles fire on iOS taps */
  document.addEventListener("touchstart", function () {}, { passive: true });

  /* Arrow keys jump to the previous / next game on detail pages */
  document.addEventListener("keydown", function (ev) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || /INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || "")) return;
    if (document.querySelector(".lightbox.open")) return;
    var a = ev.key === "ArrowLeft" ? document.querySelector(".game-pager.prev")
          : ev.key === "ArrowRight" ? document.querySelector(".game-pager.next") : null;
    if (a) window.location.href = a.href;
  });

  /* Header background on scroll */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".main-nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        document.body.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Falling sparkles ✧ */
  var sparkles = document.querySelector(".sparkles");
  if (sparkles && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var lefts = [10, 20, 30, 40, 50, 60, 70, 80, 90, 25, 65];
    lefts.forEach(function (left, i) {
      var s = document.createElement("div");
      s.className = "sparkle";
      s.style.left = left + "%";
      s.style.animationDelay = (i % 4) * 0.75 + "s";
      var inner = document.createElement("span");
      inner.textContent = "✧";
      inner.style.animationDelay = ((i * 1.7) % 8) + "s";
      s.appendChild(inner);
      sparkles.appendChild(s);
    });
  }

  /* Reveal on scroll */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* About: count-up and keyword pop when the photo slides in
     (the slide in/out itself is handled by the scroll FX below). */
  var about = document.querySelector(".about");
  var aboutHooks = null;
  if (about && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var photo = about.querySelector(".about-photo");
    var stats = Array.prototype.map.call(about.querySelectorAll(".stat dd"), function (dd) {
      var m = dd.textContent.trim().match(/^(\d+(?:\.\d+)?)(.*)$/);
      return { dd: dd, raw: dd.textContent, end: m ? parseFloat(m[1]) : null, num: m ? m[1] : "", suffix: m ? m[2] : "" };
    });
    var playing = false, run = 0, timers = [];
    var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
    var countUp = function (st, delay, token) {
      if (st.end === null) return;
      var dur = 650;
      st.dd.textContent = "0" + st.suffix;
      later(function () {
        var t0 = performance.now();
        (function step(t) {
          if (token !== run) return;
          var k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
          st.dd.textContent = Math.round(st.end * ease) + st.suffix;
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      }, delay);
      later(function () { st.dd.textContent = st.num + st.suffix; }, delay + dur + 400);   // always land on the real value
    };
    aboutHooks = {
      el: photo,
      on: function () {
        if (playing) return;
        playing = true; run++;
        about.classList.remove("play"); void about.offsetWidth; about.classList.add("play");
        stats.forEach(function (st, i) { countUp(st, 300 + i * 70, run); });
      },
      off: function () {
        if (!playing) return;
        playing = false; run++;
        timers.forEach(clearTimeout); timers = [];
        about.classList.remove("play");
        stats.forEach(function (st) { st.dd.textContent = st.raw; });
      }
    };
  }

  /* Scroll FX for About / Games / Personal Projects / Contact: staggered fly-in the
     first time each element scrolls into view (no replay when scrolling back),
     except About, which replays after it has fully left the screen. */
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var fxEls = [];
    var tag = function (el, kind, delay) {
      if (!el || el.classList.contains("fx2")) return;
      el.classList.remove("reveal");
      el.classList.add("fx2"); el.setAttribute("data-fx", kind);
      el.style.setProperty("--d", (delay || 0) + "ms");
      fxEls.push(el);
    };
    var cardRows = [], groups = [];
    // play a whole block together once its (untransformed) container is on screen, so
    // pieces that start pushed off-screen by their own offset don't get stuck hidden
    var group = function (root, els, replay) { if (root && els.length) groups.push({ root: root, els: els, replay: replay }); };
    var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

    all(".project-group").forEach(function (g) {
      tag(g.querySelector(".section-title"), "down", 0);
      tag(g.querySelector(".divider"), "draw", 120);
      // cards: column decides direction (left / up / right), row+column decide the stagger
      var cards = all(".card", g), tops = [];
      cards.forEach(function (c) { var t = c.offsetTop; if (tops.indexOf(t) === -1) tops.push(t); });
      cards.forEach(function (c) {
        var rowCards = cards.filter(function (x) { return x.offsetTop === c.offsetTop; });
        var col = rowCards.indexOf(c);
        tag(c, col % 2 ? "card-flip-r" : "card-flip", 60 + col * 140);   // dealt left to right
        if (rowCards[0] === c) cardRows.push(rowCards);   // a row is dealt together
      });
    });

    if (about) {
      var aboutStart = fxEls.length;
      tag(about.querySelector(".about-photo"), "pop", 0);
      all(".about-title .ln", about).forEach(function (ln, i) { tag(ln, "down", 80 + i * 80); });
      tag(about.querySelector(".about-body"), "far-right", 200);
      all(".stat", about).forEach(function (st, i) { tag(st, "right", 280 + i * 60); });
      var aboutEls = fxEls.splice(aboutStart);   // About is handled by its own observer (replays)
    }

    // Game detail pages: About-the-game, Media, prev/next (the hero plays on load in CSS)
    var ga = document.querySelector(".game-about");
    if (ga) {
      tag(ga.querySelector(".big-label"), "left", 0);
      tag(ga.querySelector(".about-line"), "draw", 200);
      tag(ga.querySelector(".game-desc"), "up", 320);
      tag(ga.querySelector(".game-about-text"), "none", 0);
      tag(ga.querySelector(".feature-img"), "feature", 150);
      group(ga.querySelector(".game-about-grid"), all(".fx2", ga), true);   // replays, like the home About
    }
    var gm = document.querySelector(".game-media");
    if (gm) {
      tag(gm.querySelector(".media-title"), "down", 0);
      tag(gm.querySelector(".media-divider"), "draw", 140);
      var items = all(".media-item", gm), cols = gm.querySelector(".media-grid.landscape") ? 2 : 3;
      items.forEach(function (it, i) {
        var col = i % cols;
        tag(it, col === 0 ? "media-l" : col === cols - 1 ? "media-r" : "media-c", 80 + col * 130);
      });
      tag(gm.querySelector(".game-pager.prev"), "left", 0);
      tag(gm.querySelector(".game-pager.next"), "right", 0);
    }

    var contact = document.querySelector(".contact");
    if (contact) {
      tag(contact.querySelector(".find-title"), "down", 0);
      tag(contact.querySelector(".map"), "left", 120);
      tag(contact.querySelector(".contact-title"), "down", 0);
      all(".contact-list li", contact).forEach(function (li, i) { tag(li, "left", 80 + i * 90); });
      tag(contact.querySelector(".form-card"), "form", 150);
      all(".form-kicker, .form-title, .form-sub, .field, .form-actions", contact).forEach(function (el, i) {
        tag(el, "up", el.classList.contains("form-actions") ? 380 : 300 + i * 45);   // Send button comes in early
      });
    }

    var fio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.intersectionRatio < 0.25) return;
        en.target.classList.add("fx-in"); fio.unobserve(en.target);   // plays once, stays put afterwards
      });
    }, { threshold: [0, 0.25], rootMargin: "-6% 0px -6% 0px" });
    var grouped = [];
    groups.forEach(function (g) { grouped = grouped.concat(g.els); });
    var gio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        groups.forEach(function (g) {
          if (g.root !== en.target) return;
          g.els.forEach(function (el) { el.classList.add("fx-in"); });
          if (!g.replay) gio.unobserve(en.target);
        });
      });
    }, { rootMargin: "0px 0px -15% 0px" });
    // replaying groups reset only once they have fully left the screen
    var gout = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) return;
        groups.forEach(function (g) { if (g.root === en.target) g.els.forEach(function (el) { el.classList.remove("fx-in"); }); });
      });
    });
    groups.forEach(function (g) { gio.observe(g.root); if (g.replay) gout.observe(g.root); });
    fxEls.forEach(function (el) { if (grouped.indexOf(el) === -1 && (!el.hasAttribute("data-fx") || el.getAttribute("data-fx").indexOf("card-flip") !== 0)) fio.observe(el); });

    // Game cards: a flipped-back card's box is squashed and pushed down, so an observer
    // would fire late or never. Check each row's real (untransformed) layout position instead.
    var rowTop = function (row) {
      var c = row[0], p = c.offsetParent;
      return (p ? p.getBoundingClientRect().top : 0) + c.offsetTop;
    };
    var checkRows = function () {
      cardRows = cardRows.filter(function (row) {
        if (rowTop(row) > window.innerHeight * 0.88) return true;
        row.forEach(function (c) { c.classList.add("fx-in"); });
        return false;
      });
      if (!cardRows.length) { window.removeEventListener("scroll", onRowScroll); window.removeEventListener("resize", onRowScroll); }
    };
    var rowTick = false;
    var onRowScroll = function () { if (!rowTick) { rowTick = true; requestAnimationFrame(function () { rowTick = false; checkRows(); }); } };
    window.addEventListener("scroll", onRowScroll, { passive: true });
    window.addEventListener("resize", onRowScroll);
    checkRows();

    // About is the exception: plays when it comes in, resets once it has fully left
    // the screen, and plays again on the way back.
    if (about && aboutEls.length) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.intersectionRatio >= 0.3) {
            aboutEls.forEach(function (el) { el.classList.add("fx-in"); });
            if (aboutHooks) aboutHooks.on();
          } else if (!en.isIntersecting) {
            aboutEls.forEach(function (el) { el.classList.remove("fx-in"); });
            if (aboutHooks) aboutHooks.off();
          }
        });
      }, { threshold: [0, 0.3] }).observe(about);
    }
  }

  /* Lightbox for screenshots */
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-lightbox]"));
  if (items.length) {
    var lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.innerHTML =
      '<button class="lb-close" aria-label="Close">×</button>' +
      '<button class="lb-prev" aria-label="Previous">‹</button>' +
      '<img alt="">' +
      '<button class="lb-next" aria-label="Next">›</button>';
    document.body.appendChild(lb);
    var img = lb.querySelector("img");
    var idx = 0;
    var lastFocus = null;

    function show(i) {
      idx = (i + items.length) % items.length;
      img.src = items[idx].getAttribute("data-lightbox");
      img.alt = items[idx].getAttribute("aria-label") || "";
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
      lb.querySelector(".lb-close").focus();
    }
    function close() {
      lb.classList.remove("open");
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }
    items.forEach(function (el, i) {
      el.addEventListener("click", function () { open(i); });
    });
    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-prev").addEventListener("click", function () { show(idx - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
  }

  /* Contact form
     - If data-endpoint is set (FormSubmit / Formspree URL), the form is sent there in the background.
     - Otherwise it opens the visitor's email app with the message pre-filled. */
  var form = document.querySelector("#contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = form.querySelector("button[type=submit]");
      if (btn.disabled) return;
      if (!form.reportValidity()) return;
      var data = new FormData(form);
      var endpoint = form.getAttribute("data-endpoint");
      if (endpoint) {   // FormSubmit options: email subject line, no captcha page, plain table layout
        data.set("_subject", data.get("subject") ? "Portfolio: " + data.get("subject") : "New message from your portfolio");
        data.set("_captcha", "false");
        data.set("_template", "table");
      }

      if (!endpoint) {
        var to = form.getAttribute("data-email");
        var subject = data.get("subject") || "Hello from your portfolio";
        var body = data.get("message") + "\n\n— " + data.get("name") + " (" + data.get("email") + ")";
        window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
        status.textContent = "Thanks! I'll respond to you soon ^^!";
        status.className = "form-status ok";
        btn.disabled = true;   // sent: keep the button greyed out
        return;
      }

      // show the thank-you right away and send in the background
      btn.disabled = true;
      status.textContent = "Thanks! I'll respond to you soon ^^!";
      status.className = "form-status ok";
      fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function () { form.reset(); })
        .catch(function () {   // only a real network failure undoes it, so they can retry
          status.textContent = "Oops! Something went wrong while submitting the form.";
          status.className = "form-status err";
          btn.disabled = false;
        });
    });
  }
})();
