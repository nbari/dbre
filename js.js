(function () {
  "use strict";

  // --- Theme toggle (light / dark) ---
  function initThemeToggle() {
    var buttons = document.querySelectorAll(".theme-toggle");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var current = document.documentElement.getAttribute("data-theme") || "light";
        var next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try {
          localStorage.setItem("dbre-theme", next);
        } catch (_) {}
      });
    });
  }

  // --- Mobile drawer ---
  function initMobileNav() {
    var menuBtn = document.getElementById("mobile-menu-btn");
    var backdrop = document.getElementById("sidebar-backdrop");
    if (!menuBtn) return;

    function setOpen(open) {
      document.body.classList.toggle("nav-open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    menuBtn.addEventListener("click", function () {
      setOpen(!document.body.classList.contains("nav-open"));
    });

    if (backdrop) {
      backdrop.addEventListener("click", function () {
        setOpen(false);
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
        setOpen(false);
      }
    });
  }

  // --- Dedicated Codeboxes with language header + Copy button ---
  var COPY_ICON =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>' +
    '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>' +
    "</svg>";

  var CHECK_ICON =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    '<polyline points="20 6 9 17 4 12"></polyline>' +
    "</svg>";

  function detectLang(pre) {
    var code = pre.querySelector("code");
    var lang =
      (code && code.getAttribute("data-lang")) ||
      pre.getAttribute("data-lang") ||
      "";
    if (!lang && code && code.className) {
      var match = code.className.match(/language-([a-zA-Z0-9_-]+)/);
      if (match) lang = match[1];
    }
    var labels = {
      sh: "shell",
      bash: "bash",
      zsh: "zsh",
      sql: "sql",
      toml: "toml",
      yaml: "yaml",
      yml: "yaml",
      json: "json",
      ini: "config",
      config: "config",
      conf: "config",
    };
    var normalized = lang.trim().toLowerCase();
    return labels[normalized] || normalized || "output";
  }

  function fallbackCopy(text) {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
    } catch (_) {}
    document.body.removeChild(textarea);
  }

  function initCodeboxes() {
    var pres = document.querySelectorAll("article pre");
    pres.forEach(function (pre) {
      if (
        pre.classList.contains("wal-trace-code") ||
        (pre.parentElement && pre.parentElement.classList.contains("codebox"))
      ) {
        return;
      }

      var wrapper = document.createElement("div");
      wrapper.className = "codebox";

      var header = document.createElement("div");
      header.className = "codebox-header";

      var langBadge = document.createElement("span");
      langBadge.className = "codebox-lang";
      langBadge.textContent = detectLang(pre);

      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "copy-code-button";
      copyBtn.setAttribute("aria-label", "Copy code to clipboard");
      copyBtn.innerHTML = COPY_ICON + "<span>Copy</span>";

      var resetTimer = null;
      copyBtn.addEventListener("click", function () {
        var codeEl = pre.querySelector("code");
        var text = codeEl ? codeEl.innerText : pre.innerText;

        var onCopied = function () {
          copyBtn.classList.add("is-copied");
          copyBtn.innerHTML = CHECK_ICON + "<span>Copied</span>";
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            copyBtn.classList.remove("is-copied");
            copyBtn.innerHTML = COPY_ICON + "<span>Copy</span>";
          }, 1800);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(onCopied).catch(function () {
            fallbackCopy(text);
            onCopied();
          });
        } else {
          fallbackCopy(text);
          onCopied();
        }
      });

      header.appendChild(langBadge);
      header.appendChild(copyBtn);

      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(header);
      wrapper.appendChild(pre);
    });
  }

  // --- Search (elasticlunr) ---
  function debounce(func, wait) {
    var timeout;
    return function () {
      var context = this;
      var args = arguments;
      clearTimeout(timeout);
      timeout = setTimeout(function () {
        timeout = null;
        func.apply(context, args);
      }, wait);
    };
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function makeTeaser(body, terms) {
    var TERM_WEIGHT = 40;
    var NORMAL_WORD_WEIGHT = 2;
    var FIRST_WORD_WEIGHT = 8;
    var TEASER_MAX_WORDS = 30;

    var stemmedTerms = terms
      .filter(Boolean)
      .map(function (w) {
        return elasticlunr.stemmer(w.toLowerCase());
      });
    var termFound = false;
    var index = 0;
    var weighted = [];

    var sentences = body.toLowerCase().split(". ");
    for (var i = 0; i < sentences.length; i++) {
      var words = sentences[i].split(" ");
      var value = FIRST_WORD_WEIGHT;

      for (var j = 0; j < words.length; j++) {
        var word = words[j];
        if (word.length > 0) {
          for (var k = 0; k < stemmedTerms.length; k++) {
            if (elasticlunr.stemmer(word).startsWith(stemmedTerms[k])) {
              value = TERM_WEIGHT;
              termFound = true;
            }
          }
          weighted.push([word, value, index]);
          value = NORMAL_WORD_WEIGHT;
        }
        index += word.length + 1;
      }
      index += 1;
    }

    if (weighted.length === 0) {
      return escapeHtml(body.slice(0, 180));
    }

    var windowWeights = [];
    var windowSize = Math.min(weighted.length, TEASER_MAX_WORDS);
    var curSum = 0;
    for (var w = 0; w < windowSize; w++) {
      curSum += weighted[w][1];
    }
    windowWeights.push(curSum);

    for (var s = 0; s < weighted.length - windowSize; s++) {
      curSum -= weighted[s][1];
      curSum += weighted[s + windowSize][1];
      windowWeights.push(curSum);
    }

    var maxSumIndex = 0;
    if (termFound) {
      var maxFound = 0;
      for (var m = windowWeights.length - 1; m >= 0; m--) {
        if (windowWeights[m] > maxFound) {
          maxFound = windowWeights[m];
          maxSumIndex = m;
        }
      }
    }

    var teaser = [];
    var startIndex = weighted[maxSumIndex][2];
    for (var t = maxSumIndex; t < maxSumIndex + windowSize; t++) {
      var item = weighted[t];
      if (startIndex < item[2]) {
        teaser.push(escapeHtml(body.substring(startIndex, item[2])));
        startIndex = item[2];
      }
      startIndex = item[2] + item[0].length;
      var chunk = escapeHtml(body.substring(item[2], startIndex));
      if (item[1] === TERM_WEIGHT) {
        teaser.push("<b>" + chunk + "</b>");
      } else {
        teaser.push(chunk);
      }
    }
    teaser.push("…");
    return teaser.join("");
  }

  function initSearch() {
    var searchInput = document.getElementById("search");
    var searchPanel = document.getElementById("search-panel");
    var wrap = document.getElementById("wrap");
    var clearBtn = document.getElementById("search-clear-btn");
    if (!searchInput || !searchPanel || !wrap) return;

    var resultsHeader = searchPanel.querySelector(".search-results__header");
    var resultsItems = searchPanel.querySelector(".search-results__items");
    var MAX_ITEMS = 50;
    var index = null;

    function getIndex() {
      if (!index && window.elasticlunr && window.searchIndex) {
        index = window.elasticlunr.Index.load(window.searchIndex);
      }
      return index;
    }

    function clearSearch() {
      searchInput.value = "";
      searchPanel.hidden = true;
      wrap.hidden = false;
      resultsItems.innerHTML = "";
      resultsHeader.textContent = "";
    }

    function runSearch() {
      var term = searchInput.value.trim();
      if (!term) {
        clearSearch();
        return;
      }

      var idx = getIndex();
      if (!idx) return;

      var results = idx
        .search(term, {
          bool: "AND",
          fields: {
            title: { boost: 2 },
            body: { boost: 1 },
          },
        })
        .filter(function (r) {
          return r.doc && r.doc.body !== "";
        });

      searchPanel.hidden = false;
      wrap.hidden = true;
      resultsItems.innerHTML = "";

      if (results.length === 0) {
        resultsHeader.textContent = 'No results for "' + term + '"';
        return;
      }

      resultsHeader.textContent =
        results.length + (results.length === 1 ? " result" : " results") + ' for "' + term + '"';

      var terms = term.split(/\s+/);
      for (var i = 0; i < Math.min(results.length, MAX_ITEMS); i++) {
        var r = results[i];
        var li = document.createElement("li");
        li.className = "search-results__item";

        var link = document.createElement("a");
        link.href = r.ref;
        link.textContent = r.doc.title;

        var teaser = document.createElement("div");
        teaser.className = "search-results__teaser";
        teaser.innerHTML = makeTeaser(r.doc.body, terms);

        li.appendChild(link);
        li.appendChild(teaser);
        resultsItems.appendChild(li);
      }
    }

    searchInput.addEventListener("input", debounce(runSearch, 120));
    searchInput.addEventListener("search", runSearch);

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        clearSearch();
        searchInput.blur();
      });
    }

    document.addEventListener("keydown", function (e) {
      var tag = document.activeElement && document.activeElement.tagName;
      var isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((e.key === "/" && !isInput) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        if (window.innerWidth <= 960) {
          document.body.classList.add("nav-open");
        }
        searchInput.focus();
        searchInput.select();
      } else if (e.key === "Escape" && !searchPanel.hidden) {
        clearSearch();
        searchInput.blur();
      }
    });
  }

  function init() {
    initThemeToggle();
    initMobileNav();
    initCodeboxes();
    initSearch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
