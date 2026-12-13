/* Intro screen ("Girl Makes Games" loading + PRESS START), home page only.
   Shows on the first visit in a tab and on every reload (F5); skipped when
   coming back to the home page from another page of the site. */
(function () {
  "use strict";
  var loader = document.querySelector(".press-start");
  if (!loader) return;
  if (!document.documentElement.classList.contains("ps-on")) { loader.remove(); return; }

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
    document.removeEventListener("keydown", onInput);
    loader.classList.add("leave");
    document.documentElement.classList.remove("is-loading");
    setTimeout(function () { loader.remove(); document.documentElement.classList.remove("ps-on"); }, 650);
  }
  function onInput(e) {
    if (!ready) return;
    if (e.type === "keydown" && (e.metaKey || e.ctrlKey)) return;
    start();
  }
  document.addEventListener("keydown", onInput);
  loader.addEventListener("click", onInput);
})();
