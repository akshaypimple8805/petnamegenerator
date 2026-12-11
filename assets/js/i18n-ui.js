(function () {
  "use strict";

  var THEME_KEY = "pet_theme_v1";

  function getUiLabels() {
    return window.__UI__ || window.PET_UI || {};
  }

  function getSavedTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved === "night" || saved === "day") {
        return saved;
      }
    } catch (_) {}
    return "day";
  }

  function applyTheme(theme) {
    var mode = theme === "night" ? "night" : "day";
    document.documentElement.setAttribute("data-theme", mode);
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch (_) {}

    var sunIcons = document.querySelectorAll("#sunIcon, .icon-sun");
    var moonIcons = document.querySelectorAll("#moonIcon, .icon-moon");
    for (var i = 0; i < sunIcons.length; i++) {
      sunIcons[i].toggleAttribute("hidden", mode === "day");
    }
    for (var j = 0; j < moonIcons.length; j++) {
      moonIcons[j].toggleAttribute("hidden", mode === "night");
    }

    var themeBtn = document.getElementById("themeBtn");
    if (themeBtn) {
      var labels = getUiLabels();
      themeBtn.setAttribute(
        "aria-label",
        mode === "night"
          ? (labels.themeLight || "Switch to day mode")
          : (labels.themeDark || "Switch to night mode")
      );
      themeBtn.setAttribute("aria-pressed", mode === "night" ? "true" : "false");
    }
  }

  function initHeader() {
    applyTheme(getSavedTheme());

    var themeBtn = document.getElementById("themeBtn");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-theme");
        applyTheme(cur === "night" ? "day" : "night");
      });
    }

    var langSelect = document.getElementById("langSelect");
    if (langSelect) {
      langSelect.addEventListener("change", function () {
        var code = langSelect.value || "en";
        var target = code === "en" ? "/" : "/" + code + "/";
        if (window.location.pathname !== target) {
          window.location.href = target;
        }
      });
    }

    var navToggle = document.getElementById("navToggle");
    var mainNav = document.getElementById("mainNav");
    if (navToggle && mainNav) {
      navToggle.addEventListener("click", function () {
        var isOpen = mainNav.classList.toggle("open");
        navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    }
  }

  function registerSW() {
    if ("serviceWorker" in navigator && window.location.protocol === "https:") {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    }
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (_) {}
  }

  window.petCopyText = function (text, btnEl, doneLabel) {
    if (!text) return;
    var orig = btnEl ? btnEl.textContent : "";
    var labels = getUiLabels();
    function finish() {
      if (!btnEl) return;
      btnEl.textContent = doneLabel || labels.copied || "Copied!";
      setTimeout(function () {
        btnEl.textContent = orig;
      }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(finish).catch(function () {
        fallbackCopy(text);
        finish();
      });
    } else {
      fallbackCopy(text);
      finish();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initHeader();
      registerSW();
    });
  } else {
    initHeader();
    registerSW();
  }
})();
