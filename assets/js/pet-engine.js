(function () {
  "use strict";

  var SHORTLIST_KEY = "pet_shortlist_v1";
  var PAGE_SIZE = 12;

  function getUI() {
    return window.__UI__ || window.PET_UI || {};
  }

  function txt(key, fallback) {
    var ui = getUI();
    return typeof ui[key] === "string" && ui[key] ? ui[key] : fallback;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function countSyllables(name) {
    var clean = String(name || "").toLowerCase().replace(/[^a-z\s]/g, "").trim();
    if (!clean) return 1;
    var parts = clean.split(/\s+/);
    var total = 0;
    for (var p = 0; p < parts.length; p++) {
      var w = parts[p];
      if (w.length <= 3) {
        total += 1;
        continue;
      }
      w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
      w = w.replace(/^y/, "");
      var m = w.match(/[aeiouy]{1,2}/g);
      total += m ? m.length : 1;
    }
    return Math.max(1, total);
  }

  function getEndingType(name) {
    var clean = String(name || "").toLowerCase().replace(/[^a-z]/g, "");
    if (!clean) return "consonant";
    if (/(ee|ie|oe|ue|a|i|o|u|y)$/.test(clean)) return "vowel";
    if (/e$/.test(clean) && clean.length >= 3 && /[aeiou]/.test(clean.charAt(clean.length - 2))) return "vowel";
    var spokenVowelE = /^(sake|kitsune|leche|latte|dante|phoebe|zoe|chloe|penelope|brie|ollie|archie|sadie|maggie|rosie|charlie|louie|bailey|harley|riley|trixie|maisie|nellie|gracie|tilly|stevie|chewie)$/;
    return spokenVowelE.test(clean) ? "vowel" : "consonant";
  }

  function getVowelClarity(name) {
    var clean = String(name || "").toLowerCase().replace(/[^a-z]/g, "");
    if (!clean) return { score: 60, level: "Medium", note: "Balanced consonant cadence" };
    if (/(ee|ie|ey|y|i)$/.test(clean)) {
      return { score: 96, level: "High", note: "Crisp high-frequency -ee/-i/-y ending" };
    }
    if (/(o|a|u)$/.test(clean) || getEndingType(clean) === "vowel") {
      return { score: 86, level: "High", note: "Open vowel finish carries clearly" };
    }
    if (/[aeiouy]/.test(clean.slice(-2))) {
      return { score: 74, level: "Medium", note: "Clear vowel core with crisp stop" };
    }
    return { score: 64, level: "Standard", note: "Consonant finish, strong for dogs" };
  }

  var RHYME_RULES = [
    { command: "Sit", words: ["sit", "kit", "mitt", "mit", "bit", "pit", "wit", "fit", "knit", "sid", "pip", "kip"], suffix: /(it|itt)$/ },
    { command: "Stay", words: ["stay", "ray", "fay", "faye", "kay", "may", "mae", "jay", "bay", "clay", "gray", "grey", "shay", "rey", "trey", "way", "fey"], suffix: /(ay|ey)$/ },
    { command: "No", words: ["no", "bo", "beau", "mo", "moe", "joe", "jo", "zo", "flo", "poe", "snow", "chloe", "bow", "bro", "crow"], suffix: null },
    { command: "Down", words: ["down", "brown", "clown", "crown", "town", "hound", "fawn", "dawn"], suffix: /(own|ound)$/ },
    { command: "Heel", words: ["heel", "neil", "keel", "teal", "zeal", "peel", "steal", "bill", "jill", "will", "gill", "phil"], suffix: /(eel|eal)$/ },
    { command: "Come", words: ["come", "plum", "crumb", "rum", "bum", "thumb", "gum", "sum"], suffix: /(um|umb)$/ },
    { command: "Paw", words: ["paw", "ma", "pa", "raw", "saw", "claw", "shaw", "kaa", "ka"], suffix: /(aw)$/ },
    { command: "Fetch", words: ["fetch", "fletch", "fletcher", "sketch", "stretch", "wretch", "stitch", "mitch", "butch"], suffix: /(etch|itch)$/ }
  ];

  function analyzeCommandSafety(name) {
    var raw = String(name || "").trim();
    var clean = raw.toLowerCase().replace(/[^a-z\s]/g, "").trim();
    if (!clean) {
      return { safe: true, conflicts: [], label: txt("parkSafe", "Park-Safe") };
    }
    var tokens = clean.split(/\s+/);
    var syl = countSyllables(clean);
    var conflicts = [];

    for (var i = 0; i < RHYME_RULES.length; i++) {
      var rule = RHYME_RULES[i];
      var hit = false;
      for (var t = 0; t < tokens.length; t++) {
        var tok = tokens[t];
        if (rule.words.indexOf(tok) !== -1) {
          hit = true;
          break;
        }
        if (syl === 1 && rule.suffix && rule.suffix.test(tok) && tok.length <= 5) {
          hit = true;
          break;
        }
      }
      if (hit) {
        conflicts.push(rule.command);
      }
    }

    if (conflicts.length > 0) {
      return {
        safe: false,
        conflicts: conflicts,
        label: txt("nearCommand", "Near") + ' "' + conflicts[0] + '"'
      };
    }
    return {
      safe: true,
      conflicts: [],
      label: txt("parkSafe", "Park-Safe")
    };
  }

  function shuffleArray(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  // Shortlist store
  var shortlist = [];

  function loadShortlist() {
    var map = {};
    var out = [];
    try {
      var raw = localStorage.getItem(SHORTLIST_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (var i = 0; i < parsed.length; i++) {
            var v = String(parsed[i] || "").trim();
            if (v && !map[v.toLowerCase()]) {
              map[v.toLowerCase()] = true;
              out.push(v);
            }
          }
        }
      }
    } catch (_) {}

    try {
      var params = new URLSearchParams(window.location.search);
      var savedParam = params.get("saved");
      if (savedParam) {
        var parts = savedParam.split(",");
        for (var j = 0; j < parts.length; j++) {
          var item = decodeURIComponent(parts[j]).trim();
          if (item && item.length <= 48 && !map[item.toLowerCase()]) {
            map[item.toLowerCase()] = true;
            out.push(item);
          }
        }
      }
    } catch (_) {}

    shortlist = out;
    saveShortlist();
  }

  function saveShortlist() {
    try {
      localStorage.setItem(SHORTLIST_KEY, JSON.stringify(shortlist));
    } catch (_) {}
  }

  function hasSaved(name) {
    var low = String(name || "").toLowerCase();
    for (var i = 0; i < shortlist.length; i++) {
      if (shortlist[i].toLowerCase() === low) return true;
    }
    return false;
  }

  function toggleSaved(name) {
    var clean = String(name || "").trim();
    if (!clean) return false;
    var low = clean.toLowerCase();
    var idx = -1;
    for (var i = 0; i < shortlist.length; i++) {
      if (shortlist[i].toLowerCase() === low) {
        idx = i;
        break;
      }
    }
    var added = false;
    if (idx !== -1) {
      shortlist.splice(idx, 1);
    } else {
      shortlist.push(clean);
      added = true;
    }
    saveShortlist();
    syncShortlistUI();
    return added;
  }

  function clearSaved() {
    shortlist = [];
    saveShortlist();
    syncShortlistUI();
  }

  function syncShortlistUI() {
    var countEl = document.getElementById("shortlistCount");
    var itemsEl = document.getElementById("shortlistItems");

    if (countEl) {
      countEl.textContent = String(shortlist.length);
    }

    if (itemsEl) {
      if (shortlist.length === 0) {
        itemsEl.innerHTML = '<p class="shortlist-empty">' + escapeHtml(txt("shortlistEmpty", "Tap the heart on any name card to save favorites here.")) + "</p>";
      } else {
        var html = "";
        for (var i = 0; i < shortlist.length; i++) {
          var n = shortlist[i];
          html +=
            '<span class="shortlist-chip">' +
            "<span>" + escapeHtml(n) + "</span>" +
            '<button type="button" data-remove-name="' + escapeHtml(n) + '" aria-label="Remove ' + escapeHtml(n) + '">&times;</button>' +
            "</span>";
        }
        itemsEl.innerHTML = html;
      }
    }

    var heartBtns = document.querySelectorAll(".heart-btn[data-save-name]");
    for (var j = 0; j < heartBtns.length; j++) {
      var btn = heartBtns[j];
      var nameVal = btn.getAttribute("data-save-name");
      var saved = hasSaved(nameVal);
      btn.classList.toggle("saved", saved);
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      btn.innerHTML = (saved ? "&#9829; " : "&#9825; ") + escapeHtml(saved ? txt("saved", "Saved") : txt("save", "Save"));
    }
  }

  function formatGender(g) {
    if (g === "f") return txt("genderGirl", "Girl");
    if (g === "m") return txt("genderBoy", "Boy");
    return txt("genderUnisex", "Unisex");
  }

  function formatSpecies(sp) {
    var map = {
      dog: txt("spDog", "Dog"),
      cat: txt("spCat", "Cat"),
      rabbit: txt("spRabbit", "Rabbit"),
      bird: txt("spBird", "Bird"),
      small: txt("spSmall", "Small Pet"),
      fish: txt("spFish", "Fish"),
      reptile: txt("spReptile", "Reptile")
    };
    var arr = Array.isArray(sp) ? sp : [sp];
    return map[arr[0]] || (arr[0] ? arr[0].charAt(0).toUpperCase() + arr[0].slice(1) : "Pet");
  }

  function renderPetCard(entry, opts) {
    opts = opts || {};
    var name = entry.name;
    var syl = entry.syllables || countSyllables(name);
    var safety = analyzeCommandSafety(name);
    var isSaved = hasSaved(name);
    var sylUnit = syl === 1 ? txt("sylOne", "1 syl") : (syl + " " + txt("sylMany", "syl"));
    var speciesLabel = opts.speciesOverride || formatSpecies(entry.species);
    var extraSubtitle = opts.subname ? '<p class="pet-subname">' + escapeHtml(opts.subname) + "</p>" : "";
    var extraPill = opts.extraPill ? '<span class="meta-pill">' + escapeHtml(opts.extraPill) + "</span>" : "";

    return (
      '<article class="pet-card">' +
      '<div class="pet-card-head">' +
      '<div>' +
      '<h3 class="pet-name">' + escapeHtml(name) + "</h3>" +
      extraSubtitle +
      "</div>" +
      '<span class="safety-pill ' + (safety.safe ? "safe" : "caution") + '">' +
      escapeHtml(safety.label) +
      "</span>" +
      "</div>" +
      '<div class="pet-pills">' +
      '<span class="meta-pill">' + escapeHtml(speciesLabel) + "</span>" +
      '<span class="meta-pill">' + escapeHtml(formatGender(entry.gender)) + "</span>" +
      '<span class="meta-pill">' + escapeHtml(sylUnit) + "</span>" +
      extraPill +
      "</div>" +
      '<p class="pet-meaning"><span class="pet-origin">' + escapeHtml(entry.origin || "Curated") + ":</span> " + escapeHtml(entry.meaning || "Distinctive pet name") + "</p>" +
      '<div class="pet-card-actions">' +
      '<button type="button" class="btn btn-ghost btn-sm copy-btn" data-copy-name="' + escapeHtml(name) + '">' + escapeHtml(txt("copy", "Copy")) + "</button>" +
      '<button type="button" class="heart-btn' + (isSaved ? " saved" : "") + '" data-save-name="' + escapeHtml(name) + '" aria-pressed="' + (isSaved ? "true" : "false") + '">' +
      (isSaved ? "&#9829; " : "&#9825; ") + escapeHtml(isSaved ? txt("saved", "Saved") : txt("save", "Save")) +
      "</button>" +
      "</div>" +
      "</article>"
    );
  }

  function bindCardActions(container) {
    if (!container || container.dataset.boundActions === "1") return;
    container.dataset.boundActions = "1";
    container.addEventListener("click", function (e) {
      var copyBtn = e.target.closest("[data-copy-name]");
      if (copyBtn) {
        var val = copyBtn.getAttribute("data-copy-name");
        if (window.petCopyText) {
          window.petCopyText(val, copyBtn, txt("copied", "Copied!"));
        }
        return;
      }
      var saveBtn = e.target.closest("[data-save-name]");
      if (saveBtn) {
        var sName = saveBtn.getAttribute("data-save-name");
        toggleSaved(sName);
      }
    });
  }

  function initShortlistBar() {
    var itemsEl = document.getElementById("shortlistItems");
    if (itemsEl && itemsEl.dataset.bound !== "1") {
      itemsEl.dataset.bound = "1";
      itemsEl.addEventListener("click", function (e) {
        var remBtn = e.target.closest("[data-remove-name]");
        if (remBtn) {
          toggleSaved(remBtn.getAttribute("data-remove-name"));
        }
      });
    }

    var copyAllBtn = document.getElementById("copyShortlistBtn");
    if (copyAllBtn) {
      copyAllBtn.addEventListener("click", function () {
        if (shortlist.length === 0) return;
        if (window.petCopyText) {
          window.petCopyText(shortlist.join(", "), copyAllBtn, txt("copied", "Copied!"));
        }
      });
    }

    var clearAllBtn = document.getElementById("clearShortlistBtn");
    if (clearAllBtn) {
      clearAllBtn.addEventListener("click", function () {
        clearSaved();
      });
    }

    var shareBtn = document.getElementById("shareShortlistBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        if (shortlist.length === 0) return;
        var encoded = shortlist.map(function (n) { return encodeURIComponent(n); }).join(",");
        var shareUrl = window.location.origin + window.location.pathname + "?saved=" + encoded;
        if (window.history && window.history.replaceState) {
          try {
            window.history.replaceState(null, "", window.location.pathname + "?saved=" + encoded);
          } catch (_) {}
        }
        if (window.petCopyText) {
          window.petCopyText(shareUrl, shareBtn, txt("linkCopied", "Link Copied!"));
        }
      });
    }

    syncShortlistUI();
  }

  function matchNames(allNames, filters) {
    return allNames.filter(function (item) {
      if (filters.species && filters.species !== "all") {
        var spList = Array.isArray(item.species) ? item.species : [item.species];
        if (spList.indexOf(filters.species) === -1) return false;
      }
      if (filters.gender && filters.gender !== "all") {
        if (item.gender !== filters.gender && item.gender !== "u") return false;
      }
      if (filters.theme && filters.theme !== "all") {
        var vList = Array.isArray(item.vibes) ? item.vibes : [item.vibes];
        if (vList.indexOf(filters.theme) === -1) return false;
      }
      if (filters.color && filters.color !== "all") {
        var cList = Array.isArray(item.colors) ? item.colors : [item.colors];
        var coatList = Array.isArray(item.coat) ? item.coat : [];
        if (cList.indexOf(filters.color) === -1 && coatList.indexOf(filters.color) === -1) return false;
      }
      if (filters.letter && filters.letter !== "all" && filters.letter !== "") {
        if (item.name.charAt(0).toUpperCase() !== filters.letter.toUpperCase()) return false;
      }
      if (filters.syllables && filters.syllables !== "all" && filters.syllables !== "") {
        var targetSyl = parseInt(filters.syllables, 10);
        if (targetSyl === 3) {
          if ((item.syllables || 2) < 3) return false;
        } else if ((item.syllables || 2) !== targetSyl) {
          return false;
        }
      }
      return true;
    });
  }

  function initMainGenerator() {
    var widget = document.getElementById("petGenWidget");
    if (!widget || !window.PET_DATA || !Array.isArray(window.PET_DATA.names)) return;

    var elSpecies = document.getElementById("petSpecies");
    var elGender = document.getElementById("petGender");
    var elTheme = document.getElementById("petTheme");
    var elColor = document.getElementById("petColor");
    var elLetter = document.getElementById("petLetter");
    var elSyllables = document.getElementById("petSyllables");
    var elGenBtn = document.getElementById("petGenerateBtn");
    var elSurpriseBtn = document.getElementById("petSurpriseBtn");
    var elClearBtn = document.getElementById("petClearBtn");
    var elNotice = document.getElementById("petFilterNotice");
    var elGrid = document.getElementById("petGrid");

    if (!elGrid) return;
    bindCardActions(elGrid);

    var allNames = window.PET_DATA.names;

    function getFilters() {
      return {
        species: elSpecies ? elSpecies.value : "all",
        gender: elGender ? elGender.value : "all",
        theme: elTheme ? elTheme.value : "all",
        color: elColor ? elColor.value : "all",
        letter: elLetter ? elLetter.value : "all",
        syllables: elSyllables ? elSyllables.value : "all"
      };
    }

    function render(isSurprise) {
      var f = getFilters();
      var matches = matchNames(allNames, f);
      var widened = false;

      if (matches.length < 4) {
        widened = true;
        var step1 = matchNames(allNames, {
          species: f.species,
          gender: f.gender,
          theme: f.theme,
          color: f.color,
          letter: "all",
          syllables: "all"
        });
        if (step1.length >= 4) {
          matches = step1;
        } else {
          var step2 = matchNames(allNames, {
            species: f.species,
            gender: f.gender,
            theme: f.theme,
            color: "all",
            letter: "all",
            syllables: "all"
          });
          if (step2.length >= 4) {
            matches = step2;
          } else {
            var step3 = matchNames(allNames, {
              species: f.species,
              gender: "all",
              theme: "all",
              color: "all",
              letter: "all",
              syllables: "all"
            });
            matches = step3.length >= 4 ? step3 : allNames;
          }
        }
      }

      if (elNotice) {
        if (widened) {
          elNotice.textContent = txt(
            "filterWidened",
            "Fewer than 4 exact matches found for that combination, so nearby filters were widened to give you 12 fresh options."
          );
          elNotice.toggleAttribute("hidden", false);
        } else {
          elNotice.textContent = "";
          elNotice.toggleAttribute("hidden", true);
        }
      }

      var pool = shuffleArray(matches);
      if (isSurprise && pool.length > PAGE_SIZE) {
        var themes = ["food", "mythology", "japanese", "nature", "funny", "unique"];
        var pickTheme = themes[Math.floor(Math.random() * themes.length)];
        var themed = pool.filter(function (x) {
          return x.vibes && x.vibes.indexOf(pickTheme) !== -1;
        });
        if (themed.length >= PAGE_SIZE) {
          pool = themed;
        }
      }

      var slice = pool.slice(0, PAGE_SIZE);
      var html = "";
      for (var i = 0; i < slice.length; i++) {
        html += renderPetCard(slice[i], {
          speciesOverride: f.species !== "all" ? formatSpecies(f.species) : null
        });
      }
      elGrid.innerHTML = html;
      syncShortlistUI();
    }

    var selects = [elSpecies, elGender, elTheme, elColor, elLetter, elSyllables];
    for (var s = 0; s < selects.length; s++) {
      if (selects[s]) {
        selects[s].addEventListener("change", function () {
          render(false);
        });
      }
    }

    if (elGenBtn) {
      elGenBtn.addEventListener("click", function () {
        render(false);
      });
    }

    if (elSurpriseBtn) {
      elSurpriseBtn.addEventListener("click", function () {
        render(true);
      });
    }

    if (elClearBtn) {
      elClearBtn.addEventListener("click", function () {
        for (var i = 0; i < selects.length; i++) {
          if (selects[i] && selects[i].options && selects[i].options.length > 0) {
            selects[i].value = selects[i].options[0].value;
          }
        }
        render(false);
      });
    }

    render(false);
  }

  window.PET_ENGINE = {
    countSyllables: countSyllables,
    getEndingType: getEndingType,
    getVowelClarity: getVowelClarity,
    analyzeCommandSafety: analyzeCommandSafety,
    shuffleArray: shuffleArray,
    renderPetCard: renderPetCard,
    bindCardActions: bindCardActions,
    hasSaved: hasSaved,
    toggleSaved: toggleSaved,
    syncShortlistUI: syncShortlistUI,
    escapeHtml: escapeHtml,
    formatGender: formatGender,
    formatSpecies: formatSpecies
  };

  function boot() {
    loadShortlist();
    initShortlistBar();
    initMainGenerator();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
