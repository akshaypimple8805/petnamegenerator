(function () {
  "use strict";

  function getEng() {
    return window.PET_ENGINE;
  }

  function getData() {
    return window.PET_DATA || { names: [], pairs: [], commands: [] };
  }

  function getUI() {
    return window.__UI__ || window.PET_UI || {};
  }

  function txt(key, fallback) {
    var ui = getUI();
    return typeof ui[key] === "string" && ui[key] ? ui[key] : fallback;
  }

  function isToggleOn(el) {
    if (!el) return false;
    if (el.type === "checkbox") return !!el.checked;
    if (el.tagName === "SELECT") return el.value === "on" || el.value === "yes" || el.value === "true" || el.value === "1";
    return el.getAttribute("aria-pressed") === "true" || el.classList.contains("active");
  }

  function bindToggle(el, onChange) {
    if (!el) return;
    if (el.type === "checkbox" || el.tagName === "SELECT") {
      el.addEventListener("change", onChange);
    } else {
      el.addEventListener("click", function () {
        var next = !(el.getAttribute("aria-pressed") === "true");
        el.setAttribute("aria-pressed", next ? "true" : "false");
        el.classList.toggle("active", next);
        onChange();
      });
    }
  }

  var AKC_PREFIXES = [
    "Oakridge's Royal",
    "Meadowbrook Noble",
    "Briarwood's Silver",
    "Crestview Golden",
    "Hawthorne's Bold",
    "Willowbrook Brave",
    "Sunridge's Dapper",
    "Pinecrest's True"
  ];

  function buildAkcTitle(name, idx) {
    var prefix = AKC_PREFIXES[idx % AKC_PREFIXES.length];
    return prefix + " " + name;
  }

  function filterCommon(list, species, gender, vibe, color) {
    return list.filter(function (item) {
      if (species && item.species.indexOf(species) === -1) return false;
      if (gender && gender !== "all" && item.gender !== gender && item.gender !== "u") return false;
      if (vibe && vibe !== "all" && item.vibes.indexOf(vibe) === -1) return false;
      if (color && color !== "all") {
        var cMatch = item.colors.indexOf(color) !== -1;
        var coatMatch = Array.isArray(item.coat) && item.coat.indexOf(color) !== -1;
        if (!cMatch && !coatMatch) return false;
      }
      return true;
    });
  }

  // 1. Dog Mode (#dogModeApp)
  function initDogMode() {
    var root = document.getElementById("dogModeApp");
    var grid = document.getElementById("dogGrid");
    if (!root || !grid || !getEng()) return;

    var eng = getEng();
    var names = getData().names;
    var elSize = document.getElementById("dogSize");
    var elColor = document.getElementById("dogColor");
    var elGender = document.getElementById("dogGender");
    var elVibe = document.getElementById("dogVibe");
    var elAkc = document.getElementById("dogAkcToggle");
    var elBtn = document.getElementById("dogGenBtn");

    eng.bindCardActions(grid);

    function render() {
      var size = elSize ? elSize.value : "all";
      var color = elColor ? elColor.value : "all";
      var gender = elGender ? elGender.value : "all";
      var vibe = elVibe ? elVibe.value : "all";
      var akcOn = isToggleOn(elAkc);

      var pool = filterCommon(names, "dog", gender, vibe, color);
      if (size !== "all") {
        var sized = pool.filter(function (item) {
          if (Array.isArray(item.size) && item.size.indexOf(size) !== -1) return true;
          if (size === "small" && item.syllables <= 2 && item.vibes.indexOf("cute") !== -1) return true;
          if ((size === "large" || size === "giant") && (item.vibes.indexOf("badass") !== -1 || item.vibes.indexOf("mythology") !== -1)) return true;
          return false;
        });
        if (sized.length >= 6) pool = sized;
      }

      if (akcOn) {
        var akcPool = pool.filter(function (item) { return !!item.akc; });
        if (akcPool.length >= 6) {
          pool = akcPool;
        }
      }

      if (pool.length < 6) {
        pool = filterCommon(names, "dog", gender, "all", "all");
      }
      if (pool.length < 6) {
        pool = filterCommon(names, "dog", "all", "all", "all");
      }

      var picks = eng.shuffleArray(pool).slice(0, 12);
      var html = "";
      for (var i = 0; i < picks.length; i++) {
        var entry = picks[i];
        var opts = {
          speciesOverride: txt("spDog", "Dog"),
          extraPill: size !== "all" ? size.charAt(0).toUpperCase() + size.slice(1) : null
        };
        if (akcOn) {
          opts.subname = "AKC Title: " + buildAkcTitle(entry.name, i);
        }
        html += eng.renderPetCard(entry, opts);
      }
      grid.innerHTML = html;
      eng.syncShortlistUI();
    }

    [elSize, elColor, elGender, elVibe].forEach(function (el) {
      if (el) el.addEventListener("change", render);
    });
    bindToggle(elAkc, render);
    if (elBtn) elBtn.addEventListener("click", render);
    render();
  }

  // 2. Cat Mode (#catModeApp)
  function initCatMode() {
    var root = document.getElementById("catModeApp");
    var grid = document.getElementById("catGrid");
    if (!root || !grid || !getEng()) return;

    var eng = getEng();
    var names = getData().names;
    var elCoat = document.getElementById("catCoat");
    var elGender = document.getElementById("catGender");
    var elVibe = document.getElementById("catVibe");
    var elJp = document.getElementById("catJpToggle");
    var elBtn = document.getElementById("catGenBtn");

    eng.bindCardActions(grid);

    function render() {
      var coat = elCoat ? elCoat.value : "all";
      var gender = elGender ? elGender.value : "all";
      var vibe = elVibe ? elVibe.value : "all";
      var jpOn = isToggleOn(elJp);

      var pool = filterCommon(names, "cat", gender, vibe, coat);
      if (jpOn) {
        var jpPool = pool.filter(function (item) {
          return item.vibes.indexOf("japanese") !== -1 || (item.origin && item.origin.indexOf("Japanese") !== -1);
        });
        if (jpPool.length >= 4) {
          pool = jpPool;
        } else {
          pool = names.filter(function (item) {
            return item.species.indexOf("cat") !== -1 && (item.vibes.indexOf("japanese") !== -1 || (item.origin && item.origin.indexOf("Japanese") !== -1));
          });
        }
      }

      if (pool.length < 6) {
        pool = filterCommon(names, "cat", gender, "all", coat);
      }
      if (pool.length < 6) {
        pool = filterCommon(names, "cat", "all", "all", "all");
      }

      var picks = eng.shuffleArray(pool).slice(0, 12);
      var html = "";
      for (var i = 0; i < picks.length; i++) {
        var entry = picks[i];
        var clarity = eng.getVowelClarity(entry.name);
        html += eng.renderPetCard(entry, {
          speciesOverride: txt("spCat", "Cat"),
          subname: "Vowel Clarity: " + clarity.score + "% (" + clarity.level + ")",
          extraPill: coat !== "all" ? coat.charAt(0).toUpperCase() + coat.slice(1) : clarity.level + " Call"
        });
      }
      grid.innerHTML = html;
      eng.syncShortlistUI();
    }

    [elCoat, elGender, elVibe].forEach(function (el) {
      if (el) el.addEventListener("change", render);
    });
    bindToggle(elJp, render);
    if (elBtn) elBtn.addEventListener("click", render);
    render();
  }

  // 3. Rabbit Mode (#rabbitModeApp)
  function initRabbitMode() {
    var root = document.getElementById("rabbitModeApp");
    var grid = document.getElementById("rabbitGrid");
    if (!root || !grid || !getEng()) return;

    var eng = getEng();
    var data = getData();
    var elEar = document.getElementById("rabbitEar");
    var elColor = document.getElementById("rabbitColor");
    var elGender = document.getElementById("rabbitGender");
    var elDuo = document.getElementById("rabbitDuoToggle");
    var elBtn = document.getElementById("rabbitGenBtn");

    eng.bindCardActions(grid);

    function render() {
      var ear = elEar ? elEar.value : "all";
      var color = elColor ? elColor.value : "all";
      var gender = elGender ? elGender.value : "all";
      var duoOn = isToggleOn(elDuo);

      if (duoOn) {
        var rabbitPairs = data.pairs.filter(function (p) {
          return p.species === "rabbit" || p.species === "any";
        });
        var shuffledPairs = eng.shuffleArray(rabbitPairs);
        var bunnyPool = eng.shuffleArray(filterCommon(data.names, "rabbit", "all", "all", color));
        var html = "";
        var count = Math.min(12, Math.max(shuffledPairs.length, 6));
        for (var i = 0; i < count; i++) {
          var pObj = shuffledPairs[i];
          var aName, bName, note, themeTag;
          if (pObj) {
            aName = pObj.a;
            bName = pObj.b;
            note = pObj.note;
            themeTag = pObj.theme;
          } else {
            var n1 = bunnyPool[(i * 2) % bunnyPool.length];
            var n2 = bunnyPool[(i * 2 + 1) % bunnyPool.length];
            aName = n1 ? n1.name : "Clover";
            bName = n2 ? n2.name : "Thistle";
            note = "Paired rabbit match";
            themeTag = "duo";
          }
          var duoLabel = aName + " & " + bName;
          var saved = eng.hasSaved(duoLabel);
          html +=
            '<article class="pet-card">' +
            '<div class="pet-card-head">' +
            '<h3 class="pet-name">' + eng.escapeHtml(duoLabel) + "</h3>" +
            '<span class="safety-pill safe">Bonded Duo</span>' +
            "</div>" +
            '<div class="pet-pills">' +
            '<span class="meta-pill">' + eng.escapeHtml(txt("spRabbit", "Rabbit")) + "</span>" +
            '<span class="meta-pill">' + eng.escapeHtml(themeTag.charAt(0).toUpperCase() + themeTag.slice(1)) + "</span>" +
            "</div>" +
            '<p class="pet-meaning">' + eng.escapeHtml(note) + "</p>" +
            '<div class="pet-card-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm copy-btn" data-copy-name="' + eng.escapeHtml(duoLabel) + '">' + eng.escapeHtml(txt("copy", "Copy")) + "</button>" +
            '<button type="button" class="heart-btn' + (saved ? " saved" : "") + '" data-save-name="' + eng.escapeHtml(duoLabel) + '" aria-pressed="' + (saved ? "true" : "false") + '">' +
            (saved ? "&#9829; " : "&#9825; ") + eng.escapeHtml(saved ? txt("saved", "Saved") : txt("save", "Save")) +
            "</button>" +
            "</div>" +
            "</article>";
        }
        grid.innerHTML = html;
        eng.syncShortlistUI();
        return;
      }

      var pool = filterCommon(data.names, "rabbit", gender, "all", color);
      if (ear !== "all") {
        var eared = pool.filter(function (item) {
          return Array.isArray(item.ear) && item.ear.indexOf(ear) !== -1;
        });
        if (eared.length >= 6) pool = eared;
      }
      if (pool.length < 6) {
        pool = filterCommon(data.names, "rabbit", "all", "all", "all");
      }

      var picks = eng.shuffleArray(pool).slice(0, 12);
      var out = "";
      for (var k = 0; k < picks.length; k++) {
        out += eng.renderPetCard(picks[k], {
          speciesOverride: txt("spRabbit", "Rabbit"),
          extraPill: ear !== "all" ? ear.charAt(0).toUpperCase() + ear.slice(1) + " Ear" : null
        });
      }
      grid.innerHTML = out;
      eng.syncShortlistUI();
    }

    [elEar, elColor, elGender].forEach(function (el) {
      if (el) el.addEventListener("change", render);
    });
    bindToggle(elDuo, render);
    if (elBtn) elBtn.addEventListener("click", render);
    render();
  }

  // 4. Bird Mode (#birdModeApp)
  function initBirdMode() {
    var root = document.getElementById("birdModeApp");
    var grid = document.getElementById("birdGrid");
    if (!root || !grid || !getEng()) return;

    var eng = getEng();
    var names = getData().names;
    var elType = document.getElementById("birdType");
    var elColor = document.getElementById("birdColor");
    var elGender = document.getElementById("birdGender");
    var elPun = document.getElementById("birdPunToggle");
    var elBtn = document.getElementById("birdGenBtn");

    eng.bindCardActions(grid);

    function render() {
      var bType = elType ? elType.value : "all";
      var color = elColor ? elColor.value : "all";
      var gender = elGender ? elGender.value : "all";
      var punOn = isToggleOn(elPun);

      var pool = filterCommon(names, "bird", gender, "all", color);
      if (punOn) {
        var punPool = names.filter(function (item) {
          return item.species.indexOf("bird") !== -1 && (item.pun === true || item.vibes.indexOf("funny") !== -1);
        });
        punPool.sort(function (a, b) {
          return (b.pun ? 1 : 0) - (a.pun ? 1 : 0);
        });
        var purePuns = punPool.filter(function (x) { return !!x.pun; });
        var funnyRest = eng.shuffleArray(punPool.filter(function (x) { return !x.pun; }));
        pool = eng.shuffleArray(purePuns).concat(funnyRest);
      } else if (bType !== "all") {
        var typed = pool.filter(function (item) {
          return Array.isArray(item.birdType) && item.birdType.indexOf(bType) !== -1;
        });
        if (typed.length >= 6) pool = typed;
      }

      if (pool.length < 6) {
        pool = filterCommon(names, "bird", "all", "all", "all");
      }

      var picks = punOn ? pool.slice(0, 12) : eng.shuffleArray(pool).slice(0, 12);
      var html = "";
      for (var i = 0; i < picks.length; i++) {
        var item = picks[i];
        html += eng.renderPetCard(item, {
          speciesOverride: txt("spBird", "Bird"),
          extraPill: item.pun ? "Avian Pun" : (bType !== "all" ? bType.charAt(0).toUpperCase() + bType.slice(1) : null)
        });
      }
      grid.innerHTML = html;
      eng.syncShortlistUI();
    }

    [elType, elColor, elGender].forEach(function (el) {
      if (el) el.addEventListener("change", render);
    });
    bindToggle(elPun, render);
    if (elBtn) elBtn.addEventListener("click", render);
    render();
  }

  // 5. Bonded Pair Mode (#pairModeApp)
  function initPairMode() {
    var root = document.getElementById("pairModeApp");
    var grid = document.getElementById("pairGrid");
    if (!root || !grid || !getEng()) return;

    var eng = getEng();
    var data = getData();
    var elTheme = document.getElementById("pairTheme");
    var elSpecies = document.getElementById("pairSpecies");
    var elLetter = document.getElementById("pairLetter");
    var elBtn = document.getElementById("pairGenBtn");

    eng.bindCardActions(grid);

    function render() {
      var theme = elTheme ? elTheme.value : "all";
      var species = elSpecies ? elSpecies.value : "all";
      var letter = elLetter ? elLetter.value : "all";

      var matches = data.pairs.filter(function (p) {
        if (theme !== "all" && p.theme !== theme) return false;
        if (species !== "all" && p.species !== species && p.species !== "any") return false;
        if (letter !== "all" && letter !== "") {
          var L = letter.toUpperCase();
          if (p.a.charAt(0).toUpperCase() !== L && p.b.charAt(0).toUpperCase() !== L) return false;
        }
        return true;
      });

      if (matches.length < 4 && letter !== "all" && letter !== "") {
        var L2 = letter.toUpperCase();
        var lNames = eng.shuffleArray(data.names.filter(function (n) {
          return n.name.charAt(0).toUpperCase() === L2 && (species === "all" || n.species.indexOf(species) !== -1);
        }));
        for (var x = 0; x + 1 < lNames.length && matches.length < 12; x += 2) {
          matches.push({
            a: lNames[x].name,
            b: lNames[x + 1].name,
            theme: theme !== "all" ? theme : "alliteration",
            species: species !== "all" ? species : "any",
            note: "Matching " + L2 + "-letter pair (" + lNames[x].origin + " & " + lNames[x + 1].origin + ")"
          });
        }
      }

      if (matches.length < 4) {
        matches = data.pairs.filter(function (p) {
          return theme === "all" || p.theme === theme;
        });
      }
      if (matches.length < 4) {
        matches = data.pairs;
      }

      var picks = eng.shuffleArray(matches).slice(0, 12);
      var html = "";
      for (var i = 0; i < picks.length; i++) {
        var p = picks[i];
        var label = p.a + " & " + p.b;
        var saved = eng.hasSaved(label);
        var sA = eng.analyzeCommandSafety(p.a);
        var sB = eng.analyzeCommandSafety(p.b);
        var bothSafe = sA.safe && sB.safe;
        html +=
          '<article class="pet-card">' +
          '<div class="pet-card-head">' +
          '<h3 class="pet-name">' + eng.escapeHtml(label) + "</h3>" +
          '<span class="safety-pill ' + (bothSafe ? "safe" : "caution") + '">' +
          eng.escapeHtml(bothSafe ? txt("parkSafe", "Park-Safe") : "Check Recall") +
          "</span>" +
          "</div>" +
          '<div class="pet-pills">' +
          '<span class="meta-pill">' + eng.escapeHtml(p.theme.charAt(0).toUpperCase() + p.theme.slice(1)) + "</span>" +
          '<span class="meta-pill">' + eng.escapeHtml(p.species === "any" ? "All Pets" : eng.formatSpecies(p.species)) + "</span>" +
          "</div>" +
          '<p class="pet-meaning">' + eng.escapeHtml(p.note) + "</p>" +
          '<div class="pet-card-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm copy-btn" data-copy-name="' + eng.escapeHtml(label) + '">' + eng.escapeHtml(txt("copy", "Copy")) + "</button>" +
          '<button type="button" class="heart-btn' + (saved ? " saved" : "") + '" data-save-name="' + eng.escapeHtml(label) + '" aria-pressed="' + (saved ? "true" : "false") + '">' +
          (saved ? "&#9829; " : "&#9825; ") + eng.escapeHtml(saved ? txt("saved", "Saved") : txt("save", "Save")) +
          "</button>" +
          "</div>" +
          "</article>";
      }
      grid.innerHTML = html;
      eng.syncShortlistUI();
    }

    [elTheme, elSpecies, elLetter].forEach(function (el) {
      if (el) el.addEventListener("change", render);
    });
    if (elBtn) elBtn.addEventListener("click", render);
    render();
  }

  // 6. Evaluator & 2-Name Blender Mode (#evalModeApp)
  function generateBlends(rawA, rawB) {
    var a = String(rawA || "").trim().replace(/[^a-zA-Z]/g, "");
    var b = String(rawB || "").trim().replace(/[^a-zA-Z]/g, "");
    if (!a || !b) return [];

    var cap = function (s) {
      return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
    };
    var al = a.toLowerCase();
    var bl = b.toLowerCase();
    var aMid = Math.max(2, Math.ceil(al.length / 2));
    var bMid = Math.max(2, Math.floor(bl.length / 2));

    var rawList = [
      cap(al.slice(0, aMid) + bl.slice(bMid - 1)),
      cap(bl.slice(0, bMid) + al.slice(aMid - 1)),
      cap(al.slice(0, 2) + bl.slice(-Math.min(3, bl.length))),
      cap(bl.slice(0, 2) + al.slice(-Math.min(3, al.length))),
      cap(al.slice(0, Math.min(3, al.length)) + bl.slice(-Math.min(3, bl.length))),
      cap(bl.slice(0, Math.min(3, bl.length)) + al.slice(-Math.min(3, al.length))),
      cap(al.slice(0, aMid) + "o" + bl.slice(-2)),
      cap(al) + "-" + cap(bl),
      cap(al.slice(0, 3) + bl.slice(0, 3))
    ];

    var seen = {};
    var out = [];
    for (var i = 0; i < rawList.length; i++) {
      var cand = rawList[i].replace(/([a-z])\1\1+/gi, "$1$1");
      var key = cand.toLowerCase();
      if (cand.length >= 3 && !seen[key] && key !== al && key !== bl) {
        seen[key] = true;
        out.push(cand);
      }
    }
    return out;
  }

  function initEvalMode() {
    var root = document.getElementById("evalModeApp");
    if (!root || !getEng()) return;

    var eng = getEng();
    var elInput = document.getElementById("evalInput");
    var elBtn = document.getElementById("evalBtn");
    var elResults = document.getElementById("evalResults");

    var elBlendA = document.getElementById("blendA");
    var elBlendB = document.getElementById("blendB");
    var elBlendBtn = document.getElementById("blendBtn");
    var elBlendGrid = document.getElementById("blendGrid");

    if (elResults) eng.bindCardActions(elResults);
    if (elBlendGrid) eng.bindCardActions(elBlendGrid);

    function buildEvalCardHtml(name) {
      var syl = eng.countSyllables(name);
      var ending = eng.getEndingType(name);
      var clarity = eng.getVowelClarity(name);
      var safety = eng.analyzeCommandSafety(name);
      var len = name.replace(/\s+/g, "").length;

      var score = 70;
      if (syl === 1 || syl === 2) score += 16;
      else if (syl === 3) score += 6;
      else score -= 6;
      if (safety.safe) score += 14;
      else score -= 18;
      if (ending === "vowel") score += 4;
      if (len >= 3 && len <= 8) score += 4;
      score = Math.max(25, Math.min(100, score));

      var recallNote = syl <= 2
        ? "Optimal 1 to 2 syllable snap for fast park recall"
        : "Longer multi-beat call; consider a 1 to 2 syllable nickname";
      var safetyText = safety.safe
        ? "Clear of all 8 core training cues (Sit, Stay, No, Down, Heel, Come, Paw, Fetch)"
        : "Phonetic overlap with command: " + safety.conflicts.join(", ");
      var saved = eng.hasSaved(name);

      return (
        '<div class="eval-panel" style="margin-bottom:0.85rem;">' +
        '<div class="eval-summary">' +
        '<div>' +
        '<h3 class="pet-name">' + eng.escapeHtml(name) + "</h3>" +
        '<span class="safety-pill ' + (safety.safe ? "safe" : "caution") + '">' + eng.escapeHtml(safety.label) + "</span>" +
        "</div>" +
        '<div class="eval-score-badge">Readiness Score: ' + score + "/100</div>" +
        "</div>" +
        '<div class="eval-grid">' +
        '<div class="eval-kpi"><div class="eval-kpi-label">Syllable Cadence</div><div class="eval-kpi-val">' + syl + (syl === 1 ? " Syllable" : " Syllables") + '</div><div class="eval-kpi-sub">' + eng.escapeHtml(recallNote) + "</div></div>" +
        '<div class="eval-kpi"><div class="eval-kpi-label">Ending Sound</div><div class="eval-kpi-val">' + eng.escapeHtml(ending === "vowel" ? "Open Vowel" : "Crisp Consonant") + '</div><div class="eval-kpi-sub">' + eng.escapeHtml(clarity.note) + "</div></div>" +
        '<div class="eval-kpi"><div class="eval-kpi-label">Cat Vowel Clarity</div><div class="eval-kpi-val">' + clarity.score + "% (" + eng.escapeHtml(clarity.level) + ')</div><div class="eval-kpi-sub">High-frequency -ee/-i/-y response meter</div></div>' +
        '<div class="eval-kpi"><div class="eval-kpi-label">Command Audit</div><div class="eval-kpi-val">' + (safety.safe ? "8/8 Clear" : "Collision Flag") + '</div><div class="eval-kpi-sub">' + eng.escapeHtml(safetyText) + "</div></div>" +
        "</div>" +
        '<div class="pet-card-actions" style="margin-top:0.85rem;">' +
        '<button type="button" class="btn btn-ghost btn-sm copy-btn" data-copy-name="' + eng.escapeHtml(name) + '">' + eng.escapeHtml(txt("copy", "Copy")) + "</button>" +
        '<button type="button" class="heart-btn' + (saved ? " saved" : "") + '" data-save-name="' + eng.escapeHtml(name) + '" aria-pressed="' + (saved ? "true" : "false") + '">' +
        (saved ? "&#9829; " : "&#9825; ") + eng.escapeHtml(saved ? txt("saved", "Saved") : txt("save", "Save")) +
        "</button>" +
        "</div>" +
        "</div>"
      );
    }

    function evaluateName(rawName) {
      if (!elResults) return;
      var parts = String(rawName || "").split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (!parts.length) {
        elResults.innerHTML = '<p class="pet-meaning">Type any pet name above to inspect syllables, vowel resonance, and training command safety.</p>';
        return;
      }
      var unique = [];
      for (var i = 0; i < parts.length && unique.length < 6; i++) {
        if (unique.indexOf(parts[i]) === -1) unique.push(parts[i]);
      }
      elResults.innerHTML = unique.map(buildEvalCardHtml).join("");
      eng.syncShortlistUI();
    }

    function runBlend() {
      if (!elBlendGrid) return;
      var aVal = elBlendA && elBlendA.value.trim() ? elBlendA.value.trim() : "Milo";
      var bVal = elBlendB && elBlendB.value.trim() ? elBlendB.value.trim() : "Luna";
      var blends = generateBlends(aVal, bVal);
      if (blends.length === 0) {
        elBlendGrid.innerHTML = '<p class="pet-meaning">Enter two names with letters to create custom hybrid blends.</p>';
        return;
      }
      var html = "";
      for (var i = 0; i < blends.length; i++) {
        var bName = blends[i];
        var entry = {
          name: bName,
          species: ["dog", "cat"],
          gender: "u",
          syllables: eng.countSyllables(bName),
          origin: "Custom Blend",
          meaning: "Portmanteau of " + aVal + " + " + bVal
        };
        html += eng.renderPetCard(entry, { speciesOverride: "Hybrid" });
      }
      elBlendGrid.innerHTML = html;
      eng.syncShortlistUI();
    }

    if (elBtn && elInput) {
      elBtn.addEventListener("click", function () {
        evaluateName(elInput.value);
      });
      elInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          evaluateName(elInput.value);
        }
      });
      evaluateName(elInput.value.trim() || "Mochi");
    }

    if (elBlendBtn) {
      elBlendBtn.addEventListener("click", runBlend);
    }
    if (elBlendGrid) {
      runBlend();
    }
  }

  // 7. Contact Feedback Form (/contact/ -> #contactFeedbackForm)
  function initContactForm() {
    var form = document.getElementById("contactFeedbackForm");
    if (!form || !getEng()) return;

    var eng = getEng();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var nameEl = document.getElementById("cfName");
      var emailEl = document.getElementById("cfEmail");
      var topicEl = document.getElementById("cfTopic");
      var msgEl = document.getElementById("cfMessage");
      var statusEl = document.getElementById("cfStatusMsg");

      var name = nameEl ? nameEl.value.trim() : "";
      var email = emailEl ? emailEl.value.trim() : "";
      var topic = topicEl ? topicEl.value.trim() : "General Feedback";
      var message = msgEl ? msgEl.value.trim() : "";

      if (!statusEl) return;

      if (name.length < 2) {
        statusEl.className = "form-status err";
        statusEl.textContent = "Please enter your name (at least 2 characters).";
        statusEl.toggleAttribute("hidden", false);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        statusEl.className = "form-status err";
        statusEl.textContent = "Please enter a valid reply email address.";
        statusEl.toggleAttribute("hidden", false);
        return;
      }
      if (message.length < 8) {
        statusEl.className = "form-status err";
        statusEl.textContent = "Please include a short description (at least 8 characters).";
        statusEl.toggleAttribute("hidden", false);
        return;
      }

      var subject = encodeURIComponent("[PetNameGenerator] " + topic + " from " + name);
      var body = encodeURIComponent("Name: " + name + "\nReply Email: " + email + "\nTopic: " + topic + "\n\n" + message);
      var mailtoHref = "mailto:kpimple234+pet@gmail.com?subject=" + subject + "&body=" + body;

      statusEl.className = "form-status ok";
      statusEl.innerHTML =
        "Verified locally! Click to send directly in your mail app: " +
        '<a href="' + eng.escapeHtml(mailtoHref) + '">kpimple234+pet@gmail.com</a>' +
        " (typical reply window: 24 to 48 hours).";
      statusEl.toggleAttribute("hidden", false);
    });
  }

  function boot() {
    initDogMode();
    initCatMode();
    initRabbitMode();
    initBirdMode();
    initPairMode();
    initEvalMode();
    initContactForm();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
