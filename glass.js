/* ============================================================
   SellerOpsHQ — shared glass UI behaviour
   Theme switcher · animated orbs · GSAP Flip tab stage · reveals
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var THEMES = ["aurora", "emerald", "sunset", "cyber", "obsidian"];
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var hasGsap = typeof window.gsap !== "undefined";
  var hasFlip = hasGsap && typeof window.Flip !== "undefined";

  if (hasFlip) {
    try { gsap.registerPlugin(Flip); } catch (e) { hasFlip = false; }
  }

  /* ---------- Theme ---------- */
  function readTheme() {
    try { return localStorage.getItem("sellerops-theme"); } catch (e) { return null; }
  }
  function saveTheme(name) {
    try { localStorage.setItem("sellerops-theme", name); } catch (e) {}
  }

  function applyTheme(name, animate) {
    if (THEMES.indexOf(name) === -1) name = "aurora";
    root.setAttribute("data-theme", name);
    var dots = document.querySelectorAll("[data-theme-set]");
    for (var i = 0; i < dots.length; i++) {
      var on = dots[i].getAttribute("data-theme-set") === name;
      dots[i].classList.toggle("is-active", on);
      dots[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    if (animate && hasGsap && !reduced) {
      var flash = document.getElementById("themeFlash");
      if (flash) gsap.fromTo(flash, { opacity: 0.85 }, { opacity: 0, duration: 0.9, ease: "power2.out" });
    }
  }

  /* ---------- Orbs ---------- */
  function initOrbs() {
    if (!hasGsap || reduced) return;
    if (!document.querySelector(".orb")) return;
    gsap.to(".orb-1", { x: 120, y: 90, scale: 1.14, duration: 16, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.to(".orb-2", { x: -140, y: 120, scale: 1.1, duration: 19, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.to(".orb-3", { x: 100, y: -120, scale: 1.18, duration: 22, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.to(".orb-4", { x: -90, y: -90, scale: 1.15, duration: 17, repeat: -1, yoyo: true, ease: "sine.inOut" });
  }

  /* ---------- Tab stage with GSAP Flip ---------- */
  function initTabs() {
    var stage = document.querySelector(".stage");
    var tabButtons = Array.prototype.slice.call(document.querySelectorAll(".tab[data-tab]"));
    if (!stage || !tabButtons.length) return;

    var cards = Array.prototype.slice.call(stage.querySelectorAll(".card[data-tabs]"));
    var glider = document.querySelector(".tab-glider");
    var tabsBox = document.querySelector(".tabs");
    var current = stage.getAttribute("data-tab") || "calc";

    function hasTab(card, tab) {
      return (" " + (card.getAttribute("data-tabs") || "") + " ").indexOf(" " + tab + " ") !== -1;
    }

    function moveGlider(animate) {
      var active = null;
      for (var i = 0; i < tabButtons.length; i++) {
        if (tabButtons[i].getAttribute("data-tab") === current) { active = tabButtons[i]; break; }
      }
      if (!active || !glider) return;
      var w = active.offsetWidth, h = active.offsetHeight, x = active.offsetLeft, y = active.offsetTop;
      if (!w) return;
      if (hasGsap && animate && !reduced) {
        gsap.to(glider, { width: w, height: h, x: x, y: y, duration: 0.45, ease: "power3.out", overwrite: "auto" });
        gsap.to(glider, { opacity: 1, duration: 0.2, overwrite: false });
      } else {
        glider.style.width = w + "px";
        glider.style.height = h + "px";
        glider.style.transform = "translate(" + x + "px," + y + "px)";
        glider.style.opacity = "1";
      }
    }

    function setTab(tab, opts) {
      opts = opts || {};
      tab = String(tab);
      var valid = false;
      for (var i = 0; i < tabButtons.length; i++) {
        if (tabButtons[i].getAttribute("data-tab") === tab) { valid = true; break; }
      }
      if (!valid) return;

      var changed = tab !== current;
      var before = cards.filter(function (c) { return !c.classList.contains("is-hidden"); });
      var persisting = changed ? before.filter(function (c) { return hasTab(c, tab); }) : [];
      var state = (changed && hasFlip && !reduced && !opts.instant && persisting.length)
        ? Flip.getState(persisting) : null;

      current = tab;
      stage.setAttribute("data-tab", tab);

      var entering = [];
      cards.forEach(function (card) {
        var show = hasTab(card, tab);
        var wasHidden = card.classList.contains("is-hidden");
        card.classList.toggle("is-hidden", !show);
        if (show && wasHidden) entering.push(card);
      });

      tabButtons.forEach(function (b) {
        var on = b.getAttribute("data-tab") === tab;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.setAttribute("tabindex", on ? "0" : "-1");
      });

      moveGlider(opts.instant ? false : true);

      if (state) {
        Flip.from(state, {
          duration: 0.7,
          ease: "power3.inOut",
          absolute: true,
          nested: true,
          scale: true,
          onComplete: function () {
            if (hasGsap) gsap.set(persisting, { clearProps: "position,top,left,width,height,margin,transform,opacity" });
          }
        });
      }
      if (changed && hasGsap && !reduced && entering.length) {
        gsap.fromTo(entering,
          { opacity: 0, y: 26, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out", stagger: 0.07, delay: state ? 0.1 : 0, clearProps: "transform,opacity" }
        );
      }
    }

    tabButtons.forEach(function (b, idx) {
      b.addEventListener("click", function () {
        setTab(b.getAttribute("data-tab"));
        try { history.replaceState(null, "", "#" + b.getAttribute("data-tab")); } catch (e) {}
      });
      b.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          var next = tabButtons[(idx + (e.key === "ArrowRight" ? 1 : tabButtons.length - 1)) % tabButtons.length];
          next.focus();
          setTab(next.getAttribute("data-tab"));
        }
      });
    });

    // Deep links: #analytics / #pricing / #pro / #whats-inside
    function applyHash(instant) {
      var hash = (location.hash || "").replace("#", "");
      if (hash === "whats-inside") {
        setTab("pro", { instant: instant });
        var wi = document.getElementById("whats-inside");
        if (wi) setTimeout(function () { wi.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); }, 80);
      } else if (hash === "analytics" || hash === "pricing" || hash === "pro") {
        setTab(hash, { instant: instant });
      }
    }
    applyHash(true);
    window.addEventListener("hashchange", function () { applyHash(false); });

    setTab(current, { instant: true });

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { moveGlider(false); }, 80);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { moveGlider(false); });
    }
    window.addEventListener("load", function () { moveGlider(false); });

    window.SOHQ_setTab = setTab;
  }

  /* ---------- Page-load entrance ---------- */
  function initEntrance() {
    if (!hasGsap || reduced) return;
    var rise = document.querySelectorAll("[data-rise]");
    if (rise.length) {
      gsap.from(rise, { y: 26, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, clearProps: "transform,opacity" });
    }
    var topbar = document.querySelector(".topbar");
    if (topbar) gsap.from(topbar, { y: -22, opacity: 0, duration: 0.7, ease: "power3.out", clearProps: "transform,opacity" });
    var cards = document.querySelectorAll(".stage .card:not(.is-hidden)");
    if (cards.length) {
      gsap.from(cards, { y: 30, opacity: 0, duration: 0.85, ease: "power3.out", stagger: 0.09, delay: 0.12, clearProps: "transform,opacity" });
    }
  }

  /* ---------- Scroll reveals (index page) ---------- */
  function initReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!els.length) return;
    if (!hasGsap || reduced || !("IntersectionObserver" in window)) return;
    gsap.set(els, { opacity: 0, y: 34 });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        gsap.to(entry.target, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", clearProps: "transform,opacity" });
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
    // Anything already above the fold should not wait for the observer.
    requestAnimationFrame(function () {
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.92) {
          io.unobserve(el);
          gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", delay: 0.1, clearProps: "transform,opacity" });
        }
      });
    });
  }

  function init() {
    var theme = readTheme();
    applyTheme(theme || root.getAttribute("data-theme") || "aurora", false);

    var dots = document.querySelectorAll("[data-theme-set]");
    for (var i = 0; i < dots.length; i++) {
      dots[i].addEventListener("click", function () {
        var name = this.getAttribute("data-theme-set");
        applyTheme(name, true);
        saveTheme(name);
      });
    }

    initOrbs();
    initTabs();
    initEntrance();
    initReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
