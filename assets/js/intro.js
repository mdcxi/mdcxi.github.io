/* Intro screen ("Girl Makes Games" loading), home page only.
   Shows on the first visit in a tab and on every reload (F5); skipped when
   coming back to the home page from another page of the site.
   While it is up the page can't scroll; scrolling comes back only after the
   panel has fully slid away. */
(function () {
  "use strict";
  var root = document.documentElement;
  var loader = document.querySelector(".press-start");
  if (!loader) return;
  if (!root.classList.contains("ps-on")) { loader.remove(); return; }

  /* ---- lock scrolling (wheel, touch, keys) and start from the top ---- */
  try { history.scrollRestoration = "manual"; } catch (e) {}
  window.scrollTo(0, 0);
  root.classList.add("is-loading");
  var SCROLL_KEYS = { " ": 1, ArrowUp: 1, ArrowDown: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1 };
  var block = function (e) { e.preventDefault(); };
  var blockKeys = function (e) { if (SCROLL_KEYS[e.key]) e.preventDefault(); };
  window.addEventListener("wheel", block, { passive: false });
  window.addEventListener("touchmove", block, { passive: false });
  window.addEventListener("keydown", blockKeys);
  var unlock = function () {
    window.removeEventListener("wheel", block);
    window.removeEventListener("touchmove", block);
    window.removeEventListener("keydown", blockKeys);
    root.classList.remove("is-loading", "ps-on");
  };

  /* ---- title letters drop in one by one ---- */
  var title = loader.querySelector(".ps-title"), k = 0;
  (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split("").forEach(function (ch) {
          if (ch === " ") { frag.appendChild(document.createTextNode(" ")); return; }
          var s = document.createElement("span");
          s.className = "ps-ch"; s.textContent = ch; s.style.animationDelay = (350 + k++ * 45) + "ms";
          frag.appendChild(s);
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) split(n);
    });
  })(title);

  /* ---- progress: runs on a timer, but waits for the page to finish loading ---- */
  var bar = loader.querySelector(".ps-bar");
  var fill = loader.querySelector(".ps-fill");
  var pct = loader.querySelector(".ps-pct");
  var loaded = document.readyState === "complete";
  window.addEventListener("load", function () { loaded = true; });
  setTimeout(function () { loaded = true; }, 6000);   // never wait forever
  var p = 0;
  // show the dot spinner until the picture and the display font are ready, then play the scene
  var art = loader.querySelector(".ps-art img");
  var shown = false;
  var showScene = function () {
    if (shown) return;
    shown = true;
    loader.classList.add("art-ready");
    runBar();
  };
  var waits = [];
  if (art && !art.complete) waits.push(new Promise(function (res) { art.addEventListener("load", res); art.addEventListener("error", res); }));
  if (document.fonts && document.fonts.load) waits.push(document.fonts.load('40px "Ice Cream Man"').catch(function () {}));
  Promise.all(waits).then(showScene);
  setTimeout(showScene, 5000);   // never wait forever

  function runBar() { setTimeout(function () {
    var timer = setInterval(function () {
      var cap = loaded ? 100 : 90;
      p = Math.min(cap, p + 1.2 + Math.random() * 3);   // ~2.5s to fill
      fill.style.width = p + "%";
      bar.style.setProperty("--p", p + "%");
      pct.textContent = Math.round(p) + "%";
      if (p >= 100) {
        clearInterval(timer);
        setTimeout(start, 450);   // full bar: slide the screen away by itself
      }
    }, 70);
  }, 1000); }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    try { sessionStorage.setItem("hc_intro", "1"); } catch (e) {}
    loader.classList.add("leave");
    var done = function () { loader.remove(); unlock(); };
    loader.addEventListener("transitionend", function (e) { if (e.target === loader) done(); });
    setTimeout(function () { if (loader.isConnected) done(); }, 1200);   // fallback
  }
})();
