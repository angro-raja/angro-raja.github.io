(function () {
  "use strict";

  /* ========================================================================
     0. Sleek Pre-Cache Loader (fondid + lõuend + eellaadimine)
     ======================================================================== */
  (function initPreloader() {
    var root = document.documentElement;
    var loader = document.getElementById("hx-preloader");
    var state = window.vocoLoader = { p: 0, done: false, fast: false };

    window.vocoRevealChrome = function () {
      if (!root.classList.contains("is-loading")) return;
      root.classList.remove("is-loading");
      root.classList.add("is-revealed");
    };

    if (!loader) {
      state.p = 1;
      state.done = true;
      window.vocoRevealChrome();
      return;
    }

    var isFast = loader.classList.contains("is-fast");
    var isStage = loader.classList.contains("is-stage");
    var finished = false;
    state.fast = isFast;

    function finishLoader() {
      if (finished) return;
      finished = true;
      state.p = 1;
      state.done = true;
      try { sessionStorage.setItem("voco_preloaded", "1"); } catch (e) {}
      if (isStage) {
        loader.style.display = "none";
        if (!window.vocoStageLoader) window.vocoRevealChrome();
        else setTimeout(window.vocoRevealChrome, 2600);
        return;
      }
      loader.classList.add("is-done");
      if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        for (var fk in shapeCache) { if (fk.indexOf("mono10-") === 0) delete shapeCache[fk]; }
        if (activeShape && activeShape.indexOf("mono10-") === 0) {
          setWebGLTargets(activeShape, 0.0, true, false, true);
        }
      });
    }

    setTimeout(function () { loader.style.display = "none"; }, 420);
    }

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var pageLoaded = new Promise(function (resolve) {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", resolve, { once: true });
    });
    // Tähistaeva taust on alati hetkeks üksi ees — ka vahemälust tulles (~340ms), esmalaadimisel kuniks varad valmis (~760ms+)
    var minDelay = new Promise(function (resolve) {
      setTimeout(resolve, isStage ? (isFast ? 180 : 380) : (isFast ? 60 : 280));
    });
    Promise.all([fontsReady, pageLoaded, minDelay]).then(finishLoader);
    setTimeout(finishLoader, isFast ? 1200 : 2600);
  })();

  /* ========================================================================
     1. Teema (ainult tume režiim #0a0a0d)
     ======================================================================== */
  document.documentElement.setAttribute("data-theme", "dark");
  function enforceDarkTheme() {
    if (document.documentElement.getAttribute("data-theme") !== "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    }
    document.documentElement.style.colorScheme = "dark";
    if (document.body) {
      document.body.classList.remove("is-stage-light-slide");
    }
    var st = document.getElementById("ennisz-stage");
    if (st) st.classList.remove("is-slide-light");
  }
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) enforceDarkTheme();
  });
  window.addEventListener("pageshow", enforceDarkTheme);
  window.addEventListener("focus", enforceDarkTheme);

  function currentTheme() {
    return "dark";
  }

  /* ========================================================================
     2. Mobiilimenüü sahtel
     ======================================================================== */
  var menuToggle = document.getElementById("menu-toggle");
  var mobileDrawer = document.getElementById("mobile-drawer");
  var drawerClose = document.getElementById("drawer-close");

  function setDrawerOpen(isOpen) {
    if (!mobileDrawer || !menuToggle) return;
    mobileDrawer.hidden = !isOpen;
    menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    document.body.style.overflow = isOpen ? "hidden" : "";
    if (isOpen && drawerClose) drawerClose.focus();
    else if (!isOpen) menuToggle.focus();
  }

  function isAnyOverlayOpen() {
    var cmd = document.getElementById("hx-command-modal");
    var doc = document.getElementById("hx-doc-modal");
    var cas = document.getElementById("hx-case-drawer");
    return Boolean(
      (mobileDrawer && !mobileDrawer.hidden) ||
      (cmd && !cmd.hidden) ||
      (doc && !doc.hidden) ||
      (cas && !cas.hidden) ||
      document.body.classList.contains("is-overview-mode")
    );
  }

  function setHomeViewMode(mode) {
    var stageSec = document.getElementById("ennisz-stage");
    var ovSec = document.getElementById("hx-home-overview");
    if (!stageSec || !ovSec) return;
    var isOverview = mode === "overview";
    stageSec.hidden = isOverview;
    ovSec.hidden = !isOverview;
    document.body.classList.toggle("is-overview-mode", isOverview);
    document.querySelectorAll("[data-home-view]").forEach(function (btn) {
      var targetMode = btn.getAttribute("data-home-view");
      if (btn.classList.contains("hx-view-btn")) {
        var active = targetMode === (isOverview ? "overview" : "stage");
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      }
    });
    if (isOverview) {
      window.scrollTo(0, 0);
      updateGlobalProgress();
    } else if (typeof window.__vocoSyncStageProgress === "function") {
      window.__vocoSyncStageProgress();
    }
  }

  function openDocPreview(url, title) {
    var modal = document.getElementById("hx-doc-modal");
    var iframe = document.getElementById("hx-doc-iframe");
    var titleEl = document.getElementById("hx-doc-title");
    var extEl = document.getElementById("hx-doc-ext");
    if (!modal || !iframe || !url) return;
    if (titleEl) titleEl.textContent = title || "DOKUMENDI EELVAADE";
    if (extEl) extEl.setAttribute("href", url);
    iframe.setAttribute("src", url);
    modal.hidden = false;
  }

  function closeDocPreview() {
    var modal = document.getElementById("hx-doc-modal");
    var iframe = document.getElementById("hx-doc-iframe");
    if (!modal) return;
    modal.hidden = true;
    if (iframe) iframe.setAttribute("src", "about:blank");
  }

  function openCaseDrawer(caseData) {
    var drawer = document.getElementById("hx-case-drawer");
    if (!drawer || !caseData) return;
    var tEl = document.getElementById("hx-case-title");
    var eEl = document.getElementById("hx-case-excerpt");
    var cEl = document.getElementById("hx-case-content");
    var yEl = document.getElementById("hx-case-year");
    var rEl = document.getElementById("hx-case-role");
    var mEl = document.getElementById("hx-case-module");
    var oEl = document.getElementById("hx-case-outcome");
    var kEl = document.getElementById("hx-case-techs");
    var uEl = document.getElementById("hx-case-fullurl");
    var labsWrap = document.getElementById("hx-case-labs-wrap");
    var labsList = document.getElementById("hx-case-labs");
    var sideActs = document.getElementById("hx-case-side-actions");

    if (tEl) tEl.textContent = caseData.title || "";
    if (eEl) eEl.textContent = caseData.excerpt || "";
    if (cEl) cEl.innerHTML = caseData.content || "";
    if (yEl) yEl.textContent = caseData.year || "2026";
    if (rEl) rEl.textContent = caseData.role || "";
    if (mEl) mEl.textContent = caseData.module || "";
    if (oEl) oEl.textContent = caseData.outcome || "";
    if (kEl) kEl.textContent = caseData.techs || "";
    if (uEl && caseData.url) uEl.setAttribute("href", caseData.url);

    if (sideActs) {
      sideActs.innerHTML = "";
      if (caseData.demoUrl) {
        var dBtn = document.createElement("button");
        dBtn.type = "button";
        dBtn.className = "pill-btn";
        dBtn.style.width = "100%";
        dBtn.style.justifyContent = "center";
        dBtn.textContent = "Ava põhidokument eelvaates ⊞";
        dBtn.addEventListener("click", function () {
          openDocPreview(caseData.demoUrl, caseData.title);
        });
        sideActs.appendChild(dBtn);
      }
      if (caseData.repoUrl) {
        var rLink = document.createElement("a");
        rLink.className = "hx-copy-chip mono";
        rLink.style.justifyContent = "center";
        rLink.setAttribute("href", caseData.repoUrl);
        rLink.setAttribute("target", "_blank");
        rLink.setAttribute("rel", "noopener noreferrer");
        rLink.textContent = "AVA GITHUB (ANGRO-EDU) ↗";
        sideActs.appendChild(rLink);
      }
    }

    if (labsWrap && labsList) {
      labsList.innerHTML = "";
      if (Array.isArray(caseData.labs) && caseData.labs.length > 0) {
        labsWrap.hidden = false;
        caseData.labs.forEach(function (lb, lIdx) {
          var hasDoc = Boolean(lb.doc) && !lb.ext_only;
          var row = document.createElement(hasDoc ? "button" : "a");
          if (hasDoc) {
            row.type = "button";
            row.className = "hx-invert-row";
            row.addEventListener("click", function () {
              openDocPreview(lb.doc, lb.code + " — " + lb.title);
            });
          } else {
            row.className = "hx-invert-row";
            row.setAttribute("href", lb.doc || caseData.url || "#");
            if (lb.ext_only) {
              row.setAttribute("target", "_blank");
              row.setAttribute("rel", "noopener noreferrer");
            }
          }
          row.innerHTML =
            '<span class="hx-inv-num mono">0' + (lIdx + 1) + '</span>' +
            '<span class="hx-inv-title">' + (lb.title || "") + '</span>' +
            '<span class="hx-inv-mod mono">' + (lb.module || "") + '</span>' +
            '<span class="hx-inv-out mono">' + (lb.code || "") + '</span>' +
            '<span class="hx-inv-arrow mono">' + (hasDoc ? "EELVAADE ⊞" : "AVA →") + '</span>';
          labsList.appendChild(row);
        });
      } else {
        labsWrap.hidden = true;
      }
    }

    drawer.hidden = false;
  }

  function closeCaseDrawer() {
    var drawer = document.getElementById("hx-case-drawer");
    if (drawer) drawer.hidden = true;
  }

  function updateGlobalProgress() {
    var codeEl = document.getElementById("hx-progress-code");
    var fillEl = document.getElementById("hx-bottom-fill");
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    if (fillEl) fillEl.style.transform = "scaleX(" + ratio.toFixed(3) + ")";
    if (codeEl && (!document.getElementById("ennisz-stage") || document.body.classList.contains("is-overview-mode"))) {
      var pct = Math.round(ratio * 100);
      var str = pct < 10 ? "00" + pct : pct < 100 ? "0" + pct : String(pct);
      codeEl.textContent = "P " + str;
    }
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", function () { setDrawerOpen(mobileDrawer.hidden); });
  }
  if (drawerClose) {
    drawerClose.addEventListener("click", function () { setDrawerOpen(false); });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && mobileDrawer && !mobileDrawer.hidden) setDrawerOpen(false);
  });

  function hexToRgb(hex) {
    var clean = (hex || "").replace("#", "");
    if (clean.length !== 6) return [227, 229, 234];
    var num = parseInt(clean, 16);
    if (isNaN(num)) return [227, 229, 234];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  // EKG südamelöögi laine funktsioon haigla IT-halduse visuaalile (0..1 -> -1..1)
  function ecgWave(u) {
    var x = ((u % 1) + 1) % 1;
    if (x > 0.34 && x < 0.40) return -0.22 * Math.sin(((x - 0.34) / 0.06) * Math.PI);
    if (x >= 0.40 && x < 0.44) return 1.0 * Math.sin(((x - 0.40) / 0.04) * Math.PI);
    if (x >= 0.44 && x < 0.48) return -0.45 * Math.sin(((x - 0.44) / 0.04) * Math.PI);
    if (x >= 0.56 && x < 0.65) return 0.28 * Math.sin(((x - 0.56) / 0.09) * Math.PI);
    return 0;
  }

  /* ========================================================================
     3. Täisekraan avalehe osakeste mootor & stseenid
     ======================================================================== */
  var stageEl = document.getElementById("ennisz-stage");
  var stageCanvas = document.getElementById("stage-canvas");

  if (stageEl && stageCanvas && stageCanvas.getContext) {
    initEnniszStage(stageEl, stageCanvas);
  } else {
    initSubpageAmbientCanvas();
  }

  function initEnniszStage(stage, canvas) {
    var gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }) ||
             canvas.getContext("experimental-webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    var prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var slidesData = [];
    var dataScript = document.getElementById("voco-stage-slides");
    if (dataScript) {
      try {
        slidesData = JSON.parse(dataScript.textContent || "[]");
      } catch (e) {
        slidesData = [];
      }
    }
    if (!slidesData.length) return;

    var slidesDataEt = JSON.parse(JSON.stringify(slidesData));
    var currentLang = "et";
    try { currentLang = localStorage.getItem("voco_lang") === "en" ? "en" : "et"; } catch (eLang) {}

    function tUi(key, fallback) {
      if (currentLang === "en" && window.VOCO_I18N_EN && window.VOCO_I18N_EN.ui && window.VOCO_I18N_EN.ui[key]) {
        return window.VOCO_I18N_EN.ui[key];
      }
      return fallback;
    }

    function mergeEnSlides() {
      var pack = window.VOCO_I18N_EN;
      if (!pack || !pack.slides) return;
      for (var si = 0; si < slidesDataEt.length; si++) {
        var base = JSON.parse(JSON.stringify(slidesDataEt[si]));
        var en = currentLang === "en" ? pack.slides[si] : null;
        if (en) {
          if (en.title !== undefined) base.title = en.title;
          if (en.subtitle !== undefined) base.subtitle = en.subtitle;
          if (en.hudMeta !== undefined) base.hudMeta = en.hudMeta;
          if (en.bottomLinkLabel !== undefined) base.bottomLinkLabel = en.bottomLinkLabel;
          if (en.duoFoot && base.duoFoot) {
            if (en.duoFoot.text) base.duoFoot.text = en.duoFoot.text;
            if (en.duoFoot.cta) base.duoFoot.cta = en.duoFoot.cta;
          }
          if (Array.isArray(en.cards) && Array.isArray(base.cards)) {
            en.cards.forEach(function (ec, ci) {
              if (!base.cards[ci]) return;
              if (ec.title) base.cards[ci].title = ec.title;
              if (ec.desc) base.cards[ci].desc = ec.desc;
            });
          }
          if (Array.isArray(en.extraStrip) && Array.isArray(base.extraStrip)) {
            en.extraStrip.forEach(function (ex, xi) {
              if (!base.extraStrip[xi]) return;
              if (ex.label) base.extraStrip[xi].label = ex.label;
              if (ex.value) base.extraStrip[xi].value = ex.value;
            });
          }
          if (Array.isArray(en.actions) && Array.isArray(base.actions)) {
            en.actions.forEach(function (ea, ai) {
              if (!base.actions[ai]) return;
              if (ea.label) base.actions[ai].label = ea.label;
            });
          }
          if (en.caseData && base.caseData) {
            ["title", "excerpt", "role", "module", "outcome", "learned", "reflection"].forEach(function (k) {
              if (en.caseData[k] !== undefined) base.caseData[k] = en.caseData[k];
            });
          }
        }
        slidesData[si] = base;
      }
    }

    function applyLanguageUi(lang) {
      currentLang = lang === "en" ? "en" : "et";
      try { localStorage.setItem("voco_lang", currentLang); } catch (eLs) {}
      document.documentElement.lang = currentLang;
      var pack = window.VOCO_I18N_EN;
      var sw = document.getElementById("hx-lang-switch");
      if (sw) {
        sw.setAttribute("data-active-lang", currentLang);
        sw.querySelectorAll("[data-lang]").forEach(function (b) {
          var isA = b.getAttribute("data-lang") === currentLang;
          b.classList.toggle("is-active", isA);
          b.setAttribute("aria-pressed", isA ? "true" : "false");
        });
      }
      // Top nav pills
      document.querySelectorAll(".hx-pill-label, .mobile-nav-list a span").forEach(function (el) {
        if (!el.dataset.etTxt) el.dataset.etTxt = el.textContent.trim();
        var orig = el.dataset.etTxt;
        el.textContent = (currentLang === "en" && pack && pack.nav && pack.nav[orig]) ? pack.nav[orig] : orig;
      });
      // Hero role line
      var hRole = document.querySelector(".hx-hero-datum-role");
      if (hRole) {
        if (!hRole.dataset.etTxt) hRole.dataset.etTxt = hRole.textContent.trim();
        hRole.textContent = (currentLang === "en" && pack && pack.heroRole) ? pack.heroRole : hRole.dataset.etTxt;
      }
      // Left rail main buttons
      if (pack && pack.railMain) {
        Object.keys(pack.railMain).forEach(function (id) {
          var btn = document.getElementById(id);
          if (!btn) return;
          var sp = btn.querySelector("span:last-child");
          if (!sp) return;
          if (!sp.dataset.etTxt) sp.dataset.etTxt = sp.textContent.trim();
          sp.textContent = currentLang === "en" ? pack.railMain[id] : sp.dataset.etTxt;
        });
      }
      // Rail group labels
      document.querySelectorAll(".rail-group-label").forEach(function (gl) {
        if (!gl.dataset.etTxt) gl.dataset.etTxt = gl.textContent.trim();
        gl.textContent = (currentLang === "en" && pack && pack.railGroupLabels && pack.railGroupLabels[gl.dataset.etTxt])
          ? pack.railGroupLabels[gl.dataset.etTxt]
          : gl.dataset.etTxt;
      });
      // Rail sub buttons
      document.querySelectorAll(".rail-sub-btn[data-slide-jump]").forEach(function (sb) {
        var idx = parseInt(sb.getAttribute("data-slide-jump"), 10);
        if (!sb.dataset.etTxt) sb.dataset.etTxt = sb.textContent.trim();
        sb.textContent = (currentLang === "en" && pack && pack.railSubs && pack.railSubs[idx]) ? pack.railSubs[idx] : sb.dataset.etTxt;
      });
      // Side panel static chrome
      var sbBack = document.getElementById("stage-side-back");
      if (sbBack) sbBack.textContent = tUi("backToView", "← Tagasi vaatesse");
      var sbHint = document.querySelector(".stage-side-hint");
      if (sbHint) sbHint.textContent = tUi("closeEsc", "sulge [ESC]");

      mergeEnSlides();
    }

    var langSwitchEl = document.getElementById("hx-lang-switch");
    if (langSwitchEl) {
      langSwitchEl.querySelectorAll("[data-lang]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextL = btn.getAttribute("data-lang");
          btn.blur();
          if (nextL === currentLang) return;
          applyLanguageUi(nextL);
          applySlide(currentIndex, true);
        });
      });
    }

    var workOffset = parseInt(stage.getAttribute("data-work-offset") || "2", 10);
    var workCount = parseInt(stage.getAttribute("data-work-count") || "5", 10);
    var width = window.innerWidth;
    var height = window.innerHeight;
    var PARTICLE_COUNT = width < 768 ? 2800 : 6500;
    var currentIndex = 0;
    var activeShape = slidesData[0].shape || "monogram";
    var lastWheelTime = 0;
    var wheelAccum = 0;
    var wheelResetTimer = null;
    var touchStartY = 0;
    var pointer = { x: 0, y: 0, active: false };
    var mouseSmooth = { x: 0, y: 0, active: 0 };
    var currentColorA = [227 / 255, 229 / 255, 234 / 255];
    var targetColorA = [227 / 255, 229 / 255, 234 / 255];
    var currentColorB = [206 / 255, 228 / 255, 159 / 255];
    var targetColorB = [206 / 255, 228 / 255, 159 / 255];
    var textSwapTimer = null;
    var slideGen = 0;
    var catCurtainTimer = null;
    var vocoDuoHideTimer = null;
    var slideEnteredAt = performance.now();
    var camRotX = 0;
    var camRotY = 0;
    var morphProgress = 1.0;
    var morphDuration = 1.25;
    var morphDir = 1.0;
    var morphCategoryWarp = 0.0;
    var currentMode = 0.0;
    var fromMode = 0.0;
    var toMode = 0.0;
    var fromObjLift = 0.0;
    var toObjLift = 0.0;
    var hasUISmooth = 0.0;
    var targetHasUI = 0.0;
    var loaderState = window.vocoLoader || null;
    var loaderOn = 0.0;
    var loadDisplay = 0.0;
    var loaderExiting = false;
    var currentObjLift = 0.58;
    var targetObjLift = 0.58;
    var currentUiSpawnY = -0.46;
    var targetUiSpawnY = -0.46;
    var currentUiCenterY = 0.30;
    var targetUiCenterY = 0.30;
    var currentFullBackdrop = 0.0;
    var targetFullBackdrop = 0.0;
    var lightModeSmooth = 0.0;
    var targetSlideLight = 0.0;

    var stageGlow = document.getElementById("stage-glow");
    var stageCounter = document.getElementById("stage-counter");
    var stageDots = document.querySelectorAll(".stage-dot");
    var heroSubEl = document.getElementById("stage-hero-sub");
    var catCurtainEl = document.getElementById("stage-cat-curtain");
    var catLabelEl = document.getElementById("stage-cat-label");
    var centerWrap = document.getElementById("stage-center");
    var centerKicker = document.getElementById("stage-kicker");
    var centerTitle = document.getElementById("stage-title");
    var centerTitleLink = document.getElementById("stage-title-link");
    var centerTitleText = document.getElementById("stage-title-text");
    var centerSubtitle = document.getElementById("stage-subtitle");
    var centerOverview = document.getElementById("stage-overview-board");
    var centerCards = document.getElementById("stage-cards");
    var centerActions = document.getElementById("stage-actions");
    var scrollHint = document.getElementById("stage-scroll-hint");
    var scrollLabel = document.getElementById("scroll-label");
    var railHomeBtn = document.getElementById("rail-home-btn");
    var railHomeSublist = document.getElementById("rail-home-sublist");
    var railHomeSubUnlocked = false;
    var railTrackFillHome = document.getElementById("rail-track-fill-home");
    var railWorkBtn = document.getElementById("rail-work-btn");
    var railSkillsBtn = document.getElementById("rail-skills-btn");
    var railContactBtn = document.getElementById("rail-contact-btn");
    var railWorkSublist = document.getElementById("rail-work-sublist");
    var railSkillsSublist = document.getElementById("rail-skills-sublist");
    var railSubButtons = document.querySelectorAll("[data-slide-jump]");
    var railTrackFill1 = document.getElementById("rail-track-fill-1");
    var railTrackFillPersonal = document.getElementById("rail-track-fill-personal");
    var railTrackFill2 = document.getElementById("rail-track-fill-2");
    var railTrackFill3 = document.getElementById("rail-track-fill-3");
    var centerExtra = document.getElementById("stage-extra-strip");
    var sidePanel = document.getElementById("stage-side-panel");
    var sideBody = document.getElementById("stage-side-body");
    var sideBackBtn = document.getElementById("stage-side-back");
    var sideInner = sidePanel ? sidePanel.querySelector(".stage-side-inner") : null;
    var sideHintEl = sidePanel ? sidePanel.querySelector(".stage-side-hint") : null;
    var defaultSideHint = sideHintEl ? sideHintEl.textContent : "Keri ↑ / ↓ järgmisele teemale · ← sulge";
    var isSideOpen = false;
    var lastSideScrollTime = 0;
    var sideEdgeArmedDir = 0;
    var sideEdgeArmedAt = 0;
    var sideHintResetTimer = null;

    function resetSideEdgeLatch() {
      sideEdgeArmedDir = 0;
      sideEdgeArmedAt = 0;
      if (sideHintResetTimer) {
        clearTimeout(sideHintResetTimer);
        sideHintResetTimer = null;
      }
    }

    if (sideInner) {
      sideInner.addEventListener("scroll", function () {
        lastSideScrollTime = Date.now();
        if (sideEdgeArmedDir !== 0) resetSideEdgeLatch();
      }, { passive: true });
    }

    function escHtml(str) {
      return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    var activeHaCleanup = null;

    function closeSidePanel() {
      if (activeHaCleanup) {
        activeHaCleanup();
        activeHaCleanup = null;
      }
      var existingLb = document.getElementById("design-lightbox-overlay");
      if (existingLb) existingLb.remove();
      if (!isSideOpen) return;
      isSideOpen = false;
      resetSideEdgeLatch();
      stage.classList.remove("is-side-open");
      if (sidePanel) sidePanel.setAttribute("aria-hidden", "true");
    }

    function openSidePanel(slide, customCase) {
      var c = customCase || (slide && slide.caseData);
      if (!sidePanel || !sideBody || !slide || !c) return;
      if (activeHaCleanup) {
        activeHaCleanup();
        activeHaCleanup = null;
      }
      resetSideEdgeLatch();
      lastSideScrollTime = Date.now();
      var kickerTxt = c.kicker || slide.kicker || c.module || "";
      var isThesisBottomDoc = Boolean(c.demoUrl && (c.slug === "proxmox-ha-katastroofitaaste" || c.widget === "ha-sim"));
      var docActionHtml = c.demoUrl
        ? '<div class="side-doc-actions' + (isThesisBottomDoc ? ' is-centered-bottom' : '') + '">' +
            '<button type="button" class="hx-stage-link mono is-primary is-hero-cta" data-doc-preview="' + escHtml(c.demoUrl) + '" data-doc-title="' + escHtml(c.title || "Dokument") + '">' +
            ((c.slug === "proxmox-ha-katastroofitaaste" || (c.module && c.module.toLowerCase().indexOf("lipulaev-lõputöö") !== -1))
              ? 'Ava lõputöö dokumentatsioon'
              : 'Ava dokumentatsioon') +
            '</button>' +
          '</div>'
        : '';
      var html =
        '<div class="side-detail-head">' +
          '<span class="side-detail-kicker mono">' + escHtml(kickerTxt) + '</span>' +
          '<h2>' + escHtml(c.title || slide.short || "") + '</h2>' +
          (c.excerpt ? '<p class="side-detail-lead">' + escHtml(c.excerpt) + '</p>' : '') +
        '</div>' +
        '<div class="side-spec-row">' +
          '<div class="side-spec-item"><span class="mono">' + tUi("catA", "A // KATEGOORIA") + '</span><strong>' + escHtml(c.module || "VOCO IS26") + '</strong></div>' +
          '<div class="side-spec-item"><span class="mono">' + tUi("catB", "B // ROLL &amp; PERIOOD") + '</span><strong>' + escHtml((c.role || "VOCO IS26") + (c.year ? " · " + c.year : "")) + '</strong></div>' +
          '<div class="side-spec-item"><span class="mono">' + tUi("catC", "C // TULEMUS") + '</span><strong>' + escHtml(c.outcome || "Valmis") + '</strong></div>' +
          '<div class="side-spec-item"><span class="mono">' + tUi("catD", "D // TEHNOLOOGIAD") + '</span><strong>' + escHtml(c.techs || "—") + '</strong></div>' +
        '</div>' +
        (c.demoUrl
          ? (isThesisBottomDoc ? '' : docActionHtml)
          : (Array.isArray(c.repoLinks) && c.repoLinks.length
              ? '<div class="side-doc-actions">' +
                  c.repoLinks.map(function (rl, rIdx) {
                    return '<a class="hx-stage-link mono' + (rIdx === 0 ? ' is-primary is-hero-cta' : '') + '" href="' + escHtml(rl.url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(rl.label || "Ava GitHub repo ↗") + '</a>';
                  }).join('') +
                '</div>'
              : (c.repoUrl
                  ? '<div class="side-doc-actions">' +
                      '<a class="hx-stage-link mono is-primary is-hero-cta" href="' + escHtml(c.repoUrl) + '" target="_blank" rel="noopener noreferrer">' + escHtml(c.repoLabel || "Ava GitHub repo ↗") + '</a>' +
                    '</div>'
                  : '')));

      if (c.widget === "ha-sim") {
        html +=
          '<div class="side-widget-box side-ha-sim ha-sim-v2" id="side-ha-sim">' +
            '<div class="side-widget-head">' +
              '<span class="mono">PROXMOX VE 9.1.1 // TARTUDIAG-CL · NODE 1 → NODE 2 FAILOVER SIMULAATOR</span>' +
              '<div class="ha-head-status-row"><span class="side-ha-qpill mono" data-ha-quorum>2/2 ONLINE · PROXMOX HA KONF.</span><span class="ha-sim-hint mono" data-ha-hint>' + tUi("haHint", "· Klõpsa nuppudel simulatsiooni katsetamiseks") + '</span></div>' +
            '</div>' +
            '<div class="ha-sim-controls-row">' +
              '<button type="button" class="ha-sim-btn is-active mono" data-ha-mode="normal">1 · Tavarežiim</button>' +
              '<button type="button" class="ha-sim-btn is-danger mono" data-ha-mode="fail-n1">2 · Node 1 rike</button>' +
              '<button type="button" class="ha-sim-btn is-warn mono" data-ha-mode="fail-n2">3 · Node 2 rike</button>' +
              '<button type="button" class="ha-sim-btn is-restore mono" data-ha-mode="failback">4 · Live Failback</button>' +
            '</div>' +
            '<div class="ha-sim-kpis">' +
              '<div class="ha-sim-kpi"><span class="mono">QUORUM &amp; MASTER</span><strong data-ha-kpi-quorum>2/2 OK · pve01</strong></div>' +
              '<div class="ha-sim-kpi"><span class="mono">RTO (TAASTEAJA KELL)</span><strong data-ha-kpi-rto>00s (ootel)</strong></div>' +
              '<div class="ha-sim-kpi"><span class="mono">RPO (ZFS SYNC)</span><strong data-ha-kpi-rpo>5 min (&lt; 15m max)</strong></div>' +
              '<div class="ha-sim-kpi"><span class="mono">KLIINILINE KÄIDELDAVUS</span><strong data-ha-kpi-vdi>28/28 VDI · AD/HIS/PACS</strong></div>' +
            '</div>' +
            '<div class="ha-sim-stepper" aria-label="Failover etapid">' +
              '<div class="ha-step" data-ha-step="1"><span class="ha-step-dot" aria-hidden="true"></span><span class="mono ha-step-time">T+00s</span><strong>Toite / NIC kadu</strong></div>' +
              '<div class="ha-step" data-ha-step="2"><span class="ha-step-dot" aria-hidden="true"></span><span class="mono ha-step-time">T+10s</span><strong>Corosync timeout</strong></div>' +
              '<div class="ha-step" data-ha-step="3"><span class="ha-step-dot" aria-hidden="true"></span><span class="mono ha-step-time">T+22s</span><strong>Sõlme isolatsioon &amp; CRM</strong></div>' +
              '<div class="ha-step" data-ha-step="4"><span class="ha-step-dot" aria-hidden="true"></span><span class="mono ha-step-time">T+38s</span><strong>ZFS replika mount</strong></div>' +
              '<div class="ha-step" data-ha-step="5"><span class="ha-step-dot" aria-hidden="true"></span><span class="mono ha-step-time">T+58s</span><strong>28 VDI ONLINE</strong></div>' +
            '</div>' +
            '<div class="ha-sim-topo">' +
              '<div class="ha-topo-node is-online" data-ha-node="1">' +
                '<div class="ha-topo-head"><div><strong>pve01 (Node 1)</strong><span class="mono ha-topo-ip">10.94.1.11 · Dell iDRAC9</span></div><span class="ha-topo-badge mono" data-ha-state="1">ONLINE · PRIMARY</span></div>' +
                '<div class="ha-topo-bars">' +
                  '<div class="ha-metric-line"><span class="mono">CPU</span><div class="ha-mbar"><span data-ha-cpu-bar="1" style="width:38%"></span></div><span class="mono" data-ha-cpu-txt="1">38%</span></div>' +
                  '<div class="ha-metric-line"><span class="mono">RAM</span><div class="ha-mbar"><span data-ha-ram-bar="1" style="width:56%"></span></div><span class="mono" data-ha-ram-txt="1">56%</span></div>' +
                '</div>' +
                '<div class="ha-topo-storage mono" data-ha-stor="1">local-zfs (NVMe Mirror) · READ/WRITE</div>' +
                '<div class="ha-workload-bay" data-ha-bay="1"></div>' +
              '</div>' +
              '<div class="ha-topo-bridge" data-ha-bridge>' +
                '<div class="ha-bridge-pill mono" data-ha-link-label>⇄ SYNC OK</div>' +
                '<div class="ha-bridge-line"><span class="ha-bridge-pulse"></span></div>' +
                '<div class="ha-bridge-meta mono"><span>Corosync Ring 0/1 · &lt;1ms</span><span>pvesr ZFS · iga 5 min</span><span>VLAN Trunk · RKAS</span><span>Tootmises: QDevice 3. hääl</span></div>' +
              '</div>' +
              '<div class="ha-topo-node is-online" data-ha-node="2">' +
                '<div class="ha-topo-head"><div><strong>pve02 (Node 2)</strong><span class="mono ha-topo-ip">10.94.1.12 · Dell iDRAC9</span></div><span class="ha-topo-badge mono" data-ha-state="2">ONLINE · STANDBY</span></div>' +
                '<div class="ha-topo-bars">' +
                  '<div class="ha-metric-line"><span class="mono">CPU</span><div class="ha-mbar"><span data-ha-cpu-bar="2" style="width:12%"></span></div><span class="mono" data-ha-cpu-txt="2">12%</span></div>' +
                  '<div class="ha-metric-line"><span class="mono">RAM</span><div class="ha-mbar"><span data-ha-ram-bar="2" style="width:18%"></span></div><span class="mono" data-ha-ram-txt="2">18%</span></div>' +
                '</div>' +
                '<div class="ha-topo-storage mono" data-ha-stor="2">local-zfs (Replica) · WARM TARGET</div>' +
                '<div class="ha-workload-bay" data-ha-bay="2"></div>' +
              '</div>' +
            '</div>' +
            '<div class="ha-sim-console mono" data-ha-log role="log" aria-live="polite"></div>' +
          '</div>';
      }

      if (c.widget === "homelab-arch") {
        html +=
          '<div class="side-widget-box arch-diagram-box arch-noc-box" id="side-homelab-arch">' +
            '<div class="side-widget-head">' +
              '<span class="mono">PVE-HOME // RIISTVARA, VIRTUALISEERIMINE &amp; MINI-RACK ROADMAP</span>' +
              '<span class="side-ha-qpill mono">24/7 LIVE · 65W TDP · ZERO OPEN PORTS</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">PROTSESSOR</span><strong>i7-8700 (6C/12T)</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">MÄLU (RAM)</span><strong>32 GB DDR4-2666</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">RPOOL (NVME)</span><strong>2× 1TB ZFS RAID-1</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">TANK (BACKUP)</span><strong>4TB SATA III CMR</strong></div>' +
            '</div>' +
            '<div class="arch-noc-pipeline" aria-label="Kodulabori kihiline arhitektuur">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // RIISTVARA</span><strong>pve-home Build</strong><span>i7-8700 · Intel I219-V 1GbE · Always-On BIOS</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // HÜPERVIISOR</span><strong>Proxmox VE 8/9</strong><span>ZFS Mirror · vmbr0 · VZDump snapshots</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // VM &amp; LXC</span><strong>HAOS · AI · Seire</strong><span>VM101 HAOS · VM102 Ollama · CT104 Kuma</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">04 // LIGIPÄÄS</span><strong>Tailscale Zero-Trust</strong><span>CT103 WireGuard · Ed25519 · 0 avatud porti</span></div>' +
            '</div>' +
            '<div class="ha-plan-charts">' +
              '<div class="arch-noc-panel">' +
                '<div class="ha-plan-chart-title mono">32 GB DDR4-2666 RAM JAOTUS</div>' +
                '<div class="ha-bar-row"><span class="mono">VM102 AI &amp; Docker</span><div class="ha-bar-track"><div class="ha-bar-fill" style="width:50%"></div></div><span class="mono">16.0 GB</span></div>' +
                '<div class="ha-bar-row"><span class="mono">ZFS ARC Cache</span><div class="ha-bar-track"><div class="ha-bar-fill is-accent" style="width:19%"></div></div><span class="mono">6.0 GB</span></div>' +
                '<div class="ha-bar-row"><span class="mono">VM101 Home Assist.</span><div class="ha-bar-track"><div class="ha-bar-fill" style="width:12.5%"></div></div><span class="mono">4.0 GB</span></div>' +
                '<div class="ha-bar-row"><span class="mono">CT103/104 + Host</span><div class="ha-bar-track"><div class="ha-bar-fill is-accent" style="width:9.5%"></div></div><span class="mono">3.0 GB</span></div>' +
                '<div class="ha-bar-row"><span class="mono">Vaba / Lab Sandbox</span><div class="ha-bar-track"><div class="ha-bar-fill" style="width:9%"></div></div><span class="mono">3.0 GB</span></div>' +
              '</div>' +
              '<div class="arch-noc-panel">' +
                '<div class="ha-plan-chart-title mono">SALVESTUS &amp; AKTIIVSED TEENUSED</div>' +
                '<div class="ha-plan-table">' +
                  '<div class="ha-plan-tr"><span class="mono">RPOOL</span><strong>2× 1TB M.2 NVMe · ZFS Mirror</strong><span class="mono ha-status">VM / OS</span></div>' +
                  '<div class="ha-plan-tr"><span class="mono">TANK</span><strong>4TB SATA III 3.5&quot; CMR HDD</strong><span class="mono ha-status">BACKUP</span></div>' +
                  '<div class="ha-plan-tr"><span class="mono">VM102</span><strong>Ollama · qwen3.5:9b · Open WebUI</strong><span class="mono ha-status">AI CORE</span></div>' +
                  '<div class="ha-plan-tr"><span class="mono">VM101</span><strong>HAOS · Zigbee 3.0 USB · MQTT</strong><span class="mono ha-status">IOT</span></div>' +
                  '<div class="ha-plan-tr"><span class="mono">CT103</span><strong>Tailscale Subnet Router · MagicDNS</strong><span class="mono ha-status">VPN</span></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="arch-sub-label mono">4-ETAPILINE UUENDUSPLAAN // 6U–9U MINI-RACK, VLAN, NAS &amp; GPU</div>' +
            '<div class="arch-noc-pipeline is-roadmap">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">ETAPP 01</span><strong>Kapp &amp; UPS</strong><span>6U–9U 19&quot; kapp, 24p patch, 1U PDU &amp; Pure Sinewave UPS</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">ETAPP 02</span><strong>2.5GbE &amp; VLAN</strong><span>L2+ PoE+ switch + SFP+, VLAN 10/20/30/40 isolatsioon</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">ETAPP 03</span><strong>64GB &amp; PBS NAS</strong><span>64 GB RAM + 4-bay ZFS RAIDZ1 NAS (3-2-1 reegel)</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">ETAPP 04</span><strong>GPU Kiirendus</strong><span>VFIO Passthrough · 12–16 GB VRAM kohalikule LLM-ile</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "design-showcase") {
        html +=
          '<div class="side-widget-box arch-diagram-box" id="side-design-showcase">' +
            '<div class="side-widget-head">' +
              '<span class="mono">SÄILINUD COVER ART GALERII (5) · KLÕPSA SUURENDAMISEKS</span>' +
              '<span class="side-ha-qpill mono">ARHIIV · 2016–2024</span>' +
            '</div>' +
            '<div class="design-gallery-grid">' +
              '<button type="button" class="design-art-card" data-art-idx="0" data-art-src="./assets/img/design/cover-01-elements.jpg" data-art-title="ELEMENTS — Album / Singli Kujundus" data-art-meta="Magenta tüpograafia · Duotone mäestik &amp; vektorikoonid">' +
                '<img src="./assets/img/design/cover-01-elements.jpg" alt="ELEMENTS albumikaane kujundus" loading="lazy">' +
                '<span class="design-art-cap"><strong>ELEMENTS</strong><span class="mono">Tüpograafia &amp; Duotone</span></span>' +
              '</button>' +
              '<button type="button" class="design-art-card" data-art-idx="1" data-art-src="./assets/img/design/cover-02-sigil-crowd.jpg" data-art-title="Esoteric Crowd — Singli / Ürituse Kaanepilt" data-art-meta="Acid-green halftone · Geomeetriline sümboliraam">' +
                '<img src="./assets/img/design/cover-02-sigil-crowd.jpg" alt="Acid-green kontserdi ja sümboliraamiga kaanekujundus" loading="lazy">' +
                '<span class="design-art-cap"><strong>Live Crowd &amp; Sigils</strong><span class="mono">Acid-Green &amp; Raam</span></span>' +
              '</button>' +
              '<button type="button" class="design-art-card" data-art-idx="2" data-art-src="./assets/img/design/cover-03-classical-bust.jpg" data-art-title="Classical Bust — Eksperimentaalne Kaanekujundus" data-art-meta="Kuldne skulptuur · Hajuv 3D tüpograafia &amp; sfäärid">' +
                '<img src="./assets/img/design/cover-03-classical-bust.jpg" alt="Kuldse skulptuuriga kaanekujundus" loading="lazy">' +
                '<span class="design-art-cap"><strong>Classical Bust</strong><span class="mono">3D Type &amp; Amber</span></span>' +
              '</button>' +
              '<button type="button" class="design-art-card" data-art-idx="3" data-art-src="./assets/img/design/cover-04-snakepit.jpg" data-art-title="SNAKEPIT — Industriaalne Halftone Kaanepilt" data-art-meta="Kõrge kontrast · Korduv tüpograafia &amp; tekstuur">' +
                '<img src="./assets/img/design/cover-04-snakepit.jpg" alt="SNAKEPIT monokroomne kaanekujundus" loading="lazy">' +
                '<span class="design-art-cap"><strong>SNAKEPIT</strong><span class="mono">Monochrome Halftone</span></span>' +
              '</button>' +
              '<button type="button" class="design-art-card" data-art-idx="4" data-art-src="./assets/img/design/cover-05-crimson-chrome.jpg" data-art-title="Crimson Chrome — Tume Fotomanipulatsioon" data-art-meta="Magenta varjundid · Terav tera &amp; metallne läige">' +
                '<img src="./assets/img/design/cover-05-crimson-chrome.jpg" alt="Crimson Chrome tumeda esteetikaga kaanekujundus" loading="lazy">' +
                '<span class="design-art-cap"><strong>Crimson Chrome</strong><span class="mono">Foto &amp; Värvitoon</span></span>' +
              '</button>' +
            '</div>' +
            '<div class="arch-sub-label mono">LOOVTEEKOND // GRAAFIKAST 3D VEEBILAHENDUSTENI</div>' +
            '<div class="arch-noc-pipeline is-cols-3">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // FREELANCE</span><strong>Graafiline disain</strong><span>Sõidukikleebised, albumikaaned, thumbnails &amp; striimigraafika</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // VEEBIPROJEKTID</span><strong>Kodulehed &amp; blogid</strong><span>Endised portfooliod, blogid ja pereettevõtete veebilehed</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // TÄNA</span><strong>Tehniline UI &amp; WebGL</strong><span>angro-raja.me — puhas CSS, 6500-osakeseline GLSL 3D</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "arch-docker-webgl") {
        html +=
          '<div class="side-widget-box arch-diagram-box arch-noc-box">' +
            '<div class="side-widget-head">' +
              '<span class="mono">ARHITEKTUUR // HÜBRIIDEKSPORT &amp; WEBGL 3D TORU</span>' +
              '<span class="side-ha-qpill mono">ANGRO-RAJA.ME · HTTPS / TLS 1.3</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">OSAKESED (3D)</span><strong>6500 desktop · 2800 mob</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">GLSL REŽIIMID</span><strong>27 shader-olekut</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">VÄLISED 3D-TEEGID</span><strong>0 (puhas WebGL 1.0)</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">AVALIK RÜNDEPIND</span><strong>Staatiline CDN · 0 DB</strong></div>' +
            '</div>' +
            '<div class="arch-sub-label mono">A // ARENDUS-, EKSPORDI- &amp; PILVETARNE AHEL</div>' +
            '<div class="arch-noc-pipeline">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // LOKAAL</span><strong>Docker Compose</strong><span>WordPress + MariaDB + PHP teema</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // BUILD</span><strong>Staatiline eksport</strong><span>Lingikontroll, suhtelised teed &amp; ?v=</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // HOSTING</span><strong>GitHub Pages CDN</strong><span>Ainult HTML/CSS/JS · 0 DB ohtu</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">04 // DOMEEN</span><strong>Spaceship DNS &amp; TLS</strong><span>A/CNAME · HSTS · HTTPS</span></div>' +
            '</div>' +
            '<div class="arch-sub-label mono">B // KLIENDIPOOLNE WEBGL 1.0 MOOTOR</div>' +
            '<div class="arch-noc-pipeline is-cols-3">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">ANDMEKIHT</span><strong>JSON Slaidimudel</strong><span>21 vaadet, skeemid &amp; hash-URL</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">GPU SHADER</span><strong>Vertex/Fragment Morph</strong><span>Sujuvad 3D üleminekud &amp; parallaks</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">TURVE</span><strong>Range CSP Päis</strong><span>default-src &#39;self&#39; · strict-origin</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "arch-hw-storage") {
        html +=
          '<div class="side-widget-box arch-diagram-box arch-noc-box">' +
            '<div class="side-widget-head">' +
              '<span class="mono">SÜSTEEMISKEEM // SERVERIRIISTVARA, SALVESTUS &amp; LIIASUS</span>' +
              '<span class="side-ha-qpill mono">RAID 1 · iSCSI · NIC BONDING</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">SALVESTUSLIIASUS</span><strong>RAID 1 Mirror</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">PLOKKSALVESTUS</span><strong>iSCSI Target / Initiator</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">VÕRGULIIASUS</span><strong>LACP / Active-Backup</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">HALDUSLIIDES</span><strong>Cockpit Web UI</strong></div>' +
            '</div>' +
            '<div class="arch-noc-pipeline">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // FÜÜSILINE</span><strong>19&quot; Serverikapp</strong><span>Paigaldus, kaabeldus &amp; elektriline kontroll</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // SALVESTUS</span><strong>RAID 1 &amp; iSCSI</strong><span>Peegeldus + Target ↔ Initiator LUN</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // VÕRK</span><strong>NIC Bonding</strong><span>ESXi &amp; Proxmox võrguliitmine</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">04 // SEIRE</span><strong>Cockpit Haldus</strong><span>Kettaseire, liidesed &amp; logid</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "arch-win-ad") {
        html +=
          '<div class="side-widget-box arch-diagram-box arch-noc-box">' +
            '<div class="side-widget-head">' +
              '<span class="mono">SÜSTEEMISKEEM // ACTIVE DIRECTORY, GPO, DHCP &amp; TÖÖJAAMAD</span>' +
              '<span class="side-ha-qpill mono">WINDOWS SERVER · WIN11</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">IDENTITEET</span><strong>AD DS &amp; Kerberos</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">TURVAPOLIITIKA</span><strong>GPO &amp; Paroolinõuded</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">AADRESSIJAOTUS</span><strong>DHCP Scope / Reserve</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">JUURUTUS</span><strong>Kohandatud Win11 ISO</strong></div>' +
            '</div>' +
            '<div class="arch-noc-pipeline">' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // TUUM</span><strong>AD DS · DNS · DHCP</strong><span>Domeenikontroller &amp; IP-vahemikud</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // STRUKTUUR</span><strong>OU-puu &amp; Rollid</strong><span>Osakonnad, kontod &amp; turvagrupid</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // REEGLID</span><strong>GPO Poliitikad</strong><span>Paroolid, lukustus &amp; piirangud</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">04 // KLIENDID</span><strong>Kohandatud ISO</strong><span>Standardiseeritud domeenitööjaamad</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "arch-linux-stack") {
        html +=
          '<div class="side-widget-box arch-diagram-box arch-noc-box">' +
            '<div class="side-widget-head">' +
              '<span class="mono">SÜSTEEMISKEEM // LINUX / BSD SERVERIKIHT &amp; KONTEINERID</span>' +
              '<span class="side-ha-qpill mono">DEBIAN · SYSTEMD · DOCKER</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">BAASOS</span><strong>Debian / BSD CLI</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">ÕIGUSED</span><strong>chmod / chown POSIX</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">KAUGHALDUS</span><strong>SSH Ed25519 Võtmed</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">ISOLEERIMINE</span><strong>Docker Konteinerid</strong></div>' +
            '</div>' +
            '<div class="arch-noc-pipeline">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // ALUSKIHT</span><strong>Debian / BSD CLI</strong><span>Headless paigaldus &amp; POSIX õigused</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // TEENUSED</span><strong>systemd &amp; logid</strong><span>Deemonid, journalctl &amp; diagnostika</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // LIGIPÄÄS</span><strong>SSH Võtmepaarid</strong><span>Krüpteeritud kaughaldus ilma paroolita</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">04 // PAKENDUS</span><strong>Docker Engine</strong><span>Korduvkasutatavad konteinerteenused</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "arch-net-vlan") {
        html +=
          '<div class="side-widget-box arch-diagram-box arch-noc-box">' +
            '<div class="side-widget-head">' +
              '<span class="mono">VÕRGUSKEEM // VLAN 66/77 SEGMENTEERIMINE &amp; E-POSTI TURVE</span>' +
              '<span class="side-ha-qpill mono">0% KADU · &lt;1ms · 802.1Q</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">PAKETIKADU</span><strong>0% (VLAN 66 / 77)</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">LATENTSUS</span><strong>&lt; 1 ms (3× Switch)</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">TRUNK</span><strong>802.1Q · Native 77</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">E-POSTI TURVE</span><strong>SPF · DKIM · DMARC</strong></div>' +
            '</div>' +
            '<div class="arch-sub-label mono">A // 3 KOMMUTAATORIGA VLAN TOPOLOOGIA</div>' +
            '<div class="arch-noc-pipeline is-cols-3">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">L3 / ROUTER</span><strong>MikroTik &amp; VLSM</strong><span>Alamvõrgud, DHCP, NAT &amp; lüüsid</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">802.1Q TRUNK</span><strong>3× Switch · Native 77</strong><span>0% packet loss kommutaatorite vahel</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">SEGMENDID</span><strong>VLAN 66 &amp; VLAN 77</strong><span>Eraldatud broadcast-domeenid</span></div>' +
            '</div>' +
            '<div class="arch-sub-label mono">B // DOMEENI DNS &amp; E-POSTI AUTENTIMISAHEL</div>' +
            '<div class="arch-noc-pipeline">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">DOMEEN</span><strong>Autoriteetne DNS</strong><span>A, MX &amp; TXT kirjed</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">SPF (TXT)</span><strong>Saatja IP luba</strong><span>Võltsserverite blokk</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">DKIM (RSA)</span><strong>Krüptoallkiri</strong><span>Sisu terviklus</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">DMARC</span><strong>Poliitika &amp; raport</strong><span>Karantiin / tagasilükkamine</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "arch-scripting") {
        html +=
          '<div class="side-widget-box arch-diagram-box arch-noc-box">' +
            '<div class="side-widget-head">' +
              '<span class="mono">TÖÖVOOSKEEM // AUTOMATISEERIMINE &amp; VERSIOONIHALDUS</span>' +
              '<span class="side-ha-qpill mono">BASH · POWERSHELL · GIT</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">LINUX REPO</span><strong>linux-skriptimine</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">WINDOWS REPO</span><strong>win-skriptimine</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">AUTENTIMINE</span><strong>SSH Võtmepaarid</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">VERSIOONIHALDUS</span><strong>Git / GitHub</strong></div>' +
            '</div>' +
            '<div class="arch-noc-pipeline">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // SISEND</span><strong>Parameetrid &amp; SSH</strong><span>Kasutajasisend &amp; võtmepõhine ligipääs</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // TÄITMINE</span><strong>Bash // PowerShell</strong><span>Linux CLI + Windows AD/failihaldus</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // KONTROLL</span><strong>Loogika &amp; veatõrje</strong><span>Tingimuslaused &amp; selged veateated</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">04 // ARHIIV</span><strong>Git / GitHub</strong><span>angro-voco avalikud koolirepod</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "arch-ai-agents") {
        html +=
          '<div class="side-widget-box arch-diagram-box arch-noc-box">' +
            '<div class="side-widget-head">' +
              '<span class="mono">ARHITEKTUUR // TÖÖRIISTASISENE LOKAALNE AI &amp; AGENTIDE RING</span>' +
              '<span class="side-ha-qpill mono">ANTIGRAVITY + OLLAMA</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">TÖÖHOBUNE</span><strong>Google Antigravity</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">LOKAALNE MOOTOR</span><strong>Ollama (qwen3.5:9b)</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">NÄIDISTÖÖRIIST</span><strong>ITKit v2.4 (:8765)</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">AGENDIKATSE</span><strong>cli-localagent</strong></div>' +
            '</div>' +
            '<div class="arch-noc-pipeline">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // PÄRING</span><strong>Kasutaja ülesanne</strong><span>CLI (cli-localagent) või ITKit v2.4</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // MUDEL</span><strong>Kohalik Ollama</strong><span>0 pilvepäringut · täielik privaatsus</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // TÖÖRIISTAD</span><strong>Sandbox Tool-Call</strong><span>Failid, diagnostika &amp; käskude täitmine</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">04 // MÄLU</span><strong>Verifitseeritud vastus</strong><span>Püsiv kontekst &amp; korratav töövoog</span></div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "home-auto-plan") {
        html +=
          '<div class="side-widget-box side-ha-plan arch-noc-box" id="side-home-auto-plan">' +
            '<div class="side-widget-head">' +
              '<span class="mono">KODUAUTOMAATIKA // ARHITEKTUUR, GRAAFIKUD &amp; PLANEERIMINE</span>' +
              '<span class="side-ha-qpill mono">LOCAL-FIRST · ZIGBEE · MQTT</span>' +
            '</div>' +
            '<div class="arch-noc-rail">' +
              '<div class="arch-noc-metric"><span class="mono">HOST / VM</span><strong>pve-home · 2 vCPU · 4GB</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">PROTOKOLL</span><strong>Zigbee 3.0 &amp; MQTT</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">KAUGLIGIPÄÄS</span><strong>Tailscale WireGuard</strong></div>' +
              '<div class="arch-noc-metric"><span class="mono">TÖÖKINDLUS</span><strong>100% pilvevaba LAN</strong></div>' +
            '</div>' +
            '<div class="arch-noc-pipeline" aria-label="Home Assistant andmevoo skeem">' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">01 // SISEND</span><strong>Zigbee &amp; ESPHome</strong><span>Liikumine, uksed, temp &amp; energia</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">02 // BROKER</span><strong>Zigbee2MQTT + Mosquitto</strong><span>Lokaalne sõnumiedastus LAN-is</span></div>' +
              '<div class="arch-noc-step is-core"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">03 // TUUM</span><strong>Home Assistant OS VM</strong><span>RAID-1 · automaatsed snapshotid</span></div>' +
              '<div class="arch-noc-step"><span class="arch-noc-dot" aria-hidden="true"></span><span class="mono arch-noc-lbl">04 // VÄLJUND</span><strong>Juhtpaneelid &amp; Seire</strong><span>YAML automaatikad &amp; Uptime Kuma</span></div>' +
            '</div>' +
            '<div class="ha-plan-charts">' +
              '<div class="arch-noc-panel">' +
                '<div class="ha-plan-chart-title mono">PVE-HOME RESSURSIKASUTUS (PLANEERITUD / HETK)</div>' +
                '<div class="ha-bar-row"><span class="mono">CPU (HA + Teenused)</span><div class="ha-bar-track"><div class="ha-bar-fill" style="width:28%"></div></div><span class="mono">28%</span></div>' +
                '<div class="ha-bar-row"><span class="mono">RAM (32 GB DDR4)</span><div class="ha-bar-track"><div class="ha-bar-fill" style="width:54%"></div></div><span class="mono">17.3 GB</span></div>' +
                '<div class="ha-bar-row"><span class="mono">NVMe RAID 1 (1 TB)</span><div class="ha-bar-track"><div class="ha-bar-fill" style="width:41%"></div></div><span class="mono">410 GB</span></div>' +
                '<div class="ha-bar-row"><span class="mono">IoT VLAN valmidus</span><div class="ha-bar-track"><div class="ha-bar-fill is-accent" style="width:65%"></div></div><span class="mono">Etapp 2</span></div>' +
              '</div>' +
              '<div class="arch-noc-panel">' +
                '<div class="ha-plan-chart-title mono">ARENGUPLAAN // MINI-RACK &amp; TÖÖKINDLUS</div>' +
                '<div class="ha-plan-table">' +
                  '<div class="ha-plan-tr"><span class="mono">FAAS 01</span><strong>6U–9U mini-rack &amp; kaabeldus</strong><span class="mono ha-status">PLANEERITUD</span></div>' +
                  '<div class="ha-plan-tr"><span class="mono">FAAS 02</span><strong>PoE/VLAN switch (IoT isolatsioon)</strong><span class="mono ha-status">PLANEERITUD</span></div>' +
                  '<div class="ha-plan-tr"><span class="mono">FAAS 03</span><strong>UPS-akutoide &amp; auto-shutdown</strong><span class="mono ha-status">KAVAS</span></div>' +
                  '<div class="ha-plan-tr"><span class="mono">FAAS 04</span><strong>ZFS 3-2-1 backup &amp; lisaandurid</strong><span class="mono ha-status">KAVAS</span></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
      }

      if (c.widget === "dante-matrix") {
        html +=
          '<div class="side-widget-box" id="side-dante-flow">' +
            '<div class="side-widget-head"><span class="mono">DANTE AUDIO-OVER-IP SIGNAALIAHEL (48 kHz · &lt;1 ms · PTPv2)</span></div>' +
            '<div class="side-dante-flow">' +
              '<div class="side-dante-step"><span class="side-dante-step-num mono">01 // SISEND</span><strong>Lavakarbid &amp; Mikrofonid</strong><span>Analoogsignaal muundatakse otse laval digitaalseks IP-vooks.</span></div>' +
              '<div class="side-dante-step"><span class="side-dante-step-num mono">02 // VÕRK</span><strong>Hallatav Switch (Cat6)</strong><span>Primaarne + varuvõrk, PTPv2 kellasünkroon, QoS ja IGMP snooping.</span></div>' +
              '<div class="side-dante-step"><span class="side-dante-step-num mono">03 // JUHTIMINE</span><strong>Digipult &amp; DAW</strong><span>Dante Controller marsruutimine, salvestus ja reaalajas helitöötlus.</span></div>' +
              '<div class="side-dante-step"><span class="side-dante-step-num mono">04 // VÄLJUND</span><strong>PA &amp; Monitooring</strong><span>Madala latentsusega edastus põhivõimenditele ja lavamonitoridele.</span></div>' +
            '</div>' +
            '<div class="side-dante-meta">Praktiline lavakogemus: olen Hollandis aidanud ehitada lava- ja helisüsteeme <a href="https://highteamusic.nl" target="_blank" rel="noopener noreferrer">highteamusic.nl ↗</a> ürituste jaoks.</div>' +
          '</div>';
      }

    if (c.widget === "contact-box") {
        var em = c.email || "angroraja@gmail.com";
        var ph = c.phone || "+372 5553 1836";
        html +=
          '<div class="side-contact-wrap">' +
            '<div class="side-contact-cards is-two-col">' +
              '<button type="button" class="side-copy-card" data-side-copy="' + escHtml(em) + '"><span class="mono">E-POST (KLÕPSA KOPEERIMISEKS)</span><strong>' + escHtml(em) + '</strong></button>' +
              '<button type="button" class="side-copy-card" data-side-copy="' + escHtml(ph) + '"><span class="mono">TELEFON (KLÕPSA KOPEERIMISEKS)</span><strong>' + escHtml(ph) + '</strong></button>' +
            '</div>' +
            '<form class="side-quick-form" data-side-mail-form data-mail-to="' + escHtml(em) + '">' +
              '<div class="side-form-row">' +
                '<input type="text" name="sender" placeholder="Sinu nimi / ettevõte" required>' +
                '<input type="text" name="topic" placeholder="Teema (nt Kevad 2027 praktika)" value="Praktikapakkumine — Kevad 2027">' +
              '</div>' +
              '<textarea name="message" rows="3" placeholder="Kirjuta lühidalt praktikavõimalusest või küsimusest..." required></textarea>' +
              '<div class="side-form-actions">' +
                '<button type="submit" class="hx-stage-link mono is-primary">Saada e-kiri vaikekliendiga →</button>' +
              '</div>' +
            '</form>' +
          '</div>';
      }

      if (c.learned || c.reflection) {
        html += '<div class="side-notes-grid">';
        if (c.learned) {
          html += '<div class="side-note-box"><span class="mono">' + tUi("learned", "MIDA ÕPPISIN &amp; TEGIN") + '</span><p>' + escHtml(c.learned) + '</p></div>';
        }
        if (c.reflection) {
          html += '<div class="side-note-box"><span class="mono">' + tUi("reflection", "REFLEKSIOON &amp; JÄRELDUS") + '</span><p>' + escHtml(c.reflection) + '</p></div>';
        }
        html += '</div>';
      }

      if (c.content) {
        html += '<div class="side-rich-content">' + c.content + '</div>';
      }

      if (Array.isArray(c.sections) && c.sections.length > 0) {
        c.sections.forEach(function (sec) {
          html += '<div class="side-section-block"><div class="side-labs-title mono">' + escHtml(sec.title || "") + '</div>';
          if (Array.isArray(sec.chips) && sec.chips.length) {
            html += '<div class="side-chips-wrap">';
            sec.chips.forEach(function (ch) { html += '<span class="side-chip">' + escHtml(ch) + '</span>'; });
            html += '</div>';
          }
          if (Array.isArray(sec.items) && sec.items.length) {
            html += '<div class="side-timeline-list">';
            sec.items.forEach(function (it) {
              html += '<div class="side-tl-item"><div class="side-tl-head"><strong>' + escHtml(it.head || "") + '</strong>' +
                (it.badge ? '<span class="side-tl-badge mono">' + escHtml(it.badge) + '</span>' : '') + '</div>' +
                (it.meta ? '<div class="side-tl-meta mono">' + escHtml(it.meta) + '</div>' : '');
              if (typeof it.level === "number" && it.level > 0) {
                html += '<div class="side-lvl-bar"><span style="width:' + Math.min(100, it.level) + '%"></span></div>';
              }
              if (Array.isArray(it.bullets) && it.bullets.length) {
                html += '<ul class="side-tl-bullets">';
                it.bullets.forEach(function (b) { html += '<li>' + escHtml(b) + '</li>'; });
                html += '</ul>';
              }
              html += '</div>';
            });
            html += '</div>';
          }
          html += '</div>';
        });
      }

      if (isThesisBottomDoc) {
        html += docActionHtml;
      }

      sideBody.innerHTML = html;
      wireSidePanelWidgets(sideBody);
      if (sideInner) sideInner.scrollTop = 0;
      isSideOpen = true;
      stage.classList.add("is-side-open");
      sidePanel.setAttribute("aria-hidden", "false");
    }

    function wireSidePanelWidgets(rootEl) {
      var haSim = rootEl.querySelector("#side-ha-sim");
      if (haSim) {
        var haTimers = [];
        var haInterval = null;
        function clearHaTimers() {
          while (haTimers.length) clearTimeout(haTimers.pop());
          if (haInterval) { clearInterval(haInterval); haInterval = null; }
        }
        activeHaCleanup = clearHaTimers;

        var WORKLOADS = [
          { id: "ad", label: "AD / DNS / DHCP", sub: "VM 100 · Tuuminfra", core: true },
          { id: "his", label: "HIS & PACS Pildipank", sub: "VM 101–102 · Kliiniline", core: true },
          { id: "doc", label: "Arstid · 8× VDI", sub: "VM 100–107 · tpl-std" },
          { id: "sur", label: "Kirurgid · 6× VDI", sub: "VM 111–116 · tpl-pacs" },
          { id: "diag", label: "Diagnostika · 4× VDI", sub: "VM 121–124 · tpl-pacs" },
          { id: "nur", label: "Õed · 6× VDI", sub: "VM 131–136 · tpl-std" },
          { id: "adm", label: "Admin · 4× VDI", sub: "VM 141–144 · tpl-adm" }
        ];

        var modeBtns = haSim.querySelectorAll("[data-ha-mode]");
        var n1 = haSim.querySelector('[data-ha-node="1"]');
        var n2 = haSim.querySelector('[data-ha-node="2"]');
        var s1 = haSim.querySelector('[data-ha-state="1"]');
        var s2 = haSim.querySelector('[data-ha-state="2"]');
        var cpuBar1 = haSim.querySelector('[data-ha-cpu-bar="1"]');
        var cpuBar2 = haSim.querySelector('[data-ha-cpu-bar="2"]');
        var ramBar1 = haSim.querySelector('[data-ha-ram-bar="1"]');
        var ramBar2 = haSim.querySelector('[data-ha-ram-bar="2"]');
        var cpuTxt1 = haSim.querySelector('[data-ha-cpu-txt="1"]');
        var cpuTxt2 = haSim.querySelector('[data-ha-cpu-txt="2"]');
        var ramTxt1 = haSim.querySelector('[data-ha-ram-txt="1"]');
        var ramTxt2 = haSim.querySelector('[data-ha-ram-txt="2"]');
        var stor1 = haSim.querySelector('[data-ha-stor="1"]');
        var stor2 = haSim.querySelector('[data-ha-stor="2"]');
        var bay1 = haSim.querySelector('[data-ha-bay="1"]');
        var bay2 = haSim.querySelector('[data-ha-bay="2"]');
        var bridge = haSim.querySelector('[data-ha-bridge]');
        var linkLabel = haSim.querySelector('[data-ha-link-label]');
        var qPill = haSim.querySelector("[data-ha-quorum]");
        var kQ = haSim.querySelector("[data-ha-kpi-quorum]");
        var kRto = haSim.querySelector("[data-ha-kpi-rto]");
        var kRpo = haSim.querySelector("[data-ha-kpi-rpo]");
        var kVdi = haSim.querySelector("[data-ha-kpi-vdi]");
        var logEl = haSim.querySelector("[data-ha-log]");
        var steps = haSim.querySelectorAll("[data-ha-step]");

        function setActiveBtn(m) {
          modeBtns.forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-ha-mode") === m); });
        }
        function setStep(activeIdx, doneUpTo) {
          steps.forEach(function (st) {
            var idx = parseInt(st.getAttribute("data-ha-step"), 10);
            st.classList.toggle("is-active", idx === activeIdx);
            st.classList.toggle("is-done", idx <= doneUpTo);
          });
        }
        function setBars(id, cpu, ram) {
          if (id === 1) {
            if (cpuBar1) cpuBar1.style.width = cpu + "%";
            if (ramBar1) ramBar1.style.width = ram + "%";
            if (cpuTxt1) cpuTxt1.textContent = cpu + "%";
            if (ramTxt1) ramTxt1.textContent = ram + "%";
          } else {
            if (cpuBar2) cpuBar2.style.width = cpu + "%";
            if (ramBar2) ramBar2.style.width = ram + "%";
            if (cpuTxt2) cpuTxt2.textContent = cpu + "%";
            if (ramTxt2) ramTxt2.textContent = ram + "%";
          }
        }
        function renderChips(el, list, stateCls, extraHtml) {
          if (!el) return;
          var h = list.map(function (w) {
            return '<div class="ha-wl-chip ' + (w.core ? 'is-core ' : '') + (stateCls || '') + '"><strong>' + w.label + '</strong><span class="mono">' + w.sub + '</span></div>';
          }).join("");
          el.innerHTML = h + (extraHtml || "");
        }
        function logLine(tag, cls, text) {
          if (!logEl) return;
          var line = document.createElement("div");
          line.className = "ha-log-line";
          line.innerHTML = '<span class="' + cls + '">[' + tag + ']</span> ' + escHtml(text);
          logEl.appendChild(line);
          logEl.scrollTop = logEl.scrollHeight;
        }
        function resetLog() {
          if (logEl) logEl.innerHTML = "";
        }

        function setNormalState() {
          clearHaTimers();
          setActiveBtn("normal");
          setStep(0, 0);
          if (n1) { n1.className = "ha-topo-node is-online"; }
          if (n2) { n2.className = "ha-topo-node is-online"; }
          if (s1) s1.textContent = "ONLINE · PRIMARY";
          if (s2) s2.textContent = "ONLINE · HOT STANDBY";
          setBars(1, 38, 56);
          setBars(2, 12, 18);
          if (stor1) stor1.textContent = "local-zfs (NVMe Mirror) · READ/WRITE";
          if (stor2) stor2.textContent = "local-zfs (Replica) · WARM TARGET";
          if (bridge) bridge.className = "ha-topo-bridge";
          if (linkLabel) linkLabel.textContent = "⇄ SYNC OK · 5 min";
          if (qPill) qPill.textContent = "2/2 ONLINE · PROXMOX HA KONF.";
          if (kQ) kQ.textContent = "2/2 OK · pve01";
          if (kRto) kRto.textContent = "00s (ootel)";
          if (kRpo) kRpo.textContent = "5 min (< 15m max)";
          if (kVdi) kVdi.textContent = "28/28 VDI · AD/HIS/PACS";
          renderChips(bay1, WORKLOADS, "is-live");
          renderChips(bay2, [], "", '<div class="ha-wl-chip is-standby"><strong>ZFS 5-min Warm Replicas</strong><span class="mono">Kõik VM kettad peegeldatud · Mallid 901–903</span></div>');
          resetLog();
          logLine("OK", "log-ok", "pve-ha-crm: klaster tartudiag-cl tervis korras (Proxmox VE 9.1.1, 2/2 sõlme).");
          logLine("SYNC", "log-ok", "pvesr: local-zfs 5-min replikatsioon pve01 -> pve02 OK (RPO delta ~1m 42s).");
          logLine("MON", "log-dim", "Dell iDRAC9 & Zabbix telemeetria nominaalne · 28/28 Win11 VDI & AD/HIS/PACS online pve01 peal.");
        }

        function runNode1Failover() {
          clearHaTimers();
          setActiveBtn("fail-n1");
          resetLog();
          setStep(1, 0);
          if (n1) n1.className = "ha-topo-node is-down";
          if (n2) n2.className = "ha-topo-node is-online";
          if (s1) s1.textContent = "OFFLINE · RIKE";
          if (s2) s2.textContent = "DETECTING PEER LOSS…";
          setBars(1, 0, 0);
          setBars(2, 16, 20);
          if (stor1) stor1.textContent = "local-zfs · KÄTTESAAMATU";
          if (bridge) bridge.className = "ha-topo-bridge is-alert";
          if (linkLabel) linkLabel.textContent = "✕ HEARTBEAT KADUS";
          if (qPill) qPill.textContent = "HOIATUS · PVE01 OFFLINE";
          if (kQ) kQ.textContent = "DEGRADED · 1/2";
          if (kVdi) kVdi.textContent = "0/28 VDI (tuvastamine…)";
          renderChips(bay1, WORKLOADS, "is-down");
          renderChips(bay2, [], "", '<div class="ha-wl-chip is-standby"><strong>ZFS 5-min Warm Replicas</strong><span class="mono">Ootab HA Manageri ülevõtukäsku…</span></div>');
          logLine("T+00s", "log-err", "iDRAC9 ALERT: pve01 (10.94.1.11) ootamatu toite- / võrguühenduse kadu.");

          var simSec = 0;
          haInterval = setInterval(function () {
            simSec = Math.min(58, simSec + 2);
            if (kRto) kRto.textContent = "T+" + (simSec < 10 ? "0" : "") + simSec + "s" + (simSec >= 58 ? " (TAASTATUD)" : "");
            if (simSec >= 58 && haInterval) { clearInterval(haInterval); haInterval = null; }
          }, 195);

          haTimers.push(setTimeout(function () {
            setStep(2, 1);
            if (s2) s2.textContent = "COROSYNC TIMEOUT";
            logLine("T+10s", "log-warn", "corosync[TOTEM]: token lost on ring 0/1 to pve01 (10.94.1.11) -> fencing check.");
            logLine("T+14s", "log-dim", "Märkus: prototüübis Proxmoxi 2-sõlmeline HA konf.; tootmises hoiab split-braini ära väline QDevice (3. hääl).");
          }, 1150));

          haTimers.push(setTimeout(function () {
            setStep(3, 2);
            if (s2) s2.textContent = "CRM / LRM LOCK…";
            if (qPill) qPill.textContent = "HA ÜLEVÕTT · PVE02 MASTER";
            if (kQ) kQ.textContent = "ACTIVE · pve02 MASTER";
            if (bridge) bridge.className = "ha-topo-bridge is-migrating";
            if (linkLabel) linkLabel.textContent = "⚡ FAILOVER → pve02";
            setBars(2, 34, 38);
            logLine("T+22s", "log-warn", "pve-ha-crm: node pve01 isolated (Proxmoxi HA-lukustus / fencing) -> promote pve02 as active HA master.");
            logLine("T+26s", "log-ok", "pve-ha-lrm: acquiring service leases for AD/DNS, HIS, PACS and 28× Win11 VDI.");
          }, 2350));

          haTimers.push(setTimeout(function () {
            setStep(4, 3);
            if (s2) s2.textContent = "ZFS MOUNT & BOOT…";
            if (stor2) stor2.textContent = "local-zfs (PROMOTED) · READ/WRITE";
            setBars(2, 68, 66);
            if (kVdi) kVdi.textContent = "2/28 + AD/HIS/PACS käivitub…";
            renderChips(bay1, [], "", '<div class="ha-wl-chip is-down"><strong>pve01 FENCED / OFFLINE</strong><span class="mono">Teenused ümber suunatud sõlmele pve02</span></div>');
            renderChips(bay2, WORKLOADS, "is-booting");
            logLine("T+38s", "log-ok", "pvesr / zfs: last 5-min snapshot activated on pve02 (RPO < 15 min, null andmekadu alates sünkronist).");
            logLine("T+42s", "log-ok", "qm start: AD/DNS & HIS/PACS käivitatud · kloonin/taaskäivitan 28× Win11 VDI töökohta…");
          }, 3950));

          haTimers.push(setTimeout(function () {
            setStep(5, 5);
            if (haInterval) { clearInterval(haInterval); haInterval = null; }
            if (kRto) kRto.textContent = "T+58s (TAASTATUD)";
            if (s2) s2.textContent = "ACTIVE HA MASTER · 28/28";
            if (bridge) bridge.className = "ha-topo-bridge is-migrated";
            if (linkLabel) linkLabel.textContent = "✓ ÜLE KOLITUD pve02";
            if (qPill) qPill.textContent = "FAILOVER VALMIS · 28/28 ONLINE";
            if (kVdi) kVdi.textContent = "28/28 ONLINE (pve02)";
            setBars(2, 71, 78);
            renderChips(bay2, WORKLOADS, "is-live");
            logLine("T+58s", "log-ok", "VALMIS: kõik kliinilised teenused (AD/DNS, HIS, PACS & 28/28 Win11 VDI) töötavad sõlmel pve02!");
            logLine("MON", "log-dim", "Zabbix saadab IT-tiimile pve01 riistvarahäire. Vajuta '4. Taasta Node 1 & 0s Live Failback' tagasikolimiseks.");
          }, 5650));
        }

        function runNode2Fail() {
          clearHaTimers();
          setActiveBtn("fail-n2");
          resetLog();
          setStep(0, 0);
          if (n1) n1.className = "ha-topo-node is-online";
          if (n2) n2.className = "ha-topo-node is-down";
          if (s1) s1.textContent = "ONLINE · 28/28 (0s KATKESTUS)";
          if (s2) s2.textContent = "OFFLINE · STANDBY RIKE";
          setBars(1, 39, 56);
          setBars(2, 0, 0);
          if (stor1) stor1.textContent = "local-zfs · READ/WRITE (REPLIK. OOTEL)";
          if (stor2) stor2.textContent = "local-zfs · KÄTTESAAMATU";
          if (bridge) bridge.className = "ha-topo-bridge is-alert";
          if (linkLabel) linkLabel.textContent = "⚠ REPLIKATSIOON PEATATUD";
          if (qPill) qPill.textContent = "PVE01 ONLINE · STANDBY PUUDUB";
          if (kQ) kQ.textContent = "DEGRADED · pve01";
          if (kRto) kRto.textContent = "0s katkestust";
          if (kRpo) kRpo.textContent = "Ootel (pve02 offline)";
          if (kVdi) kVdi.textContent = "28/28 ONLINE (pve01)";
          renderChips(bay1, WORKLOADS, "is-live");
          renderChips(bay2, [], "", '<div class="ha-wl-chip is-down"><strong>pve02 OFFLINE</strong><span class="mono">Tootmiskeskkond jätkab katkestuseta pve01 peal</span></div>');
          logLine("WARN", "log-warn", "pve02 (10.94.1.12) kättesaamatu — varusõlm vajab hooldust.");
          logLine("OK", "log-ok", "Kõik 28/28 Win11 VDI-d ja kriitilised teenused töötavad pve01 peal katkestuseta (0s downtime).");
          logLine("WARN", "log-dim", "Zabbix: liiasus on ajutiselt peatatud kuni pve02 taastumiseni ja ZFS replikatsiooni jätkumiseni.");
        }

        function runLiveFailback() {
          clearHaTimers();
          setActiveBtn("failback");
          resetLog();
          if (n1) n1.className = "ha-topo-node is-online";
          if (n2) n2.className = "ha-topo-node is-online";
          if (s1) s1.textContent = "TAASTUB · ZFS RESYNC";
          if (s2) s2.textContent = "ACTIVE · LIVE MIGRATION →";
          if (bridge) bridge.className = "ha-topo-bridge is-migrating";
          if (linkLabel) linkLabel.textContent = "← LIVE FAILBACK (0s)";
          if (qPill) qPill.textContent = "RESYNC · 2/2 ONLINE";
          if (kQ) kQ.textContent = "2/2 TAASTATUD";
          if (kRto) kRto.textContent = "0s katkestus";
          setBars(1, 24, 34);
          setBars(2, 48, 52);
          logLine("T+00s", "log-ok", "pve01 (10.94.1.11) tagasi online -> Corosync liitus klastriga tartudiag-cl (2/2).");
          logLine("SYNC", "log-ok", "pvesr: ZFS inkrementaalne tagasireplikatsioon pve02 -> pve01 algas (delta sünkroon).");

          haTimers.push(setTimeout(function () {
            renderChips(bay1, WORKLOADS.slice(0, 3), "is-booting");
            renderChips(bay2, WORKLOADS.slice(3), "is-live");
            setBars(1, 32, 44);
            setBars(2, 30, 36);
            logLine("MIGR", "log-ok", "qm migrate --online: RAM-lehtede sünkroon -> AD/DNS, HIS, PACS & Arstid kolivad 0s katkestusega pve01 peale.");
          }, 1250));

          haTimers.push(setTimeout(function () {
            if (s1) s1.textContent = "ONLINE · PRIMARY";
            if (s2) s2.textContent = "ONLINE · HOT STANDBY";
            if (stor1) stor1.textContent = "local-zfs (NVMe Mirror) · READ/WRITE";
            if (stor2) stor2.textContent = "local-zfs (Replica) · WARM TARGET";
            if (bridge) bridge.className = "ha-topo-bridge";
            if (linkLabel) linkLabel.textContent = "⇄ SYNC OK · 5 min";
            if (qPill) qPill.textContent = "2/2 ONLINE · PROXMOX HA KONF.";
            if (kQ) kQ.textContent = "2/2 OK · pve01";
            if (kRpo) kRpo.textContent = "5 min (< 15m max)";
            if (kVdi) kVdi.textContent = "28/28 VDI · AD/HIS/PACS";
            setBars(1, 38, 56);
            setBars(2, 12, 18);
            renderChips(bay1, WORKLOADS, "is-live");
            renderChips(bay2, [], "", '<div class="ha-wl-chip is-standby"><strong>ZFS 5-min Warm Replicas</strong><span class="mono">Klaster tasakaalus · Mallid 901–903</span></div>');
            logLine("DONE", "log-ok", "LIVE FAILBACK VALMIS (0s kasutajakadu): kõik 28/28 VDI ja AD/HIS/PACS teenused tagasi pve01 peal!");
          }, 2700));
        }

        modeBtns.forEach(function (mb) {
          mb.addEventListener("click", function () {
            var hintEl = haSim.querySelector("[data-ha-hint]");
            if (hintEl) hintEl.classList.add("is-dismissed");
            var m = mb.getAttribute("data-ha-mode");
            if (m === "normal") setNormalState();
            else if (m === "fail-n1") runNode1Failover();
            else if (m === "fail-n2") runNode2Fail();
            else if (m === "failback") runLiveFailback();
          });
        });

        setNormalState();
      }

      var designShowcase = rootEl.querySelector("#side-design-showcase");
      if (designShowcase) {
        var artCards = Array.prototype.slice.call(designShowcase.querySelectorAll("[data-art-src]"));
        function openArtLightbox(startIdx) {
          var existing = document.getElementById("design-lightbox-overlay");
          if (existing) existing.remove();
          var curIdx = Math.max(0, Math.min(artCards.length - 1, startIdx));
          var ov = document.createElement("div");
          ov.id = "design-lightbox-overlay";
          ov.className = "design-lightbox";
          ov.setAttribute("role", "dialog");
          ov.setAttribute("aria-modal", "true");
          ov.innerHTML =
            '<div class="design-lb-card">' +
              '<button type="button" class="design-lb-close mono" data-lb-close>SULGE [ESC] ✕</button>' +
              '<div class="design-lb-media"><img data-lb-img alt=""></div>' +
              '<div class="design-lb-foot">' +
                '<div class="design-lb-info"><strong data-lb-title></strong><span class="mono" data-lb-meta></span></div>' +
                '<div class="design-lb-nav">' +
                  '<button type="button" class="ha-sim-btn mono" data-lb-prev>← Eelmine</button>' +
                  '<button type="button" class="ha-sim-btn mono" data-lb-next>Järgmine →</button>' +
                '</div>' +
              '</div>' +
            '</div>';
          document.body.appendChild(ov);
          var imgEl = ov.querySelector("[data-lb-img]");
          var tEl = ov.querySelector("[data-lb-title]");
          var mEl = ov.querySelector("[data-lb-meta]");
          function show(idx) {
            curIdx = (idx + artCards.length) % artCards.length;
            var card = artCards[curIdx];
            if (imgEl) {
              imgEl.src = card.getAttribute("data-art-src") || "";
              imgEl.alt = card.getAttribute("data-art-title") || "";
            }
            if (tEl) tEl.textContent = card.getAttribute("data-art-title") || "";
            if (mEl) mEl.textContent = (curIdx + 1) + "/" + artCards.length + " · " + (card.getAttribute("data-art-meta") || "");
          }
          function closeLb() {
            ov.remove();
            document.removeEventListener("keydown", onKey);
          }
          function onKey(ev) {
            if (ev.key === "Escape") { ev.stopPropagation(); closeLb(); }
            else if (ev.key === "ArrowRight") show(curIdx + 1);
            else if (ev.key === "ArrowLeft") show(curIdx - 1);
          }
          ov.addEventListener("click", function (ev) { if (ev.target === ov) closeLb(); });
          ov.querySelector("[data-lb-close]").addEventListener("click", closeLb);
          ov.querySelector("[data-lb-prev]").addEventListener("click", function () { show(curIdx - 1); });
          ov.querySelector("[data-lb-next]").addEventListener("click", function () { show(curIdx + 1); });
          document.addEventListener("keydown", onKey);
          show(curIdx);
        }
        artCards.forEach(function (card, idx) {
          card.addEventListener("click", function () { openArtLightbox(idx); });
        });
      }

      rootEl.querySelectorAll("[data-dante-cell]").forEach(function (cell) {
        cell.addEventListener("click", function () {
          var on = !cell.classList.contains("is-patched");
          cell.classList.toggle("is-patched", on);
          cell.setAttribute("aria-pressed", on ? "true" : "false");
          cell.textContent = on ? "✓" : "·";
        });
      });

      rootEl.querySelectorAll("[data-side-copy]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var val = btn.getAttribute("data-side-copy") || "";
          var strong = btn.querySelector("strong");
          var orig = strong ? strong.textContent : "";
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(val).catch(function () {});
          }
          if (strong) {
            strong.textContent = "KOPEERITUD ✓";
            setTimeout(function () { strong.textContent = orig; }, 1500);
          }
        });
      });

      var mailForm = rootEl.querySelector("[data-side-mail-form]");
      if (mailForm) {
        mailForm.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var to = mailForm.getAttribute("data-mail-to") || "angroraja@gmail.com";
          var sender = (mailForm.querySelector('[name="sender"]').value || "").trim();
          var topic = (mailForm.querySelector('[name="topic"]').value || "Portfoolio kontakt").trim();
          var msg = (mailForm.querySelector('[name="message"]').value || "").trim();
          var body = (sender ? "Saatja: " + sender + "\n\n" : "") + msg;
          window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(topic) + "&body=" + encodeURIComponent(body);
        });
      }
    }

    if (sideBackBtn) sideBackBtn.addEventListener("click", closeSidePanel);

    // Sulge külgpaneel ka siis, kui vajutatakse väljapoole akent
    document.addEventListener("pointerdown", function (ev) {
      if (!isSideOpen || !sidePanel) return;
      if (sidePanel.contains(ev.target)) return;
      if (ev.target && ev.target.closest && ev.target.closest("[data-ov-open-side], [data-ov-all-modules], .hx-stage-link, .stage-title-link, [data-doc-preview], .hx-doc-panel, .hx-cmd-panel, .stage-side-panel")) return;
      closeSidePanel();
    });

    /* ======================================================================
       3A. WEBGL GPU 3D VOLUMETRIC PARTICLE SHADER ENGINE (6500 osakest)
       ====================================================================== */
    var glProgram = null;
    var bufFrom = null;
    var bufTo = null;
    var bufMeta = null;
    var loc = {};
    var arrFrom = new Float32Array(PARTICLE_COUNT * 3);
    var arrTo = new Float32Array(PARTICLE_COUNT * 3);
    var arrMeta = new Float32Array(PARTICLE_COUNT * 4);
    var shapeCache = {};

    function makeRng(seed) {
      var s = seed || 1337;
      return function () {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    }

    (function initMeta() {
      var rng = makeRng(4242);
      for (var i = 0; i < PARTICLE_COUNT; i++) {
        arrMeta[i * 4] = i / PARTICLE_COUNT;
        arrMeta[i * 4 + 1] = rng() * Math.PI * 2;
        arrMeta[i * 4 + 2] = 0.72 + rng() * 1.15;
        arrMeta[i * 4 + 3] = rng() > 0.78 ? 1.0 : 0.0;
      }
    })();

    function compileShader(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    if (gl) {
      var vertSrc =
        "precision highp float;" +
        "attribute vec3 aFrom;" +
        "attribute vec3 aTo;" +
        "attribute vec4 aMeta;" +
        "uniform float uTime;" +
        "uniform float uSlideAge;" +
        "uniform float uMorph;" +
        "uniform float uMorphDir;" +
        "uniform float uCategoryWarp;" +
        "uniform float uRotX;" +
        "uniform float uRotY;" +
        "uniform float uFromMode;" +
        "uniform float uToMode;" +
        "uniform float uFromLift;" +
        "uniform float uToLift;" +
        "uniform float uLoader;" +
        "uniform float uLoad;" +
        "uniform float uUiSpawnY;" +
        "uniform float uFullBackdrop;" +
        "uniform float uAspect;" +
        "uniform float uVhScale;" +
        "uniform float uDpr;" +
        "uniform vec2 uMouse;" +
        "uniform float uMouseActive;" +
        "varying float vAlpha;" +
        "varying float vRole;" +
        "varying float vGlint;" +
        "varying float vRedTint;" +
        "varying float vBlueTint;" +
        "varying float vGrayTint;" +
        "varying float vWhiteTint;" +
        "varying float vKeyDim;" +
        "varying float vOrangeTint;" +
        "varying float vGreenTint;" +
        "vec3 evalShapeWorld(vec3 raw, float m, float lift, out float gOut) {" +
        "  vec3 p = raw;" +
        "  gOut = 0.0;" +
        "  float isBg = step(0.8799, aMeta.x);" +
        "  if (isBg > 0.5) {" +
        "    float driftT = uTime * 0.24 + aMeta.y;" +
        "    p.x += sin(driftT) * 0.075 + cos(driftT * 0.65 + p.y) * 0.035;" +
        "    p.y += cos(driftT * 0.85 + p.x * 0.6) * 0.065;" +
        "    p.z += sin(driftT * 0.55 + p.x * 0.4) * 0.09;" +
        "    float bY = uRotY * 0.14 + sin(uTime * 0.12) * 0.06;" +
        "    float bX = uRotX * 0.09 + cos(uTime * 0.10) * 0.04;" +
        "    float cby = cos(bY), sby = sin(bY);" +
        "    p.xz = mat2(cby, -sby, sby, cby) * p.xz;" +
        "    float cbx = cos(bX), sbx = sin(bX);" +
        "    p.yz = mat2(cbx, -sbx, sbx, cbx) * p.yz;" +
        "    return p;" +
        "  }" +
        "  if (m < 0.5) {" +
        "    float idleW = 1.0 - uMouseActive * 0.45;" +
        "    p.y += sin(uTime * 0.82 - p.x * 1.35) * 0.011 + cos(uTime * 0.52 + p.y * 0.85) * 0.005;" +
        "    p.z += cos(uTime * 0.72 + p.x * 1.20 + p.y * 0.75 + aMeta.y * 0.25) * 0.026;" +
        "    float rY0 = uRotY * 0.22 + sin(uTime * 0.38) * 0.11 * idleW;" +
        "    float rX0 = uRotX * 0.14 + cos(uTime * 0.28) * 0.058 * idleW;" +
        "    float cy0 = cos(rY0), sy0 = sin(rY0);" +
        "    p.xz = mat2(cy0, -sy0, sy0, cy0) * p.xz;" +
        "    float cx0 = cos(rX0), sx0 = sin(rX0);" +
        "    p.yz = mat2(cx0, -sx0, sx0, cx0) * p.yz;" +
        "    gOut = smoothstep(0.56, 1.0, sin(p.x * 1.85 - p.y * 1.15 - uTime * 1.38)) * 0.34;" +
        "    if (uAspect < 1.0) { p.xy *= clamp(uAspect * 1.16, 0.48, 1.0); p.y += 0.07; }" +
        "    else { p.xy *= mix(0.84, 1.0, uVhScale); }" +
        "    return p;" +
        "  }" +
        "  if (m < 1.5) {" +
        "    float rY1 = sin(uTime * 0.48) * 0.38 + uRotY * 0.88;" +
        "    float rX1 = cos(uTime * 0.36) * 0.16 + uRotX * 0.65;" +
        "    float cy1 = cos(rY1), sy1 = sin(rY1);" +
        "    p.xz = mat2(cy1, -sy1, sy1, cy1) * p.xz;" +
        "    float cx1 = cos(rX1), sx1 = sin(rX1);" +
        "    p.yz = mat2(cx1, -sx1, sx1, cx1) * p.yz;" +
        "    p += vec3(sin(uTime * 0.9 + aMeta.y), cos(uTime * 0.8 + aMeta.y), 0.0) * 0.008;" +
        "    gOut = smoothstep(0.18, -0.18, abs(p.z)) * 0.28;" +
        "  } else if (m < 2.5) {" +
        "    float rY2 = sin(uTime * 0.34) * 0.58 + uRotY * 0.72;" +
        "    float rX2 = 0.18 * sin(uTime * 0.38) + uRotX * 0.58;" +
        "    float cy2 = cos(rY2), sy2 = sin(rY2);" +
        "    p.xz = mat2(cy2, -sy2, sy2, cy2) * p.xz;" +
        "    float cx2 = cos(rX2), sx2 = sin(rX2);" +
        "    p.yz = mat2(cx2, -sx2, sx2, cx2) * p.yz;" +
        "    p *= 1.0 + sin(uTime * 1.1 + p.y * 3.0 + aMeta.y * 0.5) * 0.025;" +
        "  } else if (m < 3.5) {" +
        "    float w1 = sin(p.x * 4.2 + uTime * 1.65 + p.z * 2.2) * 0.18;" +
        "    float w2 = cos(p.x * 2.4 - uTime * 1.15 - p.z * 3.0) * 0.11;" +
        "    float env = cos(clamp(p.x, -1.0, 1.0) * 1.45);" +
        "    p.y += (w1 + w2) * env;" +
        "    float rY3 = sin(uTime * 0.25) * 0.28 + uRotY * 0.75;" +
        "    float rX3 = 0.38 + uRotX * 0.55;" +
        "    float cy3 = cos(rY3), sy3 = sin(rY3);" +
        "    p.xz = mat2(cy3, -sy3, sy3, cy3) * p.xz;" +
        "    float cx3 = cos(rX3), sx3 = sin(rX3);" +
        "    p.yz = mat2(cx3, -sx3, sx3, cx3) * p.yz;" +
        "  } else if (m < 4.5) {" +
        "    float wf = sin(p.x * 1.85 + uTime * 0.72) * 0.06 + cos(p.y * 2.4 - uTime * 0.54 + p.z * 2.0) * 0.05;" +
        "    p.z += wf * 0.9;" +
        "    float rY4 = sin(uTime * 0.20) * 0.10 + uRotY * 0.24;" +
        "    float cy4 = cos(rY4), sy4 = sin(rY4);" +
        "    p.xz = mat2(cy4, -sy4, sy4, cy4) * p.xz;" +
        "  } else if (m < 5.5) {" +
        "    float isCore = 1.0 - step(0.145, max(abs(raw.x), max(abs(raw.y), abs(raw.z))));" +
        "    if (isCore > 0.5) {" +
        "      float cr = -uTime * 0.55;" +
        "      float ccr = cos(cr), scr = sin(cr);" +
        "      p.xz = mat2(ccr, -scr, scr, ccr) * p.xz;" +
        "    }" +
        "    float rY5 = sin(uTime * 0.24) * 0.30 + uRotY * 0.55;" +
        "    float rX5 = 0.20 + cos(uTime * 0.20) * 0.025 + uRotX * 0.28;" +
        "    float cy5 = cos(rY5), sy5 = sin(rY5);" +
        "    p.xz = mat2(cy5, -sy5, sy5, cy5) * p.xz;" +
        "    float cx5 = cos(rX5), sx5 = sin(rX5);" +
        "    p.yz = mat2(cx5, -sx5, sx5, cx5) * p.yz;" +
        "    gOut = smoothstep(0.55, 1.0, sin(raw.x * 2.4 - uTime * 1.65)) * 0.34 + isCore * 0.28;" +
        "  } else if (m < 6.5) {" +
        "    float rX6 = uTime * 0.78 + uRotX * 0.75;" +
        "    float rY6 = sin(uTime * 0.42) * 0.36 + uRotY * 1.15;" +
        "    float rZ6 = sin(uTime * 0.31) * 0.10;" +
        "    float cx6 = cos(rX6), sx6 = sin(rX6);" +
        "    p.yz = mat2(cx6, -sx6, sx6, cx6) * p.yz;" +
        "    float cz6 = cos(rZ6), sz6 = sin(rZ6);" +
        "    p.xy = mat2(cz6, -sz6, sz6, cz6) * p.xy;" +
        "    float cy6 = cos(rY6), sy6 = sin(rY6);" +
        "    p.xz = mat2(cy6, -sy6, sy6, cy6) * p.xz;" +
        "    p.y += sin(uTime * 0.78) * 0.048 + sin(raw.x * 2.4 - uTime * 1.55) * 0.036;" +
        "    p *= 1.0 + sin(uTime * 1.25 + raw.x * 2.1) * 0.035;" +
        "    p.x += uRotY * 0.22;" +
        "    gOut = smoothstep(0.45, 1.0, sin(raw.x * 2.2 - uTime * 1.65)) * 0.34;" +
        "  } else if (m < 7.5) {" +
        "    float radA = length(raw.xz);" +
        "    float isSpiral = smoothstep(0.44, 0.56, radA);" +
        "    if (isSpiral > 0.01) {" +
        "      float rollA = -uTime * 0.34 * isSpiral;" +
        "      float crA = cos(rollA), srA = sin(rollA);" +
        "      p.yz = mat2(crA, -srA, srA, crA) * p.yz;" +
        "    }" +
        "    float rY7 = sin(uTime * 0.28) * 0.36 + uRotY * 0.82;" +
        "    float rX7 = 0.18 + cos(uTime * 0.24) * 0.10 + uRotX * 0.60;" +
        "    float cy7 = cos(rY7), sy7 = sin(rY7);" +
        "    p.xz = mat2(cy7, -sy7, sy7, cy7) * p.xz;" +
        "    float cx7 = cos(rX7), sx7 = sin(rX7);" +
        "    p.yz = mat2(cx7, -sx7, sx7, cx7) * p.yz;" +
        "    p *= 1.0 + sin(uTime * 1.1 + aMeta.y * 0.5) * 0.02;" +
        "    gOut = isSpiral * smoothstep(0.5, 1.0, sin(raw.y * 3.0 - uTime * 1.6)) * 0.28;" +
        "  } else if (m < 8.5) {" +
        "    float beatPh = mod(uTime * 0.85, 1.0);" +
        "    float lub = exp(-pow((beatPh - 0.12) * 18.0, 2.0));" +
        "    float dub = exp(-pow((beatPh - 0.28) * 20.0, 2.0)) * 0.65;" +
        "    float hb = lub + dub;" +
        "    float isHeartOnly = step(0.22, raw.y) * (1.0 - step(0.165, abs(raw.x)));" +
        "    if (isHeartOnly > 0.5) {" +
        "      vec2 hCenter = vec2(0.0, 0.367);" +
        "      p.xy = hCenter + (p.xy - hCenter) * (1.0 + hb * 0.10);" +
        "      gOut += hb * 0.45;" +
        "    }" +
        "    float isEcg = step(0.22, raw.y) * step(0.15, abs(raw.x)) * (1.0 - step(0.49, abs(raw.x)));" +
        "    if (isEcg > 0.5) {" +
        "      float hPos = (abs(raw.x) - 0.15) / 0.30;" +
        "      float glowW = exp(-pow((hPos - beatPh) * 7.5, 2.0));" +
        "      gOut += glowW * 0.72;" +
        "    }" +
        "    float rY8 = sin(uTime * 0.44) * 0.34 + uRotY * 0.82;" +
        "    float rX8 = cos(uTime * 0.34) * 0.14 + uRotX * 0.58;" +
        "    float cy8 = cos(rY8), sy8 = sin(rY8);" +
        "    p.xz = mat2(cy8, -sy8, sy8, cy8) * p.xz;" +
        "    float cx8 = cos(rX8), sx8 = sin(rX8);" +
        "    p.yz = mat2(cx8, -sx8, sx8, cx8) * p.yz;" +
        "    p += vec3(sin(uTime * 0.9 + aMeta.y), cos(uTime * 0.8 + aMeta.y), 0.0) * 0.005;" +
        "    gOut += smoothstep(0.18, -0.18, abs(p.z)) * 0.22;" +
        "  } else if (m < 9.5) {" +
        "    float isPiston = step(-0.44, raw.y) * (1.0 - step(0.08, raw.y)) * (1.0 - step(0.145, abs(raw.z))) * (1.0 - step(0.74, abs(raw.x)));" +
        "    if (isPiston > 0.5) {" +
        "      float pPhase = step(0.36, abs(raw.x)) * 2.0 - 1.0;" +
        "      p.y += sin(uTime * 4.8) * 0.115 * pPhase;" +
        "      gOut += abs(sin(uTime * 4.8)) * 0.20;" +
        "    }" +
        "    float rY9 = sin(uTime * 0.36) * 0.36 + uRotY * 0.80;" +
        "    float rX9 = 0.16 + cos(uTime * 0.28) * 0.08 + uRotX * 0.54;" +
        "    float cy9 = cos(rY9), sy9 = sin(rY9);" +
        "    p.xz = mat2(cy9, -sy9, sy9, cy9) * p.xz;" +
        "    float cx9 = cos(rX9), sx9 = sin(rX9);" +
        "    p.yz = mat2(cx9, -sx9, sx9, cx9) * p.yz;" +
        "    gOut += smoothstep(0.20, -0.20, abs(p.z)) * 0.22;" +
        "  } else if (m < 10.5) {" +
        "    float haBeatPh = mod(uTime * 0.72, 1.0);" +
        "    float haLub = exp(-pow((haBeatPh - 0.14) * 16.0, 2.0));" +
        "    float haDub = exp(-pow((haBeatPh - 0.30) * 19.0, 2.0)) * 0.62;" +
        "    float haHb = haLub + haDub;" +
        "    float isMid = step(abs(raw.y), 0.055) * step(abs(raw.x), 0.36);" +
        "    if (isMid > 0.5) {" +
        "      float mPos = (raw.x + 0.36) / 0.72;" +
        "      float wavePeak = exp(-pow((mPos - haBeatPh) * 9.0, 2.0));" +
        "      float waveDip = exp(-pow((mPos - (haBeatPh - 0.05)) * 12.0, 2.0));" +
        "      p.y += (wavePeak * 0.19 - waveDip * 0.09) * (0.45 + haHb * 0.55);" +
        "      gOut = wavePeak * 0.85 + 0.16;" +
        "    }" +
        "    float isCrossHa = step(0.32, raw.y) * (1.0 - step(0.24, abs(raw.x)));" +
        "    if (isCrossHa > 0.5) {" +
        "      vec2 cCenter = vec2(0.0, 0.58);" +
        "      p.xy = cCenter + (p.xy - cCenter) * (1.0 + haHb * 0.14);" +
        "      gOut += haHb * 0.65;" +
        "    }" +
        "    float rY10 = sin(uTime * 0.28) * 0.24 + uRotY * 0.65;" +
        "    float rX10 = cos(uTime * 0.24) * 0.08 + uRotX * 0.45;" +
        "    float cy10 = cos(rY10), sy10 = sin(rY10);" +
        "    p.xz = mat2(cy10, -sy10, sy10, cy10) * p.xz;" +
        "    float cx10 = cos(rX10), sx10 = sin(rX10);" +
        "    p.yz = mat2(cx10, -sx10, sx10, cx10) * p.yz;" +
        "  } else if (m < 11.5) {" +
        "    float distC = length(raw.xy);" +
        "    float cyc = mod(uSlideAge, 5.0);" +
        "    float ringR = (cyc / 1.85) * 1.25;" +
        "    float pulseMask = step(cyc, 1.85) * (1.0 - smoothstep(1.25, 1.85, cyc));" +
        "    float chipWave = pulseMask * smoothstep(0.0, 0.08, 0.14 - abs(distC - ringR));" +
        "    p.z += chipWave * 0.09;" +
        "    p.xy *= 1.0 + chipWave * 0.04;" +
        "    gOut += chipWave * 1.35;" +
        "    float rY11 = sin(uTime * 0.34) * 0.26 + uRotY * 0.72;" +
        "    float rX11 = cos(uTime * 0.28) * 0.12 + uRotX * 0.50;" +
        "    float cy11 = cos(rY11), sy11 = sin(rY11);" +
        "    p.xz = mat2(cy11, -sy11, sy11, cy11) * p.xz;" +
        "    float cx11 = cos(rX11), sx11 = sin(rX11);" +
        "    p.yz = mat2(cx11, -sx11, sx11, cx11) * p.yz;" +
        "  } else if (m < 12.5) {" +
        "    float isKey = step(raw.y, -0.14) * step(abs(raw.x), 0.72);" +
        "    if (isKey > 0.5) {" +
        "      float kIdx = floor((raw.x + 0.72) * 7.5);" +
        "      float press = smoothstep(0.62, 1.0, sin(uTime * 2.8 + kIdx * 1.45));" +
        "      p.y -= press * 0.055;" +
        "      p.z -= press * 0.022;" +
        "    }" +
        "    float isWave = step(0.05, raw.y) * step(abs(raw.x), 0.46) * step(-0.06, raw.z);" +
        "    if (isWave > 0.5) {" +
        "      p.y = 0.22 + sin(raw.x * 16.0 - uTime * 3.4) * 0.085 * cos(raw.x * 2.4);" +
        "      gOut += 0.25;" +
        "    }" +
        "    float rY12 = sin(uTime * 0.32) * 0.30 + uRotY * 0.74;" +
        "    float rX12 = cos(uTime * 0.26) * 0.12 + uRotX * 0.52;" +
        "    float cy12 = cos(rY12), sy12 = sin(rY12);" +
        "    p.xz = mat2(cy12, -sy12, sy12, cy12) * p.xz;" +
        "    float cx12 = cos(rX12), sx12 = sin(rX12);" +
        "    p.yz = mat2(cx12, -sx12, sx12, cx12) * p.yz;" +
        "  } else if (m < 13.5) {" +
        "    float rY13 = sin(uTime * 0.32) * 0.44 + uRotY * 0.76;" +
        "    float rX13 = 0.14 + cos(uTime * 0.24) * 0.08 + uRotX * 0.48;" +
        "    float cy13 = cos(rY13), sy13 = sin(rY13);" +
        "    p.xz = mat2(cy13, -sy13, sy13, cy13) * p.xz;" +
        "    float cx13 = cos(rX13), sx13 = sin(rX13);" +
        "    p.yz = mat2(cx13, -sx13, sx13, cx13) * p.yz;" +
        "    gOut += smoothstep(0.82, 0.99, sin(uTime * 2.2 - raw.x * 5.0 - raw.y * 4.0 + raw.z * 3.0)) * 0.26;" +
        "  } else if (m < 14.5) {" +
        "    float haGlow = 0.5 + 0.5 * sin(uTime * 0.85 - raw.y * 1.8);" +
        "    gOut += step(0.03, raw.z) * haGlow * 0.08;" +
        "    float rY14 = sin(uTime * 0.30) * 0.42 + uRotY * 0.78;" +
        "    float rX14 = 0.08 + cos(uTime * 0.22) * 0.09 + uRotX * 0.46;" +
        "    float cy14 = cos(rY14), sy14 = sin(rY14);" +
        "    p.xz = mat2(cy14, -sy14, sy14, cy14) * p.xz;" +
        "    float cx14 = cos(rX14), sx14 = sin(rX14);" +
        "    p.yz = mat2(cx14, -sx14, sx14, cx14) * p.yz;" +
        "  } else if (m < 15.5) {" +
        "    float rY15 = sin(uTime * 0.36) * 0.32 + uRotY * 0.78;" +
        "    float rX15 = cos(uTime * 0.28) * 0.12 + uRotX * 0.52;" +
        "    float cy15 = cos(rY15), sy15 = sin(rY15);" +
        "    p.xz = mat2(cy15, -sy15, sy15, cy15) * p.xz;" +
        "    float cx15 = cos(rX15), sx15 = sin(rX15);" +
        "    p.yz = mat2(cx15, -sx15, sx15, cx15) * p.yz;" +
        "    gOut = smoothstep(0.18, -0.18, abs(p.z)) * 0.22;" +
        "  } else if (m < 16.5) {" +
        "    float rY16 = sin(uTime * 0.24) * 0.28 + uRotY * 0.68;" +
        "    float rX16 = 0.08 + cos(uTime * 0.18) * 0.06 + uRotX * 0.42;" +
        "    float cy16 = cos(rY16), sy16 = sin(rY16);" +
        "    p.xz = mat2(cy16, -sy16, sy16, cy16) * p.xz;" +
        "    float cx16 = cos(rX16), sx16 = sin(rX16);" +
        "    p.yz = mat2(cx16, -sx16, sx16, cx16) * p.yz;" +
        "    float isLedG16 = step(-0.42, raw.y) * max(step(0.500, raw.z), step(-0.102, raw.z) * (1.0 - step(-0.04, raw.z)));" +
        "    gOut = isLedG16 * 0.42;" +
        "  } else if (m < 17.5) {" +
        "    float rY17 = sin(uTime * 0.28) * 0.38 + uRotY * 0.74;" +
        "    float rX17 = 0.12 + cos(uTime * 0.22) * 0.08 + uRotX * 0.46;" +
        "    float cy17 = cos(rY17), sy17 = sin(rY17);" +
        "    p.xz = mat2(cy17, -sy17, sy17, cy17) * p.xz;" +
        "    float cx17 = cos(rX17), sx17 = sin(rX17);" +
        "    p.yz = mat2(cx17, -sx17, sx17, cx17) * p.yz;" +
        "    gOut = step(0.235, raw.z) * 0.48 + smoothstep(0.82, 0.99, sin(uTime * 2.4 - raw.x * 4.5 - raw.y * 3.0)) * 0.20;" +
        "  } else if (m < 18.5) {" +
        "    float isRotor18 = step(0.170, raw.z) * (1.0 - step(0.235, raw.z));" +
        "    if (isRotor18 > 0.5) {" +
        "      float sp18 = (raw.z > 0.216 || raw.z < 0.193) ? -uTime * 0.56 : -uTime * 2.85;" +
        "      float c18 = cos(sp18), s18 = sin(sp18);" +
        "      p.xy = mat2(c18, -s18, s18, c18) * p.xy;" +
        "      gOut += 0.22;" +
        "    }" +
        "    float rY18 = sin(uTime * 0.28) * 0.36 + uRotY * 0.74;" +
        "    float rX18 = 0.12 + cos(uTime * 0.22) * 0.08 + uRotX * 0.46;" +
        "    float cy18 = cos(rY18), sy18 = sin(rY18);" +
        "    p.xz = mat2(cy18, -sy18, sy18, cy18) * p.xz;" +
        "    float cx18 = cos(rX18), sx18 = sin(rX18);" +
        "    p.yz = mat2(cx18, -sx18, sx18, cx18) * p.yz;" +
        "    gOut += step(0.235, raw.z) * 0.48;" +
        "  } else if (m < 19.5) {" +
        "    float rY19 = sin(uTime * 0.30) * 0.42 + uRotY * 0.76;" +
        "    float rX19 = 0.14 + cos(uTime * 0.24) * 0.08 + uRotX * 0.48;" +
        "    float cy19 = cos(rY19), sy19 = sin(rY19);" +
        "    p.xz = mat2(cy19, -sy19, sy19, cy19) * p.xz;" +
        "    float cx19 = cos(rX19), sx19 = sin(rX19);" +
        "    p.yz = mat2(cx19, -sx19, sx19, cx19) * p.yz;" +
        "    gOut = step(0.235, raw.z) * 0.48 + smoothstep(0.80, 0.99, sin(uTime * 3.2 - raw.x * 6.0 - raw.y * 3.5 + raw.z * 3.0)) * 0.34;" +
        "  } else if (m < 20.5) {" +
        "    float rL20 = length(raw);" +
        "    if (rL20 >= 0.58) {" +
        "      float dir20 = rL20 < 0.74 ? 0.52 : -0.38;" +
        "      float ay20 = uTime * dir20;" +
        "      float ax20 = sin(uTime * 0.26 + rL20 * 3.0) * 0.16;" +
        "      float cy20a = cos(ay20), sy20a = sin(ay20);" +
        "      p.xz = mat2(cy20a, -sy20a, sy20a, cy20a) * p.xz;" +
        "      float cx20a = cos(ax20), sx20a = sin(ax20);" +
        "      p.yz = mat2(cx20a, -sx20a, sx20a, cx20a) * p.yz;" +
        "      gOut += 0.24;" +
        "    } else {" +
        "      float ay20b = uTime * 0.16;" +
        "      float cy20b = cos(ay20b), sy20b = sin(ay20b);" +
        "      p.xz = mat2(cy20b, -sy20b, sy20b, cy20b) * p.xz;" +
        "    }" +
        "    float rY20 = uRotY * 0.74;" +
        "    float rX20 = 0.14 + uRotX * 0.48;" +
        "    float cy20 = cos(rY20), sy20 = sin(rY20);" +
        "    p.xz = mat2(cy20, -sy20, sy20, cy20) * p.xz;" +
        "    float cx20 = cos(rX20), sx20 = sin(rX20);" +
        "    p.yz = mat2(cx20, -sx20, sx20, cx20) * p.yz;" +
        "  } else if (m < 21.5) {" +
        "    if (raw.y < -0.40) {" +
        "      p.y += sin(raw.x * 5.2 + uTime * 1.9) * cos(raw.z * 3.8 - uTime * 1.4) * 0.032;" +
        "    } else {" +
        "      p.y += sin(uTime * 1.2 + raw.x * 1.1) * 0.012;" +
        "    }" +
        "    float rY21 = sin(uTime * 0.28) * 0.42 + uRotY * 0.76;" +
        "    float rX21 = 0.14 + cos(uTime * 0.22) * 0.08 + uRotX * 0.48;" +
        "    float cy21 = cos(rY21), sy21 = sin(rY21);" +
        "    p.xz = mat2(cy21, -sy21, sy21, cy21) * p.xz;" +
        "    float cx21 = cos(rX21), sx21 = sin(rX21);" +
        "    p.yz = mat2(cx21, -sx21, sx21, cx21) * p.yz;" +
        "    gOut = smoothstep(0.82, 0.99, sin(uTime * 2.5 - raw.x * 4.8 + raw.y * 3.6)) * 0.26;" +
        "  } else if (m < 22.5) {" +
        "    float rL22 = length(raw);" +
        "    if (rL22 < 0.31) {" +
        "      float rx22c = uTime * 0.92;" +
        "      float ry22c = -uTime * 0.74;" +
        "      float cx22c = cos(rx22c), sx22c = sin(rx22c);" +
        "      p.yz = mat2(cx22c, -sx22c, sx22c, cx22c) * p.yz;" +
        "      float cy22c = cos(ry22c), sy22c = sin(ry22c);" +
        "      p.xz = mat2(cy22c, -sy22c, sy22c, cy22c) * p.xz;" +
        "      gOut += 0.32;" +
        "    } else {" +
        "      float ry22o = uTime * 0.22 + uRotY * 0.80;" +
        "      float rx22o = 0.18 + sin(uTime * 0.28) * 0.14 + uRotX * 0.54;" +
        "      float cy22o = cos(ry22o), sy22o = sin(ry22o);" +
        "      p.xz = mat2(cy22o, -sy22o, sy22o, cy22o) * p.xz;" +
        "      float cx22o = cos(rx22o), sx22o = sin(rx22o);" +
        "      p.yz = mat2(cx22o, -sx22o, sx22o, cx22o) * p.yz;" +
        "      p *= 1.0 + sin(uTime * 1.15 + raw.y * 3.0) * 0.022;" +
        "      gOut += smoothstep(0.82, 0.99, sin(uTime * 2.4 - raw.x * 4.5 + raw.y * 4.5)) * 0.28;" +
        "    }" +
        "  } else if (m < 23.5) {" +
        "    if (raw.z > 0.08) {" +
        "      float spN23 = -uTime * 0.56;" +
        "      float cn23 = cos(spN23), sn23 = sin(spN23);" +
        "      p.xy = mat2(cn23, -sn23, sn23, cn23) * raw.xy;" +
        "      p.z = 0.014;" +
        "      gOut += 0.24;" +
        "    } else if (raw.z < -0.08) {" +
        "      float spO23 = uTime * 0.42;" +
        "      float co23 = cos(spO23), so23 = sin(spO23);" +
        "      p.xy = mat2(co23, -so23, so23, co23) * raw.xy;" +
        "      p.z = 0.008;" +
        "      gOut += 0.18;" +
        "    }" +
        "    float rY23 = sin(uTime * 0.28) * 0.34 + uRotY * 0.72;" +
        "    float rX23 = 0.10 + cos(uTime * 0.22) * 0.08 + uRotX * 0.44;" +
        "    float cy23 = cos(rY23), sy23 = sin(rY23);" +
        "    p.xz = mat2(cy23, -sy23, sy23, cy23) * p.xz;" +
        "    float cx23 = cos(rX23), sx23 = sin(rX23);" +
        "    p.yz = mat2(cx23, -sx23, sx23, cx23) * p.yz;" +
        "  } else if (m < 24.5) {" +
        "    if (raw.z >= 0.195 && raw.z < 0.235) {" +
        "      float spW24 = -uTime * 0.76;" +
        "      float cw24 = cos(spW24), sw24 = sin(spW24);" +
        "      p.xy = mat2(cw24, -sw24, sw24, cw24) * raw.xy;" +
        "      p.z = 0.024;" +
        "      gOut += 0.26;" +
        "    } else if (raw.z <= -0.175 && raw.z > -0.235) {" +
        "      float spO24 = uTime * 0.46;" +
        "      float co24 = cos(spO24), so24 = sin(spO24);" +
        "      p.xy = mat2(co24, -so24, so24, co24) * raw.xy;" +
        "      p.z = -0.016;" +
        "      gOut += 0.18;" +
        "    } else if (raw.z >= 0.235) {" +
        "      p.z = 0.045;" +
        "      gOut += 0.46;" +
        "    }" +
        "    float rY24 = sin(uTime * 0.28) * 0.36 + uRotY * 0.74;" +
        "    float rX24 = 0.12 + cos(uTime * 0.22) * 0.08 + uRotX * 0.46;" +
        "    float cy24 = cos(rY24), sy24 = sin(rY24);" +
        "    p.xz = mat2(cy24, -sy24, sy24, cy24) * p.xz;" +
        "    float cx24 = cos(rX24), sx24 = sin(rX24);" +
        "    p.yz = mat2(cx24, -sx24, sx24, cx24) * p.yz;" +
        "  } else if (m < 25.5) {" +
        "    gOut += step(0.195, raw.z) * 0.12;" +
        "    float rY25 = sin(uTime * 0.28) * 0.34 + uRotY * 0.72;" +
        "    float rX25 = 0.09 + cos(uTime * 0.22) * 0.08 + uRotX * 0.44;" +
        "    float cy25 = cos(rY25), sy25 = sin(rY25);" +
        "    p.xz = mat2(cy25, -sy25, sy25, cy25) * p.xz;" +
        "    float cx25 = cos(rX25), sx25 = sin(rX25);" +
        "    p.yz = mat2(cx25, -sx25, sx25, cx25) * p.yz;" +
        "  } else {" +
        "    float isFan26 = step(0.198, raw.z) * (1.0 - step(0.220, raw.z)) * (1.0 - step(0.16, abs(raw.y - 0.01)));" +
        "    if (isFan26 > 0.5) {" +
        "      float fCx = floor(raw.x / 0.30 + 0.5) * 0.30;" +
        "      vec2 fLocal = vec2(raw.x - fCx, raw.y - 0.01);" +
        "      float fSp = -uTime * 2.55;" +
        "      float cf = cos(fSp), sf = sin(fSp);" +
        "      fLocal = mat2(cf, -sf, sf, cf) * fLocal;" +
        "      p.x = fCx + fLocal.x;" +
        "      p.y = 0.01 + fLocal.y;" +
        "      gOut += 0.22;" +
        "    }" +
        "    float rY26 = sin(uTime * 0.24) * 0.28 + uRotY * 0.68;" +
        "    float rX26 = 0.10 + cos(uTime * 0.20) * 0.07 + uRotX * 0.42;" +
        "    float cy26 = cos(rY26), sy26 = sin(rY26);" +
        "    p.xz = mat2(cy26, -sy26, sy26, cy26) * p.xz;" +
        "    float cx26 = cos(rX26), sx26 = sin(rX26);" +
        "    p.yz = mat2(cx26, -sx26, sx26, cx26) * p.yz;" +
        "    p *= 1.14;" +
        "    gOut += step(0.235, raw.z) * 0.48;" +
        "  }" +
        "  float baseScale = (uAspect < 1.0 ? 0.61 * clamp(uAspect * 1.36, 0.54, 1.0) : 0.68) * uVhScale;" +
        "  float fullScale = uAspect < 1.0 ? clamp(uAspect * 1.32, 0.62, 1.0) : 1.08;" +
        "  float pScale = mix(baseScale, fullScale, uFullBackdrop);" +
        "  float pLift = mix(uAspect < 1.0 ? 0.72 : lift, 0.0, uFullBackdrop);" +
        "  p *= pScale;" +
        "  p.y += pLift;" +
        "  if (uAspect > 1.15) { p.x += 0.16; }" +
        "  return p;" +
        "}" +
        "void main() {" +
        "  float pHash = fract(sin(aMeta.y * 91.7 + aMeta.x * 43.1) * 43758.5453);" +
        "  float xSweep = clamp((aFrom.x + 1.8) / 3.6, 0.0, 1.0) * 0.10;" +
        "  float delay = pHash * 0.18 + xSweep;" +
        "  float localT = clamp((uMorph - delay) / 0.72, 0.0, 1.0);" +
        "  float e = localT * localT * localT * (localT * (localT * 6.0 - 15.0) + 10.0);" +
        "  float arc = sin(localT * 3.14159265);" +
        "  float gFrom = 0.0, gTo = 0.0;" +
        "  vec3 wFrom = evalShapeWorld(aFrom, uFromMode, uFromLift, gFrom);" +
        "  vec3 wTo = evalShapeWorld(aTo, uToMode, uToLift, gTo);" +
        "  vec3 pos = mix(wFrom, wTo, e);" +
        "  float glint = mix(gFrom, gTo, e);" +
        "  float unlit = 0.0;" +
        "  float isLanding = (1.0 - step(0.5, uFromMode)) * (1.0 - step(0.5, uToMode));" +
        "  if (uLoader > 0.01) {" +
        "    float isStarL = step(0.959, aMeta.x);" +
        "    unlit = (1.0 - isStarL) * uLoader * 0.52;" +
        "    pos.x += sin(uTime * 0.35 + aMeta.y) * 0.04;" +
        "    pos.y += cos(uTime * 0.30 + aMeta.y * 1.3) * 0.04;" +
        "  } else if (arc > 0.001) {" +
        "    if (isLanding > 0.5) {" +
        "      float lSwirl = arc * 0.16 * (aMeta.x - 0.5);" +
        "      float lcs = cos(lSwirl), lsn = sin(lSwirl);" +
        "      pos.xy = mat2(lcs, -lsn, lsn, lcs) * pos.xy;" +
        "      pos.z += arc * 0.22 * (pHash - 0.5);" +
        "      glint += arc * 0.24;" +
        "    } else {" +
        "      float swirl = arc * (0.65 + uCategoryWarp * 1.45) * uMorphDir;" +
        "      float cs = cos(swirl), sn = sin(swirl);" +
        "      vec2 sw = mat2(cs, -sn, sn, cs) * pos.xz;" +
        "      pos.xz = mix(pos.xz, sw, arc * (0.34 + uCategoryWarp * 0.38));" +
        "      float burst = arc * (0.38 + uCategoryWarp * 0.30);" +
        "      float isUiSeed = step(0.84, fract(aMeta.y * 4.37)) * (1.0 - step(0.959, aMeta.x));" +
        "      vec3 explodeVec = vec3(" +
        "        cos(aMeta.y * 3.0 + pHash * 6.28) * (0.88 + aMeta.z * 0.35)," +
        "        sin(aMeta.y * 2.1 - uMorphDir * 0.7) * (0.62 + aMeta.z * 0.24)," +
        "        sin(aMeta.y * 4.7 + pHash * 3.1) * (0.68 + uCategoryWarp * 0.52)" +
        "      );" +
        "      float uiX = (fract(pHash * 19.7) - 0.5) * 1.72 + (uAspect > 1.15 ? 0.16 : 0.0);" +
        "      float uiY = uUiSpawnY + (fract(aMeta.y * 11.3) - 0.5) * 0.34;" +
        "      vec3 uiTarget = vec3(uiX, uiY, 0.22 + (fract(pHash * 7.3) - 0.5) * 0.22);" +
        "      vec3 burstPos = pos + explodeVec * burst;" +
        "      pos = mix(burstPos, mix(pos, uiTarget, sin(arc * 1.5708) * 0.54), isUiSeed);" +
        "      glint += arc * (0.11 + isUiSeed * 0.18);" +
        "    }" +
        "  }" +
        "  float camDist = 3.05 - sin(uMorph * 3.14159265) * uCategoryWarp * 0.95;" +
        "  float persp = 2.05 / max(0.45, camDist - pos.z);" +
        "  vec2 proj = vec2(pos.x / uAspect, pos.y) * persp;" +
        "  float heroWeight = (1.0 - step(0.5, uFromMode)) * (1.0 - e) + (1.0 - step(0.5, uToMode)) * e;" +
        "  if (uMouseActive > 0.01 && heroWeight > 0.02) {" +
        "    vec2 mdA = vec2((proj.x - uMouse.x) * uAspect, proj.y - uMouse.y);" +
        "    float mlen = length(mdA);" +
        "    float mRad = 0.56;" +
        "    if (mlen < mRad && mlen > 0.001) {" +
        "      float uBh = (mRad - mlen) / mRad;" +
        "      float bh = uBh * uBh * (3.0 - 2.0 * uBh);" +
        "      vec2 dirA = mdA / mlen;" +
        "      vec2 tangA = vec2(-dirA.y, dirA.x);" +
        "      float swirlWave = 0.038 + 0.008 * sin(uTime * 2.1 + aMeta.y * 2.0);" +
        "      vec2 dispA = (dirA * (bh * 0.052) + tangA * (bh * swirlWave)) * uMouseActive * heroWeight;" +
        "      proj += vec2(dispA.x / uAspect, dispA.y);" +
        "      glint += uBh * (1.0 - uBh) * 0.65 * uMouseActive * heroWeight;" +
        "    }" +
        "  }" +
        "  float isBgF = step(0.8799, aMeta.x);" +
        "  gl_Position = vec4(proj, clamp(-pos.z * 0.25, -0.99, 0.99), 1.0);" +
        "  float ptSize = mix(aMeta.z * persp * (3.6 + glint * 1.8 + arc * 1.1) * uDpr, (1.55 + aMeta.z * 1.05 + arc * 0.65) * uDpr, isBgF);" +
        "  gl_PointSize = clamp(ptSize, 1.5, 12.0);" +
        "  float depthFade = clamp((persp - 0.35) * 1.35, 0.38, 1.0);" +
        "  float mainAlpha = depthFade * (0.76 + aMeta.w * 0.24 + glint * 0.38) * (1.0 - unlit);" +
        "  float bgAlpha = (0.19 + fract(pHash * 13.7) * 0.20 + arc * 0.10) * (1.0 - unlit * 0.6);" +
        "  float isChipTo = step(10.5, uToMode) * (1.0 - step(11.5, uToMode)) * (1.0 - isBgF);" +
        "  float chipCyc = mod(uSlideAge, 5.0);" +
        "  float chipPulseW = step(chipCyc, 1.85) * (1.0 - smoothstep(1.25, 1.85, chipCyc)) * smoothstep(0.0, 0.08, 0.14 - abs(length(aTo.xy) - (chipCyc / 1.85) * 1.25));" +
        "  float isHaTo = step(9.5, uToMode) * (1.0 - step(10.5, uToMode)) * (1.0 - isBgF);" +
        "  float haCycleV = mod(uTime, 14.0);" +
        "  float haNodeDownV = smoothstep(5.0, 5.8, haCycleV) * (1.0 - smoothstep(9.8, 10.6, haCycleV));" +
        "  float haBlink = mix(1.0, 0.35 + 0.65 * step(0.5, fract(uTime * 2.2)), isHaTo * step(aTo.x, -0.34) * haNodeDownV);" +
        "  vAlpha = mix(mainAlpha * haBlink, bgAlpha, isBgF);" +
        "  vRole = mix(aMeta.w, 0.35, isBgF);" +
        "  vGlint = mix(glint, arc * 0.16, isBgF);" +
        "  float isBarbellTo = step(7.5, uToMode) * (1.0 - step(8.5, uToMode)) * (1.0 - isBgF);" +
        "  float isHeartPt = step(0.18, aTo.y) * (1.0 - step(0.50, abs(aTo.x)));" +
        "  float isHaRed = isHaTo * max(step(0.32, aTo.y) * (1.0 - step(0.24, abs(aTo.x))), step(abs(aTo.y), 0.06) * step(abs(aTo.x), 0.38));" +
        "  float isM43To = step(8.5, uToMode) * (1.0 - step(9.5, uToMode)) * (1.0 - isBgF);" +
        "  float isM43Piston = step(-0.36, aTo.y) * (1.0 - step(0.14, aTo.y)) * (1.0 - step(0.14, abs(aTo.z))) * (1.0 - step(0.72, abs(aTo.x)));" +
        "  float isSmartTo = step(13.5, uToMode) * (1.0 - step(14.5, uToMode)) * (1.0 - isBgF);" +
        "  float isHaTree25 = step(24.5, uToMode) * (1.0 - step(25.5, uToMode)) * (1.0 - isBgF);" +
        "  float isRack26 = step(25.5, uToMode) * (1.0 - isBgF);" +
        "  float fanOrange26 = isRack26 * step(0.198, aTo.z) * (1.0 - step(0.220, aTo.z)) * (1.0 - step(0.16, abs(aTo.y - 0.01)));" +
        "  float isSmartTreeW = max(isSmartTo * step(0.03, aTo.z), isHaTree25 * step(0.195, aTo.z));" +
        "  float isServer16 = step(15.5, uToMode) * (1.0 - step(16.5, uToMode)) * (1.0 - isBgF);" +
        "  float isHwTo = step(16.5, uToMode) * (1.0 - step(18.5, uToMode)) * (1.0 - isBgF);" +
        "  float isNet19 = step(18.5, uToMode) * (1.0 - step(19.5, uToMode)) * (1.0 - isBgF);" +
        "  float isNet20 = step(19.5, uToMode) * (1.0 - step(20.5, uToMode)) * (1.0 - isBgF);" +
        "  float isDw21 = step(20.5, uToMode) * (1.0 - step(21.5, uToMode)) * (1.0 - isBgF);" +
        "  float isDw22 = step(21.5, uToMode) * (1.0 - step(22.5, uToMode)) * (1.0 - isBgF);" +
        "  float isComp23 = step(22.5, uToMode) * (1.0 - step(23.5, uToMode)) * (1.0 - isBgF);" +
        "  float isCyber24 = step(23.5, uToMode) * (1.0 - step(24.5, uToMode)) * (1.0 - isBgF);" +
        "  float compOrange23 = isComp23 * step(0.08, abs(aTo.z));" +
        "  float isVlan13 = step(12.5, uToMode) * (1.0 - step(13.5, uToMode)) * (1.0 - isBgF);" +
        "  float srvLedMask16 = isServer16 * step(-0.42, aTo.y) * max(step(0.500, aTo.z), step(-0.102, aTo.z) * (1.0 - step(-0.04, aTo.z)));" +
        "  float srvLedMask17 = max(max(max(isHwTo, isRack26), isCyber24), max(isNet19, isVlan13)) * step(0.235, aTo.z);" +
        "  float srvLedMask = max(srvLedMask16, srvLedMask17);" +
        "  float zWhiteBand = step(0.195, aTo.z) * (1.0 - step(0.235, aTo.z));" +
        "  float zLimeBand = step(0.155, aTo.z) * (1.0 - step(0.195, aTo.z));" +
        "  float zOrangeBand = step(-0.225, aTo.z) * (1.0 - step(-0.175, aTo.z));" +
        "  float zDeepBand = 1.0 - step(-0.225, aTo.z);" +
        "  float zShadowBand = step(-0.172, aTo.z) * (1.0 - step(-0.105, aTo.z));" +
        "  float isM18OrangeRotor = step(17.5, uToMode) * (1.0 - step(18.5, uToMode)) * (1.0 - isBgF) * step(0.170, aTo.z) * (1.0 - step(0.193, aTo.z));" +
        "  float hwCopperOrange = max(isHwTo * (1.0 - step(-0.175, aTo.z)), isM18OrangeRotor);" +
        "  float netOrange = max(isNet19, isCyber24) * zOrangeBand;" +
        "  float isDwWater = isDw21 * (1.0 - step(-0.40, aTo.y));" +
        "  float isDwBody = isDw21 * step(-0.40, aTo.y);" +
        "  float dwOrange = isDwBody * zOrangeBand;" +
        "  float netBlockRed = isNet19 * zDeepBand;" +
        "  float dwRed = isDwBody * step(0.235, aTo.z);" +
        "  float dwEmerald = isDwBody * zDeepBand;" +
        "  float dwLime = isDwBody * zLimeBand;" +
        "  float srvLedSeed = fract(sin(floor(aTo.x * 16.0) * 12.9898 + floor(aTo.y * 18.0) * 78.233 + floor(aTo.z * 4.0) * 37.719) * 43758.5453);" +
        "  float srvLedBlink = step(0.35, sin(uTime * (1.8 + srvLedSeed * 4.0) + srvLedSeed * 19.0));" +
        "  float srvLedRed = step(0.58, srvLedSeed) * srvLedBlink;" +
        "  float srvLedGreen = (1.0 - step(0.58, srvLedSeed)) * max(0.42, srvLedBlink);" +
        "  vRedTint = max(max(isBarbellTo * isHeartPt, isHaRed), max(srvLedMask * srvLedRed, max(netBlockRed, dwRed))) * smoothstep(0.35, 0.92, e);" +
        "  vOrangeTint = max(fanOrange26, max(compOrange23, max(isM43To * isM43Piston, max(hwCopperOrange, max(netOrange, dwOrange))))) * smoothstep(0.35, 0.92, e);" +
        "  float isGraphicTo = step(14.5, uToMode) * (1.0 - step(15.5, uToMode)) * (1.0 - isBgF);" +
        "  float isGraphicRing = isGraphicTo * step(aTo.z, -0.11);" +
        "  vGreenTint = max(isGraphicRing, dwLime) * smoothstep(0.35, 0.92, e);" +
        "  vBlueTint = max(srvLedMask * srvLedGreen, dwEmerald) * smoothstep(0.35, 0.92, e);" +
        "  float isNode1Pt = step(aTo.x, -0.34);" +
        "  vGrayTint = isHaTo * isNode1Pt * haNodeDownV * smoothstep(0.35, 0.92, e);" +
        "  float isDnaTo = step(5.5, uToMode) * (1.0 - step(6.5, uToMode)) * (1.0 - isBgF);" +
        "  float uDnaT = clamp(aTo.x / 2.34 + 0.5, 0.0, 1.0);" +
        "  float angDnaT = uDnaT * 11.938052;" +
        "  float projDnaT = dot(aTo.yz, vec2(sin(angDnaT), cos(angDnaT))) / 0.34;" +
        "  float dnaHalfWhite = isDnaTo * smoothstep(-0.45, 0.45, projDnaT) * 0.96;" +
        "  float isAiTo = step(6.5, uToMode) * (1.0 - step(7.5, uToMode)) * (1.0 - isBgF);" +
        "  float isAiRing = smoothstep(0.45, 0.56, length(aTo.xz));" +
        "  float isDawToWave = step(11.5, uToMode) * (1.0 - step(12.5, uToMode)) * (1.0 - isBgF) * step(0.05, aTo.y) * step(abs(aTo.x), 0.46) * step(-0.06, aTo.z);" +
        "  float pktFlow = smoothstep(0.86, 0.995, sin(uTime * 3.2 - aTo.x * 6.0 - aTo.y * 3.5 + aTo.z * 3.0));" +
        "  float multiWhite = max(max(max(isHwTo, isCyber24), max(isNet19, isDwBody)) * zWhiteBand * 0.95, max(isDwWater * 0.80, max(isNet19 * (1.0 - step(0.235, aTo.z)) * pktFlow * 0.86, max(isNet20 * step(0.58, length(aTo)) * 0.92, isDw22 * max((1.0 - step(0.31, length(aTo))) * 0.96, smoothstep(0.84, 0.995, sin(uTime * 2.4 - aTo.x * 4.5 + aTo.y * 4.5)) * 0.72)))));" +
        "  vWhiteTint = max(dnaHalfWhite, max(max(isAiTo * isAiRing, isChipTo * chipPulseW), max(isDawToWave, max(isSmartTreeW, multiWhite)))) * smoothstep(0.35, 0.92, e);" +
        "  float isDawTo = step(11.5, uToMode) * (1.0 - step(12.5, uToMode)) * (1.0 - isBgF);" +
        "  float isDawKey = step(aTo.y, -0.14) * step(abs(aTo.x), 0.72);" +
        "  float dawPress = smoothstep(0.62, 1.0, sin(uTime * 2.8 + floor((aTo.x + 0.72) * 7.5) * 1.45));" +
        "  float smartDepthDim = isSmartTo * (1.0 - smoothstep(-0.34, -0.05, aTo.z)) * 0.34;" +
        "  float multiShadow = max(isHwTo, max(isNet19, isDw21)) * zShadowBand * 0.34;" +
        "  vKeyDim = max(isDawTo * isDawKey * dawPress * 0.55, max(smartDepthDim, multiShadow));" +
        "}";

      var fragSrc =
        "precision highp float;" +
        "uniform vec3 uColorA;" +
        "uniform vec3 uColorB;" +
        "uniform vec2 uResolution;" +
        "uniform float uHasUI;" +
        "uniform float uUiCenterY;" +
        "uniform float uLightMode;" +
        "varying float vAlpha;" +
        "varying float vRole;" +
        "varying float vGlint;" +
        "varying float vRedTint;" +
        "varying float vBlueTint;" +
        "varying float vGrayTint;" +
        "varying float vWhiteTint;" +
        "varying float vKeyDim;" +
        "varying float vOrangeTint;" +
        "varying float vGreenTint;" +
        "void main() {" +
        "  vec2 uv = gl_PointCoord - vec2(0.5);" +
        "  float d = length(uv);" +
        "  if (d > 0.5) discard;" +
        "  float core = smoothstep(0.5, 0.07, d);" +
        "  float hot = smoothstep(0.22, 0.0, d) * 0.48;" +
        "  float disc = core + hot;" +
        "  vec2 screen = gl_FragCoord.xy / uResolution;" +
        "  float sideMask = 1.0;" +
        "  if (uHasUI > 0.5 && uResolution.x > 1040.0) {" +
        "    sideMask = smoothstep(0.14, 0.24, screen.x);" +
        "  }" +
        "  float uiDim = 1.0;" +
        "  if (uHasUI > 0.5) {" +
        "    float cxUi = uResolution.x > 1040.0 ? 0.555 : 0.5;" +
        "    vec2 cd = (screen - vec2(cxUi, uUiCenterY)) / vec2(0.34, 0.24);" +
        "    float r2 = clamp(dot(cd, cd), 0.0, 1.0);" +
        "    float minDim = mix(0.54, 0.24, uLightMode);" +
        "    float maxDim = mix(1.0, 0.76, uLightMode);" +
        "    uiDim = mix(minDim, maxDim, r2);" +
        "  }" +
        "  vec3 darkCol = mix(uColorA, uColorB, clamp(vRole * 0.55 + vGlint, 0.0, 1.0));" +
        "  darkCol = mix(darkCol, vec3(0.96, 0.22, 0.24), vRedTint);" +
        "  darkCol = mix(darkCol, vec3(0.14, 0.96, 0.44), vBlueTint);" +
        "  darkCol = mix(darkCol, vec3(0.98, 0.56, 0.16), vOrangeTint);" +
        "  darkCol = mix(darkCol, vec3(0.808, 0.894, 0.624), vGreenTint);" +
        "  darkCol = mix(darkCol, vec3(0.42, 0.44, 0.48), vGrayTint);" +
        "  darkCol = mix(darkCol, vec3(0.95, 0.97, 1.0), vWhiteTint);" +
        "  darkCol *= (1.0 - vKeyDim);" +
        "  vec3 lightInk = mix(vec3(0.16, 0.17, 0.16), uColorA * 0.78, 0.42 + vRole * 0.35);" +
        "  vec3 col = mix(darkCol, lightInk, uLightMode);" +
        "  float a = clamp(vAlpha * disc * sideMask * uiDim, 0.0, 0.98);" +
        "  gl_FragColor = vec4(col * a, a);" +
        "}";

      var vs = compileShader(gl.VERTEX_SHADER, vertSrc);
      var fs = compileShader(gl.FRAGMENT_SHADER, fragSrc);
      if (vs && fs) {
        glProgram = gl.createProgram();
        gl.attachShader(glProgram, vs);
        gl.attachShader(glProgram, fs);
        gl.linkProgram(glProgram);
        if (gl.getProgramParameter(glProgram, gl.LINK_STATUS)) {
          gl.useProgram(glProgram);
          loc.aFrom = gl.getAttribLocation(glProgram, "aFrom");
          loc.aTo = gl.getAttribLocation(glProgram, "aTo");
          loc.aMeta = gl.getAttribLocation(glProgram, "aMeta");
          loc.uTime = gl.getUniformLocation(glProgram, "uTime");
      loc.uSlideAge = gl.getUniformLocation(glProgram, "uSlideAge");
          loc.uMorph = gl.getUniformLocation(glProgram, "uMorph");
          loc.uMorphDir = gl.getUniformLocation(glProgram, "uMorphDir");
          loc.uCategoryWarp = gl.getUniformLocation(glProgram, "uCategoryWarp");
          loc.uRotX = gl.getUniformLocation(glProgram, "uRotX");
          loc.uRotY = gl.getUniformLocation(glProgram, "uRotY");
          loc.uFromMode = gl.getUniformLocation(glProgram, "uFromMode");
          loc.uToMode = gl.getUniformLocation(glProgram, "uToMode");
          loc.uFromLift = gl.getUniformLocation(glProgram, "uFromLift");
          loc.uToLift = gl.getUniformLocation(glProgram, "uToLift");
          loc.uUiSpawnY = gl.getUniformLocation(glProgram, "uUiSpawnY");
          loc.uFullBackdrop = gl.getUniformLocation(glProgram, "uFullBackdrop");
          loc.uLoader = gl.getUniformLocation(glProgram, "uLoader");
          loc.uLoad = gl.getUniformLocation(glProgram, "uLoad");
          loc.uAspect = gl.getUniformLocation(glProgram, "uAspect");
          loc.uVhScale = gl.getUniformLocation(glProgram, "uVhScale");
          loc.uDpr = gl.getUniformLocation(glProgram, "uDpr");
          loc.uMouse = gl.getUniformLocation(glProgram, "uMouse");
          loc.uMouseActive = gl.getUniformLocation(glProgram, "uMouseActive");
          loc.uColorA = gl.getUniformLocation(glProgram, "uColorA");
          loc.uColorB = gl.getUniformLocation(glProgram, "uColorB");
          loc.uResolution = gl.getUniformLocation(glProgram, "uResolution");
          loc.uHasUI = gl.getUniformLocation(glProgram, "uHasUI");
          loc.uUiCenterY = gl.getUniformLocation(glProgram, "uUiCenterY");
          loc.uLightMode = gl.getUniformLocation(glProgram, "uLightMode");

          bufFrom = gl.createBuffer();
          bufTo = gl.createBuffer();
          bufMeta = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, bufMeta);
          gl.bufferData(gl.ARRAY_BUFFER, arrMeta, gl.STATIC_DRAW);
          gl.enable(gl.BLEND);
          gl.disable(gl.DEPTH_TEST);
        } else {
          glProgram = null;
        }
      }
    }

    function sampleExtruded3D(drawFn, count, scaleX, scaleY, thickness, ow, oh, yOffset, edgeRatio) {
      var off = document.createElement("canvas");
      off.width = ow;
      off.height = oh;
      var octx = off.getContext("2d");
      octx.clearRect(0, 0, ow, oh);
      octx.fillStyle = "#ffffff";
      octx.strokeStyle = "#ffffff";
      drawFn(octx, ow, oh);
      var img = octx.getImageData(0, 0, ow, oh).data;
      var fills = [];
      var edges = [];
      for (var y = 1; y < oh - 1; y += 2) {
        for (var x = 1; x < ow - 1; x += 2) {
          var a = img[(y * ow + x) * 4 + 3];
          if (a > 90) {
            var isEdge =
              img[((y - 2) * ow + x) * 4 + 3] < 60 ||
              img[((y + 2) * ow + x) * 4 + 3] < 60 ||
              img[(y * ow + (x - 2)) * 4 + 3] < 60 ||
              img[(y * ow + (x + 2)) * 4 + 3] < 60;
            if (isEdge) edges.push([x, y]);
            else fills.push([x, y]);
          }
        }
      }
      if (!fills.length) fills = edges;
      if (!edges.length) edges = fills;
      var out = new Float32Array(count * 3);
      var rng = makeRng(ow * 31 + oh);
      var si, sj, tmpPt;
      for (si = edges.length - 1; si > 0; si--) {
        sj = Math.floor(rng() * (si + 1));
        tmpPt = edges[si]; edges[si] = edges[sj]; edges[sj] = tmpPt;
      }
      for (si = fills.length - 1; si > 0; si--) {
        sj = Math.floor(rng() * (si + 1));
        tmpPt = fills[si]; fills[si] = fills[sj]; fills[sj] = tmpPt;
      }
      var edgeCount = Math.floor(count * (edgeRatio || 0.42));
      for (var i = 0; i < count; i++) {
        var pt, z;
        if (i < edgeCount && edges.length) {
          pt = edges[Math.floor((i / edgeCount) * edges.length)];
          z = (rng() - 0.5) * thickness;
        } else if (fills.length) {
          pt = fills[Math.floor(((i - edgeCount) / Math.max(1, count - edgeCount)) * fills.length)];
          z = (i % 2 === 0 ? 0.5 : -0.5) * thickness + (rng() - 0.5) * 0.015;
        } else {
          pt = [ow / 2, oh / 2];
          z = 0;
        }
        out[i * 3] = ((pt[0] / ow) - 0.5) * 2.0 * scaleX;
        out[i * 3 + 1] = -(((pt[1] / oh) - 0.5) * 2.0 * scaleY) + (yOffset || 0);
        out[i * 3 + 2] = z;
      }
      return out;
    }

    function modeForShape(shape) {
      if (shape === "monogram" || shape.indexOf("mono10-") === 0) return 0.0;
      if (shape === "ha-house-only") return 25.0;
      if (shape === "dlab15-10") return 24.0;
      if (shape === "dlab15-1") return 26.0;
      if (shape === "dlab15-2" || shape === "dlab15-3" || shape === "dlab15-6" || shape === "dlab15-7" || shape === "dlab15-11" || shape === "dlab15-12" || shape === "dlab15-13") return 18.0;
      if (shape === "dlab15-5" || shape === "dlab15-9" || shape === "dlab15-14") return 19.0;
      if (shape === "dlab15-8") return 20.0;
      if (shape === "dlab15-15") return 22.0;
      if (shape === "dlab15-4") return 17.0;
      if (shape === "qlux15-1" || shape === "qlux15-4" || shape === "qlux15-9" || shape === "qlux15-15") return 24.0;
      if (shape === "qlux15-3" || shape === "qlux15-6" || shape === "qlux15-10" || shape === "qlux15-14") return 18.0;
      if (shape === "qlux15-2" || shape === "qlux15-7" || shape === "qlux15-8") return 19.0;
      if (shape === "qlux15-11") return 20.0;
      if (shape === "qlux15-5" || shape === "qlux15-12") return 22.0;
      if (shape === "qlux15-13") return 17.0;
      if (shape === "flab15-8") return 24.0;
      if (shape === "flab15-1" || shape === "flab15-9") return 18.0;
      if (shape === "flab15-2" || shape === "flab15-3" || shape === "flab15-5" || shape === "flab15-7" || shape === "flab15-10" || shape === "flab15-11" || shape === "flab15-13") return 19.0;
      if (shape === "flab15-14") return 20.0;
      if (shape === "flab15-6") return 22.0;
      if (shape === "flab15-4" || shape === "flab15-12" || shape === "flab15-15") return 17.0;
      if (shape === "ilab20-1" || shape === "ilab20-2" || shape === "ilab20-3" || shape === "ilab20-4" || shape === "ilab20-5" || shape === "ilab20-6" || shape === "ilab20-7" || shape === "ilab20-8" || shape === "ilab20-9" || shape === "ilab20-10") return 24.0;
      if (shape === "ilab20-11" || shape === "ilab20-12" || shape === "ilab20-15") return 17.0;
      if (shape === "ilab20-13" || shape === "ilab20-16" || shape === "ilab20-17" || shape === "ilab20-18" || shape === "ilab20-20") return 18.0;
      if (shape === "ilab20-14" || shape === "ilab20-19") return 19.0;
      if (shape === "qlab10-1" || shape === "qlab10-2" || shape === "qlab10-5" || shape === "qlab10-8") return 24.0;
      if (shape === "qlab10-3" || shape === "qlab10-6" || shape === "qlab10-10") return 18.0;
      if (shape === "qlab10-4" || shape === "qlab10-9") return 19.0;
      if (shape === "qlab10-7") return 20.0;
      if (shape === "qlab10-11") return 22.0;
      if (shape === "zlab20-1" || shape === "zlab20-4" || shape === "zlab20-7" || shape === "zlab20-10" || shape === "zlab20-13" || shape === "zlab20-16" || shape === "zlab20-19") return 24.0;
      if (shape === "zlab20-2" || shape === "zlab20-8" || shape === "zlab20-14" || shape === "zlab20-20") return 18.0;
      if (shape === "zlab20-3" || shape === "zlab20-9" || shape === "zlab20-15") return 19.0;
      if (shape === "zlab20-5" || shape === "zlab20-11" || shape === "zlab20-17") return 20.0;
      if (shape === "zlab20-6" || shape === "zlab20-12" || shape === "zlab20-18") return 22.0;
      if (shape === "xlab10-1" || shape === "xlab10-2" || shape === "xlab10-3") return 24.0;
      if (shape === "xlab10-4" || shape === "xlab10-6" || shape === "xlab10-7") return 18.0;
      if (shape === "xlab10-5" || shape === "xlab10-8") return 19.0;
      if (shape === "xlab10-9") return 20.0;
      if (shape === "xlab10-10") return 22.0;
      if (shape === "systems-backbone") return 5.0;
      if (shape === "learning-growth") return 6.0;
      if (shape === "ai-agents") return 7.0;
      if (shape === "fitness-barbell") return 8.0;
      if (shape === "design-mechanics") return 9.0;
      if (shape === "hospital-ha") return 10.0;
      if (shape === "homelab-core") return 11.0;
      if (shape === "daw-workspace") return 12.0;
      if (shape === "code5-1" || shape === "code5-2") return 20.0;
      if (shape === "code5-3") return 19.0;
      if (shape === "code5-4") return 18.0;
      if (shape === "code5-5") return 17.0;
      if (shape.indexOf("comp5-") === 0) return 23.0;
      if (shape.indexOf("safe10-") === 0) return 24.0;
      if (shape === "ha20-1" || shape === "ha20-4" || shape === "ha20-7" || shape === "ha20-10" || shape === "ha20-13" || shape === "ha20-16" || shape === "ha20-19") return 24.0;
      if (shape === "ha20-2" || shape === "ha20-8" || shape === "ha20-14" || shape === "ha20-20") return 18.0;
      if (shape === "ha20-3" || shape === "ha20-9" || shape === "ha20-15") return 19.0;
      if (shape === "ha20-5" || shape === "ha20-11" || shape === "ha20-17") return 20.0;
      if (shape === "ha20-6" || shape === "ha20-12" || shape === "ha20-18") return 22.0;
      if (shape === "nlab10-1" || shape === "nlab10-3" || shape === "nlab10-5" || shape === "nlab10-8" || shape === "smh10-1" || shape === "smh10-4" || shape === "smh10-7") return 24.0;
      if (shape === "nlab10-2" || shape === "nlab10-6" || shape === "smh10-2" || shape === "smh10-9") return 18.0;
      if (shape === "nlab10-4" || shape === "nlab10-9" || shape === "smh10-3" || shape === "smh10-6") return 19.0;
      if (shape === "nlab10-7" || shape === "smh10-8") return 20.0;
      if (shape === "nlab10-10" || shape === "smh10-10") return 22.0;
      if (shape === "smh10-5") return 17.0;
      if (shape === "auto10-1" || shape === "auto10-6" || shape === "mlab10-1" || shape === "mlab10-4" || shape === "mlab10-5" || shape === "mlab10-7" || shape === "mlab10-8") return 24.0;
      if (shape === "auto10-3" || shape === "auto10-7" || shape === "mlab10-9") return 18.0;
      if (shape === "auto10-2" || shape === "auto10-4" || shape === "auto10-9" || shape === "mlab10-2" || shape === "mlab10-6") return 19.0;
      if (shape === "auto10-8" || shape === "mlab10-3") return 17.0;
      if (shape === "auto10-5") return 20.0;
      if (shape === "auto10-10" || shape === "mlab10-10") return 22.0;
      if (shape === "klab10-1" || shape === "klab10-2" || shape === "klab10-4" || shape === "klab10-6" || shape === "klab10-8") return 18.0;
      if (shape === "klab10-3" || shape === "klab10-7") return 19.0;
      if (shape === "klab10-5" || shape === "klab10-9") return 17.0;
      if (shape === "klab10-10") return 20.0;
      if (shape === "hlab10-1" || shape === "hlab10-3" || shape === "hlab10-5" || shape === "hlab10-6" || shape === "hlab10-7" || shape === "hlab10-8") return 18.0;
      if (shape === "hlab10-2" || shape === "hlab10-4") return 17.0;
      if (shape === "hlab10-9") return 19.0;
      if (shape === "hlab10-10") return 22.0;
      if (shape === "learn10-1" || shape === "learn10-2" || shape === "lab10-4" || shape === "lab10-6" || shape === "lab10-8" || shape === "git10-4" || shape === "vlan10-7") return 18.0;
      if (shape === "learn10-7" || shape === "lab10-1" || shape === "lab10-7" || shape === "git10-2" || shape === "git10-10" || shape === "vlan10-2" || shape === "vlan10-6" || shape === "vlan10-10") return 20.0;
      if (shape === "learn10-4" || shape === "learn10-6" || shape === "lab10-5" || shape === "lab10-10" || shape === "git10-7" || shape === "vlan10-4" || shape === "vlan10-8") return 22.0;
      if (shape === "lab10-2" || shape === "lab10-9") return 17.0;
      if (shape.indexOf("learn10-") === 0 || shape.indexOf("lab10-") === 0 || shape.indexOf("git10-") === 0 || shape.indexOf("vlan10-") === 0) return 19.0;
      if (shape === "hw10-1" || shape === "hw10-4" || shape === "hw10-7") return 18.0;
      if (shape.indexOf("hw10-") === 0) return 17.0;
      if (shape === "net10-6" || shape === "net10-7" || shape === "net10-9") return 20.0;
      if (shape.indexOf("net10-") === 0) return 19.0;
      if (shape === "dw10-3" || shape === "dw10-5" || shape === "dw10-7" || shape === "dw10-9") return 22.0;
      if (shape.indexOf("dw10-") === 0) return 21.0;
      if (shape === "topology" || shape === "vlan-var-1" || shape === "vlan-var-2" || shape === "vlan-var-3" || shape === "vlan-var-4" || shape === "vlan-var-5" || shape === "vlan-var-6" || shape === "vlan-var-7" || shape === "net-rack-1" || shape === "net-rack-2" || shape === "net-rack-3" || shape === "net-rack-4" || shape === "net-rack-5") return 13.0;
      if (shape === "smart-home") return 14.0;
      if (shape === "graphic-design") return 15.0;
      if (shape === "server-room" || shape === "raid" || shape === "srv-var-1") return 16.0;
      if (shape === "srv-var-2" || shape === "srv-var-3" || shape === "srv-var-4" || shape === "srv-var-5" || shape === "srv-var-6" || shape === "srv-var-7" || shape === "srv-var-8" || shape === "srv-var-9" || shape === "srv-var-10" || shape === "dc-var-1" || shape === "dc-var-2" || shape === "dc-var-3" || shape === "dc-var-4" || shape === "dc-var-5" || shape === "hw-var-1" || shape === "hw-var-2" || shape === "hw-var-3" || shape === "hw-var-4" || shape === "hw-var-5") return 17.0;
      if (shape === "cnt10-2" || shape === "cnt10-4") return 20.0;
      if (shape === "cnt10-3" || shape === "cnt10-5" || shape === "cnt10-7" || shape === "cnt10-10") return 19.0;
      if (shape === "cnt10-6" || shape === "cnt10-8") return 22.0;
      if (shape === "cnt10-1" || shape === "cnt10-9") return 2.0;
      if (shape === "about-field" || shape === "overview-halo" || shape.indexOf("voco5-") === 0) return 4.0;
      if (shape === "github-logo") return 1.0;
      if (shape === "tree" || shape === "linux-terminal" || shape === "linux-penguin" || shape === "linux-var-1" || shape === "linux-var-2" || shape === "linux-var-3" || shape === "ha-var-1" || shape === "ha-var-2" || shape === "ha-var-3" || shape === "homelab-stack") return 1.0;
      if (shape === "hobbies-audio") return 3.0;
      return 2.0;
    }

    var MAIN_COUNT = Math.floor(PARTICLE_COUNT * 0.88);

    function applyAmbientStars(out, shapeName) {
      var seed = 733;
      for (var sc = 0; sc < shapeName.length; sc++) seed = (seed * 31 + shapeName.charCodeAt(sc)) % 100000;
      var sRng = makeRng(seed + 19);
      for (var si = MAIN_COUNT; si < PARTICLE_COUNT; si++) {
        out[si * 3] = (sRng() - 0.5) * 4.4;
        out[si * 3 + 1] = (shapeName === "overview-halo" || shapeName.indexOf("voco5-") === 0) ? (-0.18 + sRng() * 1.56) : ((sRng() - 0.5) * 2.55);
        out[si * 3 + 2] = -0.35 - sRng() * 1.35;
      }
      return out;
    }

    function buildShape3D(shape) {
      if (shapeCache[shape]) return shapeCache[shape];
      var out = buildShape3DCore(shape);
      if (shape !== "loader-space") applyAmbientStars(out, shape);
      shapeCache[shape] = out;
      return out;
    }

    function buildShape3DCore(shape) {
      var out = new Float32Array(PARTICLE_COUNT * 3);
      var rng = makeRng(shape.length * 997 + shape.charCodeAt(0) * 37);
      var i, phi, theta, r, x, y, z, u, v, ang;

      if (shape === "loader-space") {
        // Avalehe sujuv saabumine: osakesed koonduvad ühtlaselt ekraani kõigist neljast äärest (vasak, parem, ülemine, alumine) keskele kokku
        var monoRef = buildShape3D("monogram");
        var starIdx = Math.floor(PARTICLE_COUNT * 0.96);
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < starIdx) {
            var txL = monoRef[i * 3];
            var tyL = monoRef[i * 3 + 1];
            var edgePick = i % 4;
            var spread = rng();
            if (edgePick === 0) {
              // Vasak äär
              out[i * 3] = -2.75 - rng() * 1.05;
              out[i * 3 + 1] = tyL * 1.65 + (spread - 0.5) * 1.6;
            } else if (edgePick === 1) {
              // Parem äär
              out[i * 3] = 2.75 + rng() * 1.05;
              out[i * 3 + 1] = tyL * 1.65 + (spread - 0.5) * 1.6;
            } else if (edgePick === 2) {
              // Ülemine äär
              out[i * 3] = txL * 2.1 + (spread - 0.5) * 2.4;
              out[i * 3 + 1] = 1.68 + rng() * 0.78;
            } else {
              // Alumine äär
              out[i * 3] = txL * 2.1 + (spread - 0.5) * 2.4;
              out[i * 3 + 1] = -1.68 - rng() * 0.78;
            }
            out[i * 3 + 2] = (rng() - 0.5) * 1.2 - 0.25;
          } else {
            out[i * 3] = monoRef[i * 3];
            out[i * 3 + 1] = monoRef[i * 3 + 1];
            out[i * 3 + 2] = monoRef[i * 3 + 2];
          }
        }
        return out;
      }

      if (shape === "systems-backbone") {
        // Kes ma olen?: puhas 3D kontsentriline radar / kihtide horisont (lai, rahulik ja arhitektuurne)
        var nRings = Math.floor(MAIN_COUNT * 0.78);
        var nCross = Math.floor(MAIN_COUNT * 0.94);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nRings) {
            var rTier = i % 5;
            ang = rng() * Math.PI * 2;
            var rRad = 0.28 + rTier * 0.21;
            var rY = (rTier - 2) * -0.055;
            out[i * 3] = Math.cos(ang) * rRad * 1.32;
            out[i * 3 + 1] = rY + Math.sin(ang * 3.0 + rTier) * 0.025;
            out[i * 3 + 2] = Math.sin(ang) * rRad * 0.62;
          } else if (i < nCross) {
            var cAxis = i % 2 === 0;
            var tC = (rng() - 0.5) * 2.75;
            out[i * 3] = cAxis ? tC : 0.0;
            out[i * 3 + 1] = (rng() - 0.5) * 0.015;
            out[i * 3 + 2] = cAxis ? 0.0 : tC * 0.52;
          } else {
            // Peen keskne vertikaalne majakasõlm
            out[i * 3] = (rng() - 0.5) * 0.022;
            out[i * 3 + 1] = rng() * 0.54 - 0.14;
            out[i * 3 + 2] = (rng() - 0.5) * 0.022;
          }
        }
        return out;
      }

      function putPt(arr, idx, px, py, pz) {
        arr[idx * 3] = px; arr[idx * 3 + 1] = py; arr[idx * 3 + 2] = pz;
      }
      function putBoxEdge(outArr, idx, cx, cy, cz, hw, hh, hd, eCode, tVal) {
        var e = eCode % 12;
        if (e < 4) { outArr[idx * 3] = cx - hw + tVal * 2 * hw; outArr[idx * 3 + 1] = cy + (e < 2 ? hh : -hh); outArr[idx * 3 + 2] = cz + (e % 2 === 0 ? hd : -hd); }
        else if (e < 8) { outArr[idx * 3] = cx + (e % 2 === 0 ? -hw : hw); outArr[idx * 3 + 1] = cy - hh + tVal * 2 * hh; outArr[idx * 3 + 2] = cz + (e < 6 ? hd : -hd); }
        else { outArr[idx * 3] = cx + (e % 2 === 0 ? -hw : hw); outArr[idx * 3 + 1] = cy + (e < 10 ? hh : -hh); outArr[idx * 3 + 2] = cz - hd + tVal * 2 * hd; }
      }
      function putCorrugatedBox(outArr, idx, cx, cy, cz, hw, hh, hd, kCode, tVal, zOverride) {
        var m = kCode % 20;
        if (m < 12) {
          putBoxEdge(outArr, idx, cx, cy, cz, hw, hh, hd, m, tVal);
        } else {
          var rib = (m - 12) / 7.0;
          var rx = cx - hw * 0.82 + rib * hw * 1.64;
          outArr[idx * 3] = rx;
          outArr[idx * 3 + 1] = cy - hh + tVal * 2 * hh;
          outArr[idx * 3 + 2] = cz + (m % 2 === 0 ? hd : -hd);
        }
        if (zOverride !== undefined) outArr[idx * 3 + 2] = zOverride;
      }
      function bez3(a, b, c, t) {
        var it = 1.0 - t;
        return it * it * a + 2.0 * it * t * b + t * t * c;
      }

      function rotY3(px, py, pz, a) {
        var c = Math.cos(a), s = Math.sin(a);
        return [px * c + pz * s, py, -px * s + pz * c];
      }

      if (shape.indexOf("comp5-") === 0) {
        var cpId = parseInt(shape.slice(6), 10) || 1;
        var csC = 0.73;
        var nDialEnd = Math.floor(MAIN_COUNT * 0.48);
        var nNeedleEnd = Math.floor(MAIN_COUNT * 0.74);
        for (i = 0; i < MAIN_COUNT; i++) {
          var tc = rng(), ac = tc * Math.PI * 2.0;
          if (i < nDialEnd) {
            // Puhas roheline (#cee49f) täpsuskompassi skaala + 36 kraadikriipsu (|z| <= 0.025)
            if (i % 5 === 0) {
              var tkI = Math.floor(i / 5) % 36;
              var tkAng = tkI * (Math.PI / 18.0);
              var isCardC = (tkI % 9 === 0);
              var tkRad = ((isCardC ? 0.43 : 0.485) + tc * (isCardC ? 0.145 : 0.09)) * csC;
              putPt(out, i, Math.cos(tkAng) * tkRad, Math.sin(tkAng) * tkRad, (rng() - 0.5) * 0.03);
            } else {
              var rlC = (i % 3 === 0 ? 0.575 : (i % 3 === 1 ? 0.485 : 0.335)) * csC;
              putPt(out, i, Math.cos(ac) * rlC, Math.sin(ac) * rlC, (rng() - 0.5) * 0.04);
            }
          } else if (i < nNeedleEnd) {
            // Rahulikult päripäeva pöörlev ORANŽ kompassinool + keskrõngas (z = +0.15 -> spN23 = -uTime * 0.56, tasapinnas lukus!)
            var np = i % 10;
            if (np < 2) {
              var rpPiv = 0.068 * csC;
              putPt(out, i, Math.cos(ac) * rpPiv, Math.sin(ac) * rpPiv, 0.15);
            } else if (np < 7) {
              var yNF = (0.068 + tc * 0.405) * csC;
              var wNF = (1.0 - tc) * 0.088 * csC;
              var xNF = (np === 6) ? ((rng() - 0.5) * 0.008) : ((np % 2 === 0 ? 1 : -1) * wNF);
              putPt(out, i, xNF + (rng() - 0.5) * 0.004, yNF, 0.15);
            } else {
              var yNB = -(0.068 + tc * 0.335) * csC;
              var wNB = (1.0 - tc) * 0.050 * csC;
              putPt(out, i, (np % 2 === 0 ? 1 : -1) * wNB + (rng() - 0.5) * 0.004, yNB, 0.15);
            }
          } else {
            // VASTUPÄEVA (+uTime * 0.42, vastupidi noole suunale!) kompassi ümber ümaralt käivad maitsekad ORANŽID kujundid (z = -0.15)
            if (cpId === 1) {
              // 1 · 4 Ümarat Kaaresegmenti Otste Pärlitega
              var q1 = i % 4;
              var baseA1 = q1 * (Math.PI * 0.5);
              var span1 = 0.92;
              if (i % 8 < 2) {
                var tipA = baseA1 + (i % 2 === 0 ? -span1 * 0.5 : span1 * 0.5);
                var pRad = 0.024 * csC;
                putPt(out, i, (Math.cos(tipA) * 0.685 * csC) + Math.cos(ac) * pRad, (Math.sin(tipA) * 0.685 * csC) + Math.sin(ac) * pRad, -0.15);
              } else {
                var aArc1 = baseA1 + (tc - 0.5) * span1;
                var rArc1 = ((i % 3 === 0 ? 0.705 : 0.675) + (rng() - 0.5) * 0.006) * csC;
                putPt(out, i, Math.cos(aArc1) * rArc1, Math.sin(aArc1) * rArc1, -0.15);
              }
            } else if (cpId === 2) {
              // 2 · Peen Punktiir-Orbiit & 4 Ümarat Satelliit-Rõngast
              if (i % 3 === 0) {
                var satI = (i / 3 | 0) % 4;
                var satA = satI * (Math.PI * 0.5) + 0.39;
                var sr2 = (i % 6 === 0 ? 0.044 : 0.020) * csC;
                putPt(out, i, Math.cos(satA) * 0.695 * csC + Math.cos(ac) * sr2, Math.sin(satA) * 0.695 * csC + Math.sin(ac) * sr2, -0.15);
              } else {
                // 48 peent punktiirlüli ümber kompassi
                var dashI = Math.floor(tc * 48.0);
                var dashA = (dashI + rng() * 0.55) * (Math.PI * 2.0 / 48.0);
                var gapSat = Math.min(
                  Math.abs(((dashA - 0.39 + Math.PI * 3) % (Math.PI * 0.5)) - Math.PI * 0.25),
                  1.0
                );
                var rOrb2 = 0.695 * csC;
                if (gapSat > -1.0) putPt(out, i, Math.cos(dashA) * rOrb2, Math.sin(dashA) * rOrb2, -0.15);
              }
            } else if (cpId === 3) {
              // 3 · 2 Voolujoonelist Poolkuu-Kaart & Vastaspärlid
              var h3 = i % 2;
              var baseA3 = h3 * Math.PI + 0.35;
              if (i % 10 < 2) {
                var dotA3 = baseA3 + Math.PI * 0.5;
                var dr3 = 0.030 * csC * Math.sqrt(rng());
                putPt(out, i, Math.cos(dotA3) * 0.695 * csC + Math.cos(ac) * dr3, Math.sin(dotA3) * 0.695 * csC + Math.sin(ac) * dr3, -0.15);
              } else {
                var u3 = tc - 0.5;
                var a3c = baseA3 + u3 * 2.15;
                var taper = Math.cos(u3 * Math.PI) * 0.028 * csC;
                var edgeS = (Math.floor(i / 2) % 2 === 0 ? 1 : -1);
                var r3c = 0.695 * csC + edgeS * taper;
                putPt(out, i, Math.cos(a3c) * r3c, Math.sin(a3c) * r3c, -0.15);
              }
            } else if (cpId === 4) {
              // 4 · 3 Ühtlaselt Jaotatud Kronograafi / Astrolaabi Skaalasegmenti (hästi natuke kaugemal kompassist: 0.735..0.802)
              var s4 = i % 3;
              var baseA4 = s4 * (Math.PI * 2.0 / 3.0);
              var span4 = 1.26;
              var nTks4 = 8;
              if (i % 4 === 0) {
                var tkSlot = Math.floor(rng() * (nTks4 + 1));
                var tk4A = baseA4 + ((tkSlot / nTks4) - 0.5) * span4;
                var tk4R = (0.735 + tc * 0.067) * csC;
                putPt(out, i, Math.cos(tk4A) * tk4R, Math.sin(tk4A) * tk4R, -0.15);
              } else {
                var a4c = baseA4 + (tc - 0.5) * span4;
                var r4c = (i % 2 === 0 ? 0.735 : 0.802) * csC;
                putPt(out, i, Math.cos(a4c) * r4c, Math.sin(a4c) * r4c, -0.15);
              }
            } else {
              // 5 · 12 Ümarat Mikro-Rõngast & Lainetav Halo
              if (i % 2 === 0) {
                var prI = (i / 2 | 0) % 12;
                var prA = prI * (Math.PI / 6.0);
                var prR = 0.028 * csC;
                putPt(out, i, Math.cos(prA) * 0.695 * csC + Math.cos(ac) * prR, Math.sin(prA) * 0.695 * csC + Math.sin(ac) * prR, -0.15);
              } else {
                var wR5 = (0.695 + Math.sin(ac * 12.0) * 0.018) * csC;
                putPt(out, i, Math.cos(ac) * wR5, Math.sin(ac) * wR5, -0.15);
              }
            }
          }
        }
        return out;
      }

      function pickEvenArc3(idx) {
        var c3 = (idx % 3) * 2.0943951;
        return [c3, 1.24];
      }

      if (shape.indexOf("mono10-") === 0) {
        var mnId = parseInt(shape.slice(7), 10) || 1;
        var isC = width < 760;
        var mSx = isC ? 0.94 : 1.14;
        var mSy = isC ? 0.50 : 0.60;
        var mTh = 0.14;
        var mEdge = 0.54;
        var mDraw = function (octx, ow, oh) {
          octx.textAlign = "center";
          octx.textBaseline = "middle";
          octx.fillStyle = "#ffffff";
          octx.strokeStyle = "#ffffff";
          if (mnId === 1) {
            octx.font = "700 174px 'Space Grotesk', Inter, sans-serif";
            octx.fillText("ANGRO", ow / 2, oh * 0.285);
            octx.fillText("RAJA", ow / 2, oh * 0.725);
          } else if (mnId === 2) {
            octx.font = "800 156px 'Syne', 'Space Grotesk', sans-serif";
            octx.fillText("ANGRO", ow / 2, oh * 0.285);
            octx.fillText("RAJA", ow / 2, oh * 0.725);
          } else if (mnId === 3) {
            octx.font = "900 132px 'Unbounded', 'Space Grotesk', sans-serif";
            octx.fillText("ANGRO", ow / 2, oh * 0.29);
            octx.fillText("RAJA", ow / 2, oh * 0.72);
          } else if (mnId === 4) {
            octx.font = "900 176px 'Archivo Black', Impact, sans-serif";
            octx.fillText("ANGRO", ow / 2, oh * 0.29);
            octx.fillText("RAJA", ow / 2, oh * 0.725);
          } else if (mnId === 5) {
            octx.font = "900 142px 'Orbitron', 'Space Grotesk', sans-serif";
            octx.fillText("ANGRO", ow / 2, oh * 0.29);
            octx.fillText("RAJA", ow / 2, oh * 0.725);
          } else if (mnId === 6) {
            octx.font = "400 220px 'Bebas Neue', Impact, sans-serif";
            octx.fillText("ANGRO", ow / 2, oh * 0.29);
            octx.fillText("RAJA", ow / 2, oh * 0.735);
          } else if (mnId === 7) {
            octx.font = "700 186px 'Oswald', Impact, sans-serif";
            octx.fillText("ANGRO", ow / 2, oh * 0.29);
            octx.fillText("RAJA", ow / 2, oh * 0.725);
          } else if (mnId === 8) {
            octx.font = "900 108px 'Archivo Black', 'Space Grotesk', sans-serif";
            octx.fillText("ANGRO RAJA", ow / 2, oh * 0.50);
          } else if (mnId === 9) {
            octx.lineWidth = 10;
            octx.font = "900 168px 'Space Grotesk', 'Archivo Black', sans-serif";
            octx.strokeText("ANGRO", ow / 2, oh * 0.285);
            octx.strokeText("RAJA", ow / 2, oh * 0.725);
            octx.font = "700 156px 'Space Grotesk', sans-serif";
            octx.fillText("ANGRO", ow / 2, oh * 0.285);
            octx.fillText("RAJA", ow / 2, oh * 0.725);
          } else {
            octx.save();
            octx.translate(ow / 2, oh / 2);
            octx.transform(1, 0, -0.18, 1, 0, 0);
            octx.font = "900 170px 'Archivo Black', Impact, sans-serif";
            octx.fillText("ANGRO", 0, -oh * 0.215);
            octx.fillText("RAJA", 0, oh * 0.22);
            octx.restore();
          }
        };
        if (mnId === 4) { mTh = 0.22; mSx = isC ? 0.98 : 1.20; mSy = isC ? 0.52 : 0.64; mEdge = 0.58; }
        else if (mnId === 6) { mTh = 0.16; mSx = isC ? 1.00 : 1.24; mSy = isC ? 0.55 : 0.68; mEdge = 0.62; }
        else if (mnId === 8) { mTh = 0.18; mSx = isC ? 1.04 : 1.44; mSy = isC ? 0.42 : 0.54; mEdge = 0.64; }
        else if (mnId === 9) { mTh = 0.26; mEdge = 0.72; }
        else if (mnId === 10) { mTh = 0.24; mSx = isC ? 0.98 : 1.22; mSy = isC ? 0.52 : 0.62; mEdge = 0.60; }
        var mTmp = sampleExtruded3D(mDraw, MAIN_COUNT, mSx, mSy, mTh, mnId === 8 ? 900 : 760, 410, 0.12, mEdge);
        for (i = 0; i < MAIN_COUNT * 3; i++) out[i] = mTmp[i];
        return out;
      }

      if (shape === "ha-house-only") {
        // Suur, puhas 3D Home Assistant maja + minimalistlik valge 3-haruline puu ees (ILMA pulse-efektita, vähem detaile!)
        var hOnly = [[0,0.18],[0.18,0.02],[0.13,0.02],[0.13,-0.16],[-0.13,-0.16],[-0.13,0.02],[-0.18,0.02]];
        var hs = 2.65;
        var nHouseEnd = Math.floor(MAIN_COUNT * 0.72);
        var nTreeSegEnd = Math.floor(MAIN_COUNT * 0.88);
        var trNodes = [
          [0.0, 0.21, 0.056],
          [-0.20, 0.02, 0.048],
          [0.20, 0.07, 0.048]
        ];
        for (i = 0; i < MAIN_COUNT; i++) {
          var thH = rng();
          if (i < nHouseEnd) {
            var kH = i % hOnly.length, aH = hOnly[kH], bH = hOnly[(kH + 1) % hOnly.length];
            putPrismBar3D(out, i, aH[0] * hs, aH[1] * hs, bH[0] * hs, bH[1] * hs, 0.022, 0.13, Math.floor(i / 7), thH);
          } else if (i < nTreeSegEnd) {
            var brH = i % 3;
            if (brH === 0) putPt(out, i, (rng() - 0.5) * 0.010, -0.40 + thH * 0.555, 0.214);
            else if (brH === 1) putPt(out, i, -thH * 0.165, -0.17 + thH * 0.16, 0.214);
            else putPt(out, i, thH * 0.165, -0.10 + thH * 0.14, 0.214);
          } else {
            var ndH = trNodes[i % 3];
            var aN = thH * 6.2832;
            putPt(out, i, ndH[0] + Math.cos(aN) * ndH[2], ndH[1] + Math.sin(aN) * ndH[2], 0.214);
          }
        }
        return out;
      }

      if (shape.indexOf("dlab15-") === 0) {
        var dlId = parseInt(shape.slice(7), 10) || 1;
        if (dlId === 1) {
          // 1 · 6U Proxmox Mini-Rack (Ultra, suurem & detailsem, ILMA oranži vasakjooneta + 3 pöörlevat ORANŽI ventilaatorit keskel, mode 26.0)
          var rkW = 0.54, rkH = 0.48, rkD = 0.17;
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.24) {
              // Välimine 6U raam + 2 horisontaalset vahelage (Switch / Compute / NAS) + kinnituskõrvad
              var rSub = i % 10;
              if (rSub < 6) putBoxEdge(out, i, 0, 0, 0, rkW, rkH, rkD, Math.floor(i / 10), t);
              else if (rSub < 8) putBoxEdge(out, i, 0, rSub === 6 ? 0.18 : -0.16, 0, rkW - 0.01, 0.008, rkD, i, t);
              else putPt(out, i, (rSub === 8 ? -rkW - 0.035 : rkW + 0.035), -rkH + t * 2 * rkH, rkD);
            } else if (i < MAIN_COUNT * 0.44) {
              // Ülemine 1U 16-pordiline PoE/VLAN Switch: 8 RJ45 pordikasti + paremal 2 SFP+ puuri
              var pIdx = i % 10;
              var px = (pIdx < 8) ? (-0.42 + pIdx * 0.094) : (0.34 + (pIdx - 8) * 0.088);
              putBoxEdge(out, i, px, 0.33, 0.10, pIdx < 8 ? 0.034 : 0.030, pIdx < 8 ? 0.036 : 0.044, 0.06, Math.floor(i / 10), t);
            } else if (i < MAIN_COUNT * 0.72) {
              // Keskmine 2U Proxmox node: 3 SUURT pöörlevat ORANŽI 9-labaga ventilaatorit (-0.30, 0.0, +0.30, z = 0.180 -> mode 26.0!)
              var fIdx = i % 3;
              var fCx = (fIdx - 1) * 0.30;
              var fSub = Math.floor(i / 3) % 7;
              if (fSub === 0) {
                putPt(out, i, fCx + Math.cos(a) * 0.132, 0.01 + Math.sin(a) * 0.132, 0.208);
              } else if (fSub === 1) {
                putPt(out, i, fCx + Math.cos(a) * 0.036, 0.01 + Math.sin(a) * 0.036, 0.208);
              } else {
                var bl = Math.floor(i / 3) % 9;
                var rb = 0.036 + t * 0.094;
                var ab = bl * 0.6981 + rb * 3.3;
                putPt(out, i, fCx + Math.cos(ab) * rb, 0.01 + Math.sin(ab) * rb, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.93) {
              // Alumine 4-bay ZFS RAID-10 NAS: 4 detailset vertikaalset hot-swap sahtlit + sangad + õhutusavad
              var bay = i % 4;
              var bx = -0.34 + bay * 0.226;
              var bSub = Math.floor(i / 4) % 8;
              if (bSub < 5) {
                putBoxEdge(out, i, bx, -0.32, 0.08, 0.090, 0.112, 0.08, Math.floor(i / 4), t);
              } else if (bSub === 5) {
                // Sahtli lukustuskäepide all
                putPt(out, i, bx + (t - 0.5) * 0.14, -0.40, 0.165);
              } else {
                // Peened õhutusribid sahtli esipaneelil
                var ry = -0.36 + (Math.floor(rng() * 4) / 3) * 0.11;
                putPt(out, i, bx + (t - 0.5) * 0.13, ry, 0.165);
              }
            } else {
              // Switchi + NASi vilkuvad punased/rohelised status-LED-id (z = 0.242)
              var lIdx = i % 12;
              if (lIdx < 8) putPt(out, i, -0.42 + lIdx * 0.094, 0.40, 0.242);
              else putPt(out, i, -0.34 + (lIdx - 8) * 0.226 + 0.055, -0.23, 0.242);
            }
          }
          return out;
        }
        if (dlId === 2) {
          // 2 · Dual-Tower CPU Cooler (2 tihedat 14-ribilist torni + 6 oranži U-soojustoru + keskel pöörlev 9-labaga valge ventilaator, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.38) {
              var tw = i % 2 ? 0.27 : -0.27;
              var fn = Math.floor(i / 2) % 13;
              var fy = -0.24 + (fn / 12) * 0.56;
              putPt(out, i, tw + (t - 0.5) * 0.26, fy, (i % 4 < 2 ? 0.11 : -0.11));
            } else if (i < MAIN_COUNT * 0.72) {
              // Keskne pöörlev 9-labaga valge ventilaator
              if (i % 5 === 0) putPt(out, i, Math.cos(a) * (i % 10 === 0 ? 0.045 : 0.22), 0.04 + Math.sin(a) * (i % 10 === 0 ? 0.045 : 0.22), 0.208);
              else { var bl = i % 9, rb = 0.045 + t * 0.17; putPt(out, i, Math.cos(bl * 0.698 + rb * 3.1) * rb, 0.04 + Math.sin(bl * 0.698 + rb * 3.1) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) {
              // 6 vaseoranži U-kujulist soojustoru + alumine coldplate
              var hp = i % 6, hx = (hp - 2.5) * 0.13;
              if (t < 0.25) putPt(out, i, (t * 4 - 0.5) * 0.34, -0.34, -0.19);
              else { var u = (t - 0.25) / 0.75; putPt(out, i, hx * (0.35 + 0.65 * Math.sin(u * 2.6)), -0.34 + u * 0.68, -0.19); }
            } else { var l = i % 4; putPt(out, i, l % 2 ? 0.38 : -0.38, l < 2 ? 0.32 : -0.22, 0.242); }
          }
          return out;
        }
        if (dlId === 3) {
          // 3 · RTX Triple-Fan GPU (faasitud šassii + 3 pöörlevat 7-labaga valget ventilaatorit + 4 oranži soojustoru + PCIe klemmirida, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.28) {
              putBoxEdge(out, i, 0, 0, 0, 0.56, 0.17, 0.10, i, t);
            } else if (i < MAIN_COUNT * 0.72) {
              var fx = (i % 3 - 1) * 0.34;
              if (Math.floor(i / 3) % 4 === 0) putPt(out, i, fx + Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.208);
              else { var bl = Math.floor(i / 3) % 7, rb = 0.03 + t * 0.092; putPt(out, i, fx + Math.cos(bl * 0.8976 + rb * 3.6) * rb, Math.sin(bl * 0.8976 + rb * 3.6) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) {
              if (i % 3 === 0) putPt(out, i, -0.44 + t * 0.62, -0.21, -0.19);
              else if (i % 3 === 1) putPt(out, i, -0.58, -0.26 + t * 0.50, -0.19);
              else putPt(out, i, -0.52 + t * 1.04, (i % 2 ? 0.15 : -0.15), -0.19);
            } else { var l = i % 6; putPt(out, i, -0.35 + l * 0.14, 0.17, 0.242); }
          }
          return out;
        }
        if (dlId === 4) {
          // 4 · ZFS 6-Bay NAS Torn (isomeetriline 3D torn + 6 hot-swap sahtlit + sangad + LED-id, mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng();
            if (i < MAIN_COUNT * 0.28) {
              putBoxEdge(out, i, 0, 0, 0, 0.36, 0.38, 0.22, i, t);
            } else if (i < MAIN_COUNT * 0.78) {
              var b = i % 6, bx = -0.25 + b * 0.10;
              putBoxEdge(out, i, bx, -0.02, 0.08, 0.036, 0.27, 0.12, Math.floor(i / 6), t);
            } else if (i < MAIN_COUNT * 0.92) {
              putPt(out, i, -0.28 + t * 0.56, -0.32, -0.19);
            } else { var bl = i % 6; putPt(out, i, -0.25 + bl * 0.10, 0.29, 0.242); }
            if (i < MAIN_COUNT * 0.78) {
              var q = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.30);
              putPt(out, i, q[0], q[1], Math.min(0.16, Math.max(-0.16, q[2])));
            }
          }
          return out;
        }
        if (dlId === 5) {
          // 5 · Ollama Neural Transformer (4 kihti: 5->8->8->4 sõlme + live valged inferentsi-impulsid + oranžid skip-ühendused, mode 19.0)
          var lX = [-0.46, -0.15, 0.16, 0.46];
          var lN = [5, 7, 7, 4];
          var lP = lX.map(function (xv, li) {
            var arr = [];
            for (var k = 0; k < lN[li]; k++) arr.push([xv, -0.32 + (k / (lN[li] - 1)) * 0.64]);
            return arr;
          });
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              var li = i % 4, ni = Math.floor(i / 4) % lN[li], pt = lP[li][ni];
              putPt(out, i, pt[0] + Math.cos(a) * 0.032, pt[1] + Math.sin(a) * 0.032, li === 3 ? 0.208 : 0.0);
            } else if (i < MAIN_COUNT * 0.88) {
              var s = i % 3;
              var pA = lP[s][Math.floor(i / 3) % lN[s]], pB = lP[s + 1][Math.floor(i / 7) % lN[s + 1]];
              putPt(out, i, pA[0] + (pB[0] - pA[0]) * t, pA[1] + (pB[1] - pA[1]) * t, (i % 6 === 0 ? -0.19 : 0.208));
            } else { var pt2 = lP[3][i % 4]; putPt(out, i, pt2[0], pt2[1], 0.242); }
          }
          return out;
        }
        if (dlId === 6) {
          // 6 · ATX Emaplaat & VRM (Ultra): PCB raam + pöörlev valge CPU cooler + 4× DDR5 RAM + 2× PCIe + 2× M.2 + oranžid VRM jahutid, mode 18.0
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.22) { putBoxEdge(out, i, 0, 0, -0.04, 0.45, 0.39, 0.02, i, t); }
            else if (i < MAIN_COUNT * 0.48) {
              if (i % 4 === 0) putPt(out, i, -0.07 + Math.cos(a) * 0.135, 0.09 + Math.sin(a) * 0.135, 0.208);
              else { var bl = i % 9, rb = 0.03 + t * 0.10; putPt(out, i, -0.07 + Math.cos(bl * 0.698 + rb * 3.4) * rb, 0.09 + Math.sin(bl * 0.698 + rb * 3.4) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.68) {
              var rm = i % 4; putPt(out, i, 0.17 + rm * 0.045, 0.09 + (t - 0.5) * 0.28, 0.04);
            } else if (i < MAIN_COUNT * 0.92) {
              var sub = i % 3;
              if (sub === 0) putPt(out, i, -0.34 + t * 0.58, -0.17 - (i % 6 === 0 ? 0.09 : 0.0), 0.04);
              else if (sub === 1) putPt(out, i, -0.34, -0.02 + t * 0.34, -0.19);
              else putPt(out, i, -0.22 + t * 0.34, 0.30, -0.19);
            } else { var l = i % 4; putPt(out, i, 0.36, -0.27 + l * 0.06, 0.242); }
          }
          return out;
        }
        if (dlId === 7) {
          // 7 · Enterprise NVMe/HDD Cutaway (pöörlev mitmerajaline valge ketas + korpus + oranž voice-coil lugemispea õlg, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.34) { putBoxEdge(out, i, 0, 0, -0.02, 0.34, 0.42, 0.08, i, t); }
            else if (i < MAIN_COUNT * 0.72) {
              var trk = [0.06, 0.12, 0.18, 0.24][i % 4];
              if (i % 6 === 0) { var sp = (Math.floor(i / 6) % 8) * 0.7854; putPt(out, i, Math.cos(sp) * (0.06 + t * 0.19), 0.08 + Math.sin(sp) * (0.06 + t * 0.19), 0.208); }
              else putPt(out, i, Math.cos(a) * trk, 0.08 + Math.sin(a) * trk, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              if (i % 3 === 0) putPt(out, i, -0.18 + Math.cos(a) * 0.065, -0.26 + Math.sin(a) * 0.065, -0.19);
              else putPt(out, i, -0.18 + t * 0.22, -0.26 + t * 0.34, -0.19);
            } else { var l = i % 4; putPt(out, i, -0.18 + l * 0.12, -0.36, 0.242); }
          }
          return out;
        }
        if (dlId === 8) {
          // 8 · Tailscale Mesh Dome (geodeetiline kuppel + 6 WireGuard tunnelit + 2 LIVE tiirlevat valget orbiiti, mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.54) {
              var ga = i * 2.39996, y = 1 - (i / (MAIN_COUNT * 0.54)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y));
              putPt(out, i, Math.cos(ga) * r * 0.30, y * 0.30, Math.sin(ga) * r * 0.30);
            } else {
              var o = i % 2, ro = o ? 0.72 : 0.62, tl = o ? -0.54 : 0.46;
              putPt(out, i, Math.cos(a) * ro, Math.sin(a) * ro * Math.cos(tl), Math.sin(a) * ro * Math.sin(tl));
            }
          }
          return out;
        }
        if (dlId === 9) {
          // 9 · Open-WebUI Terminal + 1U Server (all 1U serveriblade + kohal ekraan valge AI vastuselaine & oranži promptiga, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng();
            if (i < MAIN_COUNT * 0.36) { putBoxEdge(out, i, 0, 0.14, 0, 0.46, 0.22, 0.04, i, t); }
            else if (i < MAIN_COUNT * 0.64) {
              var x = -0.28 + t * 0.64;
              var env = Math.sin(t * 3.1416);
              putPt(out, i, x, 0.14 + Math.sin(t * 20.0) * 0.11 * env, 0.208);
            } else if (i < MAIN_COUNT * 0.92) {
              if (i % 4 === 0) putPt(out, i, -0.44 + t * 0.88, -0.28, -0.19);
              else putCorrugatedBox(out, i, 0, -0.28, 0, 0.48, 0.075, 0.14, i, t);
            } else { var l = i % 8; putPt(out, i, -0.36 + l * 0.10, -0.26, 0.242); }
          }
          return out;
        }
        if (dlId === 10) {
          // 10 · Seif & AI-Ränivahvel Pro (4 3D nurka + üliterav 8×8 ränivahvel + 3 topelt-oranži skaalakaart, mode 24.0)
          var s10 = 0.84;
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.28) {
              var c = i % 4, sx = c % 2 ? 1 : -1, sy = c < 2 ? 1 : -1;
              if (Math.floor(i / 4) % 2) putPrismBar3D(out, i, sx * 0.62 * s10, sy * 0.44 * s10, sx * 0.38 * s10, sy * 0.44 * s10, 0.016, 0.06, i, t);
              else putPrismBar3D(out, i, sx * 0.62 * s10, sy * 0.44 * s10, sx * 0.62 * s10, sy * 0.20 * s10, 0.016, 0.06, i, t);
            } else if (i < MAIN_COUNT * 0.66) {
              var rW = 0.28 * s10;
              if (i % 7 === 0) putPt(out, i, Math.cos(a) * rW, Math.sin(a) * rW, 0.210);
              else {
                var ln = ((Math.floor(i / 2) % 9) - 4) * 0.056 * s10;
                var ms = Math.sqrt(Math.max(0.001, rW * rW - ln * ln));
                var u = (t * 2 - 1) * ms;
                if (i % 2 === 0) putPt(out, i, u, ln, 0.210);
                else putPt(out, i, ln, u, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (t - 0.5) * sg[1];
              if (i % 4 === 0) { var tk = sg[0] + ((Math.floor(rng() * 9) / 8) - 0.5) * sg[1]; putPt(out, i, Math.cos(tk) * (0.37 + t * 0.07) * s10, Math.sin(tk) * (0.37 + t * 0.07) * s10, -0.200); }
              else putPt(out, i, Math.cos(ao) * (i % 2 ? 0.37 : 0.44) * s10, Math.sin(ao) * (i % 2 ? 0.37 : 0.44) * s10, -0.200);
            } else { var c = i % 4; putPt(out, i, (c % 2 ? 0.56 : -0.56) * s10, (c < 2 ? 0.39 : -0.39) * s10, 0.242); }
          }
          return out;
        }
        if (dlId === 11) {
          // 11 · AIO 360mm Liquid Cooler (3-ventilaatori ribiradiaator ülal + 2 vaskoranži voolikut + pöörlev infinity-pump all, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.34) { putCorrugatedBox(out, i, 0, 0.30, 0, 0.50, 0.065, 0.10, i, t); }
            else if (i < MAIN_COUNT * 0.68) {
              if (i % 4 === 0) putPt(out, i, Math.cos(a) * 0.16, -0.16 + Math.sin(a) * 0.16, 0.208);
              else { var bl = i % 8, rb = 0.04 + t * 0.115; putPt(out, i, Math.cos(bl * 0.7854 + rb * 3.1) * rb, -0.16 + Math.sin(bl * 0.7854 + rb * 3.1) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) {
              var s = i % 2 ? 1 : -1;
              putPt(out, i, s * (0.28 + Math.sin(t * 3.1416) * 0.11), -0.14 + t * 0.40, -0.19);
            } else { var l = i % 6; putPt(out, i, -0.35 + l * 0.14, 0.30, 0.242); }
          }
          return out;
        }
        if (dlId === 12) {
          // 12 · Dual-PSU Redundant Power (2 sümmeetrilist toiteplokki + pöörlevad valged ventilaatorid + oranž busbar-sild, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.34) { var sx = i % 2 ? 0.28 : -0.28; putBoxEdge(out, i, sx, 0, 0, 0.21, 0.24, 0.14, Math.floor(i / 2), t); }
            else if (i < MAIN_COUNT * 0.72) {
              var fx = i % 2 ? 0.28 : -0.28;
              if (Math.floor(i / 2) % 4 === 0) putPt(out, i, fx + Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.208);
              else { var bl = Math.floor(i / 2) % 8, rb = 0.035 + t * 0.11; putPt(out, i, fx + Math.cos(bl * 0.7854 + rb * 3.3) * rb, Math.sin(bl * 0.7854 + rb * 3.3) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) { putPt(out, i, -0.46 + t * 0.92, i % 2 ? 0.28 : -0.28, -0.19); }
            else { var sx = i % 2 ? 0.42 : -0.42; putPt(out, i, sx, 0.20, 0.242); }
          }
          return out;
        }
        if (dlId === 13) {
          // 13 · 2×2 Quad-Fan Jahutussein (4 pöörlevat 9-labaga valget ventilaatorit + oranž ristkollektor, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.26) { putBoxEdge(out, i, 0, 0, 0, 0.42, 0.42, 0.10, i, t); }
            else if (i < MAIN_COUNT * 0.74) {
              var fc = i % 4, fx = fc % 2 ? 0.20 : -0.20, fy = fc < 2 ? 0.20 : -0.20;
              if (Math.floor(i / 4) % 4 === 0) putPt(out, i, fx + Math.cos(a) * 0.145, fy + Math.sin(a) * 0.145, 0.208);
              else { var bl = Math.floor(i / 4) % 9, rb = 0.03 + t * 0.11; putPt(out, i, fx + Math.cos(bl * 0.698 + rb * 3.3) * rb, fy + Math.sin(bl * 0.698 + rb * 3.3) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) {
              var ax = i % 2 === 0; putPt(out, i, ax ? (t * 2 - 1) * 0.42 : 0, ax ? 0 : (t * 2 - 1) * 0.42, -0.19);
            } else { var c = i % 4; putPt(out, i, c % 2 ? 0.38 : -0.38, c < 2 ? 0.38 : -0.38, 0.242); }
          }
          return out;
        }
        if (dlId === 14) {
          // 14 · 3× Mini-PC Proxmox Klaster (virnastatud 1L SFF serverid + paremal kaarduvad Corosync sünkroonsillad, mode 19.0)
          var ys = [0.24, 0.0, -0.24];
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng();
            if (i < MAIN_COUNT * 0.62) {
              var k = i % 3;
              putCorrugatedBox(out, i, -0.06, ys[k], 0, 0.38, 0.068, 0.15, Math.floor(i / 3), t);
              var q = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.32);
              putPt(out, i, q[0], q[1], Math.min(0.16, Math.max(-0.16, q[2])));
            } else if (i < MAIN_COUNT * 0.92) {
              var lk = i % 3, yA = ys[lk], yB = ys[(lk + 1) % 3];
              putPt(out, i, bez3(0.30, 0.52, 0.30, t), yA + (yB - yA) * t, lk === 2 ? -0.19 : 0.208);
            } else { var k = i % 3; putPt(out, i, -0.30, ys[k] + 0.02, 0.242); }
          }
          return out;
        }
        // 15 · AI Compute Blade Vault (5 vertikaalset blade-kaarti + keskel mitmeteljeliselt pöörlev valge tensor-kristall, mode 22.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var t = rng();
          if (i < MAIN_COUNT * 0.30) {
            var ov = [[0,0.22,0],[0,-0.22,0],[0.20,0,0],[-0.20,0,0],[0,0,0.20],[0,0,-0.20]];
            var oe = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i % 12];
            putPt(out, i, ov[oe[0]][0] + (ov[oe[1]][0] - ov[oe[0]][0]) * t, ov[oe[0]][1] + (ov[oe[1]][1] - ov[oe[0]][1]) * t, ov[oe[0]][2] + (ov[oe[1]][2] - ov[oe[0]][2]) * t);
          } else {
            var sl = i % 4, xs = [-0.42, -0.28, 0.28, 0.42][sl];
            putCorrugatedBox(out, i, xs, 0, 0, 0.045, 0.36, 0.16, Math.floor(i / 4), t);
          }
        }
        return out;
      }

      if (shape.indexOf("qlux15-") === 0) {
        var qxId = parseInt(shape.slice(7), 10) || 1;
        if (qxId === 1) {
          // 1 · Seif & Topelt-Aeg (terav 3D prisma-nurgaraam + 2 segmenteeritud valget rõngast + 3 oranži vernier-kaart, mode 24.0)
          var s1 = 0.84;
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.28) {
              var c = i % 4, sx = c % 2 ? 1 : -1, sy = c < 2 ? 1 : -1;
              if (Math.floor(i / 4) % 2) putPrismBar3D(out, i, sx * 0.62 * s1, sy * 0.44 * s1, sx * 0.38 * s1, sy * 0.44 * s1, 0.015, 0.06, i, t);
              else putPrismBar3D(out, i, sx * 0.62 * s1, sy * 0.44 * s1, sx * 0.62 * s1, sy * 0.20 * s1, 0.015, 0.06, i, t);
            } else if (i < MAIN_COUNT * 0.64) {
              var rA = (i % 2 === 0 ? 0.28 : 0.17) * s1;
              var gap = Math.sin(a * (i % 2 === 0 ? 4.0 : 3.0)) > -0.25;
              if (gap) putPt(out, i, Math.cos(a) * rA, Math.sin(a) * rA, 0.210);
              else putPt(out, i, Math.cos(a) * 0.07 * s1, Math.sin(a) * 0.07 * s1, 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (t - 0.5) * sg[1];
              if (i % 5 === 0) { var tk = sg[0] + ((Math.floor(rng() * 9) / 8) - 0.5) * sg[1]; putPt(out, i, Math.cos(tk) * (0.37 + t * 0.06) * s1, Math.sin(tk) * (0.37 + t * 0.06) * s1, -0.200); }
              else putPt(out, i, Math.cos(ao) * (i % 2 ? 0.37 : 0.43) * s1, Math.sin(ao) * (i % 2 ? 0.37 : 0.43) * s1, -0.200);
            } else { var c = i % 4; putPt(out, i, (c % 2 ? 0.56 : -0.56) * s1, (c < 2 ? 0.39 : -0.39) * s1, 0.242); }
          }
          return out;
        }
        if (qxId === 2) {
          // 2 · Proxmox Blade-Torn (sihvakas 4-pesaga isomeetriline serveritorn + oranž toitesiin + valge andmevoog, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng();
            if (i < MAIN_COUNT * 0.30) { putBoxEdge(out, i, 0, 0, 0, 0.28, 0.42, 0.18, i, t); }
            else if (i < MAIN_COUNT * 0.68) {
              var bl = i % 4, by = -0.27 + bl * 0.18;
              putBoxEdge(out, i, 0, by, 0.01, 0.24, 0.068, 0.15, Math.floor(i / 4), t);
            } else if (i < MAIN_COUNT * 0.84) {
              putPt(out, i, -0.23, -0.36 + t * 0.72, -0.19);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, 0.23, -0.36 + t * 0.72, 0.208);
            } else { var l = i % 4; putPt(out, i, 0.17, -0.27 + l * 0.18, 0.242); }
            var qr = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.36);
            if (i < MAIN_COUNT * 0.68) putPt(out, i, qr[0], qr[1], Math.min(0.16, Math.max(-0.16, qr[2])));
          }
          return out;
        }
        if (qxId === 3) {
          // 3 · Neural Core Ring (puhas 3D toroid-raam + 12 pöörlevat valget kodarat + keskrõngas, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.40) {
              var r = (i % 2 === 0 ? 0.42 : 0.34);
              putPt(out, i, Math.cos(a) * r, Math.sin(a) * r, (i % 2 === 0 ? 0.04 : -0.04));
            } else if (i < MAIN_COUNT * 0.74) {
              if (i % 3 === 0) putPt(out, i, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.224);
              else { var sp = (i % 12) * 0.5236; putPt(out, i, Math.cos(sp) * (0.12 + t * 0.19), Math.sin(sp) * (0.12 + t * 0.19), 0.224); }
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, Math.cos(a) * 0.48, Math.sin(a) * 0.48, -0.19);
            } else { var l = i % 12; putPt(out, i, Math.cos(l * 0.5236) * 0.42, Math.sin(l * 0.5236) * 0.42, 0.242); }
          }
          return out;
        }
        if (qxId === 4) {
          // 4 · Kvant-Lääts (3-rõngaline täppis-astrolaab + valge pöörlev iiris + 3 oranži kaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.30) {
              var rr = 0.42;
              if (i % 3 === 0) putPt(out, i, Math.cos(a) * rr, Math.sin(a) * rr, 0.0);
              else if (i % 3 === 1) putPt(out, i, Math.cos(a) * rr, Math.sin(a) * rr * 0.42, Math.sin(a) * 0.14);
              else putPt(out, i, Math.cos(a) * rr * 0.42, Math.sin(a) * rr, Math.cos(a) * 0.14);
            } else if (i < MAIN_COUNT * 0.64) {
              var ir = (i % 2 === 0 ? 0.22 : 0.10);
              putPt(out, i, Math.cos(a) * ir, Math.sin(a) * ir, 0.210);
              if (i % 6 === 0) { var ba = (i % 3) * 2.0944; putPt(out, i, Math.cos(ba) * (0.10 + t * 0.12), Math.sin(ba) * (0.10 + t * 0.12), 0.210); }
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (t - 0.5) * sg[1];
              putPt(out, i, Math.cos(ao) * (i % 2 ? 0.47 : 0.52), Math.sin(ao) * (i % 2 ? 0.47 : 0.52), -0.200);
            } else { var l = i % 4; putPt(out, i, Math.cos(l * 1.5708) * 0.42, Math.sin(l * 1.5708) * 0.42, 0.242); }
          }
          return out;
        }
        if (qxId === 5) {
          // 5 · Isomeetriline Topelt-Kuup & Pöörlev Valge Tuum (mode 22.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng();
            if (i < MAIN_COUNT * 0.30) { putBoxEdge(out, i, 0, 0, 0, 0.14, 0.14, 0.14, i, t); }
            else {
              putBoxEdge(out, i, 0, 0, 0, 0.36, 0.36, 0.32, i, t);
              var q = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 0.62);
              putPt(out, i, q[0], q[1], q[2]);
            }
          }
          return out;
        }
        if (qxId === 6) {
          // 6 · 12-Labane Turbiin (puhas ring-šassii + 12 kaarduvat valget laba + 3 oranži kaart, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.34) { putPt(out, i, Math.cos(a) * 0.42, Math.sin(a) * 0.42, (i % 2 ? 0.06 : -0.06)); }
            else if (i < MAIN_COUNT * 0.74) {
              if (i % 6 === 0) putPt(out, i, Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.208);
              else { var bl = i % 12, rb = 0.075 + t * 0.28; putPt(out, i, Math.cos(bl * 0.5236 + rb * 2.8) * rb, Math.sin(bl * 0.5236 + rb * 2.8) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (t - 0.5) * sg[1];
              putPt(out, i, Math.cos(ao) * 0.48, Math.sin(ao) * 0.48, -0.19);
            } else { var l = i % 6; putPt(out, i, Math.cos(l * 1.0472) * 0.42, Math.sin(l * 1.0472) * 0.42, 0.242); }
          }
          return out;
        }
        if (qxId === 7) {
          // 7 · Tensor-Laine Võrgustik (puhas 3D lainepind valge harjajoone ja oranžide ääresiinidega, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng();
            var ln = (i % 9) - 4;
            var x = (t - 0.5) * 0.96;
            var z = ln * 0.045;
            var y = Math.sin(x * 7.5 + ln * 0.35) * 0.14;
            if (ln === 0) putPt(out, i, x, y, 0.208);
            else if (Math.abs(ln) === 4) putPt(out, i, x, y, -0.19);
            else putPt(out, i, x, y, z * 0.6);
          }
          return out;
        }
        if (qxId === 8) {
          // 8 · 4-Kihiline Kuusnurk-Torn (Server → Docker → Proxmox → AI, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng();
            var lv = i % 4;
            var y = -0.30 + lv * 0.20;
            var r = 0.38 - lv * 0.035;
            var hx = Math.floor(i / 4) % 6, a1 = hx * 1.0472, a2 = (hx + 1) * 1.0472;
            var z = (lv === 3 ? 0.208 : (lv === 0 ? -0.19 : (Math.sin(a1) + (Math.sin(a2) - Math.sin(a1)) * t) * r * 0.25));
            putPt(out, i, (Math.cos(a1) + (Math.cos(a2) - Math.cos(a1)) * t) * r, y, z);
          }
          return out;
        }
        if (qxId === 9) {
          // 9 · Krono-Radar (kellassepa 60-kriipsu raam + pöörlev valge radariosuti + 3 oranži kaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              var tk = (i % 60) * 0.10472;
              var isMaj = (i % 5 === 0);
              putPt(out, i, Math.cos(tk) * (isMaj ? 0.36 : 0.39) + Math.cos(tk) * t * (isMaj ? 0.07 : 0.04), Math.sin(tk) * (isMaj ? 0.36 : 0.39) + Math.sin(tk) * t * (isMaj ? 0.07 : 0.04), 0.0);
            } else if (i < MAIN_COUNT * 0.64) {
              if (i % 4 === 0) putPt(out, i, Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.210);
              else putPt(out, i, Math.cos(0.4) * t * 0.30, Math.sin(0.4) * t * 0.30, 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (t - 0.5) * sg[1];
              putPt(out, i, Math.cos(ao) * (i % 2 ? 0.46 : 0.51), Math.sin(ao) * (i % 2 ? 0.46 : 0.51), -0.200);
            } else { var l = i % 4; putPt(out, i, Math.cos(l * 1.5708) * 0.43, Math.sin(l * 1.5708) * 0.43, 0.242); }
          }
          return out;
        }
        if (qxId === 10) {
          // 10 · GPU Shroud Slim (minimalistlik 2-ventilaatoriga compute-kaart, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.30) { putBoxEdge(out, i, 0, 0, 0, 0.54, 0.19, 0.10, i, t); }
            else if (i < MAIN_COUNT * 0.72) {
              var fx = i % 2 ? 0.23 : -0.23;
              if (Math.floor(i / 2) % 4 === 0) putPt(out, i, fx + Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0.208);
              else { var bl = Math.floor(i / 2) % 9, rb = 0.035 + t * 0.105; putPt(out, i, fx + Math.cos(bl * 0.698 + rb * 3.4) * rb, Math.sin(bl * 0.698 + rb * 3.4) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) { putPt(out, i, -0.48 + t * 0.96, i % 2 ? 0.19 : -0.19, -0.19); }
            else { var l = i % 4; putPt(out, i, -0.36 + l * 0.24, 0.19, 0.242); }
          }
          return out;
        }
        if (qxId === 11) {
          // 11 · Küber-Orbiit Trio (puhas keratuum + 2 vastassuunas tiirlevat valget halorõngast, mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.54) {
              var ga = i * 2.39996, y = 1 - (i / (MAIN_COUNT * 0.54)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y));
              putPt(out, i, Math.cos(ga) * r * 0.27, y * 0.27, Math.sin(ga) * r * 0.27);
            } else {
              var o = i % 2, ro = o ? 0.70 : 0.60, tl = o ? -0.52 : 0.48;
              putPt(out, i, Math.cos(a) * ro, Math.sin(a) * ro * Math.cos(tl), Math.sin(a) * ro * Math.sin(tl));
            }
          }
          return out;
        }
        if (qxId === 12) {
          // 12 · Oktaeeder-Prism (arhitektuurne teemant + pöörlev valge sisetuum, mode 22.0)
          var ov = [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
          var oe = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), e = oe[i % 12];
            var sc = i < MAIN_COUNT * 0.30 ? 0.20 : 0.44;
            putPt(out, i, (ov[e[0]][0] + (ov[e[1]][0] - ov[e[0]][0]) * t) * sc, (ov[e[0]][1] + (ov[e[1]][1] - ov[e[0]][1]) * t) * sc, (ov[e[0]][2] + (ov[e[1]][2] - ov[e[0]][2]) * t) * sc);
          }
          return out;
        }
        if (qxId === 13) {
          // 13 · Räki Esipaneel 3U (Switch + Compute + UPS, puhas sümmeetriline esivaade, mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng();
            if (i < MAIN_COUNT * 0.34) { putBoxEdge(out, i, 0, 0, 0, 0.50, 0.32, 0.14, i, t); }
            else if (i < MAIN_COUNT * 0.72) {
              var u = i % 3, yu = (u - 1) * 0.19;
              putBoxEdge(out, i, 0, yu, 0.04, 0.46, 0.068, 0.09, Math.floor(i / 3), t);
            } else if (i < MAIN_COUNT * 0.92) {
              putPt(out, i, -0.44 + t * 0.88, -0.19, -0.19);
            } else { var l = i % 8; putPt(out, i, -0.35 + l * 0.10, 0.19, 0.242); }
          }
          return out;
        }
        if (qxId === 14) {
          // 14 · Kiibi Kõrgreljeef (32 oranži painutatud viiku + pöörlev valge die-sihik, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t = rng(), a = t * 6.2832;
            if (i < MAIN_COUNT * 0.34) { putBoxEdge(out, i, 0, 0, 0, 0.28, 0.28, 0.04, i, t); }
            else if (i < MAIN_COUNT * 0.64) {
              putPt(out, i, Math.cos(a) * (i % 2 ? 0.18 : 0.10), Math.sin(a) * (i % 2 ? 0.18 : 0.10), 0.224);
              if (i % 6 === 0) { var sp = (i % 4) * 1.5708; putPt(out, i, Math.cos(sp) * t * 0.18, Math.sin(sp) * t * 0.18, 0.224); }
            } else if (i < MAIN_COUNT * 0.94) {
              var sd = i % 4, sl = (Math.floor(i / 4) % 8 - 3.5) * 0.068;
              var ln = 0.29 + t * 0.16;
              putPt(out, i, sd < 2 ? sl : (sd === 2 ? -ln : ln), sd >= 2 ? sl : (sd === 0 ? ln : -ln), -0.19);
            } else { var c = i % 4; putPt(out, i, c % 2 ? 0.24 : -0.24, c < 2 ? 0.24 : -0.24, 0.242); }
          }
          return out;
        }
        // 15 · Vortex-Tunnel (6 perspektiivirõngast + pöörlev valge fookus-sihik + 3 oranži kaart, mode 24.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var t = rng(), a = t * 6.2832;
          if (i < MAIN_COUNT * 0.38) {
            var k = i % 6, r = 0.16 + k * 0.056;
            putPt(out, i, Math.cos(a) * r, Math.sin(a) * r, -0.12 + k * 0.045);
          } else if (i < MAIN_COUNT * 0.66) {
            var sp = (i % 4) * 1.5708;
            putPt(out, i, Math.cos(sp) * t * 0.24, Math.sin(sp) * t * 0.24, 0.210);
            if (i % 5 === 0) putPt(out, i, Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.210);
          } else if (i < MAIN_COUNT * 0.94) {
            var sg = pickEvenArc3(i), ao = sg[0] + (t - 0.5) * sg[1];
            putPt(out, i, Math.cos(ao) * (i % 2 ? 0.46 : 0.52), Math.sin(ao) * (i % 2 ? 0.46 : 0.52), -0.200);
          } else { var l = i % 6; putPt(out, i, Math.cos(l * 1.0472) * 0.44, Math.sin(l * 1.0472) * 0.44, 0.242); }
        }
        return out;
      }

      if (shape.indexOf("flab15-") === 0) {
        var flId = parseInt(shape.slice(7), 10) || 1;
        if (flId === 1) {
          // 1 · Küber-Öökull / AI-Bot Mask (teravad kulmud, pöörlevad valged iiris-silmad & oranž lõuavõre, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.36) {
              // Sümmeetriline öökulli / mecha maski väliskontuur
              var sg = i % 6;
              var pts = [[0,0.34],[0.34,0.22],[0.30,-0.20],[0,-0.38],[-0.30,-0.20],[-0.34,0.22]];
              var pa = pts[sg], pb = pts[(sg + 1) % 6];
              putPrismBar3D(out, i, pa[0], pa[1], pb[0], pb[1], 0.015, 0.08, Math.floor(i / 6), tf);
            } else if (i < MAIN_COUNT * 0.72) {
              // 2 säravvalget pöörlevat optilist silma-iirist (z = 0.224 calm spin)
              var ex = (i % 2 === 0 ? -0.15 : 0.15);
              if (Math.floor(i / 2) % 3 === 0) putPt(out, i, ex + Math.cos(af) * 0.085, 0.08 + Math.sin(af) * 0.085, 0.224);
              else { var sp = (Math.floor(i / 2) % 6) * 1.0472; putPt(out, i, ex + Math.cos(sp) * tf * 0.08, 0.08 + Math.sin(sp) * tf * 0.08, 0.224); }
            } else if (i < MAIN_COUNT * 0.94) {
              // Oranž nokk + 3 lõua jahutusribide rida
              if (i % 4 === 0) putPt(out, i, (tf - 0.5) * 0.10, -0.02 - Math.abs(tf - 0.5) * 0.18, -0.19);
              else { var vy = -0.16 - (i % 3) * 0.055; putPt(out, i, (tf - 0.5) * 0.22, vy, -0.19); }
            } else { var l = i % 2; putPt(out, i, l ? 0.30 : -0.30, 0.24, 0.242); }
          }
          return out;
        }
        if (flId === 2) {
          // 2 · Süvakosmose Parabool-Uplink (kaldus taldrik + tripod + oranž saatja + valged signaalikaared, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.44) {
              var rD = Math.sqrt(tf) * 0.42;
              var px = Math.cos(af) * rD, py = rD * rD * 1.45 - 0.24, pz = Math.sin(af) * rD * 0.55;
              var q = rotY3(px, py, pz, -0.22);
              putPt(out, i, q[0] * 0.92 + q[1] * 0.32, -q[0] * 0.32 + q[1] * 0.92, q[2]);
            } else if (i < MAIN_COUNT * 0.62) {
              // Tripod varred + oranž feedhorn tipus
              var leg = i % 3, la = leg * 2.0944;
              var pBase = [Math.cos(la) * 0.28, -0.12, Math.sin(la) * 0.16];
              var pTip = [0.10, 0.26, 0.0];
              if (tf > 0.88) putPt(out, i, pTip[0] + Math.cos(af) * 0.04, pTip[1] + Math.sin(af) * 0.04, -0.19);
              else putPt(out, i, pBase[0] + (pTip[0] - pBase[0]) * tf, pBase[1] + (pTip[1] - pBase[1]) * tf, -0.19);
            } else if (i < MAIN_COUNT * 0.92) {
              var rv = (i % 3), rr = 0.12 + rv * 0.11;
              var aa = -0.8 + tf * 1.6;
              putPt(out, i, 0.14 + Math.sin(aa) * rr, 0.30 + Math.cos(aa) * rr, rv === 1 ? -0.19 : 0.208);
            } else { putPt(out, i, 0.10, 0.28, 0.242); }
          }
          return out;
        }
        if (flId === 3) {
          // 3 · Möbiuse Lõpmatuse-Lint (päris 3D väändunud lint valge selgroo ja oranži servaga, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng();
            var u = tf * 6.2832;
            var w = ((i % 7) / 6.0 - 0.5) * 0.24;
            var half = u * 0.5;
            var rM = 0.38 + w * Math.cos(half);
            var xM = Math.cos(u) * rM;
            var yM = Math.sin(u) * rM * 0.72;
            var zM = w * Math.sin(half);
            if (Math.abs(w) < 0.025) putPt(out, i, xM, yM, 0.208);
            else if (Math.abs(w) > 0.10) putPt(out, i, xM, yM, -0.19);
            else putPt(out, i, xM, yM, zM);
          }
          return out;
        }
        if (flId === 4) {
          // 4 · Küber-Bonsai Andmepuu (asümmeetriline tüvi + lamedad lehtpilved + oranž pott + LED marjad, mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.22) {
              // Oranž madal keraamika-alus
              putBoxEdge(out, i, 0.0, -0.34, 0.0, 0.36, 0.06, 0.16, i, tf);
              out[i * 3 + 2] = -0.19;
            } else if (i < MAIN_COUNT * 0.46) {
              // Kõver kunstipärane tüvi & 3 haru
              var px = bez3(-0.04, -0.22, 0.08, tf);
              var py = -0.28 + tf * 0.46;
              putPt(out, i, px + (rng() - 0.5) * 0.035, py, (rng() - 0.5) * 0.04);
            } else if (i < MAIN_COUNT * 0.90) {
              // 3 horisontaalset pilve-lehestikku
              var pads = [[-0.28, 0.12, 0.20], [0.24, 0.20, 0.18], [-0.04, 0.34, 0.22]];
              var pd = pads[i % 3];
              var rad = Math.sqrt(rng()) * pd[2];
              putPt(out, i, pd[0] + Math.cos(af) * rad, pd[1] + (rng() - 0.5) * 0.06, Math.sin(af) * rad * 0.55);
            } else {
              var ber = [[-0.28,0.14],[0.24,0.22],[-0.04,0.36],[-0.16,0.10],[0.14,0.18]][i % 5];
              putPt(out, i, ber[0], ber[1], 0.242);
            }
          }
          return out;
        }
        if (flId === 5) {
          // 5 · Arendaja Sülearvuti (110° avatud kaas, valged koodiread ekraanil, oranž trackpad & klaviatuur, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng();
            if (i < MAIN_COUNT * 0.36) {
              // Ekraani raam ülal (kergelt tahapoole kaldu)
              putBoxEdge(out, i, 0, 0.16, -0.10, 0.44, 0.27, 0.015, i, tf);
            } else if (i < MAIN_COUNT * 0.62) {
              // Säravvalged koodiread ekraanil
              var row = i % 7, len = [0.68, 0.45, 0.78, 0.34, 0.62, 0.52, 0.40][row];
              putPt(out, i, -0.34 + tf * len, 0.34 - row * 0.06, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              // Alumine klaviatuuri tasand
              if (i % 5 === 0) putBoxEdge(out, i, 0, -0.26, 0.16, 0.12, 0.008, 0.06, i, tf), (out[i*3+2]=-0.19);
              else {
                var kr = Math.floor(rng() * 4), kc = (tf - 0.5) * 0.76;
                putPt(out, i, kc, -0.14 - kr * 0.035, 0.02 + kr * 0.045);
              }
            } else { var l = i % 5; putPt(out, i, -0.30 + l * 0.15, -0.10, 0.242); }
          }
          return out;
        }
        if (flId === 6) {
          // 6 · Dodekaeeder-Andur & 12 Antenni + Pöörlev Valge Tuum (mode 22.0)
          var phi = 1.618;
          var dirs = [[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.30) {
              // Pöörlev valge sisetuum (length < 0.24!)
              var ov=[[0,0.20,0],[0,-0.20,0],[0.20,0,0],[-0.20,0,0],[0,0,0.20],[0,0,-0.20]],oe=[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i%12];
              putPt(out,i,ov[oe[0]][0]+(ov[oe[1]][0]-ov[oe[0]][0])*tf,ov[oe[0]][1]+(ov[oe[1]][1]-ov[oe[0]][1])*tf,ov[oe[0]][2]+(ov[oe[1]][2]-ov[oe[0]][2])*tf);
            } else {
              var dr = dirs[i % 12];
              var len = Math.sqrt(dr[0]*dr[0]+dr[1]*dr[1]+dr[2]*dr[2]);
              var ux=dr[0]/len, uy=dr[1]/len, uz=dr[2]/len;
              var rr = 0.34 + tf * 0.20;
              if (tf > 0.90) putPt(out, i, ux*0.54 + Math.cos(af)*0.032, uy*0.54 + Math.sin(af)*0.032, uz*0.54);
              else putPt(out, i, ux*rr, uy*rr, uz*rr);
            }
          }
          return out;
        }
        if (flId === 7) {
          // 7 · Retro-Futuristlik Vaakumlamp / Nixie Torud (3 klaaskolbi + hõõguvad oranžid niidid + teras-šassii, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.30) { putBoxEdge(out, i, 0, -0.26, 0, 0.56, 0.08, 0.16, i, tf); }
            else if (i < MAIN_COUNT * 0.72) {
              var tx = (i % 3 - 1) * 0.32;
              var y = -0.18 + tf * 0.44;
              var rT = (tf > 0.85 ? 0.10 * Math.sqrt(1 - (tf - 0.85) / 0.15) : 0.10);
              putPt(out, i, tx + Math.cos(af) * rT, y, Math.sin(af) * rT * 0.7);
            } else if (i < MAIN_COUNT * 0.94) {
              // Hõõguvad oranžid filamendid torude sees
              var tx = (i % 3 - 1) * 0.32;
              putPt(out, i, tx + Math.sin(tf * 18.0) * 0.032, -0.12 + tf * 0.32, -0.19);
            } else { var tx = (i % 3 - 1) * 0.32; putPt(out, i, tx, -0.26, 0.242); }
          }
          return out;
        }
        if (flId === 8) {
          // 8 · Küber-Rool / Tähelaeva Tüür (8 kodarat, sisemine radar & 3 vastupäeva oranži kaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.30) {
              var sp = (i % 8) * 0.7854;
              putPt(out, i, Math.cos(sp) * (0.34 + tf * 0.16), Math.sin(sp) * (0.34 + tf * 0.16), 0.0);
              if (i % 4 === 0) putPt(out, i, Math.cos(af) * 0.35, Math.sin(af) * 0.35, 0.0);
            } else if (i < MAIN_COUNT * 0.66) {
              var sp = (i % 8) * 0.7854;
              if (i % 3 === 0) putPt(out, i, Math.cos(af) * 0.12, Math.sin(af) * 0.12, 0.210);
              else putPt(out, i, Math.cos(sp) * (0.12 + tf * 0.22), Math.sin(sp) * (0.12 + tf * 0.22), 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (tf - 0.5) * sg[1];
              putPt(out, i, Math.cos(ao) * (i % 2 ? 0.44 : 0.50), Math.sin(ao) * (i % 2 ? 0.44 : 0.50), -0.200);
            } else { var l = i % 8; putPt(out, i, Math.cos(l * 0.7854) * 0.50, Math.sin(l * 0.7854) * 0.50, 0.242); }
          }
          return out;
        }
        if (flId === 9) {
          // 9 · Küber-Majakas / Beacon (kooniline torn + 2 pöörlevat säravvalget valgusvihku tipust, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.42) {
              var h = tf;
              var rr = 0.20 * (1.0 - h * 0.52);
              putPt(out, i, Math.cos(af) * rr, -0.38 + h * 0.62, Math.sin(af) * rr * 0.55);
            } else if (i < MAIN_COUNT * 0.72) {
              // 2 pöörlevat valgusvihku tipus (z = 0.224 calm spin)
              var sd = i % 2 ? 1 : -1;
              var len = tf * 0.42;
              var sp = (rng() - 0.5) * len * 0.28;
              putPt(out, i, sd * len, 0.24 + sp, 0.224);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, Math.cos(af) * 0.34, -0.38, -0.19);
            } else { putPt(out, i, 0, 0.26, 0.242); }
          }
          return out;
        }
        if (flId === 10) {
          // 10 · 3D Liivakell-Kapsel (voolava valge andmeliivaga & oranžide otsaplaatidega, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.48) {
              var y = (tf - 0.5) * 0.80;
              var rr = 0.045 + Math.pow(Math.abs(y) / 0.40, 1.45) * 0.28;
              putPt(out, i, Math.cos(af) * rr, y, Math.sin(af) * rr * 0.55);
            } else if (i < MAIN_COUNT * 0.72) {
              // Langev valge andmevoog keskel
              putPt(out, i, (rng() - 0.5) * 0.025, (tf - 0.5) * 0.68, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, Math.cos(af) * 0.35, i % 2 ? 0.42 : -0.42, -0.19);
            } else { var l = i % 4; putPt(out, i, Math.cos(l * 1.5708) * 0.35, 0.42, 0.242); }
          }
          return out;
        }
        if (flId === 11) {
          // 11 · Stuudiokõrvaklapid & Valge EQ Helilaine (mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              // Kõrvaklappide kaar üleval
              var a = Math.PI * tf;
              putPt(out, i, Math.cos(a) * 0.36, 0.04 + Math.sin(a) * 0.36, (i % 2 ? 0.04 : -0.04));
            } else if (i < MAIN_COUNT * 0.68) {
              // 2 ovaalset klapikuplit
              var sx = i % 2 ? 0.36 : -0.36;
              putPt(out, i, sx + Math.cos(af) * 0.08, -0.10 + Math.sin(af) * 0.16, Math.sin(af) * 0.06);
            } else if (i < MAIN_COUNT * 0.94) {
              // Keskmine valge helilaine & oranžid äärejooned
              var x = -0.24 + tf * 0.48;
              putPt(out, i, x, -0.10 + Math.sin(tf * 16.0) * 0.09, i % 3 === 0 ? -0.19 : 0.208);
            } else { var sx = i % 2 ? 0.36 : -0.36; putPt(out, i, sx, -0.10, 0.242); }
          }
          return out;
        }
        if (flId === 12) {
          // 12 · Isomeetriline Kodulabori Nurgake (põrandaruut + laud + mini-rack + oranž lamp, mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng();
            if (i < MAIN_COUNT * 0.34) {
              // Põrand + 2 seina nurgas
              var s = i % 3;
              if (s === 0) putPt(out, i, (tf - 0.5) * 0.72, -0.30, (rng() - 0.5) * 0.32);
              else if (s === 1) putPt(out, i, -0.36, -0.30 + tf * 0.60, (rng() - 0.5) * 0.32);
              else putPt(out, i, (rng() - 0.5) * 0.72, -0.30 + tf * 0.60, -0.16);
            } else if (i < MAIN_COUNT * 0.66) {
              // Seinakapp paremal + ekraan laual vasakul
              if (i % 2 === 0) putBoxEdge(out, i, 0.20, 0.04, -0.06, 0.12, 0.22, 0.08, i, tf);
              else putBoxEdge(out, i, -0.14, -0.04, -0.06, 0.16, 0.10, 0.02, i, tf);
            } else if (i < MAIN_COUNT * 0.92) {
              putPt(out, i, -0.20 + tf * 0.36, 0.24, -0.19);
            } else { putPt(out, i, 0.20, 0.14, 0.242); }
          }
          return out;
        }
        if (flId === 13) {
          // 13 · Keerdtrepp Ümber Kiudoptilise Tuumasamba (mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng();
            if (i < MAIN_COUNT * 0.24) {
              // Keskne valge valguskaabli sammas
              putPt(out, i, (rng() - 0.5) * 0.03, -0.44 + tf * 0.88, 0.208);
            } else if (i < MAIN_COUNT * 0.74) {
              var st = i % 16;
              var u = st / 15.0, a = u * 10.5;
              var y = -0.40 + u * 0.80;
              var r = 0.06 + tf * 0.32;
              putPt(out, i, Math.cos(a) * r, y, Math.sin(a) * r * 0.45);
            } else if (i < MAIN_COUNT * 0.94) {
              var a = tf * 10.5;
              putPt(out, i, Math.cos(a) * 0.39, -0.40 + tf * 0.80, -0.19);
            } else { putPt(out, i, 0, 0.44, 0.242); }
          }
          return out;
        }
        if (flId === 14) {
          // 14 · Mitmeastmeline Rakett & 2 LIVE Tiirlevat Orbiiti (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tf = rng(), af = tf * 6.2832;
            if (i < MAIN_COUNT * 0.54) {
              if (i % 6 === 0) {
                // 4 stabilisaatori-tiiba all
                var fn = i % 2 ? 1 : -1;
                putPt(out, i, fn * (0.09 + tf * 0.14), -0.32 + (1.0 - tf) * 0.14, 0.0);
              } else {
                var u = tf;
                var rr = Math.sin(Math.pow(u, 0.65) * 2.75) * 0.12;
                putPt(out, i, Math.cos(af) * rr, -0.34 + u * 0.72, Math.sin(af) * rr);
              }
            } else {
              var o = i % 2, ro = o ? 0.74 : 0.62, tl = o ? -0.52 : 0.48;
              putPt(out, i, Math.cos(af) * ro, Math.sin(af) * ro * Math.cos(tl), Math.sin(af) * ro * Math.sin(tl));
            }
          }
          return out;
        }
        // 15 · Raske Küber-Ankur (Püsivuse & 24/7 Uptime'i Sümbol, mode 17.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var tf = rng(), af = tf * 6.2832;
          if (i < MAIN_COUNT * 0.24) {
            // Ülemine rõngas + põikpuu
            if (i % 2 === 0) putPt(out, i, Math.cos(af) * 0.09, 0.36 + Math.sin(af) * 0.09, 0.208);
            else putPrismBar3D(out, i, -0.24, 0.18, 0.24, 0.18, 0.02, 0.05, i, tf, -0.19);
          } else if (i < MAIN_COUNT * 0.56) {
            // Põhivars
            putPrismBar3D(out, i, 0, -0.34, 0, 0.27, 0.026, 0.06, i, tf);
          } else if (i < MAIN_COUNT * 0.94) {
            // Kaarduv ankruhaar vasakult paremale
            var aa = -Math.PI * 0.85 + tf * Math.PI * 0.70 + Math.PI;
            putPt(out, i, Math.sin(aa) * 0.34, -0.02 - Math.cos(aa) * 0.32, (i % 3 === 0 ? 0.08 : -0.08));
          } else { var l = i % 2; putPt(out, i, l ? 0.32 : -0.32, -0.08, 0.242); }
        }
        return out;
      }

      if (shape.indexOf("ilab20-") === 0) {
        var ilId = parseInt(shape.slice(7), 10) || 1;
        var sQ = 0.84;
        if (ilId <= 10) {
          // 1..10: 10 uut täiendust armastatud Seif & Radar kujundusele (mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ti = rng(), ai = ti * 6.2832;
            if (i < MAIN_COUNT * 0.28) {
              var c = i % 4, sx = c % 2 ? 1 : -1, sy = c < 2 ? 1 : -1;
              if (ilId === 3) {
                // 3 · Lõigatud faasitud nurgaraam
                putPrismBar3D(out, i, sx * 0.62 * sQ, sy * 0.28 * sQ, sx * 0.34 * sQ, sy * 0.46 * sQ, 0.015, 0.06, i, ti);
              } else if (ilId === 9) {
                // 9 · Diagonaal-tugedega nurgasoomus
                var m9 = Math.floor(i / 4) % 3;
                if (m9 === 0) putPrismBar3D(out, i, sx * 0.62 * sQ, sy * 0.44 * sQ, sx * 0.40 * sQ, sy * 0.44 * sQ, 0.015, 0.06, i, ti);
                else if (m9 === 1) putPrismBar3D(out, i, sx * 0.62 * sQ, sy * 0.44 * sQ, sx * 0.62 * sQ, sy * 0.22 * sQ, 0.015, 0.06, i, ti);
                else putPt(out, i, sx * (0.48 + ti * 0.14) * sQ, sy * (0.30 + ti * 0.14) * sQ, 0.0);
              } else {
                if (Math.floor(i / 4) % 2) putPrismBar3D(out, i, sx * 0.62 * sQ, sy * 0.44 * sQ, sx * 0.40 * sQ, sy * 0.44 * sQ, 0.015, 0.06, i, ti);
                else putPrismBar3D(out, i, sx * 0.62 * sQ, sy * 0.44 * sQ, sx * 0.62 * sQ, sy * 0.22 * sQ, 0.015, 0.06, i, ti);
              }
            } else if (i < MAIN_COUNT * 0.66) {
              if (ilId === 1) {
                // 1 · Topelt-kontsentriline radar + 4 täppisristi
                var r1 = (i % 3 === 0 ? 0.29 : (i % 3 === 1 ? 0.20 : 0.10)) * sQ;
                if (i % 6 === 0) { var sa = (i % 4) * 1.5708; putPt(out, i, Math.cos(sa) * ti * 0.29 * sQ, Math.sin(sa) * ti * 0.29 * sQ, 0.210); }
                else putPt(out, i, Math.cos(ai) * r1, Math.sin(ai) * r1, 0.210);
              } else if (ilId === 2) {
                // 2 · 4-kihiline kaheksanurk-radar
                var o2 = i % 8, a1 = o2 * 0.7854, a2 = (o2 + 1) * 0.7854;
                var rr2 = (i % 2 === 0 ? 0.28 : 0.16) * sQ;
                putPt(out, i, (Math.cos(a1) + (Math.cos(a2) - Math.cos(a1)) * ti) * rr2, (Math.sin(a1) + (Math.sin(a2) - Math.sin(a1)) * ti) * rr2, 0.210);
              } else if (ilId === 4) {
                // 4 · 3-kiireline skänner-koonus + radiaalkriipsud
                if (i % 4 === 0) putPt(out, i, Math.cos(ai) * 0.29 * sQ, Math.sin(ai) * 0.29 * sQ, 0.210);
                else { var ba = (i % 3) * 2.0944 + (rng() - 0.5) * 0.20; putPt(out, i, Math.cos(ba) * ti * 0.28 * sQ, Math.sin(ba) * ti * 0.28 * sQ, 0.210); }
              } else if (ilId === 5) {
                // 5 · Küber-Sihik (peen sihik + 4 kalibreerimisringi)
                if (i % 5 === 0) { var ax = i % 2 === 0; var vv = (ti * 2 - 1) * 0.30 * sQ; putPt(out, i, ax ? vv : 0, ax ? 0 : vv, 0.210); }
                else { var rc = [0.08, 0.15, 0.22, 0.29][i % 4] * sQ; putPt(out, i, Math.cos(ai) * rc, Math.sin(ai) * rc, 0.210); }
              } else if (ilId === 6) {
                // 6 · Kellassepa 48-kriipsu bezel
                if (i % 2 === 0) { var tk = (Math.floor(i / 2) % 48) * 0.1309; putPt(out, i, Math.cos(tk) * (0.22 + ti * 0.08) * sQ, Math.sin(tk) * (0.22 + ti * 0.08) * sQ, 0.210); }
                else putPt(out, i, Math.cos(ai) * 0.19 * sQ, Math.sin(ai) * 0.19 * sQ, 0.210);
              } else if (ilId === 7) {
                // 7 · 8 Satelliitpunkti + peen radarirõngas
                if (i % 3 === 0) { var sd = (i % 8) * 0.7854; putPt(out, i, (Math.cos(sd) * 0.26 + Math.cos(ai) * 0.025) * sQ, (Math.sin(sd) * 0.26 + Math.sin(ai) * 0.025) * sQ, 0.210); }
                else putPt(out, i, Math.cos(ai) * 0.20 * sQ, Math.sin(ai) * 0.20 * sQ, 0.210);
              } else if (ilId === 8) {
                // 8 · Harmooniline lainetav radarirõngas
                var wr = (0.22 + Math.sin(ai * 6.0) * 0.045) * sQ;
                putPt(out, i, Math.cos(ai) * wr, Math.sin(ai) * wr, 0.210);
              } else {
                // 3, 9, 10 · Klassikaline topelt-radar + 4 kiirt
                var rk = (i % 3 === 0 ? 0.28 : (i % 3 === 1 ? 0.18 : 0.09)) * sQ;
                if (i % 7 === 0) { var sk = (i % 4) * 1.5708; putPt(out, i, Math.cos(sk) * ti * 0.28 * sQ, Math.sin(sk) * ti * 0.28 * sQ, 0.210); }
                else putPt(out, i, Math.cos(ai) * rk, Math.sin(ai) * rk, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              if (ilId === 10) {
                // 6 tihedamat oranži šifrikaart
                var s6 = (i % 6) * 1.0472;
                var a6 = s6 + (ti - 0.5) * 0.62;
                putPt(out, i, Math.cos(a6) * (i % 2 ? 0.37 : 0.43) * sQ, Math.sin(a6) * (i % 2 ? 0.37 : 0.43) * sQ, -0.200);
              } else {
                var sg = pickEvenArc3(i);
                var ao = sg[0] + (ti - 0.5) * sg[1];
                putPt(out, i, Math.cos(ao) * (i % 2 ? 0.37 : 0.43) * sQ, Math.sin(ao) * (i % 2 ? 0.37 : 0.43) * sQ, -0.200);
              }
            } else {
              var cl = i % 4;
              putPt(out, i, (cl % 2 ? 0.56 : -0.56) * sQ, (cl < 2 ? 0.39 : -0.39) * sQ, 0.242);
            }
          }
          return out;
        }
        // 11..15: 5 NAS teemalist 3D kujutist
        if (ilId === 11) {
          // 11 · NAS 4-Bay Torn (mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng();
            if (i < MAIN_COUNT * 0.34) { putBoxEdge(out, i, 0, 0, 0, 0.34, 0.38, 0.22, i, tn); }
            else if (i < MAIN_COUNT * 0.78) {
              var b = i % 4, bx = -0.21 + b * 0.14;
              putBoxEdge(out, i, bx, -0.02, 0.08, 0.052, 0.27, 0.12, Math.floor(i / 4), tn);
            } else if (i < MAIN_COUNT * 0.92) {
              putPt(out, i, -0.26 + tn * 0.52, -0.32, -0.19);
            } else { var bl = i % 4; putPt(out, i, -0.21 + bl * 0.14, 0.28, 0.242); }
          }
          return out;
        }
        if (ilId === 12) {
          // 12 · NAS 8-Bay RAID Kuup (2x4 kettamaatriks, mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng();
            if (i < MAIN_COUNT * 0.28) { putBoxEdge(out, i, 0, 0, 0, 0.44, 0.30, 0.22, i, tn); }
            else if (i < MAIN_COUNT * 0.80) {
              var col = i % 4, row = Math.floor(i / 4) % 2;
              putBoxEdge(out, i, -0.28 + col * 0.186, row === 0 ? 0.11 : -0.11, 0.09, 0.075, 0.075, 0.11, Math.floor(i / 8), tn);
            } else if (i < MAIN_COUNT * 0.92) { putPt(out, i, -0.38 + tn * 0.76, -0.24, -0.19); }
            else { var l = i % 8; putPt(out, i, -0.28 + (l % 4) * 0.186, l < 4 ? 0.15 : -0.07, 0.242); }
          }
          return out;
        }
        if (ilId === 13) {
          // 13 · NAS Ketta-Silinder (6 pöörlevat HDD ketast + lugemispea õlg, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng(), an = tn * 6.2832;
            if (i < MAIN_COUNT * 0.34) { putPt(out, i, Math.cos(an) * 0.34, -0.32 + (i % 6) * 0.12, Math.sin(an) * 0.15); }
            else if (i < MAIN_COUNT * 0.70) {
              if (i % 4 === 0) putPt(out, i, Math.cos(an) * 0.28, Math.sin(an) * 0.28, 0.208);
              else { var sp = (i % 6) * 1.0472; putPt(out, i, Math.cos(sp) * (0.04 + tn * 0.23), Math.sin(sp) * (0.04 + tn * 0.23), 0.208); }
            } else if (i < MAIN_COUNT * 0.92) { putPt(out, i, -0.28 + tn * 0.26, -0.34 + tn * 0.34, -0.19); }
            else { var l = i % 6; putPt(out, i, 0.36, -0.32 + l * 0.12, 0.242); }
          }
          return out;
        }
        if (ilId === 14) {
          // 14 · NAS ZFS Peegel (2 RAID-1 torni + live sünkroon-sild, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng();
            if (i < MAIN_COUNT * 0.60) {
              var sX = i % 2 === 0 ? -0.32 : 0.32;
              putCorrugatedBox(out, i, sX, 0, 0, 0.16, 0.32, 0.16, Math.floor(i / 2), tn);
            } else if (i < MAIN_COUNT * 0.92) {
              var ln = (i % 3 - 1) * 0.15;
              putPt(out, i, -0.16 + tn * 0.32, ln, i % 2 === 0 ? 0.208 : -0.19);
            } else { var sX = i % 2 === 0 ? -0.32 : 0.32; putPt(out, i, sX, 0.22, 0.242); }
          }
          return out;
        }
        if (ilId === 15) {
          // 15 · NAS Rack 2U (6 horisontaalset kettasahtlit + oranž toitesiin, mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng();
            if (i < MAIN_COUNT * 0.30) { putBoxEdge(out, i, 0, 0, 0, 0.56, 0.18, 0.18, i, tn); }
            else if (i < MAIN_COUNT * 0.80) {
              var bay = i % 6;
              putBoxEdge(out, i, -0.40 + bay * 0.16, 0, 0.08, 0.064, 0.11, 0.09, Math.floor(i / 6), tn);
            } else if (i < MAIN_COUNT * 0.92) { putPt(out, i, -0.50 + tn * 1.0, -0.13, -0.19); }
            else { var l = i % 6; putPt(out, i, -0.40 + l * 0.16, 0.09, 0.242); }
          }
          return out;
        }
        // 16..20: 5 väga detailset arvuti riistvara 3D kujutist
        if (ilId === 16) {
          // 16 · HW ATX Emaplaat (PCB + pöörlev CPU cooler + 4 RAM + 2 PCIe + NVMe + VRM, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng(), an = tn * 6.2832;
            if (i < MAIN_COUNT * 0.24) { putBoxEdge(out, i, 0, 0, -0.04, 0.44, 0.40, 0.025, i, tn); }
            else if (i < MAIN_COUNT * 0.52) {
              // Pöörlev CPU jahuti
              if (i % 4 === 0) putPt(out, i, -0.06 + Math.cos(an) * 0.13, 0.08 + Math.sin(an) * 0.13, 0.208);
              else { var bl = i % 7, rb = 0.03 + tn * 0.095; putPt(out, i, -0.06 + Math.cos(bl * 0.8976 + rb * 3.5) * rb, 0.08 + Math.sin(bl * 0.8976 + rb * 3.5) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.72) {
              // 4 DDR5 RAM pulka paremal
              var rm = i % 4;
              putPt(out, i, 0.18 + rm * 0.042, 0.08 + (tn - 0.5) * 0.28, 0.04);
            } else if (i < MAIN_COUNT * 0.92) {
              // PCIe slotid all + VRM oranžid ribid vasakul
              if (i % 2 === 0) putPt(out, i, -0.34 + tn * 0.56, -0.20 - (i % 4 === 0 ? 0.08 : 0.0), 0.04);
              else putPt(out, i, -0.34, -0.02 + tn * 0.34, -0.19);
            } else { var l = i % 4; putPt(out, i, 0.34, -0.28 + l * 0.06, 0.242); }
          }
          return out;
        }
        if (ilId === 17) {
          // 17 · HW Dual-Fan GPU (2 pöörlevat 9-labaga ventilaatorit + vasktorud + PCIe klemmirida, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng(), an = tn * 6.2832;
            if (i < MAIN_COUNT * 0.30) { putBoxEdge(out, i, 0, 0, 0, 0.56, 0.20, 0.12, i, tn); }
            else if (i < MAIN_COUNT * 0.70) {
              var fx = i % 2 === 0 ? -0.25 : 0.25;
              if (Math.floor(i / 2) % 4 === 0) putPt(out, i, fx + Math.cos(an) * 0.15, Math.sin(an) * 0.15, 0.208);
              else { var bl = Math.floor(i / 2) % 9, rb = 0.035 + tn * 0.11; putPt(out, i, fx + Math.cos(bl * 0.698 + rb * 3.4) * rb, Math.sin(bl * 0.698 + rb * 3.4) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.92) {
              if (i % 3 === 0) putPt(out, i, -0.38 + tn * 0.60, -0.24, -0.19);
              else putPt(out, i, -0.50 + tn * 1.0, (i % 2 === 0 ? 0.18 : -0.18), -0.19);
            } else { var l = i % 6; putPt(out, i, 0.20 + l * 0.055, 0.19, 0.242); }
          }
          return out;
        }
        if (ilId === 18) {
          // 18 · HW Tower Cooler (ribid + 4 oranži U-soojustoru + pöörlev 9-labaga ventilaator, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng(), an = tn * 6.2832;
            if (i < MAIN_COUNT * 0.40) {
              var fn = i % 14, fy = -0.30 + (fn / 13) * 0.60;
              putPt(out, i, -0.38 + tn * 0.76, fy, (i % 2 === 0 ? 0.10 : -0.10));
            } else if (i < MAIN_COUNT * 0.74) {
              if (i % 5 === 0) putPt(out, i, Math.cos(an) * 0.24, Math.sin(an) * 0.24, 0.208);
              else { var bl = i % 9, rb = 0.05 + tn * 0.18; putPt(out, i, Math.cos(bl * 0.698 + rb * 3.0) * rb, Math.sin(bl * 0.698 + rb * 3.0) * rb, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) {
              var hp = (i % 4 - 1.5) * 0.16;
              putPt(out, i, hp, -0.36 + tn * 0.72, -0.19);
            } else { var c = i % 4; putPt(out, i, c % 2 ? 0.34 : -0.34, c < 2 ? 0.28 : -0.28, 0.242); }
          }
          return out;
        }
        if (ilId === 19) {
          // 19 · HW CPU LGA-Kiip (astmeline IHS kaas + valge die-tuum + tagumine tihe oranž LGA kontaktraster, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng();
            if (i < MAIN_COUNT * 0.36) { putBoxEdge(out, i, 0, 0, 0, 0.38, 0.38, 0.04, i, tn); }
            else if (i < MAIN_COUNT * 0.66) { putBoxEdge(out, i, 0, 0, 0.05, 0.22, 0.22, 0.02, i, tn); out[i * 3 + 2] = 0.208; }
            else if (i < MAIN_COUNT * 0.94) {
              var gx = (Math.floor(rng() * 9) - 4) * 0.075, gy = (Math.floor(rng() * 9) - 4) * 0.075;
              putPt(out, i, gx, gy, -0.19);
            } else { var c = i % 4; putPt(out, i, c % 2 ? 0.34 : -0.34, c < 2 ? 0.34 : -0.34, 0.242); }
          }
          return out;
        }
        // 20 · HW AIO Veejahuti (240mm radiaator + voolikud + pöörlev infinity-pump, mode 18.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var tn = rng(), an = tn * 6.2832;
          if (i < MAIN_COUNT * 0.34) { putCorrugatedBox(out, i, 0, 0.32, 0, 0.44, 0.06, 0.09, i, tn); }
          else if (i < MAIN_COUNT * 0.68) {
            if (i % 4 === 0) putPt(out, i, Math.cos(an) * 0.17, -0.14 + Math.sin(an) * 0.17, 0.208);
            else { var bl = i % 7, rb = 0.04 + tn * 0.12; putPt(out, i, Math.cos(bl * 0.8976 + rb * 3.0) * rb, -0.14 + Math.sin(bl * 0.8976 + rb * 3.0) * rb, 0.208); }
          } else if (i < MAIN_COUNT * 0.94) {
            var side = i % 2 === 0 ? -1 : 1;
            putPt(out, i, side * (0.28 + Math.sin(tn * 3.1416) * 0.12), -0.12 + tn * 0.40, -0.19);
          } else { var l = i % 6; putPt(out, i, -0.30 + l * 0.12, 0.32, 0.242); }
        }
        return out;
      }

      if (shape.indexOf("qlab10-") === 0) {
        var qlId = parseInt(shape.slice(7), 10) || 1;
        var qSc = 0.84;
        if (qlId === 1) {
          // 1 · Seif & Radar (kompaktne 0.84x, ei lähe tekstidega kokku!, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.62*qSc,sy*0.44*qSc,sx*0.40*qSc,sy*0.44*qSc,0.015,0.06,i,tz); else putPrismBar3D(out,i,sx*0.62*qSc,sy*0.44*qSc,sx*0.62*qSc,sy*0.22*qSc,0.015,0.06,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var r=(i%3===0?0.28:(i%3===1?0.19:0.085))*qSc; if (i%7===0) { var sa=(i%4)*1.5708; putPt(out,i,Math.cos(sa)*tz*0.28*qSc,Math.sin(sa)*tz*0.28*qSc,0.210); } else putPt(out,i,Math.cos(az)*r,Math.sin(az)*r,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.37:0.43)*qSc,Math.sin(ao)*(i%2?0.37:0.43)*qSc,-0.200); }
            else { var c=i%4; putPt(out,i,(c%2?0.56:-0.56)*qSc,(c<2?0.39:-0.39)*qSc,0.242); }
          }
          return out;
        }
        if (qlId === 2) {
          // 2 · Seif & Kuusnurkne Silm (pöörlev valge AI-iiris + 3 oranži kaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.62*qSc,sy*0.44*qSc,sx*0.40*qSc,sy*0.44*qSc,0.015,0.06,i,tz); else putPrismBar3D(out,i,sx*0.62*qSc,sy*0.44*qSc,sx*0.62*qSc,sy*0.22*qSc,0.015,0.06,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var h=i%6,a1=h*1.0472,a2=(h+1)*1.0472; if (i%4===0) putPt(out,i,Math.cos(az)*0.08*qSc,Math.sin(az)*0.08*qSc,0.210); else putPt(out,i,(Math.cos(a1)+(Math.cos(a2)-Math.cos(a1))*tz)*0.27*qSc,(Math.sin(a1)+(Math.sin(a2)-Math.sin(a1))*tz)*0.27*qSc,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.37:0.43)*qSc,Math.sin(ao)*(i%2?0.37:0.43)*qSc,-0.200); }
            else { var c=i%4; putPt(out,i,(c%2?0.56:-0.56)*qSc,(c<2?0.39:-0.39)*qSc,0.242); }
          }
          return out;
        }
        if (qlId === 3) {
          // 3 · Kompaktne 2U AI-Server & Twin-Vent (mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.36) { putBoxEdge(out,i,0,0,0,0.48,0.20,0.12,i,tz); }
            else if (i < MAIN_COUNT * 0.72) { var fx=i%2?0.21:-0.21; if (i%4===0) putPt(out,i,fx+Math.cos(az)*0.13,Math.sin(az)*0.13,0.208); else { var bl=Math.floor(i/2)%8,rb=0.03+tz*0.095; putPt(out,i,fx+Math.cos(bl*0.7854+rb*3.4)*rb,Math.sin(bl*0.7854+rb*3.4)*rb,0.208); } }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,-0.44+tz*0.88,i%2?0.22:-0.22,-0.19); }
            else { var l=i%6; putPt(out,i,-0.36+l*0.144,0.17,0.242); }
          }
          return out;
        }
        if (qlId === 4) {
          // 4 · 3-Sõlmeline Klastri-Kolmnurk & Live Andmevood (mode 19.0)
          var tri = [[0,0.34],[-0.38,-0.24],[0.38,-0.24]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng();
            if (i < MAIN_COUNT * 0.56) { var p=tri[i%3]; putCorrugatedBox(out,i,p[0],p[1],0,0.13,0.09,0.09,Math.floor(i/3),tz); }
            else if (i < MAIN_COUNT * 0.92) { var pa=tri[i%3],pb=tri[(i+1)%3]; putPt(out,i,pa[0]+(pb[0]-pa[0])*tz,pa[1]+(pb[1]-pa[1])*tz,i%2?-0.19:0.208); }
            else { var p=tri[i%3]; putPt(out,i,p[0],p[1]+0.05,0.242); }
          }
          return out;
        }
        if (qlId === 5) {
          // 5 · Seif & 4-Haruline Neural Cross (mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.62*qSc,sy*0.44*qSc,sx*0.40*qSc,sy*0.44*qSc,0.015,0.06,i,tz); else putPrismBar3D(out,i,sx*0.62*qSc,sy*0.44*qSc,sx*0.62*qSc,sy*0.22*qSc,0.015,0.06,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var s4=i%4,a4=s4*1.5708+0.7854; putPt(out,i,Math.cos(a4)*tz*0.27*qSc,Math.sin(a4)*tz*0.27*qSc,0.210); if (i%5===0) putPt(out,i,Math.cos(az)*0.11*qSc,Math.sin(az)*0.11*qSc,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.37:0.43)*qSc,Math.sin(ao)*(i%2?0.37:0.43)*qSc,-0.200); }
            else { var c=i%4; putPt(out,i,(c%2?0.56:-0.56)*qSc,(c<2?0.39:-0.39)*qSc,0.242); }
          }
          return out;
        }
        if (qlId === 6) {
          // 6 · Ümar Mini-NAS & Pöörlev Ketta-Sihik (mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.42) { var r=i%2?0.39:0.30; putPt(out,i,Math.cos(az)*r,Math.sin(az)*r,0.0); }
            else if (i < MAIN_COUNT * 0.72) { var sp=(i%3)*2.0944; putPt(out,i,Math.cos(sp)*(0.05+tz*0.20),Math.sin(sp)*(0.05+tz*0.20),0.224); }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,Math.cos(az)*0.46,Math.sin(az)*0.46,-0.19); }
            else { var l=i%6; putPt(out,i,Math.cos(l*1.0472)*0.39,Math.sin(l*1.0472)*0.39,0.242); }
          }
          return out;
        }
        if (qlId === 7) {
          // 7 · Kompaktne AI-Sfäär & 2 Orbiiti (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.56) { var ga=i*2.39996,y=1-(i/(MAIN_COUNT*0.56))*2,r=Math.sqrt(Math.max(0,1-y*y)); putPt(out,i,Math.cos(ga)*r*0.29,y*0.29,Math.sin(ga)*r*0.29); }
            else { var o=i%2,ro=o?0.69:0.60,tl=o?-0.52:0.46; putPt(out,i,Math.cos(az)*ro,Math.sin(az)*ro*Math.cos(tl),Math.sin(az)*ro*Math.sin(tl)); }
          }
          return out;
        }
        if (qlId === 8) {
          // 8 · Seif & Kaksik-Rist (pöörlev valge +/× optiline sihik, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.62*qSc,sy*0.44*qSc,sx*0.40*qSc,sy*0.44*qSc,0.015,0.06,i,tz); else putPrismBar3D(out,i,sx*0.62*qSc,sy*0.44*qSc,sx*0.62*qSc,sy*0.22*qSc,0.015,0.06,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var ax=i%2===0; var v=(tz*2-1)*0.27*qSc; putPt(out,i,ax?v:0,ax?0:v,0.210); if (i%6===0) putPt(out,i,Math.cos(az)*0.22*qSc,Math.sin(az)*0.22*qSc,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.37:0.43)*qSc,Math.sin(ao)*(i%2?0.37:0.43)*qSc,-0.200); }
            else { var c=i%4; putPt(out,i,(c%2?0.56:-0.56)*qSc,(c<2?0.39:-0.39)*qSc,0.242); }
          }
          return out;
        }
        if (qlId === 9) {
          // 9 · 3D Micro-Cluster Blade Stack (mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng();
            if (i < MAIN_COUNT * 0.62) { var k=i%3,y=(k-1)*0.19; putCorrugatedBox(out,i,0,y,0,0.34,0.06,0.13,Math.floor(i/3),tz); }
            else if (i < MAIN_COUNT * 0.92) { putPt(out,i,(i%2?-0.40:0.40),-0.26+tz*0.52,i%2?-0.19:0.208); }
            else { var k=i%3; putPt(out,i,0.26,(k-1)*0.19,0.242); }
          }
          return out;
        }
        if (qlId === 10) {
          // 10 · 8-Labaga Küber-Propeller & Tuum (mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.34) { putPt(out,i,Math.cos(az)*0.36,Math.sin(az)*0.36,0.0); }
            else if (i < MAIN_COUNT * 0.72) { var bl=i%8,rb=0.05+tz*0.24; putPt(out,i,Math.cos(bl*0.7854+rb*2.8)*rb,Math.sin(bl*0.7854+rb*2.8)*rb,0.208); }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,Math.cos(az)*0.45,Math.sin(az)*0.45,-0.19); }
            else { var l=i%4; putPt(out,i,Math.cos(l*1.5708)*0.36,Math.sin(l*1.5708)*0.36,0.242); }
          }
          return out;
        }
        // 11 · Mini-Tesseract & Pöörlev Valge Tuum (mode 22.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var tz = rng();
          if (i < MAIN_COUNT * 0.32) { var ov=[[0,0.18,0],[0,-0.18,0],[0.18,0,0],[-0.18,0,0],[0,0,0.18],[0,0,-0.18]],oe=[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i%12]; putPt(out,i,ov[oe[0]][0]+(ov[oe[1]][0]-ov[oe[0]][0])*tz,ov[oe[0]][1]+(ov[oe[1]][1]-ov[oe[0]][1])*tz,ov[oe[0]][2]+(ov[oe[1]][2]-ov[oe[0]][2])*tz); }
          else { putBoxEdge(out,i,0,0,0,0.34,0.34,0.30,i,tz); }
        }
        return out;
      }

      if (shape.indexOf("zlab20-") === 0) {
        var zlId = parseInt(shape.slice(7), 10) || 1;
        if (zlId === 1) {
          // 1 · Seif + Kaksik-Rõngas Radar (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.46,sy*0.50,0.017,0.07,i,tz); else putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.72,sy*0.24,0.017,0.07,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var r=(i%3===0?0.30:(i%3===1?0.20:0.09)); if (i%7===0) { var sa=(i%4)*1.5708; putPt(out,i,Math.cos(sa)*tz*0.30,Math.sin(sa)*tz*0.30,0.210); } else putPt(out,i,Math.cos(az)*r,Math.sin(az)*r,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.40:0.46),Math.sin(ao)*(i%2?0.40:0.46),-0.200); }
            else { var c=i%4; putPt(out,i,c%2?0.65:-0.65,c<2?0.44:-0.44,0.242); }
          }
          return out;
        }
        if (zlId === 2) {
          // 2 · Triple-Fan Rackjahuti (mode 18)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.34) { putBoxEdge(out,i,0,0,0,0.72,0.26,0.14,i,tz); }
            else if (i < MAIN_COUNT * 0.72) { var fx=(i%3-1)*0.44; if (i%5===0) putPt(out,i,fx+Math.cos(az)*0.16,Math.sin(az)*0.16,0.208); else { var bl=Math.floor(i/3)%7,rb=0.03+tz*0.125; putPt(out,i,fx+Math.cos(bl*0.8976+rb*3.2)*rb,Math.sin(bl*0.8976+rb*3.2)*rb,0.208); } }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,-0.68+tz*1.36,i%2?0.28:-0.28,-0.19); }
            else { var l=i%6; putPt(out,i,-0.55+l*0.22,0.22,0.242); }
          }
          return out;
        }
        if (zlId === 3) {
          // 3 · Neuraalne Püramiid-Sild (mode 19)
          var nodes3 = [[-0.64,0.24],[-0.22,0.36],[0.22,0.36],[0.64,0.24],[-0.44,-0.28],[0.0,-0.34],[0.44,-0.28]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            var na=nodes3[i%7], nb=nodes3[(i+1+(Math.floor(i/7)%3))%7];
            if (i < MAIN_COUNT * 0.36) putPt(out,i,na[0]+Math.cos(az)*0.055,na[1]+Math.sin(az)*0.055,i%2?0.208:0.0);
            else if (i < MAIN_COUNT * 0.92) putPt(out,i,na[0]+(nb[0]-na[0])*tz,na[1]+(nb[1]-na[1])*tz,i%3===0?-0.19:0.0);
            else putPt(out,i,na[0],na[1],0.242);
          }
          return out;
        }
        if (zlId === 4) {
          // 4 · Seif + Kuup-Tuum (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.46,sy*0.50,0.017,0.07,i,tz); else putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.72,sy*0.24,0.017,0.07,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { putBoxEdge(out,i,0,0,0,0.19,0.19,0.04,i,tz); var p=rotY3(out[i*3],out[i*3+1],0,0.78); putPt(out,i,p[0],p[1],0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.40:0.46),Math.sin(ao)*(i%2?0.40:0.46),-0.200); }
            else { var c=i%4; putPt(out,i,c%2?0.65:-0.65,c<2?0.44:-0.44,0.242); }
          }
          return out;
        }
        if (zlId === 5) {
          // 5 · AI-Kiip & 2 Orbiiti (mode 20)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.56) { putBoxEdge(out,i,0,0,0,0.32,0.32,0.08,i,tz); if (i%5===0) putBoxEdge(out,i,0,0,0,0.18,0.18,0.09,i,tz); }
            else { var o=i%2,r=o?0.78:0.65,tl=o?-0.52:0.48; putPt(out,i,Math.cos(az)*r,Math.sin(az)*r*Math.cos(tl),Math.sin(az)*r*Math.sin(tl)); }
          }
          return out;
        }
        if (zlId === 6) {
          // 6 · Topelt-Oktaeeder & Tuum (mode 22)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng();
            var ov=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]],oe=[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i%12];
            var s = i < MAIN_COUNT * 0.30 ? 0.22 : 0.54;
            putPt(out,i,(ov[oe[0]][0]+(ov[oe[1]][0]-ov[oe[0]][0])*tz)*s,(ov[oe[0]][1]+(ov[oe[1]][1]-ov[oe[0]][1])*tz)*s,(ov[oe[0]][2]+(ov[oe[1]][2]-ov[oe[0]][2])*tz)*s);
          }
          return out;
        }
        if (zlId === 7) {
          // 7 · Seif + Spiraal-Vortex (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.46,sy*0.50,0.017,0.07,i,tz); else putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.72,sy*0.24,0.017,0.07,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var ar=i%4,a=ar*1.5708+tz*3.6,r=0.04+tz*0.26; putPt(out,i,Math.cos(a)*r,Math.sin(a)*r,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.40:0.46),Math.sin(ao)*(i%2?0.40:0.46),-0.200); }
            else { var c=i%4; putPt(out,i,c%2?0.65:-0.65,c<2?0.44:-0.44,0.242); }
          }
          return out;
        }
        if (zlId === 8) {
          // 8 · Küber-Kassett / Tape Backup (mode 18)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.38) { putBoxEdge(out,i,0,0,0,0.62,0.34,0.12,i,tz); }
            else if (i < MAIN_COUNT * 0.72) { var rx=i%2?0.26:-0.26; putPt(out,i,rx+Math.cos(az)*0.16,Math.sin(az)*0.16,0.208); if (i%4===0) { var sa=(Math.floor(i/4)%6)*1.0472; putPt(out,i,rx+Math.cos(sa)*tz*0.16,Math.sin(sa)*tz*0.16,0.208); } }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,-0.26+tz*0.52,-0.16,-0.19); }
            else { var l=i%6; putPt(out,i,-0.45+l*0.18,0.26,0.242); }
          }
          return out;
        }
        if (zlId === 9) {
          // 9 · 4-Sõlmeline Proxmox Klaster (mode 19)
          var pn = [[-0.44,0.22],[0.44,0.22],[-0.44,-0.22],[0.44,-0.22]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng();
            if (i < MAIN_COUNT * 0.60) { var p=pn[i%4]; putCorrugatedBox(out,i,p[0],p[1],0,0.16,0.11,0.11,Math.floor(i/4),tz); }
            else if (i < MAIN_COUNT * 0.92) { var pa=pn[i%4],pb=pn[(i+1)%4]; putPt(out,i,pa[0]+(pb[0]-pa[0])*tz,pa[1]+(pb[1]-pa[1])*tz,i%2?-0.19:0.208); }
            else { var p=pn[i%4]; putPt(out,i,p[0],p[1]+0.06,0.242); }
          }
          return out;
        }
        if (zlId === 10) {
          // 10 · Seif + 5-Haruline Küber-Täht (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.46,sy*0.50,0.017,0.07,i,tz); else putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.72,sy*0.24,0.017,0.07,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var s5=i%5,a1=s5*1.2566,a2=((s5+2)%5)*1.2566; putPt(out,i,(Math.cos(a1)+(Math.cos(a2)-Math.cos(a1))*tz)*0.29,(Math.sin(a1)+(Math.sin(a2)-Math.sin(a1))*tz)*0.29,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.40:0.46),Math.sin(ao)*(i%2?0.40:0.46),-0.200); }
            else { var c=i%4; putPt(out,i,c%2?0.65:-0.65,c<2?0.44:-0.44,0.242); }
          }
          return out;
        }
        if (zlId === 11) {
          // 11 · Serveri-Monoliit & 2 Orbiiti (mode 20)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.56) { putCorrugatedBox(out,i,0,0,0,0.22,0.42,0.16,i,tz); }
            else { var o=i%2,r=o?0.78:0.65,tl=o?-0.56:0.44; putPt(out,i,Math.cos(az)*r,Math.sin(az)*r*Math.cos(tl),Math.sin(az)*r*Math.sin(tl)); }
          }
          return out;
        }
        if (zlId === 12) {
          // 12 · Kuusnurkne Prisma & Pöörlev Tuum (mode 22)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng();
            if (i < MAIN_COUNT * 0.32) { putBoxEdge(out,i,0,0,0,0.14,0.14,0.14,i,tz); }
            else { var h=i%6,a1=h*1.0472,a2=(h+1)*1.0472,z=i%12<6?0.22:-0.22; if (i%18<12) putPt(out,i,(Math.cos(a1)+(Math.cos(a2)-Math.cos(a1))*tz)*0.52,(Math.sin(a1)+(Math.sin(a2)-Math.sin(a1))*tz)*0.52,z); else putPt(out,i,Math.cos(a1)*0.52,Math.sin(a1)*0.52,-0.22+tz*0.44); }
          }
          return out;
        }
        if (zlId === 13) {
          // 13 · Seif + Kolmnurkne Prisma (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.46,sy*0.50,0.017,0.07,i,tz); else putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.72,sy*0.24,0.017,0.07,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var s3=i%3,a1=s3*2.0944+1.57,a2=((s3+1)%3)*2.0944+1.57; putPt(out,i,(Math.cos(a1)+(Math.cos(a2)-Math.cos(a1))*tz)*0.30,(Math.sin(a1)+(Math.sin(a2)-Math.sin(a1))*tz)*0.30,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(tz-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.40:0.46),Math.sin(ao)*(i%2?0.40:0.46),-0.200); }
            else { var c=i%4; putPt(out,i,c%2?0.65:-0.65,c<2?0.44:-0.44,0.242); }
          }
          return out;
        }
        if (zlId === 14) {
          // 14 · GPU Blade & Aksiaalturbiin (mode 18)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.36) { putBoxEdge(out,i,0,0,0,0.68,0.24,0.14,i,tz); }
            else if (i < MAIN_COUNT * 0.72) { var bl=i%11,rb=0.05+tz*0.17; putPt(out,i,Math.cos(bl*0.571+rb*3.2)*rb,Math.sin(bl*0.571+rb*3.2)*rb,0.208); }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,-0.62+tz*1.24,i%2?0.26:-0.26,-0.19); }
            else { var l=i%8; putPt(out,i,-0.48+l*0.137,0.24,0.242); }
          }
          return out;
        }
        if (zlId === 15) {
          // 15 · AI Pipeline Magistraal (mode 19)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng();
            if (i < MAIN_COUNT * 0.45) { var b=i%3; putCorrugatedBox(out,i,(b-1)*0.52,0,0,0.14,0.24,0.14,Math.floor(i/3),tz); }
            else if (i < MAIN_COUNT * 0.92) { var l=(i%5-2)*0.08; putPt(out,i,-0.72+tz*1.44,l,i%2?-0.19:0.208); }
            else { var b=i%3; putPt(out,i,(b-1)*0.52,0.18,0.242); }
          }
          return out;
        }
        if (zlId === 16) {
          // 16 · Seif + Lõpmatus-Silmus ∞ (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.46,sy*0.50,0.017,0.07,i,tz); else putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.72,sy*0.24,0.017,0.07,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var s=Math.sin(az),co=Math.cos(az); putPt(out,i,co*0.29,s*co*0.24,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var sg=pickEvenArc3(i),ao=sg[0]+(tz-0.5)*sg[1]; putPt(out,i,Math.cos(ao)*(i%2?0.40:0.46),Math.sin(ao)*(i%2?0.40:0.46),-0.200); }
            else { var c=i%4; putPt(out,i,c%2?0.65:-0.65,c<2?0.44:-0.44,0.242); }
          }
          return out;
        }
        if (zlId === 17) {
          // 17 · Toroid & 2 Orbiiti (mode 20)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.56) { var u=az,v=(i%8)*0.7854+u*4.0,rm=0.34+Math.cos(v)*0.10; putPt(out,i,Math.cos(u)*rm,Math.sin(u)*rm,Math.sin(v)*0.10); }
            else { var o=i%2,r=o?0.78:0.65,tl=o?-0.52:0.48; putPt(out,i,Math.cos(az)*r,Math.sin(az)*r*Math.cos(tl),Math.sin(az)*r*Math.sin(tl)); }
          }
          return out;
        }
        if (zlId === 18) {
          // 18 · Kvant-Kuup & Tuum (mode 22)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng();
            if (i < MAIN_COUNT * 0.30) { putBoxEdge(out,i,0,0,0,0.14,0.14,0.14,i,tz); }
            else { putBoxEdge(out,i,0,0,0,0.44,0.44,0.44,i,tz); }
          }
          return out;
        }
        if (zlId === 19) {
          // 19 · Seif + Kaksik-Tiib (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tz = rng(), az = tz * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c=i%4,sx=c%2?1:-1,sy=c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.46,sy*0.50,0.017,0.07,i,tz); else putPrismBar3D(out,i,sx*0.72,sy*0.50,sx*0.72,sy*0.24,0.017,0.07,i,tz); }
            else if (i < MAIN_COUNT * 0.66) { var s=i%2?-1:1; putPt(out,i,s*(0.06+tz*0.23),Math.sin(tz*3.1416)*0.18*s,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var sg=pickEvenArc3(i),ao=sg[0]+(tz-0.5)*sg[1]; putPt(out,i,Math.cos(ao)*(i%2?0.40:0.46),Math.sin(ao)*(i%2?0.40:0.46),-0.200); }
            else { var c=i%4; putPt(out,i,c%2?0.65:-0.65,c<2?0.44:-0.44,0.242); }
          }
          return out;
        }
        // 20 · Kodu-Serveri Sihik & 12-Labane Rootor (mode 18)
        for (i = 0; i < MAIN_COUNT; i++) {
          var tz = rng(), az = tz * 6.2832;
          if (i < MAIN_COUNT * 0.42) { var r=i%2?0.50:0.38; putPt(out,i,Math.cos(az)*r,Math.sin(az)*r,0.0); }
          else if (i < MAIN_COUNT * 0.74) { var bl=i%12,rb=0.07+tz*0.24; putPt(out,i,Math.cos(bl*0.5236+rb*2.7)*rb,Math.sin(bl*0.5236+rb*2.7)*rb,0.224); }
          else if (i < MAIN_COUNT * 0.94) { putPt(out,i,Math.cos(az)*0.58,Math.sin(az)*0.58,-0.19); }
          else { var l=i%6; putPt(out,i,Math.cos(l*1.0472)*0.50,Math.sin(l*1.0472)*0.50,0.242); }
        }
        return out;
      }

      if (shape.indexOf("xlab10-") === 0) {
        var xlId = parseInt(shape.slice(7), 10) || 1;
        if (xlId === 1) {
          // 1 · Seif & Kvant-Topeltheeliks (4 lillat 3D nurka + pöörlev valge spiraalne kvantkimp + 3 oranži kaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng(), ax = tx * 6.2832;
            if (i < MAIN_COUNT * 0.26) {
              var c = i % 4, sx = c%2?1:-1, sy = c<2?1:-1;
              if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.74,sy*0.52,sx*0.48,sy*0.52,0.017,0.075,i,tx);
              else putPrismBar3D(out,i,sx*0.74,sy*0.52,sx*0.74,sy*0.26,0.017,0.075,i,tx);
            } else if (i < MAIN_COUNT * 0.68) {
              var rQ = 0.24 + Math.sin(ax * 3.0) * 0.06;
              putPt(out, i, Math.cos(ax) * rQ, Math.sin(ax) * rQ, 0.210);
              if (i % 5 === 0) putPt(out, i, Math.cos(ax) * (0.12 - Math.sin(ax * 3.0) * 0.04), Math.sin(ax) * (0.12 - Math.sin(ax * 3.0) * 0.04), 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (tx - 0.5) * sg[1];
              putPt(out, i, Math.cos(ao) * (i%2?0.40:0.46), Math.sin(ao) * (i%2?0.40:0.46), -0.200);
            } else { var cl = i % 4; putPt(out,i,cl%2?0.67:-0.67,cl<2?0.45:-0.45,0.242); }
          }
          return out;
        }
        if (xlId === 2) {
          // 2 · Küber-Kronomeeter (3 ristuvat lillat/valget/oranži skaalarõngast, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng(), ax = tx * 6.2832;
            if (i < MAIN_COUNT * 0.30) {
              var tka = (i % 48) * 0.1309;
              putPt(out, i, Math.cos(tka) * (0.54 + tx * 0.05), Math.sin(tka) * (0.54 + tx * 0.05), 0.0);
            } else if (i < MAIN_COUNT * 0.66) {
              var gR = (i % 3 === 0 ? 0.16 : (i % 3 === 1 ? 0.26 : 0.36));
              if (Math.sin(ax * 6.0) > -0.35) putPt(out, i, Math.cos(ax) * gR, Math.sin(ax) * gR, 0.210);
              else putPt(out, i, Math.cos(ax) * 0.16, Math.sin(ax) * 0.16, 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (tx - 0.5) * sg[1];
              putPt(out, i, Math.cos(ao) * (i%2?0.42:0.49), Math.sin(ao) * (i%2?0.42:0.49), -0.200);
            } else { var l=i%12; putPt(out,i,Math.cos(l*0.5236)*0.56,Math.sin(l*0.5236)*0.56,0.242); }
          }
          return out;
        }
        if (xlId === 3) {
          // 3 · 3D AI-Reaktor (12-labaline massiivne reaktori-toroid + pöörlev valge tuum + oranžid induktorid, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng(), ax = tx * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              var u = ax, v = (i % 12) * 0.5236 + u * 3.0;
              var rm = 0.44 + Math.cos(v) * 0.09;
              putPt(out, i, Math.cos(u) * rm, Math.sin(u) * rm, Math.sin(v) * 0.08);
            } else if (i < MAIN_COUNT * 0.68) {
              var bl = i % 12, rb = 0.06 + tx * 0.24;
              putPt(out, i, Math.cos(bl * 0.5236 + rb * 2.5) * rb, Math.sin(bl * 0.5236 + rb * 2.5) * rb, 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              var sg = pickEvenArc3(i), ao = sg[0] + (tx - 0.5) * sg[1];
              putPt(out, i, Math.cos(ao) * (i%2?0.52:0.59), Math.sin(ao) * (i%2?0.52:0.59), -0.200);
            } else { var l=i%6; putPt(out,i,Math.cos(l*1.0472)*0.44,Math.sin(l*1.0472)*0.44,0.242); }
          }
          return out;
        }
        if (xlId === 4) {
          // 4 · 4-Tiivaga Autonoomne Droon-Node (4 pöörlevat valget rootorit + oranž kesk-AI tuum, mode 18.0)
          var arms = [[-0.44,0.34],[0.44,0.34],[-0.44,-0.34],[0.44,-0.34]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng(), ax = tx * 6.2832;
            if (i < MAIN_COUNT * 0.30) {
              var am = arms[i % 4];
              putPrismBar3D(out, i, 0, 0, am[0], am[1], 0.018, 0.04, Math.floor(i/4), tx);
            } else if (i < MAIN_COUNT * 0.72) {
              var rm = arms[i % 4];
              if (i % 4 === 0) putPt(out, i, rm[0] + Math.cos(ax) * 0.17, rm[1] + Math.sin(ax) * 0.17, 0.208);
              else { var bA = (Math.floor(i/4)%3)*2.0944; putPt(out, i, rm[0] + Math.cos(bA)*tx*0.16, rm[1] + Math.sin(bA)*tx*0.16, 0.208); }
            } else if (i < MAIN_COUNT * 0.94) {
              putBoxEdge(out, i, 0, 0, 0, 0.13, 0.13, 0.06, i, tx); out[i*3+2] = -0.19;
            } else { var lm = arms[i % 4]; putPt(out, i, lm[0], lm[1], 0.242); }
          }
          return out;
        }
        if (xlId === 5) {
          // 5 · Hõljuv Andme-Katedraal (3-korruseline ulmeline serveritorn + vertikaalsed valguskiired, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng();
            if (i < MAIN_COUNT * 0.56) {
              var lv = i % 3, hw = 0.50 - lv * 0.14, y = -0.34 + lv * 0.28;
              putCorrugatedBox(out, i, 0, y, 0, hw, 0.08, hw * 0.55, Math.floor(i/3), tx);
            } else if (i < MAIN_COUNT * 0.80) {
              var bx = (i % 5 - 2) * 0.16;
              putPt(out, i, bx, -0.46 + tx * 0.96, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, -0.62 + tx * 1.24, -0.46, -0.19);
            } else { var l=i%6; putPt(out,i,-0.35+l*0.14,-0.06,0.242); }
          }
          return out;
        }
        if (xlId === 6) {
          // 6 · Tõuke-Turbiin Jet (14-labaline high-thrust AI turbiin + oranžid järelpõleti rõngad, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng(), ax = tx * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              var rr = (i % 3 === 0 ? 0.52 : (i % 3 === 1 ? 0.44 : 0.38));
              putPt(out, i, Math.cos(ax) * rr, Math.sin(ax) * rr, (i%3 - 1) * 0.09);
            } else if (i < MAIN_COUNT * 0.72) {
              var bl = i % 14, rb = 0.09 + tx * 0.30;
              putPt(out, i, Math.cos(bl * 0.4488 + rb * 3.1) * rb, Math.sin(bl * 0.4488 + rb * 3.1) * rb, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, Math.cos(ax) * (i%2?0.58:0.32), Math.sin(ax) * (i%2?0.58:0.32), -0.19);
            } else { var l=i%8; putPt(out,i,Math.cos(l*0.7854)*0.52,Math.sin(l*0.7854)*0.52,0.242); }
          }
          return out;
        }
        if (xlId === 7) {
          // 7 · Kompass-Aju (kaksik-poolkerad + keskel rahulikult pöörlev valge güroskoobisihik, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng(), ax = tx * 6.2832;
            if (i < MAIN_COUNT * 0.44) {
              var hm = i % 2 ? 1 : -1;
              var lat = (tx - 0.5) * 2.5;
              putPt(out, i, hm * (0.06 + Math.abs(Math.cos(lat)) * 0.42), Math.sin(lat) * 0.38, Math.sin(tx * 18.0) * 0.14);
            } else if (i < MAIN_COUNT * 0.74) {
              var sp = (i % 6) * 1.0472;
              putPt(out, i, Math.cos(sp) * (0.06 + tx * 0.24), Math.sin(sp) * (0.06 + tx * 0.24), 0.224);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, Math.cos(ax) * 0.58, Math.sin(ax) * 0.58, -0.19);
            } else { var l=i%4; putPt(out,i,Math.cos(l*1.5708)*0.48,Math.sin(l*1.5708)*0.48,0.242); }
          }
          return out;
        }
        if (xlId === 8) {
          // 8 · 3D DNA-Rack (vertikaalne serveriraam + sees keerdus topeltheeliks AI-tuum, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng();
            if (i < MAIN_COUNT * 0.36) {
              putBoxEdge(out, i, 0, 0, 0, 0.36, 0.52, 0.20, i, tx);
            } else if (i < MAIN_COUNT * 0.76) {
              var st = i % 2 ? Math.PI : 0.0;
              var y = (tx - 0.5) * 0.94;
              var a = tx * 12.56 + st;
              putPt(out, i, Math.cos(a) * 0.22, y, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, (i%2?-0.36:0.36), (tx-0.5)*1.0, -0.19);
            } else { var l=i%8; putPt(out,i,0.30,-0.40+l*0.114,0.242); }
          }
          return out;
        }
        if (xlId === 9) {
          // 9 · Satelliit-Uplink (paraboolantenn + 2 LIVE tiirlevat telemeetriaorbiiti, mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tx = rng(), ax = tx * 6.2832;
            if (i < MAIN_COUNT * 0.54) {
              var rD = tx * 0.44;
              putPt(out, i, Math.cos(ax) * rD, -0.22 + rD * rD * 1.45, Math.sin(ax) * rD);
            } else {
              var o = i % 2, r = o ? 0.78 : 0.65, tl = o ? -0.52 : 0.48;
              putPt(out, i, Math.cos(ax) * r, Math.sin(ax) * r * Math.cos(tl), Math.sin(ax) * r * Math.sin(tl));
            }
          }
          return out;
        }
        // 10 · 4D Tesseract & Valge Täht-Tuum (mode 22.0)
        var tv10 = [];
        for (var a1=-1;a1<=1;a1+=2) for (var b1=-1;b1<=1;b1+=2) for (var c1=-1;c1<=1;c1+=2) tv10.push([a1,b1,c1]);
        var te10 = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
        for (i = 0; i < MAIN_COUNT; i++) {
          var tx = rng();
          if (i < MAIN_COUNT * 0.30) {
            var ov=[[0,0.24,0],[0,-0.24,0],[0.22,0,0],[-0.22,0,0],[0,0,0.22],[0,0,-0.22]],oe=[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i%12];
            putPt(out,i,ov[oe[0]][0]+(ov[oe[1]][0]-ov[oe[0]][0])*tx,ov[oe[0]][1]+(ov[oe[1]][1]-ov[oe[0]][1])*tx,ov[oe[0]][2]+(ov[oe[1]][2]-ov[oe[0]][2])*tx);
          } else {
            var e = te10[i % 12], s = (i % 24 < 12 ? 0.50 : 0.36);
            putPt(out,i,(tv10[e[0]][0]+(tv10[e[1]][0]-tv10[e[0]][0])*tx)*s,(tv10[e[0]][1]+(tv10[e[1]][1]-tv10[e[0]][1])*tx)*s,(tv10[e[0]][2]+(tv10[e[1]][2]-tv10[e[0]][2])*tx)*s);
          }
        }
        return out;
      }

      if (shape.indexOf("safe10-") === 0) {
        var sfId = parseInt(shape.slice(7), 10) || 1;
        for (i = 0; i < MAIN_COUNT; i++) {
          var ts = rng(), as = ts * 6.2832;
          if (i < MAIN_COUNT * 0.28) {
            // Sama armastatud 4-nurkne 3D prisma-seifiraam (lilla #a89cf5)
            var cn = i % 4, sxS = (cn % 2 === 0 ? -1 : 1), syS = (cn < 2 ? 1 : -1);
            if (Math.floor(i / 4) % 2 === 0) putPrismBar3D(out, i, sxS * 0.72, syS * 0.50, sxS * 0.46, syS * 0.50, 0.017, 0.075, Math.floor(i / 8), ts);
            else putPrismBar3D(out, i, sxS * 0.72, syS * 0.50, sxS * 0.72, syS * 0.24, 0.017, 0.075, Math.floor(i / 8), ts);
          } else if (i >= MAIN_COUNT * 0.68 && i < MAIN_COUNT * 0.94) {
            // Sama 3 vastupäeva pöörlevat ühtlast oranži šifri-segmenti (z = -0.200)
            var sg = pickEvenArc3(i);
            var ao = sg[0] + (ts - 0.5) * sg[1];
            if (i % 4 === 0) {
              var tks = sg[0] + ((Math.floor(rng() * 9) / 8.0) - 0.5) * sg[1];
              putPt(out, i, Math.cos(tks) * (0.40 + ts * 0.06), Math.sin(tks) * (0.40 + ts * 0.06), -0.200);
            } else {
              putPt(out, i, Math.cos(ao) * (i % 2 === 0 ? 0.40 : 0.46), Math.sin(ao) * (i % 2 === 0 ? 0.40 : 0.46), -0.200);
            }
          } else if (i >= MAIN_COUNT * 0.94) {
            var cl = i % 4;
            putPt(out, i, (cl % 2 === 0 ? -0.65 : 0.65), (cl < 2 ? 0.44 : -0.44), 0.242);
          } else {
            // 10 ERINEVAT päripäeva pöörlevat säravvalget sisetuuma (z = 0.210, R <= 0.30)
            if (sfId === 1) {
              // 1 · Siinus-Võre (kaarduv laine-ruudustik ümara raami sees)
              var rW1 = 0.30;
              if (i % 6 === 0) putPt(out, i, Math.cos(as) * rW1, Math.sin(as) * rW1, 0.210);
              else {
                var lnW = ((Math.floor(i / 2) % 7) - 3) * 0.082;
                var msW = Math.sqrt(Math.max(0.001, rW1 * rW1 - lnW * lnW));
                var uW = (ts * 2.0 - 1.0) * msW;
                var wv = Math.sin(uW * 12.0) * 0.018;
                if (i % 2 === 0) putPt(out, i, uW, lnW + wv, 0.210);
                else putPt(out, i, lnW + wv, uW, 0.210);
              }
            } else if (sfId === 2) {
              // 2 · 8-Haruline Täht & Rõngas
              var st = i % 8, sAng = st * 0.7854;
              if (i % 4 === 0) putPt(out, i, Math.cos(as) * (i % 8 === 0 ? 0.29 : 0.13), Math.sin(as) * (i % 8 === 0 ? 0.29 : 0.13), 0.210);
              else {
                var rL2 = (st % 2 === 0 ? 0.29 : 0.19) * ts;
                putPt(out, i, Math.cos(sAng) * rL2, Math.sin(sAng) * rL2, 0.210);
              }
            } else if (sfId === 3) {
              // 3 · 3 Pesastatud Kuusnurka & Kodarad
              var rH3 = [0.10, 0.20, 0.30][i % 3];
              var h3i = Math.floor(i / 3) % 6, a3a = h3i * 1.0472, a3b = (h3i + 1) * 1.0472;
              if (i % 7 === 0) putPt(out, i, Math.cos(a3a) * (0.06 + ts * 0.24), Math.sin(a3a) * (0.06 + ts * 0.24), 0.210);
              else putPt(out, i, (Math.cos(a3a) + (Math.cos(a3b) - Math.cos(a3a)) * ts) * rH3, (Math.sin(a3a) + (Math.sin(a3b) - Math.sin(a3a)) * ts) * rH3, 0.210);
            } else if (sfId === 4) {
              // 4 · 12-Sõlmeline AI Sünapsivõrk
              var nA = i % 12, nB = (nA + 1 + (Math.floor(i / 12) % 4)) % 12;
              var rA = (nA % 2 === 0 ? 0.28 : 0.14), rB = (nB % 2 === 0 ? 0.28 : 0.14);
              var ax = Math.cos(nA * 0.5236) * rA, ay = Math.sin(nA * 0.5236) * rA;
              var bx = Math.cos(nB * 0.5236) * rB, by = Math.sin(nB * 0.5236) * rB;
              if (i % 4 === 0) putPt(out, i, ax + Math.cos(as) * 0.024, ay + Math.sin(as) * 0.024, 0.210);
              else putPt(out, i, ax + (bx - ax) * ts, ay + (by - ay) * ts, 0.210);
            } else if (sfId === 5) {
              // 5 · 3-Haruline Spiraal-Galaktika
              var arm5 = i % 3;
              var u5 = ts;
              var a5 = arm5 * 2.0944 + u5 * 3.8;
              var r5 = 0.03 + u5 * 0.27;
              putPt(out, i, Math.cos(a5) * r5, Math.sin(a5) * r5, 0.210);
            } else if (sfId === 6) {
              // 6 · 10-Labaga Aksiaal-Turbiin
              if (i % 5 === 0) putPt(out, i, Math.cos(as) * (i % 10 === 0 ? 0.06 : 0.29), Math.sin(as) * (i % 10 === 0 ? 0.06 : 0.29), 0.210);
              else {
                var bl6 = i % 10, rb6 = 0.06 + ts * 0.225;
                putPt(out, i, Math.cos(bl6 * 0.6283 + rb6 * 2.7) * rb6, Math.sin(bl6 * 0.6283 + rb6 * 2.7) * rb6, 0.210);
              }
            } else if (sfId === 7) {
              // 7 · 8-Kodaraga Seifiratas & Lukusüdamik
              if (i % 3 === 0) {
                var sp7 = (Math.floor(i / 3) % 8) * 0.7854;
                putPt(out, i, Math.cos(sp7) * (0.09 + ts * 0.20), Math.sin(sp7) * (0.09 + ts * 0.20), 0.210);
              } else {
                var r7s = (i % 2 === 0 ? 0.09 : (0.29 + (Math.sin(as * 12.0) > 0.0 ? 0.02 : 0.0)));
                putPt(out, i, Math.cos(as) * r7s, Math.sin(as) * r7s, 0.210);
              }
            } else if (sfId === 8) {
              // 8 · Kvant-Aatom (3 ristuvat ellipsit + tuum)
              var o8 = i % 3;
              if (i % 9 === 0) putPt(out, i, Math.cos(as) * 0.06 * Math.sqrt(rng()), Math.sin(as) * 0.06 * Math.sqrt(rng()), 0.210);
              else {
                var oa8 = o8 * 1.0472;
                var ex = Math.cos(as) * 0.30, ey = Math.sin(as) * 0.11;
                putPt(out, i, ex * Math.cos(oa8) - ey * Math.sin(oa8), ex * Math.sin(oa8) + ey * Math.cos(oa8), 0.210);
              }
            } else if (sfId === 9) {
              // 9 · Kood-Sümbol </> Sihikurõnga Sees
              if (i % 4 === 0) putPt(out, i, Math.cos(as) * 0.30, Math.sin(as) * 0.30, 0.210);
              else {
                var sg9 = i % 5;
                var pts9 = [[-0.09,0.12,-0.22,0],[-0.22,0,-0.09,-0.12],[-0.04,-0.15,0.04,0.15],[0.09,0.12,0.22,0],[0.22,0,0.09,-0.12]][sg9];
                putPt(out, i, pts9[0] + (pts9[2] - pts9[0]) * ts, pts9[1] + (pts9[3] - pts9[1]) * ts, 0.210);
              }
            } else {
              // 10 · Concentric Radar & Pulss-Rist
              if (i % 4 === 0) {
                var cr10 = [0.09, 0.19, 0.29][Math.floor(i / 4) % 3];
                putPt(out, i, Math.cos(as) * cr10, Math.sin(as) * cr10, 0.210);
              } else {
                var ax10 = (i % 2 === 0);
                var v10 = (ts * 2.0 - 1.0) * 0.29;
                putPt(out, i, ax10 ? v10 : 0.0, ax10 ? 0.0 : v10, 0.210);
              }
            }
          }
        }
        return out;
      }

      if (shape.indexOf("ha20-") === 0) {
        var h20 = parseInt(shape.slice(5), 10) || 1;
        var hmTiny = [[0,0.18],[0.18,0.02],[0.13,0.02],[0.13,-0.16],[-0.13,-0.16],[-0.13,0.02],[-0.18,0.02]];
        if (h20 === 1) {
          // 1 · Seif-Termostaat (4 nurka + valge pöörlev kraadiskaala + 3 oranži kaart, mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.28) { var c = i % 4, sx = c%2?1:-1, sy = c<2?1:-1; if (Math.floor(i/4)%2) putPrismBar3D(out,i,sx*0.68,sy*0.46,sx*0.46,sy*0.46,0.015,0.06,i,th); else putPrismBar3D(out,i,sx*0.68,sy*0.46,sx*0.68,sy*0.24,0.015,0.06,i,th); }
            else if (i < MAIN_COUNT * 0.64) { if (i%3===0) putPt(out,i,Math.cos(ah)*0.27,Math.sin(ah)*0.27,0.210); else { var tk=(Math.floor(i/3)%24)*0.2618; putPt(out,i,Math.cos(tk)*(0.18+th*0.09),Math.sin(tk)*(0.18+th*0.09),0.210); } }
            else if (i < MAIN_COUNT * 0.94) { var s = pickEvenArc3(i), ao = s[0]+(th-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.39:0.45),Math.sin(ao)*(i%2?0.39:0.45),-0.200); }
            else { var cl = i % 4; putPt(out,i,cl%2?0.62:-0.62,cl<2?0.40:-0.40,0.242); }
          }
          return out;
        }
        if (h20 === 2) {
          // 2 · Nutikell & Automaatika Sihverplaat (mode 18)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.42) { putPt(out,i,Math.cos(ah)*0.48,Math.sin(ah)*0.48,i%2?0.05:-0.05); if (i%5===0) { var tka=(Math.floor(i/5)%12)*0.5236; putPt(out,i,Math.cos(tka)*(0.38+th*0.09),Math.sin(tka)*(0.38+th*0.09),0.0); } }
            else if (i < MAIN_COUNT * 0.72) { var isH=i%2===0; putPt(out,i,isH?Math.cos(0.4)*th*0.24:Math.cos(1.9)*th*0.36,isH?Math.sin(0.4)*th*0.24:Math.sin(1.9)*th*0.36,0.224); }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,Math.cos(ah)*0.56,Math.sin(ah)*0.56,-0.19); }
            else { var l=i%12; putPt(out,i,Math.cos(l*0.5236)*0.48,Math.sin(l*0.5236)*0.48,0.242); }
          }
          return out;
        }
        if (h20 === 3) {
          // 3 · Smart Plug & Voolumõõdik (mode 19)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.42) { putBoxEdge(out,i,0,0,0,0.40,0.40,0.14,i,th); }
            else if (i < MAIN_COUNT * 0.70) { if (i%3===0) putPt(out,i,Math.cos(ah)*0.24,Math.sin(ah)*0.24,0.208); else { var px=i%2?-0.11:0.11; putPt(out,i,px+Math.cos(ah)*0.055,Math.sin(ah)*0.055,0.208); } }
            else if (i < MAIN_COUNT * 0.94) { var x3=-0.76+th*1.52; putPt(out,i,x3,Math.sin(th*12.56)*0.08,-0.19); }
            else { putPt(out,i,0,0.28,0.242); }
          }
          return out;
        }
        if (h20 === 4) {
          // 4 · 3D Maja-Kardaan (mode 24: valge maja pöörleb + 3 oranži kaart)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.30) { putPt(out,i,Math.cos(ah)*0.54,Math.sin(ah)*0.54,0.0); }
            else if (i < MAIN_COUNT * 0.64) { var k=i%hmTiny.length,a=hmTiny[k],b=hmTiny[(k+1)%hmTiny.length]; putPt(out,i,(a[0]+(b[0]-a[0])*th)*1.35,(a[1]+(b[1]-a[1])*th)*1.35,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(th-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.39:0.45),Math.sin(ao)*(i%2?0.39:0.45),-0.200); }
            else { var l=i%6; putPt(out,i,Math.cos(l*1.0472)*0.54,Math.sin(l*1.0472)*0.54,0.242); }
          }
          return out;
        }
        if (h20 === 5) {
          // 5 · Nutikodu Aatom (mode 20: maja + 2 LIVE tiirlevat orbiiti)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.54) { var k=i%hmTiny.length,a=hmTiny[k],b=hmTiny[(k+1)%hmTiny.length]; putPrismBar3D(out,i,a[0]*1.7,a[1]*1.7,b[0]*1.7,b[1]*1.7,0.018,0.10,Math.floor(i/7),th); }
            else { var o=i%2,r=o?0.78:0.65,tl=o?-0.52:0.48; putPt(out,i,Math.cos(ah)*r,Math.sin(ah)*r*Math.cos(tl),Math.sin(ah)*r*Math.sin(tl)); }
          }
          return out;
        }
        if (h20 === 6) {
          // 6 · Kuup-Hub & Pöörlev Valge Südamik (mode 22)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng();
            if (i < MAIN_COUNT * 0.30) { putBoxEdge(out,i,0,0,0,0.14,0.14,0.14,i,th); }
            else { putBoxEdge(out,i,0,0,0,0.44,0.44,0.38,i,th); var p=rotY3(out[i*3],out[i*3+1],out[i*3+2],0.58); putPt(out,i,p[0],p[1],p[2]); }
          }
          return out;
        }
        if (h20 === 7) {
          // 7 · Nutikas LED-Paneel & Pöörlev Värviratas (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.30) { var h=i%6,a1=h*1.0472,a2=(h+1)*1.0472; putPt(out,i,(Math.cos(a1)+(Math.cos(a2)-Math.cos(a1))*th)*0.56,(Math.sin(a1)+(Math.sin(a2)-Math.sin(a1))*th)*0.56,0.0); }
            else if (i < MAIN_COUNT * 0.64) { var sp=(i%12)*0.5236; putPt(out,i,Math.cos(sp)*(0.08+th*0.24),Math.sin(sp)*(0.08+th*0.24),0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(th-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.39:0.45),Math.sin(ao)*(i%2?0.39:0.45),-0.200); }
            else { var l=i%6; putPt(out,i,Math.cos(l*1.0472)*0.56,Math.sin(l*1.0472)*0.56,0.242); }
          }
          return out;
        }
        if (h20 === 8) {
          // 8 · Robotniiduki / Tolmuimeja LiDAR Radar (mode 18)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.44) { var rr=i%3===0?0.48:(i%3===1?0.36:0.14); putPt(out,i,Math.cos(ah)*rr,Math.sin(ah)*rr,0.0); }
            else if (i < MAIN_COUNT * 0.72) { var bm=(i%2)*3.1416+(rng()-0.5)*0.22; putPt(out,i,Math.cos(bm)*th*0.46,Math.sin(bm)*th*0.46,0.208); }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,Math.cos(ah)*0.56,Math.sin(ah)*0.56,-0.19); }
            else { var l=i%4; putPt(out,i,Math.cos(l*1.5708)*0.48,Math.sin(l*1.5708)*0.48,0.242); }
          }
          return out;
        }
        if (h20 === 9) {
          // 9 · Kütte- & Veeboiler / Soojuspump (mode 19)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.48) { var y=-0.42+th*0.84; var rr=0.30; putPt(out,i,Math.cos(ah)*rr,y,Math.sin(ah)*rr*0.45); }
            else if (i < MAIN_COUNT * 0.74) { putPt(out,i,Math.cos(th*18.85)*0.18,-0.32+th*0.64,0.208); }
            else if (i < MAIN_COUNT * 0.94) { var s=i%2?-1:1; putPt(out,i,s*(0.31+th*0.26),s*0.22,-0.19); }
            else { putPt(out,i,0.22,0.34,0.242); }
          }
          return out;
        }
        if (h20 === 10) {
          // 10 · 3-Rõngaline Energia-Kompass (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.30) { putPt(out,i,Math.cos(ah)*0.52,Math.sin(ah)*0.52,0.0); }
            else if (i < MAIN_COUNT * 0.64) { var o=i%3,a=o*2.0944+th*2.2; putPt(out,i,Math.cos(a)*(0.12+th*0.20),Math.sin(a)*(0.12+th*0.20),0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(th-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.39:0.45),Math.sin(ao)*(i%2?0.39:0.45),-0.200); }
            else { var l=i%3; putPt(out,i,Math.cos(l*2.0944)*0.52,Math.sin(l*2.0944)*0.52,0.242); }
          }
          return out;
        }
        if (h20 === 11) {
          // 11 · Nutikodu Võrgustik / Mesh-Sfäär (mode 20)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.56) { var lat=((i%7)/6-0.5)*2.5; putPt(out,i,Math.cos(lat)*Math.cos(ah)*0.44,Math.sin(lat)*0.44,Math.cos(lat)*Math.sin(ah)*0.44); }
            else { var o=i%2,r=o?0.78:0.65,tl=o?-0.60:0.42; putPt(out,i,Math.cos(ah)*r,Math.sin(ah)*r*Math.cos(tl),Math.sin(ah)*r*Math.sin(tl)); }
          }
          return out;
        }
        if (h20 === 12) {
          // 12 · Püramiidi-Andur & Pöörlev Valge Teemant (mode 22)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng();
            if (i < MAIN_COUNT * 0.32) { var ov=[[0,0.22,0],[0,-0.22,0],[0.2,0,0],[-0.2,0,0],[0,0,0.2],[0,0,-0.2]],oe=[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i%12]; putPt(out,i,ov[oe[0]][0]+(ov[oe[1]][0]-ov[oe[0]][0])*th,ov[oe[0]][1]+(ov[oe[1]][1]-ov[oe[0]][1])*th,ov[oe[0]][2]+(ov[oe[1]][2]-ov[oe[0]][2])*th); }
            else { var pv=[[0,0.52,0],[-0.46,-0.34,0.34],[0.46,-0.34,0.34],[0.46,-0.34,-0.34],[-0.46,-0.34,-0.34]],pe=[[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1]][i%8]; putPt(out,i,pv[pe[0]][0]+(pv[pe[1]][0]-pv[pe[0]][0])*th,pv[pe[0]][1]+(pv[pe[1]][1]-pv[pe[0]][1])*th,pv[pe[0]][2]+(pv[pe[1]][2]-pv[pe[0]][2])*th); }
          }
          return out;
        }
        if (h20 === 13) {
          // 13 · Aknaluugi / Ruloo HUD-Juhtimine (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.32) { putBoxEdge(out,i,0,0,0,0.40,0.42,0.06,i,th); }
            else if (i < MAIN_COUNT * 0.64) { var sl=i%7,y=-0.22+sl*0.072; putPt(out,i,(th-0.5)*0.48,y,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(th-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.50:0.56),Math.sin(ao)*(i%2?0.50:0.56),-0.200); }
            else { var c=i%4; putPt(out,i,c%2?0.40:-0.40,c<2?0.42:-0.42,0.242); }
          }
          return out;
        }
        if (h20 === 14) {
          // 14 · Päikesepaneeli & Tuulegeneraatori Duo (mode 18)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.34) { putPt(out,i,0,-0.46+th*0.64,0.0); }
            else if (i < MAIN_COUNT * 0.68) { var bl=i%3,ba=bl*2.0944; putPt(out,i,Math.cos(ba)*th*0.42,0.18+Math.sin(ba)*th*0.42,0.224); }
            else if (i < MAIN_COUNT * 0.94) { putPt(out,i,-0.52+th*1.04,-0.44+((i%4)/3)*0.08,-0.19); }
            else { putPt(out,i,0,0.18,0.242); }
          }
          return out;
        }
        if (h20 === 15) {
          // 15 · Wi-Fi Ruuter & 4 Antenni Signaalivoog (mode 19)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.38) { putCorrugatedBox(out,i,0,-0.24,0,0.44,0.075,0.16,i,th); }
            else if (i < MAIN_COUNT * 0.56) { var ant=i%4,ax=[-0.36,-0.12,0.12,0.36][ant]; putPt(out,i,ax,-0.16+th*0.42,0.0); }
            else if (i < MAIN_COUNT * 0.92) { var rA=(i%3),rr=0.16+rA*0.14; var a=-1.0+th*2.0; putPt(out,i,Math.sin(a)*rr,0.12+Math.cos(a)*rr,rA===1?-0.19:0.208); }
            else { var l=i%6; putPt(out,i,-0.32+l*0.128,-0.24,0.242); }
          }
          return out;
        }
        if (h20 === 16) {
          // 16 · Home Assistant Sõõr-Logo (pöörlev puu + 3 oranži kaart, mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.32) { putPt(out,i,Math.cos(ah)*0.52,Math.sin(ah)*0.52,0.0); }
            else if (i < MAIN_COUNT * 0.64) { var br=i%3; if (br===0) putPt(out,i,0,-0.24+th*0.48,0.210); else if (br===1) putPt(out,i,-th*0.22,-0.02+th*0.20,0.210); else putPt(out,i,th*0.22,0.02+th*0.18,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(th-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.39:0.45),Math.sin(ao)*(i%2?0.39:0.45),-0.200); }
            else { var l=i%3; putPt(out,i,l===0?0:(l===1?-0.22:0.22),l===0?0.24:0.18,0.242); }
          }
          return out;
        }
        if (h20 === 17) {
          // 17 · Nutika Kodu Helisüsteem & 2 Orbiiti (mode 20)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.54) { var b=i%7,bx=-0.36+b*0.12,bh=[0.18,0.34,0.26,0.44,0.30,0.38,0.20][b]; putPt(out,i,bx,(th-0.5)*bh,0.0); }
            else { var o=i%2,r=o?0.78:0.65,tl=o?-0.52:0.46; putPt(out,i,Math.cos(ah)*r,Math.sin(ah)*r*Math.cos(tl),Math.sin(ah)*r*Math.sin(tl)); }
          }
          return out;
        }
        if (h20 === 18) {
          // 18 · Küber-Rõngas & Pöörlev Valge Täht (mode 22)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.30) { var t1=[[0.18,0.18,0.18],[0.18,-0.18,-0.18],[-0.18,0.18,-0.18],[-0.18,-0.18,0.18]],te=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]][i%6]; putPt(out,i,t1[te[0]][0]+(t1[te[1]][0]-t1[te[0]][0])*th,t1[te[0]][1]+(t1[te[1]][1]-t1[te[0]][1])*th,t1[te[0]][2]+(t1[te[1]][2]-t1[te[0]][2])*th); }
            else { var u=ah,v=(i%4)*1.5708+u*3.0,rm=0.46+Math.cos(v)*0.08; putPt(out,i,Math.cos(u)*rm,Math.sin(u)*rm,Math.sin(v)*0.08); }
          }
          return out;
        }
        if (h20 === 19) {
          // 19 · Nutikas Vesi / Niisutussüsteemi Klapp (mode 24)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th = rng(), ah = th * 6.2832;
            if (i < MAIN_COUNT * 0.32) { putPt(out,i,Math.cos(ah)*0.52,Math.sin(ah)*0.52,0.0); }
            else if (i < MAIN_COUNT * 0.64) { var tD=th*6.2832; putPt(out,i,Math.sin(tD)*Math.pow(Math.sin(tD*0.5),1.2)*0.22,-0.18+Math.cos(tD)*0.22,0.210); }
            else if (i < MAIN_COUNT * 0.94) { var s=pickEvenArc3(i),ao=s[0]+(th-0.5)*s[1]; putPt(out,i,Math.cos(ao)*(i%2?0.39:0.45),Math.sin(ao)*(i%2?0.39:0.45),-0.200); }
            else { var l=i%4; putPt(out,i,Math.cos(l*1.5708)*0.52,Math.sin(l*1.5708)*0.52,0.242); }
          }
          return out;
        }
        // 20 · Koduautomaatika Kronograaf-Sihik (mode 18)
        for (i = 0; i < MAIN_COUNT; i++) {
          var th = rng(), ah = th * 6.2832;
          if (i < MAIN_COUNT * 0.44) { var rr=i%2?0.48:0.36; putPt(out,i,Math.cos(ah)*rr,Math.sin(ah)*rr,0.0); }
          else if (i < MAIN_COUNT * 0.72) { var sp=(i%8)*0.7854; putPt(out,i,Math.cos(sp)*(0.08+th*0.26),Math.sin(sp)*(0.08+th*0.26),0.224); }
          else if (i < MAIN_COUNT * 0.94) { putPt(out,i,Math.cos(ah)*0.58,Math.sin(ah)*0.58,-0.19); }
          else { var l=i%8; putPt(out,i,Math.cos(l*0.7854)*0.48,Math.sin(l*0.7854)*0.48,0.242); }
        }
        return out;
      }

      if (shape.indexOf("nlab10-") === 0) {
        var nlId = parseInt(shape.slice(7), 10) || 1;
        if (nlId === 1) {
          // 1 · Privaat-AI Seif & Ränivahvli Tuum (4 lillat 3D nurgaraami + pöörlev valge ränivahvli kiibiruudustik & laser-sihik + vastupäeva 3 oranži šifrikaart + nurga-LED-id, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn1 = rng(), an1 = tn1 * 6.2832;
            if (i < MAIN_COUNT * 0.28) {
              // 4 teravat 3D prisma-nurgaraami
              var cn1 = i % 4;
              var sx1 = (cn1 % 2 === 0 ? -1 : 1), sy1 = (cn1 < 2 ? 1 : -1);
              if (Math.floor(i / 4) % 2 === 0) putPrismBar3D(out, i, sx1 * 0.72, sy1 * 0.50, sx1 * 0.46, sy1 * 0.50, 0.017, 0.075, Math.floor(i / 8), tn1);
              else putPrismBar3D(out, i, sx1 * 0.72, sy1 * 0.50, sx1 * 0.72, sy1 * 0.24, 0.017, 0.075, Math.floor(i / 8), tn1);
            } else if (i < MAIN_COUNT * 0.68) {
              // Keskel pöörlev säravvalge 300mm AI ränivahvel (ringi lõigatud kiibiruudustik + välisvõru, z = 0.210)
              var rWf = 0.30;
              if (i % 7 === 0) {
                putPt(out, i, Math.cos(an1) * rWf, Math.sin(an1) * rWf, 0.210);
              } else if (i % 7 === 1) {
                // Kiirgav laserkriips üle vahvli
                var lAng = (Math.floor(i / 7) % 3) * 2.0944;
                putPt(out, i, Math.cos(lAng) * (tn1 * 2.0 - 1.0) * rWf, Math.sin(lAng) * (tn1 * 2.0 - 1.0) * rWf, 0.210);
              } else {
                var ln1 = ((Math.floor(i / 2) % 9) - 4) * 0.064;
                var maxSp1 = Math.sqrt(Math.max(0.001, rWf * rWf - ln1 * ln1));
                var u1w = (tn1 * 2.0 - 1.0) * maxSp1;
                if (i % 2 === 0) putPt(out, i, u1w, ln1, 0.210);
                else putPt(out, i, ln1, u1w, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              // Vastupäeva pöörlevad 3 ühtlast oranži šifri-segmenti (z = -0.200)
              var sg1 = pickEvenArc3(i);
              var a1o = sg1[0] + (tn1 - 0.5) * sg1[1];
              if (i % 4 === 0) {
                var tk1s = sg1[0] + ((Math.floor(rng() * 9) / 8.0) - 0.5) * sg1[1];
                putPt(out, i, Math.cos(tk1s) * (0.40 + tn1 * 0.06), Math.sin(tk1s) * (0.40 + tn1 * 0.06), -0.200);
              } else {
                putPt(out, i, Math.cos(a1o) * (i % 2 === 0 ? 0.40 : 0.46), Math.sin(a1o) * (i % 2 === 0 ? 0.40 : 0.46), -0.200);
              }
            } else {
              var cl1 = i % 4;
              putPt(out, i, (cl1 % 2 === 0 ? -0.65 : 0.65), (cl1 < 2 ? 0.44 : -0.44), 0.242);
            }
          }
          return out;
        }
        if (nlId === 2) {
          // 2 · Sünaps-Labürint & Kvant-Chip (kuusnurkne kiibikorpus + keskel pöörlev valge optiline ristvõre + vaseoranžid PCB voolurajad, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn2 = rng(), an2 = tn2 * 6.2832;
            if (i < MAIN_COUNT * 0.36) {
              var h2i = i % 6, ha2 = h2i * 1.0472, hb2 = (h2i + 1) * 1.0472;
              putPrismBar3D(out, i, Math.cos(ha2) * 0.48, Math.sin(ha2) * 0.48, Math.cos(hb2) * 0.48, Math.sin(hb2) * 0.48, 0.016, 0.07, Math.floor(i / 6), tn2);
            } else if (i < MAIN_COUNT * 0.68) {
              // Keskel pöörlev valge sünapsi-labürint (3 kontsentrilist kuusnurka + sihikujooned, z = 0.224)
              if (i % 4 === 0) {
                var sx2a = (Math.floor(i / 4) % 6) * 1.0472;
                putPt(out, i, Math.cos(sx2a) * (0.06 + tn2 * 0.26), Math.sin(sx2a) * (0.06 + tn2 * 0.26), 0.224);
              } else {
                var rHex = [0.11, 0.20, 0.29][i % 3];
                var h2b = Math.floor(i / 3) % 6, a2a = h2b * 1.0472, a2b = (h2b + 1) * 1.0472;
                putPt(out, i, (Math.cos(a2a) + (Math.cos(a2b) - Math.cos(a2a)) * tn2) * rHex, (Math.sin(a2a) + (Math.sin(a2b) - Math.sin(a2a)) * tn2) * rHex, 0.224);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              // 12 diagonaalset vaseoranži optilist PCB-rada välisküljel (z = -0.19)
              var tr2 = i % 12, tAng2 = tr2 * 0.5236;
              var rOut2 = 0.49 + tn2 * (tr2 % 2 === 0 ? 0.22 : 0.14);
              putPt(out, i, Math.cos(tAng2) * rOut2, Math.sin(tAng2) * rOut2, -0.19);
            } else {
              var l2n = i % 6, la2n = l2n * 1.0472;
              putPt(out, i, Math.cos(la2n) * 0.48, Math.sin(la2n) * 0.48, 0.242);
            }
          }
          return out;
        }
        if (nlId === 3) {
          // 3 · Topelt-Ränivahvel & Seifi-Uks (ruumiline ümmargune pank-seifi raam + pöörlev valge die-matrix tuum + vastupäeva 3 oranži lukustuskaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn3 = rng(), an3 = tn3 * 6.2832;
            if (i < MAIN_COUNT * 0.30) {
              // Kahekordne 3D seifiraam
              var zR3 = (i % 2 === 0 ? 0.08 : -0.08);
              putPt(out, i, Math.cos(an3) * 0.54, Math.sin(an3) * 0.54, zR3);
              if (i % 9 === 0) {
                var pAng = (Math.floor(i / 9) % 12) * 0.5236;
                putPt(out, i, Math.cos(pAng) * 0.54, Math.sin(pAng) * 0.54, (tn3 - 0.5) * 0.16);
              }
            } else if (i < MAIN_COUNT * 0.64) {
              // Päripäeva pöörlev valge die-ruudustik (6x6 kiibid, lõigatud R=0.28 ringi, z = 0.210)
              var ln3 = ((Math.floor(i / 2) % 7) - 3) * 0.082;
              var maxSp3 = Math.sqrt(Math.max(0.001, 0.28 * 0.28 - ln3 * ln3));
              var u3w = (tn3 * 2.0 - 1.0) * maxSp3;
              if (i % 2 === 0) putPt(out, i, u3w, ln3, 0.210);
              else putPt(out, i, ln3, u3w, 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              // Vastupäeva pöörlevad 3 oranži lukustuspolti + segmenti (z = -0.200)
              var sg3 = pickEvenArc3(i);
              if (i % 5 === 0) {
                var bAng3 = sg3[0];
                putPt(out, i, Math.cos(bAng3) * (0.31 + tn3 * 0.14), Math.sin(bAng3) * (0.31 + tn3 * 0.14), -0.200);
              } else {
                var a3o = sg3[0] + (tn3 - 0.5) * sg3[1];
                putPt(out, i, Math.cos(a3o) * (i % 2 === 0 ? 0.37 : 0.44), Math.sin(a3o) * (i % 2 === 0 ? 0.37 : 0.44), -0.200);
              }
            } else {
              var l3n = i % 12, la3n = l3n * 0.5236;
              putPt(out, i, Math.cos(la3n) * 0.54, Math.sin(la3n) * 0.54, 0.242);
            }
          }
          return out;
        }
        if (nlId === 4) {
          // 4 · 4-Nurkne FPGA Raam & Rist-Kiirteega Optiline Tuuma-Võrk (mode 19.0: 3D välisraam, säravvalge kiirteevõrk keskel, vaseoranžid I/O pin-id)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn4 = rng();
            if (i < MAIN_COUNT * 0.36) {
              putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.46, 0.46, 0.09, i, tn4);
            } else if (i < MAIN_COUNT * 0.70) {
              // Keskel diagonaalne valge optiline X-maatriks (z = 0.208)
              var idx4 = (Math.floor(i / 2) % 9) - 4;
              var off4 = idx4 * 0.075;
              var v4 = (tn4 * 2.0 - 1.0) * (0.34 - Math.abs(off4) * 0.55);
              if (i % 2 === 0) putPt(out, i, off4 + v4 * 0.7, -off4 + v4 * 0.7, 0.208);
              else putPt(out, i, off4 - v4 * 0.7, off4 + v4 * 0.7, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              var sd4 = i % 4, sl4 = (Math.floor(i / 4) % 8 - 3.5) * 0.11;
              var len4 = 0.47 + tn4 * 0.19;
              putPt(out, i, sd4 < 2 ? sl4 : (sd4 === 2 ? -len4 : len4), sd4 >= 2 ? sl4 : (sd4 === 0 ? len4 : -len4), -0.19);
            } else {
              var c4n = i % 4;
              putPt(out, i, (c4n % 2 === 0 ? -0.46 : 0.46), (c4n < 2 ? 0.46 : -0.46), 0.242);
            }
          }
          return out;
        }
        if (nlId === 5) {
          // 5 · Octagon AI Bunker & Vastassuunas Pöörlevad Andme-Rõngad (kaheksanurkne terasraam + pöörlev valge täht-sihik + vastupäeva 3 oranži kaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn5 = rng(), an5 = tn5 * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              var o5i = i % 8, oa5 = o5i * 0.7854 + 0.3927, ob5 = (o5i + 1) * 0.7854 + 0.3927;
              putPrismBar3D(out, i, Math.cos(oa5) * 0.56, Math.sin(oa5) * 0.56, Math.cos(ob5) * 0.56, Math.sin(ob5) * 0.56, 0.015, 0.08, Math.floor(i / 8), tn5);
            } else if (i < MAIN_COUNT * 0.66) {
              // Keskel päripäeva pöörlev valge 8-kiireline optiline kompass-sihik (z = 0.210)
              if (i % 2 === 0) {
                var r5a = (Math.floor(i / 2) % 8) * 0.7854;
                putPt(out, i, Math.cos(r5a) * (0.08 + tn5 * 0.22), Math.sin(r5a) * (0.08 + tn5 * 0.22), 0.210);
              } else {
                var r5c = (i % 4 === 1 ? 0.14 : 0.30);
                putPt(out, i, Math.cos(an5) * r5c, Math.sin(an5) * r5c, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              var sg5 = pickEvenArc3(i);
              var a5o = sg5[0] + (tn5 - 0.5) * sg5[1];
              putPt(out, i, Math.cos(a5o) * (i % 2 === 0 ? 0.38 : 0.44), Math.sin(a5o) * (i % 2 === 0 ? 0.38 : 0.44), -0.200);
            } else {
              var l5n = i % 8, la5n = l5n * 0.7854 + 0.3927;
              putPt(out, i, Math.cos(la5n) * 0.56, Math.sin(la5n) * 0.56, 0.242);
            }
          }
          return out;
        }
        if (nlId === 6) {
          // 6 · Topelt-Rõngas NVMe RAID-Torn (vertikaalne 10-kettaline 3D silinder + ülemine pöörlev valge I/O radar + vasksed PCIe siinid, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn6 = rng(), an6 = tn6 * 6.2832;
            if (i < MAIN_COUNT * 0.48) {
              var dsk6 = i % 7, y6d = -0.34 + dsk6 * 0.105;
              putPt(out, i, Math.cos(an6) * 0.36, y6d, Math.sin(an6) * 0.14);
            } else if (i < MAIN_COUNT * 0.76) {
              // Keskel pöörlev valge radar-ketas (z = 0.224)
              if (i % 3 === 0) putPt(out, i, Math.cos(an6) * 0.26, Math.sin(an6) * 0.26, 0.224);
              else {
                var sp6 = (i % 4) * 1.5708;
                putPt(out, i, Math.cos(sp6) * (0.04 + tn6 * 0.22), Math.sin(sp6) * (0.04 + tn6 * 0.22), 0.224);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              var px6 = (i % 2 === 0 ? -0.44 : 0.44);
              putPt(out, i, px6, -0.36 + tn6 * 0.68, -0.19);
            } else {
              var ld6 = i % 7;
              putPt(out, i, 0.44, -0.34 + ld6 * 0.105, 0.242);
            }
          }
          return out;
        }
        if (nlId === 7) {
          // 7 · 3D Fibonacci AI-Kera & 2 LIVE Tiirlevat Krüpto-Orbiiti (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn7 = rng(), an7 = tn7 * 6.2832;
            if (i < MAIN_COUNT * 0.56) {
              var ga7 = i * 2.39996, y7 = 1 - (i / (MAIN_COUNT * 0.56)) * 2, r7 = Math.sqrt(Math.max(0, 1 - y7 * y7));
              var rS7 = (i % 3 === 0 ? 0.44 : 0.36);
              putPt(out, i, Math.cos(ga7) * r7 * rS7, y7 * rS7, Math.sin(ga7) * r7 * rS7);
            } else if (i < MAIN_COUNT * 0.92) {
              var ob7n = i % 2, r7o = (ob7n === 0 ? 0.64 : 0.77), tl7o = (ob7n === 0 ? 0.52 : -0.58);
              putPt(out, i, Math.cos(an7) * r7o, Math.sin(an7) * r7o * Math.cos(tl7o), Math.sin(an7) * r7o * Math.sin(tl7o));
            } else {
              var s7 = i % 4, o7 = (s7 >= 2), rs7 = o7 ? 0.77 : 0.64, tls7 = o7 ? -0.58 : 0.52;
              var as7 = (s7 % 2) * Math.PI + (o7 ? 0.8 : 0.2);
              var p7s = Math.acos(1 - 2 * rng()), q7s = rng() * 6.283, rr7s = 0.028 * Math.cbrt(rng());
              putPt(out, i, Math.cos(as7) * rs7 + Math.sin(p7s) * Math.cos(q7s) * rr7s, Math.sin(as7) * rs7 * Math.cos(tls7) + Math.cos(p7s) * rr7s, Math.sin(as7) * rs7 * Math.sin(tls7) + Math.sin(p7s) * Math.sin(q7s) * rr7s);
            }
          }
          return out;
        }
        if (nlId === 8) {
          // 8 · Astrolabe Kodulabori Sihik (3-teljeline HUD-raam + pöörlev valge 4-kodaraga ränirõngas + vastupäeva 3 oranži segmenti, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn8 = rng(), an8 = tn8 * 6.2832;
            if (i < MAIN_COUNT * 0.30) {
              // Ristuvad õhukesed astrolaabi meridiaanid
              var m8 = i % 3;
              if (m8 === 0) putPt(out, i, Math.cos(an8) * 0.54, Math.sin(an8) * 0.54 * 0.35, Math.sin(an8) * 0.14);
              else if (m8 === 1) putPt(out, i, Math.cos(an8) * 0.54 * 0.35, Math.sin(an8) * 0.54, Math.cos(an8) * 0.14);
              else putPt(out, i, Math.cos(an8) * 0.54, Math.sin(an8) * 0.54, 0.0);
            } else if (i < MAIN_COUNT * 0.64) {
              // Päripäeva pöörlev valge kiibistiku südamik + 4 radiaalset telge (z = 0.210)
              if (i % 3 === 0) {
                var a8s = (Math.floor(i / 3) % 4) * 1.5708;
                putPt(out, i, Math.cos(a8s) * (tn8 * 0.34), Math.sin(a8s) * (tn8 * 0.34), 0.210);
              } else {
                var r8a = (i % 2 === 0 ? 0.18 : 0.32);
                putPt(out, i, Math.cos(an8) * r8a, Math.sin(an8) * r8a, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              var sg8 = pickEvenArc3(i);
              var a8o = sg8[0] + (tn8 - 0.5) * sg8[1];
              putPt(out, i, Math.cos(a8o) * (i % 2 === 0 ? 0.41 : 0.47), Math.sin(a8o) * (i % 2 === 0 ? 0.41 : 0.47), -0.200);
            } else {
              var l8n = i % 4, la8n = l8n * 1.5708;
              putPt(out, i, Math.cos(la8n) * 0.54, Math.sin(la8n) * 0.54, 0.242);
            }
          }
          return out;
        }
        if (nlId === 9) {
          // 9 · 3D Isomeetriline Datacenter-Kapp Lõikes (4-korruseline vaade + valged jahutusvood + vaseoranž UPS/toide, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn9 = rng();
            if (i < MAIN_COUNT * 0.56) {
              if (i % 5 === 0) {
                var sl9 = -0.36 + (Math.floor(rng() * 6) / 5.0) * 0.72;
                putBoxEdge(out, i, 0.0, sl9, 0.0, 0.38, 0.032, 0.20, i, tn9);
              } else {
                putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.42, 0.46, 0.22, Math.floor(i / 2), tn9);
              }
              var p9n = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.44);
              putPt(out, i, p9n[0], p9n[1], Math.min(0.16, Math.max(-0.15, p9n[2])));
            } else if (i < MAIN_COUNT * 0.80) {
              // Läbi kapi voolavad säravvalged õhu- ja andmevood (z = 0.208)
              var st9 = (i % 5 - 2) * 0.14;
              putPt(out, i, st9 + Math.sin(tn9 * 9.0) * 0.03, -0.44 + tn9 * 0.88, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, -0.36 + tn9 * 0.72, (i % 2 === 0 ? -0.42 : -0.32), -0.19);
            } else {
              var l9n = i % 6;
              putPt(out, i, 0.16, -0.36 + l9n * 0.144, 0.242);
            }
          }
          return out;
        }
        // 10 · Ruumiline Topelt-Püramiid (Oktaeeder-Bunker) & LIVE Pöörlev Valge Ränivahvli Tuum (mode 22.0)
        var bv10 = [[0,0.52,0],[0,-0.52,0],[0.46,0,0],[-0.46,0,0],[0,0,0.46],[0,0,-0.46]];
        var be10 = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
        for (i = 0; i < MAIN_COUNT; i++) {
          var tn10 = rng();
          if (i < MAIN_COUNT * 0.34) {
            // LIVE mitmeteljeliselt pöörlev valge ümmargune ränivahvli maatriks keskel (length <= 0.24 < 0.31!)
            var ln10 = ((Math.floor(i / 2) % 5) - 2) * 0.08;
            var ms10 = Math.sqrt(Math.max(0.001, 0.23 * 0.23 - ln10 * ln10));
            var u10w = (tn10 * 2.0 - 1.0) * ms10;
            if (i % 2 === 0) putPt(out, i, u10w, ln10, 0.0);
            else putPt(out, i, ln10, u10w, 0.0);
          } else {
            var ed10n = be10[i % 12];
            var pa10 = bv10[ed10n[0]], pb10 = bv10[ed10n[1]];
            var sc10 = (i % 24 < 12 ? 1.0 : 0.84);
            putPt(out, i, (pa10[0] + (pb10[0] - pa10[0]) * tn10) * sc10, (pa10[1] + (pb10[1] - pa10[1]) * tn10) * sc10, (pa10[2] + (pb10[2] - pa10[2]) * tn10) * sc10);
          }
        }
        return out;
      }

      if (shape.indexOf("smh10-") === 0) {
        var smId = parseInt(shape.slice(6), 10) || 1;
        if (smId === 1) {
          // 1 · Seifi-Stiilis Nutikodu Keskus (4 3D nurgaraami + pöörlev valge Home-Assistant maja & rõngas + vastupäeva 3 oranži andurikaart + LED-id, mode 24.0)
          var hmS1 = [[0.0, 0.21], [0.22, 0.02], [0.16, 0.02], [0.16, -0.19], [-0.16, -0.19], [-0.16, 0.02], [-0.22, 0.02]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts1 = rng(), as1 = ts1 * 6.2832;
            if (i < MAIN_COUNT * 0.28) {
              var cs1 = i % 4, sxS1 = (cs1 % 2 === 0 ? -1 : 1), syS1 = (cs1 < 2 ? 1 : -1);
              if (Math.floor(i / 4) % 2 === 0) putPrismBar3D(out, i, sxS1 * 0.70, syS1 * 0.48, sxS1 * 0.46, syS1 * 0.48, 0.017, 0.07, Math.floor(i / 8), ts1);
              else putPrismBar3D(out, i, sxS1 * 0.70, syS1 * 0.48, sxS1 * 0.70, syS1 * 0.24, 0.017, 0.07, Math.floor(i / 8), ts1);
            } else if (i < MAIN_COUNT * 0.64) {
              // Keskel pöörlev säravvalge maja siluett & rõngas (z = 0.210)
              if (i % 4 === 0) {
                putPt(out, i, Math.cos(as1) * 0.30, Math.sin(as1) * 0.30, 0.210);
              } else {
                var hi1 = i % hmS1.length, ha1 = hmS1[hi1], hb1 = hmS1[(hi1 + 1) % hmS1.length];
                putPt(out, i, ha1[0] + (hb1[0] - ha1[0]) * ts1, ha1[1] + (hb1[1] - ha1[1]) * ts1, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              var sg1s = pickEvenArc3(i);
              var a1s = sg1s[0] + (ts1 - 0.5) * sg1s[1];
              putPt(out, i, Math.cos(a1s) * (i % 2 === 0 ? 0.39 : 0.45), Math.sin(a1s) * (i % 2 === 0 ? 0.39 : 0.45), -0.200);
            } else {
              var cl1s = i % 4;
              putPt(out, i, (cl1s % 2 === 0 ? -0.63 : 0.63), (cl1s < 2 ? 0.42 : -0.42), 0.242);
            }
          }
          return out;
        }
        if (smId === 2) {
          // 2 · Geomeetriline Nutipirn & Pöörlev Valgussäde (spiraalse sokliga 3D LED-pirn + pöörlev valge dimmer-rõngas + oranž hõõgniit, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts2 = rng(), as2 = ts2 * 6.2832;
            if (i < MAIN_COUNT * 0.46) {
              // 3D pirnikuppel (y: -0.10 .. +0.46) + keermeosa (y: -0.44 .. -0.12)
              if (i % 4 === 0) {
                var uSc = ts2;
                var ySc = -0.42 + uSc * 0.28;
                putPt(out, i, Math.cos(uSc * 25.0) * 0.14, ySc, Math.sin(uSc * 25.0) * 0.10);
              } else {
                var latB = Math.acos(1 - 2 * ts2 * 0.85);
                var rBb = 0.29 * (latB > 2.2 ? (1.0 - (latB - 2.2) * 0.45) : 1.0);
                putPt(out, i, Math.sin(latB) * Math.cos(as2) * rBb, 0.15 + Math.cos(latB) * 0.30, Math.sin(latB) * Math.sin(as2) * rBb * 0.62);
              }
            } else if (i < MAIN_COUNT * 0.72) {
              // Rahulikult pöörlev valge 12-kiireline valgus-säde ümber pirni (z = 0.224)
              var rayI = i % 12, rayA = rayI * 0.5236;
              var rr2 = 0.36 + ts2 * (rayI % 2 === 0 ? 0.15 : 0.08);
              putPt(out, i, Math.cos(rayA) * rr2, 0.14 + Math.sin(rayA) * rr2, 0.224);
            } else if (i < MAIN_COUNT * 0.94) {
              // Oranž LED-niit pirni sees (z = -0.19)
              var fX = (ts2 - 0.5) * 0.18;
              putPt(out, i, fX, 0.04 + Math.sin(ts2 * Math.PI * 5.0) * 0.09, -0.19);
            } else {
              var l2s = i % 6, la2s = l2s * 1.0472;
              putPt(out, i, Math.cos(la2s) * 0.32, 0.14 + Math.sin(la2s) * 0.32, 0.242);
            }
          }
          return out;
        }
        if (smId === 3) {
          // 3 · EV-Laadija & Nutikas Elektrivõrk (3D Wallbox laadimisjaam + valge laadimiskõver + oranž kõrgepingevälk + kaabel, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts3 = rng();
            if (i < MAIN_COUNT * 0.36) {
              putBoxEdge(out, i, -0.22, 0.0, 0.0, 0.22, 0.42, 0.12, i, ts3);
            } else if (i < MAIN_COUNT * 0.62) {
              // Säravvalge laadimisprotsendi rõngas Wallboxi esipaneelil (z = 0.208)
              var a3s = -0.4 + ts3 * 5.1;
              putPt(out, i, -0.22 + Math.cos(a3s) * 0.13, 0.08 + Math.sin(a3s) * 0.13, 0.208);
            } else if (i < MAIN_COUNT * 0.80) {
              // Terav oranž kõrgepinge välgunool paremal (z = -0.19)
              var bSeg = i % 3;
              var bltP = [[0.42, 0.36], [0.22, 0.04], [0.46, 0.04], [0.24, -0.34]];
              putPrismBar3D(out, i, bltP[bSeg][0], bltP[bSeg][1], bltP[bSeg + 1][0], bltP[bSeg + 1][1], 0.016, 0.03, Math.floor(i / 3), ts3, -0.19);
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, bez3(0.0, 0.18, 0.24, ts3), bez3(-0.24, -0.46, -0.18, ts3), 0.04);
            } else {
              var l3s = i % 5;
              putPt(out, i, -0.34 + l3s * 0.06, -0.28, 0.242);
            }
          }
          return out;
        }
        if (smId === 4) {
          // 4 · 3D Ilmajaam & Atmosfääri Kompass (keskel pöörlev valge tuuleroos + 48 kraadiskaala kriipsu + vastupäeva 3 oranži ilmatsooni kaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts4 = rng(), as4 = ts4 * 6.2832;
            if (i < MAIN_COUNT * 0.32) {
              if (i % 4 === 0) {
                var tk4s = (Math.floor(i / 4) % 36) * 0.1745;
                putPt(out, i, Math.cos(tk4s) * (0.42 + ts4 * 0.06), Math.sin(tk4s) * (0.42 + ts4 * 0.06), 0.0);
              } else putPt(out, i, Math.cos(as4) * 0.42, Math.sin(as4) * 0.42, 0.0);
            } else if (i < MAIN_COUNT * 0.64) {
              // Keskel pöörlev valge 4-haruline tuuleroos (z = 0.210)
              var arm = i % 4, aA4 = arm * 1.5708;
              var len4s = (arm % 2 === 0 ? 0.34 : 0.25) * ts4;
              var w4s = (1.0 - ts4) * 0.065;
              var nx4 = -Math.sin(aA4), ny4 = Math.cos(aA4);
              var sd4s = (Math.floor(i / 4) % 2 === 0 ? 1 : -1);
              putPt(out, i, Math.cos(aA4) * len4s + nx4 * w4s * sd4s, Math.sin(aA4) * len4s + ny4 * w4s * sd4s, 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              var sg4s = pickEvenArc3(i);
              var a4o = sg4s[0] + (ts4 - 0.5) * sg4s[1];
              putPt(out, i, Math.cos(a4o) * (i % 2 === 0 ? 0.51 : 0.57), Math.sin(a4o) * (i % 2 === 0 ? 0.51 : 0.57), -0.200);
            } else {
              var l4s = i % 4, la4s = l4s * 1.5708;
              putPt(out, i, Math.cos(la4s) * 0.42, Math.sin(la4s) * 0.42, 0.242);
            }
          }
          return out;
        }
        if (smId === 5) {
          // 5 · 3D Nutikaamera (PTZ Kuppelkaamera, säravvalge objektiivilääts + oranž IR-LED rõngas + salvestuse LED, mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts5 = rng(), as5 = ts5 * 6.2832;
            if (i < MAIN_COUNT * 0.38) {
              // Silindriline 3D kaamerakorpus
              var cR5 = (i % 3 === 0 ? 0.38 : 0.34);
              putPt(out, i, Math.cos(as5) * cR5, Math.sin(as5) * cR5, -0.14 + (Math.floor(i / 3) % 5 / 4.0) * 0.22);
            } else if (i < MAIN_COUNT * 0.68) {
              // Säravvalge kontsentriline klaasobjektiiv (z = 0.208)
              var lRad = [0.06, 0.13, 0.20][i % 3];
              putPt(out, i, Math.cos(as5) * lRad, Math.sin(as5) * lRad, 0.208);
            } else if (i < MAIN_COUNT * 0.92) {
              // Oranž IR öönägemise rõngas + seinakinnitus peal (z = -0.19)
              if (i % 5 === 0) putBoxEdge(out, i, 0.0, 0.48, 0.0, 0.12, 0.09, 0.08, i, ts5);
              else {
                var irA = (Math.floor(i / 2) % 16) * 0.3927;
                putPt(out, i, Math.cos(irA) * 0.27, Math.sin(irA) * 0.27, -0.19);
              }
            } else {
              var l5s = i % 6, la5s = l5s * 1.0472;
              putPt(out, i, Math.cos(la5s) * 0.36, Math.sin(la5s) * 0.36, 0.242);
            }
          }
          return out;
        }
        if (smId === 6) {
          // 6 · Nutikaardinad & Päikese-Andur (raam + säravvalged vertikaalsed lamellid + oranž päike & kiired, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts6 = rng(), as6 = ts6 * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              putBoxEdge(out, i, -0.14, -0.02, 0.0, 0.42, 0.38, 0.06, i, ts6);
            } else if (i < MAIN_COUNT * 0.66) {
              // 9 säravvalget ribakardina lamelli (z = 0.208)
              var slat = i % 9;
              var sy6 = -0.34 + slat * 0.082;
              putPt(out, i, -0.52 + ts6 * 0.76, sy6, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              // Paremal ülal oranž päike + 8 kiirt (z = -0.19)
              if (i % 2 === 0) putPt(out, i, 0.48 + Math.cos(as6) * 0.14, 0.24 + Math.sin(as6) * 0.14, -0.19);
              else {
                var rA6 = (Math.floor(i / 2) % 8) * 0.7854;
                putPt(out, i, 0.48 + Math.cos(rA6) * (0.19 + ts6 * 0.11), 0.24 + Math.sin(rA6) * (0.19 + ts6 * 0.11), -0.19);
              }
            } else {
              putPt(out, i, -0.52 + (i % 4) * 0.25, 0.36, 0.242);
            }
          }
          return out;
        }
        if (smId === 7) {
          // 7 · Nutiaia Kliimakuppel / Kasvuhoone (3D geodeetiline kuppel + pöörlev valge ventilatsioon + vastupäeva 3 oranži niiskuse/temperatuuri kaart, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts7 = rng(), as7 = ts7 * 6.2832;
            if (i < MAIN_COUNT * 0.38) {
              var ribI = i % 8, rbA = ribI * 0.7854;
              var hLat = ts7 * Math.PI * 0.52;
              putPt(out, i, Math.cos(rbA) * Math.sin(hLat) * 0.44, -0.18 + Math.cos(hLat) * 0.44, Math.sin(rbA) * Math.sin(hLat) * 0.14);
            } else if (i < MAIN_COUNT * 0.66) {
              // Keskel pöörlev valge kasvuhoone ventilaator (z = 0.210)
              if (i % 4 === 0) putPt(out, i, Math.cos(as7) * 0.20, Math.sin(as7) * 0.20, 0.210);
              else {
                var bl7s = i % 6, r7b = 0.04 + ts7 * 0.15;
                putPt(out, i, Math.cos(bl7s * 1.0472 + r7b * 3.0) * r7b, Math.sin(bl7s * 1.0472 + r7b * 3.0) * r7b, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              var sg7s = pickEvenArc3(i);
              var a7o = sg7s[0] + (ts7 - 0.5) * sg7s[1];
              putPt(out, i, Math.cos(a7o) * (i % 2 === 0 ? 0.50 : 0.56), Math.sin(a7o) * (i % 2 === 0 ? 0.50 : 0.56), -0.200);
            } else {
              var l7s = i % 6, la7s = l7s * 1.0472;
              putPt(out, i, Math.cos(la7s) * 0.44, -0.18, 0.242);
            }
          }
          return out;
        }
        if (smId === 8) {
          // 8 · 3D Kodu-Energia Toroid & 2 LIVE Tiirlevat Wi-Fi / Zigbee Orbiiti (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts8 = rng(), as8 = ts8 * 6.2832;
            if (i < MAIN_COUNT * 0.56) {
              var u8s = as8;
              var v8s = (i % 6) * 1.0472 + u8s * 4.0;
              var rm8 = 0.34 + Math.cos(v8s) * 0.095;
              putPt(out, i, Math.cos(u8s) * rm8, Math.sin(u8s) * rm8, Math.sin(v8s) * 0.095);
            } else if (i < MAIN_COUNT * 0.92) {
              var ob8s = i % 2, r8s = (ob8s === 0 ? 0.64 : 0.77), tl8s = (ob8s === 0 ? 0.48 : -0.54);
              putPt(out, i, Math.cos(as8) * r8s, Math.sin(as8) * r8s * Math.cos(tl8s), Math.sin(as8) * r8s * Math.sin(tl8s));
            } else {
              var s8 = i % 4, o8 = (s8 >= 2), rs8 = o8 ? 0.77 : 0.64, tls8 = o8 ? -0.54 : 0.48;
              var as8p = (s8 % 2) * Math.PI + (o8 ? 0.6 : 0.2);
              var p8s = Math.acos(1 - 2 * rng()), q8s = rng() * 6.283, rr8s = 0.028 * Math.cbrt(rng());
              putPt(out, i, Math.cos(as8p) * rs8 + Math.sin(p8s) * Math.cos(q8s) * rr8s, Math.sin(as8p) * rs8 * Math.cos(tls8) + Math.cos(p8s) * rr8s, Math.sin(as8p) * rs8 * Math.sin(tls8) + Math.sin(p8s) * Math.sin(q8s) * rr8s);
            }
          }
          return out;
        }
        if (smId === 9) {
          // 9 · Nutikas Ventileerimis- & Soojusvaheti (HRV): 3D ruutkorpus + LIVE pöörlev 10-labaga valge rootor + 2 oranži õhuvoo kaart (mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts9 = rng(), as9 = ts9 * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.46, 0.46, 0.14, i, ts9);
            } else if (i < MAIN_COUNT * 0.70) {
              if (i % 5 === 0) putPt(out, i, Math.cos(as9) * (i % 10 === 0 ? 0.07 : 0.33), Math.sin(as9) * (i % 10 === 0 ? 0.07 : 0.33), 0.208);
              else {
                var bl9s = i % 10, r9s = 0.07 + ts9 * 0.25;
                putPt(out, i, Math.cos(bl9s * 0.6283 + r9s * 2.6) * r9s, Math.sin(bl9s * 0.6283 + r9s * 2.6) * r9s, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              // 2 oranži sisse- ja väljapuhke toru külgedel (z = -0.19)
              var sd9 = (i % 2 === 0 ? -1 : 1);
              putPt(out, i, sd9 * (0.47 + ts9 * 0.24), Math.sin(ts9 * 10.0) * 0.04 + sd9 * 0.18, -0.19);
            } else {
              var c9s = i % 4;
              putPt(out, i, (c9s % 2 === 0 ? -0.40 : 0.40), (c9s < 2 ? 0.40 : -0.40), 0.242);
            }
          }
          return out;
        }
        // 10 · Ruumiline Home Assistant Kuusnurk-Maja & Keskel Pöörlev Valge 3-Haruline Puu-Tuum (mode 22.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var ts10 = rng();
          if (i < MAIN_COUNT * 0.32) {
            // LIVE mitmeteljeliselt pöörlev valge mini-maja & puu tuum (length <= 0.24 < 0.31!)
            var sgT = i % 3;
            if (sgT === 0) putPt(out, i, 0.0, -0.20 + ts10 * 0.36, 0.0);
            else if (sgT === 1) putPt(out, i, -ts10 * 0.17, -0.02 + ts10 * 0.16, 0.0);
            else putPt(out, i, ts10 * 0.17, 0.02 + ts10 * 0.14, 0.0);
          } else {
            // Välimine 3D kuusnurkne nutikodu prisma (length >= 0.43 > 0.31!)
            var h10 = i % 6, a10a = h10 * 1.0472, a10b = (h10 + 1) * 1.0472;
            var z10 = (i % 12 < 6 ? 0.18 : -0.18);
            if (i % 18 < 12) putPt(out, i, (Math.cos(a10a) + (Math.cos(a10b) - Math.cos(a10a)) * ts10) * 0.52, (Math.sin(a10a) + (Math.sin(a10b) - Math.sin(a10a)) * ts10) * 0.52, z10);
            else putPt(out, i, Math.cos(a10a) * 0.52, Math.sin(a10a) * 0.52, -0.18 + ts10 * 0.36);
          }
        }
        return out;
      }

      function pickAsymArc4(uPick) {
        // 4 ebaühtlase jaotuse ja pikkusega HUD-kaart (center, span)
        if (uPick < 0.37) return [0.32, 1.18];
        if (uPick < 0.52) return [1.72, 0.46];
        if (uPick < 0.81) return [3.28, 0.94];
        return [5.04, 0.62];
      }

      if (shape.indexOf("auto10-") === 0) {
        var auId = parseInt(shape.slice(7), 10) || 1;
        if (auId === 1) {
          // 1 · Targa Kodu Kliima-Termostaat & HUD-Rõngas (keskel 3D nutimaja, ümber 48 kraadikriipsuga sihverplaat, päripäeva valge osutirõngas + vastupäeva oranžid küttekaared, mode 24.0)
          var hmV1 = [[0.0, 0.19], [0.19, 0.03], [0.14, 0.03], [0.14, -0.17], [-0.14, -0.17], [-0.14, 0.03], [-0.19, 0.03]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta1 = rng(), aa1 = ta1 * 6.2832;
            if (i < MAIN_COUNT * 0.24) {
              var h1i = i % hmV1.length, ha1a = hmV1[h1i], ha1b = hmV1[(h1i + 1) % hmV1.length];
              putPrismBar3D(out, i, ha1a[0], ha1a[1], ha1b[0], ha1b[1], 0.012, 0.04, Math.floor(i / 7), ta1);
            } else if (i < MAIN_COUNT * 0.54) {
              if (i % 4 === 0) {
                var tk1 = (Math.floor(i / 4) % 48) * (Math.PI / 24.0);
                putPt(out, i, Math.cos(tk1) * (0.41 + ta1 * 0.06), Math.sin(tk1) * (0.41 + ta1 * 0.06), 0.0);
              } else {
                var rD1 = (i % 2 === 0 ? 0.48 : 0.39);
                putPt(out, i, Math.cos(aa1) * rD1, Math.sin(aa1) * rD1, (rng() - 0.5) * 0.05);
              }
            } else if (i < MAIN_COUNT * 0.76) {
              // Päripäeva pöörlev valge mugavustsooni osutirõngas (z = 0.210)
              var segW1 = pickAsymArc4(rng());
              var aW1 = segW1[0] + (ta1 - 0.5) * segW1[1] * 0.85;
              putPt(out, i, Math.cos(aW1) * 0.31, Math.sin(aW1) * 0.31, 0.210);
            } else if (i < MAIN_COUNT * 0.95) {
              // Vastupäeva pöörlevad 4 asümmeetrilist oranži kütte/automaatika kaart (z = -0.200)
              var segO1 = pickAsymArc4(rng());
              var aO1 = segO1[0] + (ta1 - 0.5) * segO1[1];
              var rO1 = (i % 3 === 0 ? (0.55 + rng() * 0.055) : (i % 2 === 0 ? 0.55 : 0.605));
              putPt(out, i, Math.cos(aO1) * rO1, Math.sin(aO1) * rO1, -0.200);
            } else {
              var l1a = i % 4, la1a = l1a * 1.5708 + 0.7854;
              putPt(out, i, Math.cos(la1a) * 0.48, Math.sin(la1a) * 0.48, 0.242);
            }
          }
          return out;
        }
        if (auId === 2) {
          // 2 · 2-Korruseline Ruumiline Nutivilla Lõige & 6 IoT Andurit (mode 19.0: katuse päikesepaneel, toad, kesk-Hub & live automaatikavood)
          var house2 = [[-0.58, -0.42, 0.58, -0.42], [-0.58, -0.04, 0.58, -0.04], [-0.58, -0.42, -0.58, 0.22], [0.58, -0.42, 0.58, 0.22], [-0.66, 0.20, 0.0, 0.58], [0.0, 0.58, 0.66, 0.20], [-0.04, -0.42, -0.04, 0.22]];
          var iot2 = [[-0.34, 0.14], [0.34, 0.14], [-0.36, -0.24], [0.36, -0.24], [0.0, 0.38], [0.58, -0.24]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta2 = rng();
            if (i < MAIN_COUNT * 0.48) {
              var w2 = house2[i % house2.length];
              putPrismBar3D(out, i, w2[0], w2[1], w2[2], w2[3], 0.018, 0.13, Math.floor(i / house2.length), ta2);
              var p2v = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.34);
              putPt(out, i, p2v[0], p2v[1], Math.min(0.16, Math.max(-0.15, p2v[2])));
            } else if (i < MAIN_COUNT * 0.64) {
              // Katusel soe-oranž päikesepaneeli pind (z = -0.19)
              var sx2 = 0.06 + ta2 * 0.52;
              putPt(out, i, sx2, 0.55 - ta2 * 0.30 + ((i % 4) - 1.5) * 0.018, -0.19);
            } else if (i < MAIN_COUNT * 0.90) {
              // Keskne valge Home Assistant Hub (0, -0.04) + 6 kaarduvat IoT kiirt tubadesse
              var nd2 = iot2[i % iot2.length];
              if (ta2 > 0.80) {
                var a2n = rng() * 6.283;
                putPt(out, i, nd2[0] + Math.cos(a2n) * 0.036, nd2[1] + Math.sin(a2n) * 0.036, 0.208);
              } else {
                var u2i = ta2 / 0.80;
                putPt(out, i, bez3(0.0, nd2[0] * 0.45, nd2[0], u2i), bez3(-0.04, nd2[1] + 0.10, nd2[1], u2i), (i % 3 === 0 ? -0.19 : 0.208));
              }
            } else {
              var nd2l = iot2[i % iot2.length];
              putPt(out, i, nd2l[0], nd2l[1], 0.242);
            }
          }
          return out;
        }
        if (auId === 3) {
          // 3 · Zigbee / Matter Täht-Mesh & Pöörlev RF-Skänner (keskel pöörlev valge RF-radar + 7 asümmeetrilist nutiseadme kapslit + oranžid võrgukaared, mode 18.0)
          var devs3 = [[-0.56, 0.28], [0.54, 0.32], [-0.62, -0.18], [0.58, -0.22], [-0.18, 0.48], [0.16, -0.46], [-0.28, -0.42]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta3 = rng(), aa3 = ta3 * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              // Keskel rahulikult pöörlev valge Zigbee/Matter RF-antennirõngas & ristkiired (z = 0.224)
              if (i % 4 === 0) {
                var bA3 = (i % 3) * 2.0944;
                putPt(out, i, Math.cos(bA3) * ta3 * 0.22, Math.sin(bA3) * ta3 * 0.22, 0.224);
              } else {
                var rZ3 = (i % 2 === 0 ? 0.22 : 0.11);
                putPt(out, i, Math.cos(aa3) * rZ3, Math.sin(aa3) * rZ3, 0.224);
              }
            } else if (i < MAIN_COUNT * 0.68) {
              var dv3 = devs3[i % devs3.length];
              putCorrugatedBox(out, i, dv3[0], dv3[1], 0.0, 0.085, 0.068, 0.075, Math.floor(i / 7), ta3);
            } else if (i < MAIN_COUNT * 0.92) {
              // Kaarduvad mesh-ühendused Hubi ja naaberseadmete vahel
              var dI3 = i % devs3.length;
              var dvA = devs3[dI3], dvB = devs3[(dI3 + 1) % devs3.length];
              if (i % 2 === 0) putPt(out, i, bez3(0, dvA[0] * 0.5, dvA[0] * 0.85, ta3), bez3(0, dvA[1] * 1.2, dvA[1] * 0.85, ta3), -0.19);
              else putPt(out, i, bez3(dvA[0], (dvA[0] + dvB[0]) * 0.62, dvB[0], ta3), bez3(dvA[1], (dvA[1] + dvB[1]) * 0.62, dvB[1], ta3), 0.04);
            } else {
              var dv3l = devs3[i % devs3.length];
              putPt(out, i, dv3l[0], dv3l[1] + 0.045, 0.242);
            }
          }
          return out;
        }
        if (auId === 4) {
          // 4 · Nutikodu Päikeseenergia & Akupanga Voog (oranž päikesepaneelide katus + 3D maja + säravvalge akupank tasemeribadega + live energiavood, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta4 = rng();
            if (i < MAIN_COUNT * 0.36) {
              // Keskne 3D maja (-0.12)
              var hv4 = [[-0.12, 0.36], [0.24, 0.06], [0.16, 0.06], [0.16, -0.36], [-0.40, -0.36], [-0.40, 0.06], [-0.48, 0.06]];
              var k4 = i % hv4.length, p4a = hv4[k4], p4b = hv4[(k4 + 1) % hv4.length];
              putPrismBar3D(out, i, p4a[0], p4a[1], p4b[0], p4b[1], 0.015, 0.11, Math.floor(i / 7), ta4);
            } else if (i < MAIN_COUNT * 0.58) {
              // Oranž päikesepaneelide maatriks vasakul ülal (z = -0.19)
              var rowS = (i % 5) / 4.0;
              var uS4 = ta4;
              putPt(out, i, -0.68 + uS4 * 0.42, 0.22 + rowS * 0.24 + uS4 * 0.12, -0.19);
            } else if (i < MAIN_COUNT * 0.82) {
              // Paremal säravvalge kodune akupank (Powerwall, x = 0.52, z = 0.208) 5 laetuseribaga
              if (i % 3 === 0) {
                var lvlB = -0.24 + (Math.floor(rng() * 5) / 4.0) * 0.44;
                putPt(out, i, 0.42 + ta4 * 0.20, lvlB, 0.208);
              } else {
                putBoxEdge(out, i, 0.52, -0.02, 0.0, 0.13, 0.32, 0.06, i, ta4);
                out[i * 3 + 2] = 0.208;
              }
            } else if (i < MAIN_COUNT * 0.94) {
              if (i % 2 === 0) putPt(out, i, bez3(-0.46, -0.28, -0.12, ta4), bez3(0.36, 0.48, 0.12, ta4), -0.19);
              else putPt(out, i, bez3(0.16, 0.29, 0.39, ta4), bez3(-0.18, -0.08, -0.02, ta4), 0.208);
            } else {
              putPt(out, i, 0.52, -0.24 + (i % 5) * 0.11, 0.242);
            }
          }
          return out;
        }
        if (auId === 5) {
          // 5 · 3D Nutikodu & 2 LIVE Vastassuunas Tiirlevat Kohaloleku-Orbiiti (mode 20.0)
          var hv5 = [[0.0, 0.34], [0.34, 0.04], [0.24, 0.04], [0.24, -0.32], [-0.24, -0.32], [-0.24, 0.04], [-0.34, 0.04]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta5 = rng(), aa5 = ta5 * 6.2832;
            if (i < MAIN_COUNT * 0.54) {
              var k5 = i % hv5.length, v5a = hv5[k5], v5b = hv5[(k5 + 1) % hv5.length];
              putPrismBar3D(out, i, v5a[0], v5a[1], v5b[0], v5b[1], 0.020, 0.12, Math.floor(i / 7), ta5);
            } else if (i < MAIN_COUNT * 0.92) {
              var ob5 = i % 2, r5o = (ob5 === 0 ? 0.64 : 0.77), tl5o = (ob5 === 0 ? 0.50 : -0.55);
              putPt(out, i, Math.cos(aa5) * r5o, Math.sin(aa5) * r5o * Math.cos(tl5o), Math.sin(aa5) * r5o * Math.sin(tl5o));
            } else {
              var sn5 = i % 4, out5 = (sn5 >= 2), rS5 = out5 ? 0.77 : 0.64, tlS5 = out5 ? -0.55 : 0.50;
              var aS5 = (sn5 % 2) * Math.PI + (out5 ? 0.7 : 0.1);
              var pS5 = Math.acos(1 - 2 * rng()), qS5 = rng() * 6.283, rs5 = 0.028 * Math.cbrt(rng());
              putPt(out, i, Math.cos(aS5) * rS5 + Math.sin(pS5) * Math.cos(qS5) * rs5, Math.sin(aS5) * rS5 * Math.cos(tlS5) + Math.cos(pS5) * rs5, Math.sin(aS5) * rS5 * Math.sin(tlS5) + Math.sin(pS5) * Math.sin(qS5) * rs5);
            }
          }
          return out;
        }
        if (auId === 6) {
          // 6 · HomeOS Automaatika Kellavärk (keskel 3D maja + päripäeva pöörlev valge IF/THEN hammasrõngas + vastupäeva 4 asümmeetrilist oranži sensorikaart + LED-id, mode 24.0)
          var hv6 = [[0.0, 0.22], [0.22, 0.03], [0.16, 0.03], [0.16, -0.20], [-0.16, -0.20], [-0.16, 0.03], [-0.22, 0.03]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta6 = rng(), aa6 = ta6 * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              var k6 = i % hv6.length, v6a = hv6[k6], v6b = hv6[(k6 + 1) % hv6.length];
              putPrismBar3D(out, i, v6a[0], v6a[1], v6b[0], v6b[1], 0.015, 0.08, Math.floor(i / 7), ta6);
            } else if (i < MAIN_COUNT * 0.64) {
              // Päripäeva pöörlev valge 12-sälguga automaatikarõngas (z = 0.210)
              var rG6 = 0.35 + (Math.sin(aa6 * 12.0) > 0.1 ? 0.032 : 0.0);
              putPt(out, i, Math.cos(aa6) * rG6, Math.sin(aa6) * rG6, 0.210);
            } else if (i < MAIN_COUNT * 0.93) {
              // Vastupäeva pöörlevad 4 ebaühtlast oranži kronograafi-segmenti (z = -0.200)
              var sg6 = pickAsymArc4(rng());
              var a6o = sg6[0] + (ta6 - 0.5) * sg6[1];
              var r6o = (i % 4 === 0 ? (0.48 + ta6 * 0.06) : (i % 2 === 0 ? 0.48 : 0.54));
              putPt(out, i, Math.cos(a6o) * r6o, Math.sin(a6o) * r6o, -0.200);
            } else {
              var l6a = i % 6, la6a = l6a * 1.0472;
              putPt(out, i, Math.cos(la6a) * 0.43, Math.sin(la6a) * 0.43, 0.242);
            }
          }
          return out;
        }
        if (auId === 7) {
          // 7 · Nutolukk & Biomeetriline NFC Turvavärav (3D luku-kilp + LIVE pöörlev valge sõrmejälje/NFC skänner + 3 oranži riivi + LED-kaar, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta7 = rng(), aa7 = ta7 * 6.2832;
            if (i < MAIN_COUNT * 0.38) {
              // Ümarate otstega 3D nutiluku korpus
              if (i % 3 === 0) {
                var shA = Math.PI * ta7;
                putPt(out, i, Math.cos(shA) * 0.26, 0.22 + Math.sin(shA) * 0.28, (i % 2 === 0 ? 0.08 : -0.08));
              } else {
                putBoxEdge(out, i, 0.0, -0.08, 0.0, 0.34, 0.32, 0.11, i, ta7);
              }
            } else if (i < MAIN_COUNT * 0.72) {
              // Keskel pöörlev valge biomeetriline kontsentriline NFC/sõrmejälje skänner (0,0, z=0.224)
              var ring7 = [0.06, 0.11, 0.16, 0.21][i % 4];
              var gap7 = Math.sin(aa7 * 3.0 + ring7 * 18.0) > -0.45;
              putPt(out, i, Math.cos(aa7) * (gap7 ? ring7 : 0.135), Math.sin(aa7) * (gap7 ? ring7 : 0.135), 0.224);
            } else if (i < MAIN_COUNT * 0.92) {
              // Paremale väljaulatuvad 3 oranži terasriivi (deadbolts, z = -0.19)
              var blt = (i % 3 - 1) * 0.13;
              putBoxEdge(out, i, 0.44, -0.08 + blt, 0.0, 0.12, 0.032, 0.05, Math.floor(i / 3), ta7);
              out[i * 3 + 2] = -0.19;
            } else {
              var l7a = i % 6;
              var la7a = 0.65 + (l7a / 5.0) * 1.84;
              putPt(out, i, Math.cos(la7a) * 0.29, -0.08 + Math.sin(la7a) * 0.29, 0.242);
            }
          }
          return out;
        }
        if (auId === 8) {
          // 8 · Lokaalne Hääljuhtimise Kõlar & 3D Akustiline Helilaine (all ribidega nutikõlar + kohal säravvalge 3D helispekter, mode 17.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta8 = rng(), aa8 = ta8 * 6.2832;
            if (i < MAIN_COUNT * 0.44) {
              // All voolujooneline silinder-sfääriline nutikõlar (y: -0.46 .. -0.04)
              var hU = ta8;
              var ySp = -0.46 + hU * 0.42;
              var rSp = 0.30 * Math.sin(0.28 + hU * 2.58);
              putPt(out, i, Math.cos(aa8) * rSp, ySp, Math.sin(aa8) * rSp * 0.65);
            } else if (i < MAIN_COUNT * 0.78) {
              // Kohal hõljuv säravvalge 3-kihiline 3D häälkäskluse lainetus (y ~ 0.22, z = 0.208)
              var rb8 = (i % 3 - 1);
              var x8 = (ta8 - 0.5) * 1.24;
              var env8 = Math.exp(-x8 * x8 * 3.2);
              var y8 = 0.22 + rb8 * 0.045 + Math.sin(x8 * 14.0 + rb8 * 1.4) * 0.16 * env8;
              putPt(out, i, x8, y8, 0.208);
            } else if (i < MAIN_COUNT * 0.92) {
              putPt(out, i, Math.cos(aa8) * 0.28, -0.46 + Math.sin(aa8) * 0.04, -0.19);
            } else {
              var l8a = i % 10, la8a = l8a * 0.6283;
              putPt(out, i, Math.cos(la8a) * 0.23, -0.05 + Math.sin(la8a) * 0.04, 0.242);
            }
          }
          return out;
        }
        if (auId === 9) {
          // 9 · Isomeetriline 3D Nutikorteri Korruseplaan (ruumilised seinad, 4 oranži põrandakütte tsooni, MQTT andmevood & ukse/liikumisanduri LED-id, mode 19.0)
          var walls9 = [[-0.62, -0.38, 0.62, -0.38], [0.62, -0.38, 0.62, 0.38], [0.62, 0.38, -0.62, 0.38], [-0.62, 0.38, -0.62, -0.38], [-0.08, -0.38, -0.08, 0.10], [-0.08, 0.24, -0.08, 0.38], [-0.08, 0.02, 0.42, 0.02]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var ta9 = rng();
            if (i < MAIN_COUNT * 0.54) {
              var wl = walls9[i % walls9.length];
              var wx9 = wl[0] + (wl[2] - wl[0]) * ta9;
              var wz9 = wl[1] + (wl[3] - wl[1]) * ta9;
              var wy9 = ((i % 4) / 3.0) * 0.18 - 0.12;
              var p9f = rotY3(wx9, wy9, wz9, -0.52);
              putPt(out, i, p9f[0], p9f[1] + p9f[2] * 0.42, Math.min(0.16, Math.max(-0.15, p9f[2] * 0.5)));
            } else if (i < MAIN_COUNT * 0.76) {
              // Soe-oranž vesipõrandakütte serpentiin elutoas ja stuudios (z = -0.19)
              var rmX = (i % 2 === 0 ? -0.35 : 0.26);
              var lp9 = (Math.floor(i / 2) % 5 - 2) * 0.06;
              var p9h = rotY3(rmX + (ta9 - 0.5) * 0.36, -0.12, lp9 + (i % 2 === 0 ? 0.0 : -0.18), -0.52);
              putPt(out, i, p9h[0], p9h[1] + p9h[2] * 0.42, -0.19);
            } else if (i < MAIN_COUNT * 0.92) {
              // Säravvalged MQTT automaatikakiired kesksõlmest tubadesse (z = 0.208)
              var tg9 = [[-0.36, 0.18], [-0.36, -0.20], [0.28, 0.20], [0.28, -0.20]][i % 4];
              var p9m = rotY3(tg9[0] * ta9, -0.02, tg9[1] * ta9, -0.52);
              putPt(out, i, p9m[0], p9m[1] + p9m[2] * 0.42, 0.208);
            } else {
              var sPts = [[-0.08, 0.17], [0.50, 0.02], [-0.36, 0.20], [0.28, -0.20], [-0.62, 0.0]][i % 5];
              var p9s = rotY3(sPts[0], 0.08, sPts[1], -0.52);
              putPt(out, i, p9s[0], p9s[1] + p9s[2] * 0.42, 0.242);
            }
          }
          return out;
        }
        // 10 · Ruumiline Nutikodu Paviljon & Keskel Mitmeteljeliselt Pöörlev Valge Home-Assistant Kristall (mode 22.0)
        var roof10 = [[0.0, 0.54, 0.24], [0.50, 0.14, 0.24], [-0.50, 0.14, 0.24], [0.0, 0.54, -0.24], [0.50, 0.14, -0.24], [-0.50, 0.14, -0.24]];
        var rEdges10 = [[0,1],[0,2],[3,4],[3,5],[0,3],[1,4],[2,5]];
        for (i = 0; i < MAIN_COUNT; i++) {
          var ta10 = rng();
          if (i < MAIN_COUNT * 0.30) {
            var ov10a = [[0,0.24,0],[0,-0.24,0],[0.20,0,0],[-0.20,0,0],[0,0,0.20],[0,0,-0.20]];
            var oe10a = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i % 12];
            putPt(out, i, ov10a[oe10a[0]][0] + (ov10a[oe10a[1]][0] - ov10a[oe10a[0]][0]) * ta10, ov10a[oe10a[0]][1] + (ov10a[oe10a[1]][1] - ov10a[oe10a[0]][1]) * ta10, ov10a[oe10a[0]][2] + (ov10a[oe10a[1]][2] - ov10a[oe10a[0]][2]) * ta10);
          } else {
            // Välimine 3D maja sõrestik (kõik punktid length >= 0.35 > 0.31!)
            if (i % 2 === 0) {
              var re10 = rEdges10[Math.floor(i / 2) % rEdges10.length];
              var ra = roof10[re10[0]], rb = roof10[re10[1]];
              putPt(out, i, ra[0] + (rb[0] - ra[0]) * ta10, ra[1] + (rb[1] - ra[1]) * ta10, ra[2] + (rb[2] - ra[2]) * ta10);
            } else {
              var col10 = Math.floor(i / 2) % 4;
              var cx10 = (col10 % 2 === 0 ? -0.44 : 0.44), cz10 = (col10 < 2 ? -0.22 : 0.22);
              if (i % 6 === 1) putPt(out, i, -0.44 + ta10 * 0.88, -0.40, cz10);
              else putPt(out, i, cx10, -0.40 + ta10 * 0.54, cz10);
            }
            var p10a = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.38);
            putPt(out, i, p10a[0], p10a[1], p10a[2]);
          }
        }
        return out;
      }

      if (shape.indexOf("mlab10-") === 0) {
        var mlId = parseInt(shape.slice(7), 10) || 1;
        if (mlId === 1) {
          // 1 · Küber-HUD AI-Tuum & 4 Asümmeetrilist Vastassuunas Pöörlevat Kronograafi-Segmenti (mode 24.0: kuusnurkne Proxmox tuum + päripäeva valge tensor-rootor + vastupäeva oranžid HUD-kaared + LED-id!)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm1 = rng(), am1 = tm1 * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              var hx1 = i % 6, h1m = hx1 * 1.0472, h2m = (hx1 + 1) * 1.0472;
              putPrismBar3D(out, i, Math.cos(h1m) * 0.38, Math.sin(h1m) * 0.38, Math.cos(h2m) * 0.38, Math.sin(h2m) * 0.38, 0.018, 0.07, Math.floor(i / 6), tm1);
            } else if (i < MAIN_COUNT * 0.64) {
              // Päripäeva pöörlev säravvalge 6-labaga Tensor-rootor & sisering (z = 0.210)
              if (i % 4 === 0) {
                var rIn1 = (i % 8 === 0 ? 0.065 : 0.25);
                putPt(out, i, Math.cos(am1) * rIn1, Math.sin(am1) * rIn1, 0.210);
              } else {
                var blM1 = i % 6, rbM1 = 0.065 + tm1 * 0.18;
                var abM1 = blM1 * 1.0472 + rbM1 * 2.8;
                putPt(out, i, Math.cos(abM1) * rbM1, Math.sin(abM1) * rbM1, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              // Vastupäeva pöörlevad 4 ebaühtlaselt jaotatud oranži HUD-kronograafi segmenti (z = -0.200)
              var sgM1 = pickAsymArc4(rng());
              var aM1 = sgM1[0] + (tm1 - 0.5) * sgM1[1];
              if (i % 4 === 0) {
                var tkM1 = sgM1[0] + ((Math.floor(rng() * 7) / 6.0) - 0.5) * sgM1[1];
                putPt(out, i, Math.cos(tkM1) * (0.48 + tm1 * 0.065), Math.sin(tkM1) * (0.48 + tm1 * 0.065), -0.200);
              } else {
                var rM1 = (i % 2 === 0 ? 0.48 : 0.545);
                putPt(out, i, Math.cos(aM1) * rM1, Math.sin(aM1) * rM1, -0.200);
              }
            } else {
              var l1m = i % 6, la1m = l1m * 1.0472;
              putPt(out, i, Math.cos(la1m) * 0.38, Math.sin(la1m) * 0.38, 0.242);
            }
          }
          return out;
        }
        if (mlId === 2) {
          // 2 · Anatoomiline 3D Kaksik-Poolkeraga Digitaalne AI-Aju & Serveri Toitejuured (28 kortikaalset kurdu + valge sünapsituum + oranžid andmesiinid, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm2 = rng(), am2 = tm2 * 6.2832;
            if (i < MAIN_COUNT * 0.58) {
              // Vasak ja parem 3D ajupoolkera orgaaniliste kurdudega (central fissure keskel!)
              var hemi = (i % 2 === 0 ? -1.0 : 1.0);
              var fold = Math.floor(i / 2) % 14;
              var latB = ((fold / 13.0) - 0.45) * 1.35;
              var uB2 = (tm2 - 0.5) * Math.PI * 0.92;
              var rCort = 0.38 + Math.sin(uB2 * 6.0 + fold * 1.7) * 0.032;
              var bx2 = hemi * (0.045 + Math.abs(Math.cos(latB)) * Math.cos(uB2 * 0.5) * rCort * 0.85);
              var by2 = 0.08 + Math.sin(latB) * 0.34 + Math.cos(uB2 * 5.0 + fold) * 0.022;
              var bz2 = Math.sin(uB2) * rCort * 0.85;
              putPt(out, i, bx2, by2, Math.min(0.16, Math.max(-0.15, bz2)));
            } else if (i < MAIN_COUNT * 0.78) {
              // Säravvalge helendav LLM sünapsituum aju keskel (z = 0.208)
              var p2b = Math.acos(1 - 2 * rng()), r2b = (i % 2 === 0 ? 0.16 : 0.09);
              putPt(out, i, Math.sin(p2b) * Math.cos(am2) * r2b * 1.2, 0.08 + Math.cos(p2b) * r2b, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              // Alumine serveri pjedestaal + 6 vaseoranži neuraal-andmesiini ajju (z = -0.19)
              if (i % 3 === 0) {
                putBoxEdge(out, i, 0.0, -0.44, 0.0, 0.38, 0.045, 0.14, i, tm2);
                out[i * 3 + 2] = -0.19;
              } else {
                var rtI = (i % 6 - 2.5) * 0.12;
                putPt(out, i, bez3(rtI, rtI * 0.35, rtI * 0.65, tm2), -0.40 + tm2 * 0.42, -0.19);
              }
            } else {
              var l2m = i % 6;
              putPt(out, i, -0.30 + l2m * 0.12, -0.43, 0.242);
            }
          }
          return out;
        }
        if (mlId === 3) {
          // 3 · Lokaalne AI RTX/Tensor Graafikakaart (tahutud 3D prisma-korpus + 2× 9-labaga säravvalget turbiini + 5 S-kujulist vasktoru + PCIe x16, mode 17.0)
          var shV3 = [[-0.68, 0.26], [0.62, 0.26], [0.70, 0.18], [0.70, -0.18], [0.62, -0.26], [-0.68, -0.26]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm3 = rng(), am3 = tm3 * 6.2832;
            if (i < MAIN_COUNT * 0.32) {
              var s3i = i % shV3.length, v3a = shV3[s3i], v3b = shV3[(s3i + 1) % shV3.length];
              putPrismBar3D(out, i, v3a[0], v3a[1], v3b[0], v3b[1], 0.015, 0.11, Math.floor(i / 6), tm3);
            } else if (i < MAIN_COUNT * 0.70) {
              // 2 teravat 9-labaga säravvalget jahutusventilaatorit (-0.32 ja +0.32, z = 0.208)
              var fx3 = (i % 2 === 0 ? -0.31 : 0.33);
              if (Math.floor(i / 2) % 4 === 0) {
                var rF3 = (i % 8 < 2 ? 0.05 : 0.195);
                putPt(out, i, fx3 + Math.cos(am3) * rF3, Math.sin(am3) * rF3, 0.208);
              } else {
                var bl3m = Math.floor(i / 2) % 9, rb3m = 0.05 + tm3 * 0.14;
                var ab3m = bl3m * 0.6981 + rb3m * 3.1;
                putPt(out, i, fx3 + Math.cos(ab3m) * rb3m, Math.sin(ab3m) * rb3m, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.92) {
              // 5 S-kujulist vaseoranži soojustoru + alumine PCIe x16 siin + vasak I/O kronstein
              if (i % 4 === 0) putPt(out, i, -0.46 + tm3 * 0.72, -0.31, -0.19);
              else if (i % 5 === 0) putPt(out, i, -0.72, -0.34 + tm3 * 0.66, 0.0);
              else {
                var hp3 = (i % 5 - 2) * 0.085;
                putPt(out, i, -0.62 + tm3 * 1.24, hp3 + Math.sin(tm3 * Math.PI * 2.0) * 0.035, -0.19);
              }
            } else {
              var l3m = i % 8;
              putPt(out, i, 0.08 + l3m * 0.068, 0.25, 0.242);
            }
          }
          return out;
        }
        if (mlId === 4) {
          // 4 · 3-Kihiline Güroskoopiline Kvant-/AI-Tuum (3D ikosaeeder-serverituum + päripäeva valge siserõngas + vastupäeva 4 oranži kardaanikaart + LED-id, mode 24.0)
          var phi4 = 1.618034;
          var iv4 = [[-1,phi4,0],[1,phi4,0],[-1,-phi4,0],[1,-phi4,0],[0,-1,phi4],[0,1,phi4],[0,-1,-phi4],[0,1,-phi4],[phi4,0,-1],[phi4,0,1],[-phi4,0,-1],[-phi4,0,1]];
          var ie4 = [[0,1],[0,5],[0,11],[1,5],[1,9],[2,3],[2,4],[2,10],[3,6],[3,8],[4,9],[5,11],[6,7],[7,10],[8,9],[10,11],[0,7],[2,6],[4,5],[1,8]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm4 = rng(), am4 = tm4 * 6.2832;
            if (i < MAIN_COUNT * 0.36) {
              var e4m = ie4[i % ie4.length], a4i = iv4[e4m[0]], b4i = iv4[e4m[1]];
              putPt(out, i, (a4i[0] + (b4i[0] - a4i[0]) * tm4) * 0.145, (a4i[1] + (b4i[1] - a4i[1]) * tm4) * 0.145, (a4i[2] + (b4i[2] - a4i[2]) * tm4) * 0.08);
            } else if (i < MAIN_COUNT * 0.66) {
              // Päripäeva pöörlev valge täppis-güroskoobirõngas ristkiirtega (z = 0.210)
              if (i % 6 === 0) {
                var gTk = (Math.floor(i / 6) % 24) * (Math.PI / 12.0);
                putPt(out, i, Math.cos(gTk) * (0.35 + tm4 * 0.05), Math.sin(gTk) * (0.35 + tm4 * 0.05), 0.210);
              } else {
                putPt(out, i, Math.cos(am4) * (i % 2 === 0 ? 0.35 : 0.40), Math.sin(am4) * (i % 2 === 0 ? 0.35 : 0.40), 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              // Vastupäeva pöörlevad 4 asümmeetrilist oranži kardaani-segmenti (z = -0.200)
              var sg4m = pickAsymArc4(rng());
              var a4o = sg4m[0] + (tm4 - 0.5) * sg4m[1];
              var r4o = (i % 3 === 0 ? (0.50 + tm4 * 0.065) : (i % 2 === 0 ? 0.50 : 0.565));
              putPt(out, i, Math.cos(a4o) * r4o, Math.sin(a4o) * r4o, -0.200);
            } else {
              var l4m = i % 8, la4m = l4m * 0.7854;
              putPt(out, i, Math.cos(la4m) * 0.45, Math.sin(la4m) * 0.45, 0.242);
            }
          }
          return out;
        }
        if (mlId === 5) {
          // 5 · Veejahutusega (AIO) Koduserveri Tuum (ülemine 240mm radiaator + keskne AIO pumbaplokk pöörleva valge rootori & vastupäeva oranži rõngaga + 4 DDR4 RAM + voolikud, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm5 = rng(), am5 = tm5 * 6.2832;
            if (i < MAIN_COUNT * 0.34) {
              // Ülemine 240mm veejahutusradiaator + paremal 4 DDR4 RAM moodulit + vasak VRM jahuti
              if (i % 3 === 0) {
                putCorrugatedBox(out, i, 0.0, 0.44, 0.0, 0.52, 0.065, 0.10, Math.floor(i / 3), tm5);
              } else if (i % 3 === 1) {
                var rm5 = Math.floor(i / 3) % 4;
                putPt(out, i, 0.36 + rm5 * 0.045, (tm5 - 0.5) * 0.38, (rng() - 0.5) * 0.08);
              } else {
                putBoxEdge(out, i, -0.44, 0.0, 0.0, 0.075, 0.24, 0.08, Math.floor(i / 3), tm5);
              }
            } else if (i < MAIN_COUNT * 0.62) {
              // Keskne AIO CPU veeplokk (0,0): päripäeva pöörlev valge impeller & infinity-rõngas (z = 0.210)
              if (i % 4 === 0) putPt(out, i, Math.cos(am5) * (i % 8 === 0 ? 0.05 : 0.20), Math.sin(am5) * (i % 8 === 0 ? 0.05 : 0.20), 0.210);
              else {
                var bl5m = i % 7, rb5m = 0.05 + tm5 * 0.145;
                var ab5m = bl5m * 0.8976 + rb5m * 3.0;
                putPt(out, i, Math.cos(ab5m) * rb5m, Math.sin(ab5m) * rb5m, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.93) {
              // Vastupäeva pöörlevad 4 oranži pumbavõru segmenti (z = -0.200)
              var sg5m = pickAsymArc4(rng());
              var a5o = sg5m[0] + (tm5 - 0.5) * sg5m[1];
              putPt(out, i, Math.cos(a5o) * (i % 2 === 0 ? 0.25 : 0.285), Math.sin(a5o) * (i % 2 === 0 ? 0.25 : 0.285), -0.200);
            } else {
              var l5m = i % 6;
              putPt(out, i, -0.34 + l5m * 0.135, 0.44, 0.242);
            }
          }
          return out;
        }
        if (mlId === 6) {
          // 6 · 3-Blade Vertikaalne Proxmox / AI Monoliit (26° 3D nurga all: 2 lillat serveri-blade'i + keskmine säravvalge Ollama AI-blade + vaskne NVMe RAID alusplaat & live impulsid, mode 19.0)
          var bXs6 = [-0.30, 0.0, 0.30];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm6 = rng();
            if (i < MAIN_COUNT * 0.72) {
              var bI6 = i % 3;
              var bx6 = bXs6[bI6];
              var bh6 = (bI6 === 1 ? 0.46 : 0.38);
              putCorrugatedBox(out, i, bx6, -0.40 + bh6, 0.0, 0.085, bh6, 0.22, Math.floor(i / 3), tm6);
              var p6b = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.44);
              putPt(out, i, p6b[0], p6b[1], bI6 === 1 ? 0.208 : Math.min(0.16, Math.max(-0.15, p6b[2])));
            } else if (i < MAIN_COUNT * 0.92) {
              // Alumine vaseoranž NVMe RAID-1 emaplaadi dokk (-0.19)
              putBoxEdge(out, i, 0.0, -0.44, 0.0, 0.48, 0.04, 0.28, i, tm6);
              var p6d = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.44);
              putPt(out, i, p6d[0], p6d[1], -0.19);
            } else {
              var bL6 = i % 3, rL6 = Math.floor(i / 3) % 4;
              var p6l = rotY3(bXs6[bL6], -0.22 + rL6 * 0.16, 0.23, -0.44);
              putPt(out, i, p6l[0], p6l[1], 0.242);
            }
          }
          return out;
        }
        if (mlId === 7) {
          // 7 · LLM Transformer-Spire & Vastassuunas Pöörlevad Kontekstirõngad (astmeline kuusnurkne neuraaltorn + päripäeva valge token-halo + vastupäeva oranžid HUD-kaared, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm7 = rng(), am7 = tm7 * 6.2832;
            if (i < MAIN_COUNT * 0.44) {
              var lv7 = i % 5;
              var rLv = 0.34 - lv7 * 0.055;
              var yLv = -0.32 + lv7 * 0.16;
              var hx7 = Math.floor(i / 5) % 6, h7a = hx7 * 1.0472, h7b = (hx7 + 1) * 1.0472;
              putPt(out, i, (Math.cos(h7a) + (Math.cos(h7b) - Math.cos(h7a)) * tm7) * rLv, yLv, (Math.sin(h7a) + (Math.sin(h7b) - Math.sin(h7a)) * tm7) * rLv * 0.35);
            } else if (i < MAIN_COUNT * 0.68) {
              putPt(out, i, Math.cos(am7) * (i % 2 === 0 ? 0.39 : 0.43), Math.sin(am7) * (i % 2 === 0 ? 0.39 : 0.43), 0.210);
            } else if (i < MAIN_COUNT * 0.94) {
              var sg7m = pickAsymArc4(rng());
              var a7o = sg7m[0] + (tm7 - 0.5) * sg7m[1];
              var r7o = (i % 3 === 0 ? (0.50 + tm7 * 0.06) : (i % 2 === 0 ? 0.50 : 0.56));
              putPt(out, i, Math.cos(a7o) * r7o, Math.sin(a7o) * r7o, -0.200);
            } else {
              var l7m = i % 6, la7m = l7m * 1.0472;
              putPt(out, i, Math.cos(la7m) * 0.46, Math.sin(la7m) * 0.46, 0.242);
            }
          }
          return out;
        }
        if (mlId === 8) {
          // 8 · Privaatpilve Krüpto-Seif & 4 Nurgaraami (4 ruumilist konsoolinurka + päripäeva valge 8-kodaraga seifiratas + vastupäeva 4 oranži koodikaart + LED-id, mode 24.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm8 = rng(), am8 = tm8 * 6.2832;
            if (i < MAIN_COUNT * 0.32) {
              // 4 teravat 3D prisma-nurgaraami (Pic 2 stiilis, lillad #a89cf5)
              var cn8 = i % 4;
              var sx8 = (cn8 % 2 === 0 ? -1 : 1), sy8 = (cn8 < 2 ? 1 : -1);
              var isH8 = (Math.floor(i / 4) % 2 === 0);
              if (isH8) putPrismBar3D(out, i, sx8 * 0.68, sy8 * 0.48, sx8 * 0.44, sy8 * 0.48, 0.016, 0.07, Math.floor(i / 8), tm8);
              else putPrismBar3D(out, i, sx8 * 0.68, sy8 * 0.48, sx8 * 0.68, sy8 * 0.24, 0.016, 0.07, Math.floor(i / 8), tm8);
            } else if (i < MAIN_COUNT * 0.64) {
              // Keskel päripäeva pöörlev valge 8-kodaraga krüpto-lukuratas (z = 0.210)
              if (i % 3 === 0) {
                var sp8 = (Math.floor(i / 3) % 8) * 0.7854;
                putPt(out, i, Math.cos(sp8) * (0.08 + tm8 * 0.22), Math.sin(sp8) * (0.08 + tm8 * 0.22), 0.210);
              } else {
                var r8v = (i % 2 === 0 ? 0.08 : (0.30 + (Math.sin(am8 * 16.0) > 0.0 ? 0.025 : 0.0)));
                putPt(out, i, Math.cos(am8) * r8v, Math.sin(am8) * r8v, 0.210);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              // Vastupäeva pöörlevad 4 ebaühtlast oranži šifri-segmenti (z = -0.200)
              var sg8m = pickAsymArc4(rng());
              var a8o = sg8m[0] + (tm8 - 0.5) * sg8m[1];
              var r8o = (i % 4 === 0 ? (0.40 + tm8 * 0.06) : (i % 2 === 0 ? 0.40 : 0.46));
              putPt(out, i, Math.cos(a8o) * r8o, Math.sin(a8o) * r8o, -0.200);
            } else {
              var cn8l = i % 4;
              putPt(out, i, (cn8l % 2 === 0 ? -0.62 : 0.62), (cn8l < 2 ? 0.42 : -0.42), 0.242);
            }
          }
          return out;
        }
        if (mlId === 9) {
          // 9 · 300mm AI Ränivahvel (Silicon Wafer) & Laser-Litograafia Skänner (mikrokiipide võrgustikuga räniketas + oranž kanderõngas + LIVE pöörlev valge laserkiir, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tm9 = rng(), am9 = tm9 * 6.2832;
            if (i < MAIN_COUNT * 0.46) {
              // Ümmarguse ränivahvli (R = 0.46) kiibiruudustik (lõigatud täpselt ringi sisse!)
              var ln9 = ((Math.floor(i / 2) % 11) - 5) * 0.082;
              var maxSpan = Math.sqrt(Math.max(0.001, 0.46 * 0.46 - ln9 * ln9));
              var u9w = (tm9 * 2.0 - 1.0) * maxSpan;
              if (i % 2 === 0) putPt(out, i, u9w, ln9, 0.0);
              else putPt(out, i, ln9, u9w, 0.0);
            } else if (i < MAIN_COUNT * 0.74) {
              // LIVE pöörlev valge laser-skänneri sihik & 3 skaneerimiskiirt (z = 0.208)
              if (i % 3 === 0) putPt(out, i, Math.cos(am9) * (i % 6 === 0 ? 0.07 : 0.46), Math.sin(am9) * (i % 6 === 0 ? 0.07 : 0.46), 0.208);
              else {
                var bmA = (i % 3) * 2.0944 + (rng() - 0.5) * 0.14;
                putPt(out, i, Math.cos(bmA) * tm9 * 0.45, Math.sin(bmA) * tm9 * 0.45, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, Math.cos(am9) * 0.54, Math.sin(am9) * 0.54, -0.19);
            } else {
              var l9m = i % 8, la9m = l9m * 0.7854;
              putPt(out, i, Math.cos(la9m) * 0.54, Math.sin(la9m) * 0.54, 0.242);
            }
          }
          return out;
        }
        // 10 · Ruumiline 3D Prisma-Eksoskelett & Keskel Mitmeteljeliselt Pöörlev Valge Täht-Tuum (mode 22.0)
        var exV = [[-0.36,-0.36,-0.24],[0.36,-0.36,-0.24],[0.36,0.36,-0.24],[-0.36,0.36,-0.24],[-0.36,-0.36,0.24],[0.36,-0.36,0.24],[0.36,0.36,0.24],[-0.36,0.36,0.24]];
        var exE = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
        for (i = 0; i < MAIN_COUNT; i++) {
          var tm10 = rng();
          if (i < MAIN_COUNT * 0.34) {
            // LIVE mitmeteljeliselt pöörlev valge Merkaba / täht-oktaeeder tuum (length < 0.29!)
            var t1 = [[0.18,0.18,0.18],[0.18,-0.18,-0.18],[-0.18,0.18,-0.18],[-0.18,-0.18,0.18]];
            var t2 = [[-0.18,-0.18,-0.18],[-0.18,0.18,0.18],[0.18,-0.18,0.18],[0.18,0.18,-0.18]];
            var te10 = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]][i % 6];
            var ts = (i % 12 < 6 ? t1 : t2);
            putPt(out, i, ts[te10[0]][0] + (ts[te10[1]][0] - ts[te10[0]][0]) * tm10, ts[te10[0]][1] + (ts[te10[1]][1] - ts[te10[0]][1]) * tm10, ts[te10[0]][2] + (ts[te10[1]][2] - ts[te10[0]][2]) * tm10);
          } else {
            // Tugev ruumiline eksoskelett (kõik punktid length >= 0.43 > 0.31!)
            var ed10 = exE[i % 12];
            var pA10 = exV[ed10[0]], pB10 = exV[ed10[1]];
            var off10 = ((Math.floor(i / 12) % 3) - 1) * 0.018;
            var q10 = rotY3(pA10[0] + (pB10[0] - pA10[0]) * tm10 + off10, pA10[1] + (pB10[1] - pA10[1]) * tm10 + off10, pA10[2] + (pB10[2] - pA10[2]) * tm10, -0.46);
            putPt(out, i, q10[0], q10[1], q10[2]);
          }
        }
        return out;
      }

      if (shape.indexOf("klab10-") === 0) {
        var klId = parseInt(shape.slice(7), 10) || 1;
        if (klId === 1) {
          // 1 · Kodu & AI-Turbiin (3D Kodu/Kodulabori Arhitektuurraam + Serverialus LED-idega + LIVE pöörlev valge AI-tuum südames + vasksed siinid, mode 18.0)
          var houseV = [[0.0, 0.56], [0.56, 0.12], [0.42, 0.12], [0.42, -0.44], [-0.42, -0.44], [-0.42, 0.12], [-0.56, 0.12]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tk1 = rng(), ak1 = tk1 * 6.283;
            if (i < MAIN_COUNT * 0.42) {
              var hvI = i % houseV.length;
              var hA = houseV[hvI], hB = houseV[(hvI + 1) % houseV.length];
              if (i % 7 === 0) {
                putPt(out, i, hA[0], hA[1], -0.14 + tk1 * 0.28);
              } else {
                putPt(out, i, hA[0] + (hB[0] - hA[0]) * tk1, hA[1] + (hB[1] - hA[1]) * tk1, (i % 2 === 0 ? 0.14 : -0.14));
              }
            } else if (i < MAIN_COUNT * 0.72) {
              // Maja südames LIVE 60fps pöörlev säravvalge AI-tuum / sünapsiturbiin (0,0, z=0.208)
              if (i % 4 === 0) {
                var rK1 = (i % 8 === 0 ? 0.055 : 0.205);
                putPt(out, i, Math.cos(ak1) * rK1, Math.sin(ak1) * rK1, 0.208);
              } else {
                var blK1 = i % 8, rbK1 = 0.055 + tk1 * 0.145;
                var abK1 = blK1 * 0.7854 + rbK1 * 3.1;
                putPt(out, i, Math.cos(abK1) * rbK1, Math.sin(abK1) * rbK1, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.92) {
              // Alumine serverimoodul + vaseoranžid emaplaadi rajad AI-tuuma
              if (i % 2 === 0) {
                var trC = (Math.floor(i / 2) % 5 - 2) * 0.14;
                putPt(out, i, bez3(trC, trC * 0.4, 0.0, tk1), -0.40 + tk1 * 0.24, -0.19);
              } else {
                putPt(out, i, -0.36 + tk1 * 0.72, (i % 4 === 1 ? -0.30 : -0.38), -0.19);
              }
            } else {
              var lk1 = i % 6;
              putPt(out, i, -0.28 + lk1 * 0.112, -0.34, 0.242);
            }
          }
          return out;
        }
        if (klId === 2) {
          // 2 · 3D AI-Kiip & Rahulikult Pöörlev Tensor-Rõngas (astmeline ränikiip + 28 erineva pikkusega vaskrada + pöörlev valge AI-sihik z=0.224, mode 18.0)
          var pLens2 = [0.56, 0.68, 0.60, 0.74, 0.58, 0.70, 0.62];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tk2 = rng(), ak2 = tk2 * 6.283;
            if (i < MAIN_COUNT * 0.34) {
              var tier2 = (i % 2 === 0 ? 0.40 : 0.29);
              putBoxEdge(out, i, 0.0, 0.0, (i % 2 === 0 ? -0.04 : 0.04), tier2, tier2, 0.045, Math.floor(i / 2), tk2);
            } else if (i < MAIN_COUNT * 0.66) {
              // Rahulikult pöörlev valge AI-tensorrõngas + 6 radiaalkiirt kiibi keskel (z = 0.224)
              if (i % 5 === 0) {
                var spA2 = (Math.floor(i / 5) % 6) * 1.0472;
                putPt(out, i, Math.cos(spA2) * (0.06 + tk2 * 0.16), Math.sin(spA2) * (0.06 + tk2 * 0.16), 0.224);
              } else {
                var rT2 = (i % 3 === 0 ? 0.06 : (0.22 + (Math.sin(ak2 * 8.0) > 0.0 ? 0.022 : 0.0)));
                putPt(out, i, Math.cos(ak2) * rT2, Math.sin(ak2) * rT2, 0.224);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              // 28 erineva pikkusega vaseoranži trükkplaadi rada + jootepadjad (z = -0.19)
              var sd2 = i % 4, sl2 = Math.floor(i / 4) % 7;
              var off2 = (sl2 - 3) * 0.105;
              var max2 = pLens2[(sl2 + sd2 * 2) % 7];
              if (tk2 > 0.84) {
                var padA = rng() * 6.283;
                var pxP = (sd2 < 2 ? off2 : (sd2 === 2 ? -max2 : max2)) + Math.cos(padA) * 0.02;
                var pyP = (sd2 >= 2 ? off2 : (sd2 === 0 ? max2 : -max2)) + Math.sin(padA) * 0.02;
                putPt(out, i, pxP, pyP, -0.19);
              } else {
                var lCur = 0.41 + (tk2 / 0.84) * (max2 - 0.42);
                putPt(out, i, sd2 < 2 ? off2 : (sd2 === 2 ? -lCur : lCur), sd2 >= 2 ? off2 : (sd2 === 0 ? lCur : -lCur), -0.19);
              }
            } else {
              var c2k = i % 4;
              putPt(out, i, (c2k % 2 === 0 ? -0.35 : 0.35), (c2k < 2 ? 0.35 : -0.35), 0.242);
            }
          }
          return out;
        }
        if (klId === 3) {
          // 3 · Koduserver ↔ Digitaalne AI-Aju Sild (vasakul puhas Proxmox serveritorn LED-idega, paremal säravvalge 3D AI-ajupoolkera, keskel live token-sild, mode 19.0)
          var bNodes3 = [];
          for (var bn = 0; bn < 18; bn++) {
            var bGa = bn * 2.39996, bNy = 1 - (bn / 17.0) * 2, bNr = Math.sqrt(Math.max(0, 1 - bNy * bNy));
            bNodes3.push([0.46 + Math.abs(Math.cos(bGa)) * bNr * 0.26 * (bn % 2 === 0 ? 1 : -0.7), bNy * 0.34, Math.sin(bGa) * bNr * 0.22]);
          }
          for (i = 0; i < MAIN_COUNT; i++) {
            var tk3 = rng();
            if (i < MAIN_COUNT * 0.36) {
              // Vasak puhas serveritorn (-0.50) 5 riiuliga
              if (i % 5 === 0) {
                var sh3 = -0.30 + (Math.floor(rng() * 5) / 4.0) * 0.60;
                putPt(out, i, -0.50 + (tk3 - 0.5) * 0.34, sh3, 0.14);
              } else {
                putBoxEdge(out, i, -0.50, 0.0, 0.0, 0.19, 0.38, 0.15, i, tk3);
              }
            } else if (i < MAIN_COUNT * 0.72) {
              // Parem 3D sünaptiline AI-aju (+0.46, säravvalge + lilla sünapsivõrk)
              var nA3 = bNodes3[i % 18], nB3 = bNodes3[(i + 1 + (Math.floor(i / 18) % 3)) % 18];
              if (i % 3 === 0) {
                var a3n = rng() * 6.283, r3n = 0.032 * Math.sqrt(rng());
                putPt(out, i, nA3[0] + Math.cos(a3n) * r3n, nA3[1] + Math.sin(a3n) * r3n, 0.208);
              } else {
                putPt(out, i, nA3[0] + (nB3[0] - nA3[0]) * tk3, nA3[1] + (nB3[1] - nA3[1]) * tk3, (i % 2 === 0 ? 0.208 : nA3[2]));
              }
            } else if (i < MAIN_COUNT * 0.93) {
              // 3 kaarduvat token- ja andmevoogu serveri ja AI-aju vahel
              var st3 = i % 3, sy3 = (st3 - 1) * 0.16;
              putPt(out, i, -0.30 + tk3 * 0.52, sy3 + Math.sin(tk3 * Math.PI) * (st3 === 0 ? 0.08 : (st3 === 2 ? -0.08 : 0.0)), st3 === 1 ? -0.19 : 0.208);
            } else {
              var l3k = i % 5;
              putPt(out, i, -0.37, -0.28 + l3k * 0.14, 0.242);
            }
          }
          return out;
        }
        if (klId === 4) {
          // 4 · Silinder-Workstation / AI-Torn (360° ribidega silinderkorpus + kolmnurkne vaskne Triple-GPU südamik + LIVE pöörlev valge jahutusturbiin, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tk4 = rng(), ak4 = tk4 * 6.283;
            if (i < MAIN_COUNT * 0.44) {
              if (i % 5 === 0) {
                var ringY = (i % 10 === 0 ? 0.36 : -0.36);
                putPt(out, i, Math.cos(ak4) * 0.44, Math.sin(ak4) * 0.44 * 0.42 + ringY, Math.sin(ak4) * 0.15);
              } else {
                var finA = (i % 24) * (Math.PI / 12.0);
                putPt(out, i, Math.cos(finA) * 0.44, -0.36 + tk4 * 0.72, Math.sin(finA) * 0.15);
              }
            } else if (i < MAIN_COUNT * 0.74) {
              // Keskel LIVE pöörlev valge 10-labaga aksiaalturbiin (0,0, z=0.208)
              if (i % 5 === 0) putPt(out, i, Math.cos(ak4) * (i % 10 === 0 ? 0.05 : 0.22), Math.sin(ak4) * (i % 10 === 0 ? 0.05 : 0.22), 0.208);
              else {
                var bl4k = i % 10, rb4k = 0.05 + tk4 * 0.165;
                var ab4k = bl4k * 0.6283 + rb4k * 3.0;
                putPt(out, i, Math.cos(ab4k) * rb4k, Math.sin(ab4k) * rb4k, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.92) {
              // Sisemine kolmnurkne vaseoranž GPU/aurukambri prisma (z = -0.19)
              var triI = i % 3;
              var tA1 = triI * 2.0944 + 0.52, tA2 = (triI + 1) * 2.0944 + 0.52;
              putPt(out, i, (Math.cos(tA1) + (Math.cos(tA2) - Math.cos(tA1)) * tk4) * 0.34, (Math.sin(tA1) + (Math.sin(tA2) - Math.sin(tA1)) * tk4) * 0.34, -0.19);
            } else {
              var l4k = i % 8, la4k = l4k * 0.7854;
              putPt(out, i, Math.cos(la4k) * 0.42, 0.36 + Math.sin(la4k) * 0.16, 0.242);
            }
          }
          return out;
        }
        if (klId === 5) {
          // 5 · Open-WebUI AI-Hologramm & 1U Proxmox Server (all 1U vaskdetailidega server + kohal hõljuv ekraan säravvalge AI helilainega, mode 17.0)
          var nScr5 = Math.floor(MAIN_COUNT * 0.36);
          var scr5 = sampleExtruded3D(function (ctx, w, h) {
            ctx.lineWidth = 12;
            ctx.strokeRect(w * 0.08, h * 0.12, w * 0.84, h * 0.76);
            ctx.lineWidth = 18; ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(w * 0.17, h * 0.38); ctx.lineTo(w * 0.27, h * 0.50); ctx.lineTo(w * 0.17, h * 0.62);
            ctx.stroke();
          }, nScr5, 0.66, 0.30, 0.08, 440, 220, 0.15, 0.72);
          for (i = 0; i < nScr5; i++) putPt(out, i, scr5[i * 3], scr5[i * 3 + 1], scr5[i * 3 + 2]);
          for (i = nScr5; i < MAIN_COUNT; i++) {
            var tk5 = rng();
            if (i < MAIN_COUNT * 0.66) {
              // Säravvalge mitmekihiline AI vastuselaine ekraanil (z = 0.208)
              var wLane = (i % 3 - 1) * 0.035;
              var x5w = -0.18 + tk5 * 0.66;
              var env5 = Math.sin(tk5 * Math.PI);
              var y5w = 0.15 + wLane + Math.sin(tk5 * 18.0 + wLane * 25.0) * 0.10 * env5;
              putPt(out, i, x5w, y5w, 0.208);
            } else if (i < MAIN_COUNT * 0.91) {
              // Alumine lai 1U Proxmox koduserveri blade + vaseoranžid ketta/toitesiinid
              if (i % 4 === 0) putPt(out, i, -0.58 + tk5 * 1.16, -0.34, -0.19);
              else putCorrugatedBox(out, i, 0.0, -0.34, 0.0, 0.64, 0.075, 0.15, i, tk5);
            } else {
              var l5k = i % 8;
              putPt(out, i, -0.52 + l5k * 0.148, -0.31, 0.242);
            }
          }
          return out;
        }
        if (klId === 6) {
          // 6 · Privaat-AI Küberkilp (100% lokaalne AI: 3D ekstrudeeritud kilp + vaseoranžid vooluringid + rahulikult pöörlev valge AI-täht keskel, mode 18.0)
          var nSh6 = Math.floor(MAIN_COUNT * 0.44);
          var sh6 = sampleExtruded3D(function (ctx, w, h) {
            ctx.lineWidth = 15; ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(w * 0.50, h * 0.07);
            ctx.lineTo(w * 0.84, h * 0.21);
            ctx.lineTo(w * 0.79, h * 0.63);
            ctx.lineTo(w * 0.50, h * 0.93);
            ctx.lineTo(w * 0.21, h * 0.63);
            ctx.lineTo(w * 0.16, h * 0.21);
            ctx.closePath();
            ctx.stroke();
          }, nSh6, 0.58, 0.56, 0.14, 380, 380, 0.0, 0.74);
          for (i = 0; i < nSh6; i++) putPt(out, i, sh6[i * 3], sh6[i * 3 + 1], sh6[i * 3 + 2]);
          for (i = nSh6; i < MAIN_COUNT; i++) {
            var tk6 = rng(), ak6 = tk6 * 6.283;
            if (i < MAIN_COUNT * 0.78) {
              // Rahulikult pöörlev valge 6-haruline AI sünapsitäht & rõngas kilbi südames (z = 0.224)
              if (i % 3 === 0) {
                var r6s = (i % 6 === 0 ? 0.07 : 0.22);
                putPt(out, i, Math.cos(ak6) * r6s, Math.sin(ak6) * r6s, 0.224);
              } else {
                var stA = (i % 6) * 1.0472;
                var stA2 = ((i + 2) % 6) * 1.0472;
                putPt(out, i, (Math.cos(stA) + (Math.cos(stA2) - Math.cos(stA)) * tk6) * 0.21, (Math.sin(stA) + (Math.sin(stA2) - Math.sin(stA)) * tk6) * 0.21, 0.224);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              var lkA = (i % 6) * 1.0472 + 0.5236;
              putPt(out, i, Math.cos(lkA) * (0.24 + tk6 * 0.15), Math.sin(lkA) * (0.24 + tk6 * 0.15), -0.19);
            } else {
              var b6 = i % 4;
              var bx6 = [0.0, 0.38, 0.0, -0.38][b6], by6 = [0.48, 0.20, -0.48, 0.20][b6];
              putPt(out, i, bx6, by6, 0.242);
            }
          }
          return out;
        }
        if (klId === 7) {
          // 7 · 3-Kihiline Arhitektuurne Stack (Alumine vaskne Riistvara -> Keskmine lilla Proxmox/Docker -> Ülemine säravvalge AI-Kuppel + 4 fiibersammast, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tk7 = rng(), ak7 = tk7 * 6.283;
            if (i < MAIN_COUNT * 0.26) {
              // Alumine isomeetriline teemantplaat: Riistvara & RAID-1 (vaseoranž z = -0.19)
              var e7a = i % 4;
              var p7 = [[0, 0.26], [0.54, 0], [0, -0.26], [-0.54, 0]];
              putPt(out, i, p7[e7a][0] + (p7[(e7a + 1) % 4][0] - p7[e7a][0]) * tk7, -0.34 + (p7[e7a][1] + (p7[(e7a + 1) % 4][1] - p7[e7a][1]) * tk7) * 0.55, -0.19);
            } else if (i < MAIN_COUNT * 0.56) {
              // Keskmine Proxmox / Konteinerite tasand (y = -0.02)
              var e7b = i % 4;
              var p7b = [[0, 0.24], [0.48, 0], [0, -0.24], [-0.48, 0]];
              var subR = (i % 8 < 4 ? 1.0 : 0.55);
              putPt(out, i, (p7b[e7b][0] + (p7b[(e7b + 1) % 4][0] - p7b[e7b][0]) * tk7) * subR, -0.02 + (p7b[e7b][1] + (p7b[(e7b + 1) % 4][1] - p7b[e7b][1]) * tk7) * 0.55 * subR, 0.02);
            } else if (i < MAIN_COUNT * 0.82) {
              // Ülemine säravvalge geodeetiline Ollama AI-kuppel (y = 0.22..0.46, z = 0.208)
              var lat7 = Math.acos(rng()) * 0.95;
              putPt(out, i, Math.sin(lat7) * Math.cos(ak7) * 0.30, 0.20 + Math.cos(lat7) * 0.25, 0.208);
            } else if (i < MAIN_COUNT * 0.94) {
              var pl7 = i % 4;
              var px7 = [-0.36, 0.36, 0.0, 0.0][pl7], pyOff = [0.0, 0.0, 0.13, -0.13][pl7];
              putPt(out, i, px7, -0.34 + pyOff + tk7 * 0.56, pl7 < 2 ? 0.208 : -0.19);
            } else {
              var l7k = i % 4;
              putPt(out, i, [-0.48, 0.48, 0.0, 0.0][l7k], -0.02 + [0.0, 0.0, 0.13, -0.13][l7k], 0.242);
            }
          }
          return out;
        }
        if (klId === 8) {
          // 8 · AI Arc-Reaktor (12-mähiseline toroidaalne kodulabori tuum + vaseoranžid induktorid + LIVE 60fps pöörlev valge siseturbiin, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tk8 = rng(), ak8 = tk8 * 6.283;
            if (i < MAIN_COUNT * 0.40) {
              var rM8k = (i % 2 === 0 ? 0.54 : 0.42);
              var segGap = Math.sin(ak8 * 12.0) > -0.65;
              var rUse = segGap ? rM8k : 0.48;
              putPt(out, i, Math.cos(ak8) * rUse, Math.sin(ak8) * rUse, (rng() - 0.5) * 0.12);
            } else if (i < MAIN_COUNT * 0.72) {
              // Keskel LIVE 60fps pöörlev valge siseturbiin & tuumarõngas (z = 0.208)
              if (i % 4 === 0) {
                var r8c = (i % 8 === 0 ? 0.08 : 0.30);
                putPt(out, i, Math.cos(ak8) * r8c, Math.sin(ak8) * r8c, 0.208);
              } else {
                var bl8k = i % 12, rb8k = 0.08 + tk8 * 0.215;
                var ab8k = bl8k * 0.5236 + rb8k * 2.6;
                putPt(out, i, Math.cos(ab8k) * rb8k, Math.sin(ab8k) * rb8k, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.92) {
              // 12 radiaalset vaseoranži voolumähist välimisel ringil (z = -0.19)
              var clI = i % 12;
              var clA = clI * 0.5236 + (rng() - 0.5) * 0.11;
              var clR = 0.36 + tk8 * 0.21;
              putPt(out, i, Math.cos(clA) * clR, Math.sin(clA) * clR, -0.19);
            } else {
              var l8k = i % 12, la8k = l8k * 0.5236 + 0.2618;
              putPt(out, i, Math.cos(la8k) * 0.54, Math.sin(la8k) * 0.54, 0.242);
            }
          }
          return out;
        }
        if (klId === 9) {
          // 9 · Vektor-Täppis Mini-Rack (ilma segaste traatkastideta! 3 ekstrudeeritud 3D moodulit: PoE Switch + Dual-Fan AI Server + 4-Bay ZFS NAS & vask-UPS, mode 17.0)
          var nRk9 = Math.floor(MAIN_COUNT * 0.56);
          var rk9 = sampleExtruded3D(function (ctx, w, h) {
            ctx.lineWidth = 10;
            // Racki välisraam
            ctx.strokeRect(w * 0.14, h * 0.06, w * 0.72, h * 0.88);
            // Moodul 1 (Ülal): PoE/VLAN Switch + 10 pordipesa
            ctx.strokeRect(w * 0.18, h * 0.11, w * 0.64, h * 0.16);
            for (var p = 0; p < 8; p++) ctx.strokeRect(w * (0.22 + p * 0.07), h * 0.16, w * 0.045, h * 0.06);
            // Moodul 2 (Keskel): Lokaalne AI Compute Server
            ctx.strokeRect(w * 0.18, h * 0.33, w * 0.64, h * 0.26);
            // Moodul 3 (All): 4-Bay ZFS NAS kettamassiiv
            ctx.strokeRect(w * 0.18, h * 0.65, w * 0.64, h * 0.23);
            for (var b = 0; b < 4; b++) ctx.strokeRect(w * (0.21 + b * 0.15), h * 0.69, w * 0.12, h * 0.15);
          }, nRk9, 0.60, 0.52, 0.16, 420, 380, 0.0, 0.76);
          for (i = 0; i < nRk9; i++) putPt(out, i, rk9[i * 3], rk9[i * 3 + 1], rk9[i * 3 + 2]);
          for (i = nRk9; i < MAIN_COUNT; i++) {
            var tk9 = rng(), ak9 = tk9 * 6.283;
            if (i < MAIN_COUNT * 0.80) {
              // AI-serveri 2 säravvalget jahutusvõret keskmisel moodulil (z = 0.208)
              var fx9 = (i % 2 === 0 ? -0.17 : 0.17);
              var r9f = (i % 6 < 2 ? 0.032 : 0.095);
              if (i % 3 === 0) {
                var sp9 = (Math.floor(i / 3) % 6) * 1.0472;
                putPt(out, i, fx9 + Math.cos(sp9) * tk9 * 0.095, 0.04 + Math.sin(sp9) * tk9 * 0.095, 0.208);
              } else {
                putPt(out, i, fx9 + Math.cos(ak9) * r9f, 0.04 + Math.sin(ak9) * r9f, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.91) {
              putPt(out, i, -0.38 + tk9 * 0.76, -0.44, -0.19);
            } else {
              var l9k = i % 8;
              putPt(out, i, -0.30 + l9k * 0.085, (i % 2 === 0 ? 0.38 : -0.22), 0.242);
            }
          }
          return out;
        }
        // 10 · Koduserveri Monoliit & 2 LIVE Vastassuunas Tiirlevat Valget AI/Tailscale Orbiiti (mode 20.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var tk10 = rng(), ak10 = tk10 * 6.283;
          if (i < MAIN_COUNT * 0.54) {
            // Sihvakas ribidega 3D serveri-monoliit keskel (length <= 0.51 < 0.58!)
            if (i % 4 === 0) {
              var bandY = -0.32 + (Math.floor(rng() * 7) / 6.0) * 0.64;
              putBoxEdge(out, i, 0.0, bandY, 0.0, 0.20, 0.008, 0.16, i, tk10);
            } else {
              putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.20, 0.40, 0.16, Math.floor(i / 2), tk10);
            }
            var p10m = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.42);
            putPt(out, i, p10m[0], p10m[1], p10m[2]);
          } else if (i < MAIN_COUNT * 0.92) {
            var ob10 = i % 2;
            var r10o = (ob10 === 0 ? 0.64 : 0.77);
            var tl10o = (ob10 === 0 ? 0.48 : -0.54);
            putPt(out, i, Math.cos(ak10) * r10o, Math.sin(ak10) * r10o * Math.cos(tl10o), Math.sin(ak10) * r10o * Math.sin(tl10o));
          } else {
            var sn10 = i % 4, out10 = (sn10 >= 2);
            var rS10 = out10 ? 0.77 : 0.64, tlS10 = out10 ? -0.54 : 0.48;
            var aS10 = (sn10 % 2) * Math.PI + (out10 ? 0.9 : 0.3);
            var pS10 = Math.acos(1 - 2 * rng()), qS10 = rng() * 6.283, rs10 = 0.028 * Math.cbrt(rng());
            putPt(out, i, Math.cos(aS10) * rS10 + Math.sin(pS10) * Math.cos(qS10) * rs10, Math.sin(aS10) * rS10 * Math.cos(tlS10) + Math.cos(pS10) * rs10, Math.sin(aS10) * rS10 * Math.sin(tlS10) + Math.sin(pS10) * Math.sin(qS10) * rs10);
          }
        }
        return out;
      }

      function putPrismBar3D(outArr, idx, x1, y1, x2, y2, hw, hz, kCode, tVal, zOv) {
        var dx = x2 - x1, dy = y2 - y1;
        var len = Math.sqrt(dx * dx + dy * dy) || 1.0;
        var nx = -dy / len, ny = dx / len;
        var role = kCode % 10;
        var px, py, pz;
        if (role < 4) {
          // 4 pikka teravat 3D prismaserva (ees/taga x ülal/all)
          var sN = (role < 2 ? 1.0 : -1.0) * hw;
          px = x1 + dx * tVal + nx * sN;
          py = y1 + dy * tVal + ny * sN;
          pz = (role % 2 === 0 ? hz : -hz);
        } else if (role < 6) {
          // Keskne neoon-selgroog ees ja taga
          px = x1 + dx * tVal;
          py = y1 + dy * tVal;
          pz = (role === 4 ? hz : -hz);
        } else if (role < 8) {
          // Otsatahukate servad
          var endU = (role === 6 ? 0.0 : 1.0);
          var wU = (tVal * 2.0 - 1.0) * hw;
          px = x1 + dx * endU + nx * wU;
          py = y1 + dy * endU + ny * wU;
          pz = ((kCode % 20) < 10 ? hz : -hz);
        } else {
          // Ruumilised Z-sügavusribid piki prismat
          var stepU = ((Math.floor(kCode / 10) % 7) / 6.0);
          var sideR = (role === 8 ? 1.0 : -1.0) * hw;
          px = x1 + dx * stepU + nx * sideR;
          py = y1 + dy * stepU + ny * sideR;
          pz = -hz + tVal * 2.0 * hz;
        }
        outArr[idx * 3] = px;
        outArr[idx * 3 + 1] = py;
        outArr[idx * 3 + 2] = (zOv !== undefined ? zOv : pz);
      }

      function putCodeGlyph3D(outArr, idx, kCode, tVal, scaleG, hzG, slashZ) {
        // 5 prismasegmenti: '<' (2 haara), '/' (kaldkriips), '>' (2 haara) — kõik ruumilise 3D sügavusega!
        var segs = [
          [-0.20 * scaleG,  0.23 * scaleG, -0.45 * scaleG,  0.0,           undefined],
          [-0.45 * scaleG,  0.0,           -0.20 * scaleG, -0.23 * scaleG, undefined],
          [-0.09 * scaleG, -0.31 * scaleG,  0.09 * scaleG,  0.31 * scaleG, slashZ],
          [ 0.20 * scaleG,  0.23 * scaleG,  0.45 * scaleG,  0.0,           undefined],
          [ 0.45 * scaleG,  0.0,            0.20 * scaleG, -0.23 * scaleG, undefined]
        ];
        var sg = segs[kCode % 5];
        putPrismBar3D(outArr, idx, sg[0], sg[1], sg[2], sg[3], 0.035 * scaleG, hzG, Math.floor(kCode / 5), tVal, sg[4]);
      }

      if (shape.indexOf("code5-") === 0) {
        var cId = parseInt(shape.slice(6), 10) || 1;
        if (cId === 1) {
          // 1 · </> Topelt-Orbiit (täiustatud ruumiline 3D prisma </> + 2 vastassuunas LIVE tiirlevat valget kaldorbiiti + 4 orbiitsõlme, mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tc1 = rng(), ac1 = tc1 * Math.PI * 2.0;
            if (i < MAIN_COUNT * 0.56) {
              putCodeGlyph3D(out, i, i, tc1, 0.98, 0.085);
            } else if (i < MAIN_COUNT * 0.92) {
              var ob1 = i % 2;
              var rc1 = (ob1 === 0 ? 0.64 : 0.76);
              var tlc1 = (ob1 === 0 ? 0.50 : -0.56);
              var bandW = ((Math.floor(i / 2) % 3) - 1) * 0.008;
              putPt(out, i, Math.cos(ac1) * (rc1 + bandW), Math.sin(ac1) * (rc1 + bandW) * Math.cos(tlc1), Math.sin(ac1) * (rc1 + bandW) * Math.sin(tlc1));
            } else {
              // 4 helendavat valget agendi/tokeni sõlme orbiitidel (püsivad oma orbiidivöös!)
              var sn1 = i % 4;
              var isOut1 = (sn1 >= 2);
              var rSn = isOut1 ? 0.775 : 0.64;
              var tlSn = isOut1 ? -0.56 : 0.50;
              var aSn = (sn1 % 2) * Math.PI + (isOut1 ? 0.8 : 0.2);
              var pS1 = Math.acos(1 - 2 * rng()), qS1 = rng() * 6.283, rs1 = 0.028 * Math.cbrt(rng());
              putPt(out, i, Math.cos(aSn) * rSn + Math.sin(pS1) * Math.cos(qS1) * rs1, Math.sin(aSn) * rSn * Math.cos(tlSn) + Math.cos(pS1) * rs1, Math.sin(aSn) * rSn * Math.sin(tlSn) + Math.sin(pS1) * Math.sin(qS1) * rs1);
            }
          }
          return out;
        }
        if (cId === 2) {
          // 2 · </> 3-Orbiidi Güroskoop (ruumiline 3D </> tuum + 3 ristuvat LIVE tiirlevat valget aatomi/güroskoobi orbiiti, mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tc2 = rng(), ac2 = tc2 * Math.PI * 2.0;
            if (i < MAIN_COUNT * 0.54) {
              putCodeGlyph3D(out, i, i, tc2, 0.96, 0.095);
            } else {
              var ob2 = i % 3;
              var rc2 = [0.62, 0.69, 0.77][ob2];
              var tx2 = [0.62, -0.62, 0.14][ob2];
              var tz2 = [0.32, -0.32, 0.0][ob2];
              var ox = Math.cos(ac2) * rc2, oy = Math.sin(ac2) * rc2;
              var yA = oy * Math.cos(tx2), zA = oy * Math.sin(tx2);
              putPt(out, i, ox * Math.cos(tz2) - yA * Math.sin(tz2), ox * Math.sin(tz2) + yA * Math.cos(tz2), zA);
            }
          }
          return out;
        }
        if (cId === 3) {
          // 3 · </> Neoon-Slash & Impulsid (kahetooniline: roheline 3D < >, säravvalge / kaldkriips, vaseoranžid koodirööpad + kihutavad impulsid & LED-id, mode 19.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tc3 = rng(), ac3 = tc3 * Math.PI * 2.0;
            if (i < MAIN_COUNT * 0.64) {
              putCodeGlyph3D(out, i, i, tc3, 1.18, 0.11, 0.208);
            } else if (i < MAIN_COUNT * 0.88) {
              // Vaseoranžid koodiraami kaared ülal ja all + külgmised käsu-impulsi siinid
              if (i % 3 === 0) {
                var sy3 = (i % 2 === 0 ? 0.44 : -0.44);
                putPt(out, i, -0.48 + tc3 * 0.96, sy3 + Math.sin(tc3 * Math.PI) * (sy3 > 0 ? 0.06 : -0.06), -0.19);
              } else {
                var arcS = (i % 2 === 0 ? 0.0 : Math.PI);
                var aArc = arcS - 0.55 + tc3 * 1.10;
                putPt(out, i, Math.cos(aArc) * 0.68, Math.sin(aArc) * 0.52, -0.19);
              }
            } else {
              var l3c = i % 6;
              var lx3 = [-0.52, 0.0, 0.52, -0.52, 0.0, 0.52][l3c];
              var ly3 = (l3c < 3 ? 0.47 : -0.47);
              putPt(out, i, lx3, ly3, 0.242);
            }
          }
          return out;
        }
        if (cId === 4) {
          // 4 · </> Pöörlev Kompileerimisrõngas (3D </> keskel + rahulikult pöörlev valge sihiku/kompilaatori ketas z=0.224 + kuusnurkraam, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tc4 = rng(), ac4 = tc4 * Math.PI * 2.0;
            if (i < MAIN_COUNT * 0.52) {
              putCodeGlyph3D(out, i, i, tc4, 0.92, 0.09);
            } else if (i < MAIN_COUNT * 0.80) {
              // Rahulikult pöörlev valge segmenteeritud kompileerimisrõngas (z = 0.224)
              var seg4 = Math.sin(ac4 * 8.0) > -0.35;
              if (i % 6 === 0) {
                var tk4 = (Math.floor(i / 6) % 24) * (Math.PI / 12.0);
                putPt(out, i, Math.cos(tk4) * (0.50 + tc4 * 0.06), Math.sin(tk4) * (0.50 + tc4 * 0.06), 0.224);
              } else {
                var r4c = seg4 ? 0.56 : 0.49;
                putPt(out, i, Math.cos(ac4) * r4c, Math.sin(ac4) * r4c, 0.224);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              var hx4c = i % 6, h4a = hx4c * 1.0472, h4b = (hx4c + 1) * 1.0472;
              putPt(out, i, (Math.cos(h4a) + (Math.cos(h4b) - Math.cos(h4a)) * tc4) * 0.68, (Math.sin(h4a) + (Math.sin(h4b) - Math.sin(h4a)) * tc4) * 0.68, -0.19);
            } else {
              var l4c = i % 6, la4c = l4c * 1.0472;
              putPt(out, i, Math.cos(la4c) * 0.68, Math.sin(la4c) * 0.68, 0.242);
            }
          }
          return out;
        }
        // 5 · Ruumiline 3D </> Konsooliraamis (rohelised 3D prismasulud < ja > + säravvalge 3D / kaldkriips keskel + 4 ruumilist nurgaraami, mode 17.0)
        var brSegs5 = [
          [-0.25,  0.26, -0.54,  0.0],
          [-0.54,  0.0,  -0.25, -0.26],
          [ 0.25,  0.26,  0.54,  0.0],
          [ 0.54,  0.0,   0.25, -0.26]
        ];
        for (i = 0; i < MAIN_COUNT; i++) {
          var tc5 = rng();
          if (i < MAIN_COUNT * 0.26) {
            // Keskne ruumiline 3D valge '/' prismakaldkriips (z hoitud 0.198..0.230 -> zWhiteBand säravvalge + päris 3D paksus!)
            putPrismBar3D(out, i, -0.105, -0.33, 0.105, 0.33, 0.038, 0.015, i, tc5);
            out[i * 3 + 2] += 0.214;
          } else if (i < MAIN_COUNT * 0.84) {
            var bs5 = brSegs5[i % 4];
            putPrismBar3D(out, i, bs5[0], bs5[1], bs5[2], bs5[3], 0.038, 0.10, Math.floor(i / 4), tc5);
          } else {
            // 4 ruumilist konsooli nurgaraami
            var cn5 = i % 4;
            var sx5 = (cn5 % 2 === 0 ? -1 : 1), sy5 = (cn5 < 2 ? 1 : -1);
            var isH5 = (Math.floor(i / 4) % 2 === 0);
            putPt(out, i, sx5 * (isH5 ? (0.68 - tc5 * 0.18) : 0.68), sy5 * (isH5 ? 0.44 : (0.44 - tc5 * 0.16)), (i % 2 === 0 ? 0.08 : -0.08));
          }
        }
        return out;
      }

      if (shape.indexOf("learn10-") === 0) {
        var lrnId = parseInt(shape.slice(8), 10) || 1;
        if (lrnId === 1) {
          // 1 · Pöörlev Täpsus-Kompass (puhas roheline skaala ilma lisapuru/oranži taustata + rahulikult pöörlev ORANŽ kompassinool z=0.180!)
          var cs1 = 0.74;
          for (i = 0; i < MAIN_COUNT; i++) {
            var tl = rng(), al = tl * Math.PI * 2.0;
            if (i < MAIN_COUNT * 0.62) {
              if (i % 6 === 0) {
                // 36 kraadikriipsu kompassiskaalal (4 ilmakaart pikemad)
                var tkIdx = Math.floor(i / 6) % 36;
                var tkA = tkIdx * (Math.PI / 18.0);
                var isCard = (tkIdx % 9 === 0);
                var tkR = ((isCard ? 0.44 : 0.49) + tl * (isCard ? 0.14 : 0.09)) * cs1;
                putPt(out, i, Math.cos(tkA) * tkR, Math.sin(tkA) * tkR, (rng() - 0.5) * 0.03);
              } else {
                var rl = (i % 3 === 0 ? 0.58 : (i % 3 === 1 ? 0.49 : 0.34)) * cs1;
                putPt(out, i, Math.cos(al) * rl, Math.sin(al) * rl, (rng() - 0.5) * 0.055);
              }
            } else {
              // Rahulikult pöörlev ORANŽ kompassinool + keskrõngas (z = 0.180 -> isM18OrangeRotor!)
              var nPart = i % 10;
              if (nPart < 2) {
                // Keskmine pöördtelje rõngas
                var rpC = 0.068 * cs1;
                putPt(out, i, Math.cos(al) * rpC, Math.sin(al) * rpC, 0.180);
              } else if (nPart < 7) {
                // Eesmine terav nooleots + noolepea tiivad (suunaga üles +Y)
                var uF = tl;
                var yF = (0.068 + uF * 0.41) * cs1;
                var wF = (1.0 - uF) * 0.088 * cs1;
                var sideF = (nPart % 2 === 0 ? 1 : -1);
                var xF = (nPart === 6) ? ((rng() - 0.5) * 0.010) : (sideF * wF);
                putPt(out, i, xF + (rng() - 0.5) * 0.005, yF, 0.180);
              } else {
                // Alumine kitsam vastukaalu saba (-Y)
                var uB = tl;
                var yB = -(0.068 + uB * 0.34) * cs1;
                var wB = (1.0 - uB) * 0.052 * cs1;
                var sideB = (nPart % 2 === 0 ? 1 : -1);
                putPt(out, i, sideB * wB + (rng() - 0.5) * 0.005, yB, 0.180);
              }
            }
          }
          return out;
        }
        if (lrnId === 2) {
          // 2 · Hammasrataste Kellavärk (mode 18: keskne 12-hambaga valge pearatas pöörleb, ümber 3 satelliit-hammasratast!)
          var gears = [[0, 0, 0.28, 12, 0.208], [-0.47, 0.27, 0.18, 8, -0.19], [0.47, 0.27, 0.18, 8, 0.0], [0.0, -0.49, 0.18, 8, -0.19]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tg = rng();
            var gIdx = (i < MAIN_COUNT * 0.42) ? 0 : (1 + (i % 3));
            var g = gears[gIdx];
            var ag = tg * Math.PI * 2.0;
            var tooth = Math.sin(ag * g[3]) > 0.15 ? 0.042 : 0.0;
            var rg = (i % 5 === 0) ? (g[2] * 0.34) : ((i % 5 === 1) ? (tg * g[2]) : (g[2] + tooth));
            if (i % 5 === 1) {
              var spA = (Math.floor(i / 5) % 6) * (Math.PI / 3.0);
              putPt(out, i, g[0] + Math.cos(spA) * rg, g[1] + Math.sin(spA) * rg, g[4]);
            } else {
              putPt(out, i, g[0] + Math.cos(ag) * rg, g[1] + Math.sin(ag) * rg, g[4]);
            }
          }
          return out;
        }
        if (lrnId === 3) {
          // 3 · Arhitektuurne Keerdtrepp Tippu (18 astet spiraalis ümber tuumsamba + käsipuu + helendav tipumajakas)
          for (i = 0; i < MAIN_COUNT; i++) {
            var ts = rng();
            if (i < MAIN_COUNT * 0.16) {
              var aCol = rng() * Math.PI * 2.0;
              putPt(out, i, Math.cos(aCol) * 0.065, -0.56 + ts * 1.12, Math.sin(aCol) * 0.065);
            } else if (i < MAIN_COUNT * 0.68) {
              var stp = i % 18;
              var uSt = stp / 17.0;
              var angS = uSt * Math.PI * 2.35 - 0.6;
              var sy = -0.52 + uSt * 0.98;
              var rSt = 0.08 + ts * 0.44;
              var wOff = ((Math.floor(i / 18) % 3) - 1) * 0.07;
              putPt(out, i, Math.cos(angS + wOff) * rSt, sy, Math.sin(angS + wOff) * rSt);
            } else if (i < MAIN_COUNT * 0.88) {
              // Kaksik-spiraalne käsipuu (valge & vaseoranž)
              var angR = ts * Math.PI * 2.35 - 0.6;
              var isTopR = (i % 2 === 0);
              putPt(out, i, Math.cos(angR) * 0.53, -0.52 + ts * 0.98 + (isTopR ? 0.10 : 0.0), isTopR ? 0.208 : -0.19);
            } else {
              var pB = Math.acos(1 - 2 * rng()), qB = rng() * Math.PI * 2.0, rB = 0.09 * Math.cbrt(rng());
              var topA = Math.PI * 2.35 - 0.6;
              putPt(out, i, Math.cos(topA) * 0.34 + Math.sin(pB) * Math.cos(qB) * rB, 0.54 + Math.cos(pB) * rB, 0.208);
            }
          }
          return out;
        }
        if (lrnId === 4) {
          // 4 · Neuraalne Sünaps & Tehniline Taip (24 sõlmega 3D ajukonstellatsioon + LIVE pöörlev valge tuumkristall)
          var nNodes = [];
          for (var ni = 0; ni < 24; ni++) {
            var ga = ni * 2.39996, ny = 1 - (ni / 23.0) * 2, nr = Math.sqrt(Math.max(0, 1 - ny * ny));
            nNodes.push([Math.cos(ga) * nr * 0.64, ny * 0.50, Math.sin(ga) * nr * 0.48]);
          }
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn = rng();
            if (i < MAIN_COUNT * 0.24) {
              // Pöörlev valge sisetuum (length < 0.31 -> mode 22.0!)
              var ov = [[0,0.23,0],[0,-0.23,0],[0.23,0,0],[-0.23,0,0],[0,0,0.23],[0,0,-0.23]];
              var oe = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i % 12];
              putPt(out, i, ov[oe[0]][0] + (ov[oe[1]][0] - ov[oe[0]][0]) * tn, ov[oe[0]][1] + (ov[oe[1]][1] - ov[oe[0]][1]) * tn, ov[oe[0]][2] + (ov[oe[1]][2] - ov[oe[0]][2]) * tn);
            } else if (i < MAIN_COUNT * 0.52) {
              var nd = nNodes[i % 24];
              var p4 = Math.acos(1 - 2 * rng()), q4 = rng() * Math.PI * 2, r4 = 0.048 * Math.cbrt(rng());
              putPt(out, i, nd[0] + Math.sin(p4) * Math.cos(q4) * r4, nd[1] + Math.cos(p4) * r4, nd[2] + Math.sin(p4) * Math.sin(q4) * r4);
            } else {
              var aIdx = i % 24, bIdx = (aIdx + 1 + (Math.floor(i / 24) % 4)) % 24;
              var na = nNodes[aIdx], nb = nNodes[bIdx];
              var cx4 = na[0] + (nb[0] - na[0]) * tn, cy4 = na[1] + (nb[1] - na[1]) * tn, cz4 = na[2] + (nb[2] - na[2]) * tn;
              var cl4 = Math.sqrt(cx4 * cx4 + cy4 * cy4 + cz4 * cz4) || 1;
              if (cl4 < 0.35) { cx4 *= 0.35 / cl4; cy4 *= 0.35 / cl4; cz4 *= 0.35 / cl4; }
              putPt(out, i, cx4, cy4, cz4);
            }
          }
          return out;
        }
        if (lrnId === 5) {
          // 5 · Raketi Trajektoor & 3 Orbiidiväravat (kumer paraboollend + valge rakett + vaseoranž tõukejuga)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tr = rng();
            if (i < MAIN_COUNT * 0.34) {
              // Skulptuurne 3D rakett paremal üleval (0.48, 0.34)
              var uR = tr;
              var radR = Math.sin(Math.pow(uR, 0.7) * Math.PI) * 0.095;
              var aR = rng() * Math.PI * 2.0;
              var lx = (uR - 0.5) * 0.38, ly = Math.cos(aR) * radR, lz = Math.sin(aR) * radR;
              var angT = 0.62;
              putPt(out, i, 0.46 + lx * Math.cos(angT) - ly * Math.sin(angT), 0.32 + lx * Math.sin(angT) + ly * Math.cos(angT), 0.208);
            } else if (i < MAIN_COUNT * 0.68) {
              // Paraboolne tõusutrajektoor + vaseoranž reaktiivjuga
              var uP = tr;
              var px = bez3(-0.76, -0.10, 0.34, uP);
              var py = bez3(-0.46, -0.22, 0.23, uP);
              var spread = (1.0 - uP) * 0.065;
              putPt(out, i, px + (rng() - 0.5) * spread, py + (rng() - 0.5) * spread, (i % 3 === 0 ? -0.19 : 0.0));
            } else {
              // 3 läbitavat kaldus verstaposti-rõngast piki trajektoori
              var gIdx = i % 3;
              var uG = [0.25, 0.55, 0.82][gIdx];
              var gx = bez3(-0.76, -0.10, 0.34, uG), gy = bez3(-0.46, -0.22, 0.23, uG);
              var ga = tr * Math.PI * 2.0, gr = 0.16 + gIdx * 0.03;
              putPt(out, i, gx - Math.sin(ga) * gr * 0.45, gy + Math.cos(ga) * gr, Math.sin(ga) * gr * 0.85);
            }
          }
          return out;
        }
        if (lrnId === 6) {
          // 6 · Plahvatusvaates 3x3x3 Süsteemi-Kuup + LIVE Pöörlev Valge Tuum (mode 22.0)
          var cells6 = [];
          for (var cx6 = -1; cx6 <= 1; cx6++)
            for (var cy6 = -1; cy6 <= 1; cy6++)
              for (var cz6 = -1; cz6 <= 1; cz6++)
                if (cx6 !== 0 || cy6 !== 0 || cz6 !== 0) cells6.push([cx6 * 0.40, cy6 * 0.40, cz6 * 0.40]);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t6 = rng();
            if (i < MAIN_COUNT * 0.22) {
              putBoxEdge(out, i, 0, 0, 0, 0.13, 0.13, 0.13, i, t6);
            } else {
              var cl = cells6[i % cells6.length];
              var p6 = rotY3(cl[0], cl[1], cl[2], 0.55);
              var e6 = Math.floor(i / cells6.length) % 12;
              putBoxEdge(out, i, p6[0], p6[1], p6[2], 0.072, 0.072, 0.072, e6, t6);
            }
          }
          return out;
        }
        if (lrnId === 7) {
          // 7 · Lihvitud Teemant-Kristall & 2 LIVE Tiirlevat Kalibreerimishalot (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t7 = rng();
            if (i < MAIN_COUNT * 0.58) {
              var seg = i % 8;
              var aA = seg * (Math.PI * 0.25), aB = (seg + 1) * (Math.PI * 0.25);
              var part = Math.floor(i / 8) % 5;
              if (part === 0) putPt(out, i, (Math.cos(aA) + (Math.cos(aB) - Math.cos(aA)) * t7) * 0.40, 0.10, (Math.sin(aA) + (Math.sin(aB) - Math.sin(aA)) * t7) * 0.40);
              else if (part === 1) putPt(out, i, (Math.cos(aA) + (Math.cos(aB) - Math.cos(aA)) * t7) * 0.24, 0.30, (Math.sin(aA) + (Math.sin(aB) - Math.sin(aA)) * t7) * 0.24);
              else if (part === 2) putPt(out, i, Math.cos(aA) * (0.24 + t7 * 0.16), 0.30 - t7 * 0.20, Math.sin(aA) * (0.24 + t7 * 0.16));
              else putPt(out, i, Math.cos(aA) * 0.40 * (1 - t7), 0.10 - t7 * 0.54, Math.sin(aA) * 0.40 * (1 - t7));
            } else {
              var hIdx = i % 2;
              var ah = t7 * Math.PI * 2.0, rh = (hIdx === 0 ? 0.66 : 0.80), tlh = (hIdx === 0 ? 0.52 : -0.56);
              putPt(out, i, Math.cos(ah) * rh, Math.sin(ah) * rh * Math.cos(tlh), Math.sin(ah) * rh * Math.sin(tlh));
            }
          }
          return out;
        }
        if (lrnId === 8) {
          // 8 · Inseneri Sirkel & Kuldlõike Spiraaljoonis 3D Laual
          for (i = 0; i < MAIN_COUNT; i++) {
            var t8 = rng();
            if (i < MAIN_COUNT * 0.32) {
              // Kaldus joonestuslaua võrgustik all
              var gr = Math.floor(rng() * 7) - 3;
              if (i % 2 === 0) putPt(out, i, (t8 - 0.5) * 1.44, -0.36 + gr * 0.03, gr * 0.08);
              else putPt(out, i, gr * 0.22, -0.36 + (t8 - 0.5) * 0.18, (t8 - 0.5) * 0.48);
            } else if (i < MAIN_COUNT * 0.66) {
              // Kõrge täpsussirkel (2 haara + ülemine hing + vaseoranž lukustuskaar)
              if (i % 5 === 0) putPt(out, i, -0.18 + t8 * 0.36, 0.05 + Math.sin(t8 * Math.PI) * 0.06, -0.19);
              else {
                var leg = (i % 2 === 0 ? -1 : 1);
                putPt(out, i, leg * t8 * 0.34, 0.48 - t8 * 0.84, (rng() - 0.5) * 0.03);
              }
            } else {
              // Helendav valge Fibonacci spiraal laual (z = 0.208)
              var angF = t8 * Math.PI * 3.5;
              var radF = 0.05 + Math.pow(t8, 1.35) * 0.56;
              putPt(out, i, Math.cos(angF) * radF, -0.34 + Math.sin(angF) * radF * 0.22, 0.208);
            }
          }
          return out;
        }
        if (lrnId === 9) {
          // 9 · Küber-Liivakell & Helendav Liivavoog (mode 19.0: valge liivajuga + vaseoranžid otsaplaadid)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t9 = rng(), a9 = rng() * Math.PI * 2.0;
            if (i < MAIN_COUNT * 0.24) {
              var yS = (t9 - 0.5) * 0.92;
              var rS = 0.018 + Math.abs(yS) * 0.32 * rng();
              putPt(out, i, Math.cos(a9) * rS, yS, 0.208);
            } else if (i < MAIN_COUNT * 0.78) {
              var y9 = (t9 - 0.5) * 1.04;
              var bulb = 0.075 + Math.pow(Math.abs(y9) / 0.52, 1.45) * 0.38;
              putPt(out, i, Math.cos(a9) * bulb, y9, Math.sin(a9) * bulb * 0.42);
            } else {
              var capY = (i % 2 === 0 ? 0.53 : -0.53);
              putPt(out, i, Math.cos(a9) * 0.48, capY, -0.19);
            }
          }
          return out;
        }
        // 10 · Astmeline Kasvupüramiid & Hõljuv Valge Tipukivi + 3 Tõusukaart
        for (i = 0; i < MAIN_COUNT; i++) {
          var t10 = rng();
          if (i < MAIN_COUNT * 0.56) {
            var lv = i % 4;
            var ly = -0.44 + lv * 0.17;
            var lw = 0.56 - lv * 0.11;
            var p10 = rotY3(0, 0, 0, 0);
            putBoxEdge(out, i, 0, ly, 0, lw, 0.065, lw * 0.65, Math.floor(i / 4), t10);
            var rp = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 0.52);
            putPt(out, i, rp[0], rp[1], rp[2]);
          } else if (i < MAIN_COUNT * 0.80) {
            // Hõljuv helendav valge püramiidtipp ülal (z = 0.208)
            var pv = [[0, 0.54, 0], [-0.18, 0.24, 0.14], [0.18, 0.24, 0.14], [0.18, 0.24, -0.14], [-0.18, 0.24, -0.14]];
            var pe = [[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1]][i % 8];
            putPt(out, i, pv[pe[0]][0] + (pv[pe[1]][0] - pv[pe[0]][0]) * t10, pv[pe[0]][1] + (pv[pe[1]][1] - pv[pe[0]][1]) * t10, 0.208);
          } else {
            var rb = (i % 2 === 0 ? -1 : 1);
            putPt(out, i, rb * (0.68 - t10 * 0.66), -0.46 + Math.pow(t10, 1.3) * 1.00, -0.19);
          }
        }
        return out;
      }

      if (shape.indexOf("hlab10-") === 0) {
        var hlId = parseInt(shape.slice(7), 10) || 1;
        if (hlId === 1) {
          // 1 · Avatud Klaasküljega Custom PC-Server (22° 3D isomeetria: i7 LIVE pöörlev valge CPU jahuti tsentris + GPU + 4 DDR4 RAM + vaseoranž PSU kamber + 3 esiventilaatorit + LED-id)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th1 = rng(), ah1 = th1 * 6.283;
            if (i < MAIN_COUNT * 0.28) {
              // Ruumiline ATX torn-korpus + alumise PSU kambri vaheplaat (y = -0.26)
              if (i % 7 === 0) putPt(out, i, -0.42 + th1 * 0.84, -0.26, (i % 2 === 0 ? 0.20 : -0.20));
              else putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.42, 0.52, 0.20, i, th1);
              var p1c = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.34);
              putPt(out, i, p1c[0], p1c[1], Math.min(0.16, Math.max(-0.16, p1c[2])));
            } else if (i < MAIN_COUNT * 0.54) {
              // Keskne LIVE 60fps pöörlev 9-labaga valge CPU tornjahuti (0,0, z=0.208)
              var rCpu = 0.145;
              if (i % 5 === 0) {
                var rrC = (i % 10 === 0 ? 0.038 : rCpu);
                putPt(out, i, Math.cos(ah1) * rrC, Math.sin(ah1) * rrC, 0.208);
              } else {
                var bl1 = i % 9, rb1 = 0.038 + th1 * 0.105;
                var ab1 = bl1 * 0.6981 + rb1 * 3.4;
                putPt(out, i, Math.cos(ab1) * rb1, Math.sin(ab1) * rb1, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.78) {
              // Horisontaalne GPU kaart (y = -0.15), 4 DDR4 RAM pulka paremal CPU kõrval + 3 esipaneeli mesh-ventilaatori rõngast
              var sub1 = i % 3;
              if (sub1 === 0) {
                putBoxEdge(out, i, -0.06, -0.17, 0.04, 0.27, 0.042, 0.09, Math.floor(i / 3), th1);
                var p1g = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.34);
                putPt(out, i, p1g[0], p1g[1], Math.min(0.16, Math.max(-0.16, p1g[2])));
              } else if (sub1 === 1) {
                var rm1 = Math.floor(i / 3) % 4;
                var p1r = rotY3(0.18 + rm1 * 0.032, 0.04 + (th1 - 0.5) * 0.22, 0.02, -0.34);
                putPt(out, i, p1r[0], p1r[1], Math.min(0.16, Math.max(-0.16, p1r[2])));
              } else {
                var ff1 = Math.floor(i / 3) % 3;
                var fy1 = -0.26 + ff1 * 0.28;
                var p1f = rotY3(0.42, fy1 + Math.cos(ah1) * 0.11, Math.sin(ah1) * 0.11, -0.34);
                putPt(out, i, p1f[0], p1f[1], Math.min(0.16, Math.max(-0.16, p1f[2])));
              }
            } else if (i < MAIN_COUNT * 0.93) {
              // Vaseoranž PSU plokk all vasakul + punutud toitekaablid GPU-sse + 2 NVMe RAID-1 moodulit
              if (i % 3 === 0) {
                putPt(out, i, bez3(-0.14, 0.06, 0.10, th1), bez3(-0.36, -0.28, -0.17, th1), -0.19);
              } else {
                putCorrugatedBox(out, i, -0.18, -0.39, 0.0, 0.17, 0.09, 0.12, i, th1, -0.19);
              }
            } else {
              var ld1 = i % 5;
              putPt(out, i, 0.24 + ld1 * 0.035, 0.48, 0.242);
            }
          }
          return out;
        }
        if (hlId === 2) {
          // 2 · Kodulabori Evolutsioon: Lauaarvuti-Server (vasakul) + 6U Mini-Rack & ZFS NAS (paremal) + valged/vasksed võrgusillad
          for (i = 0; i < MAIN_COUNT; i++) {
            var th2 = rng(), ah2 = th2 * 6.283;
            if (i < MAIN_COUNT * 0.36) {
              // Vasak i7 PC-Server torn (-0.48) koos sisemise jahuti & GPU-ga
              if (i % 4 === 0) putPt(out, i, -0.48 + Math.cos(ah2) * 0.11, 0.08 + Math.sin(ah2) * 0.11, 0.208);
              else if (i % 5 === 0) putPt(out, i, -0.48 + (th2 - 0.5) * 0.36, -0.14, -0.19);
              else putBoxEdge(out, i, -0.48, -0.04, 0.0, 0.22, 0.38, 0.16, Math.floor(i / 2), th2);
            } else if (i < MAIN_COUNT * 0.74) {
              // Parem 6U Mini-Rack (+0.46): PoE Switch + Proxmox Node + 4-bay ZFS NAS + UPS
              var rkSlot = i % 4;
              var sy2 = [0.28, 0.09, -0.12, -0.33][rkSlot];
              if (i % 6 === 0) putBoxEdge(out, i, 0.46, 0.0, 0.0, 0.28, 0.44, 0.17, i, th2);
              else putCorrugatedBox(out, i, 0.46, sy2, 0.0, 0.24, 0.065, 0.14, Math.floor(i / 4), th2, rkSlot === 3 ? -0.19 : undefined);
            } else if (i < MAIN_COUNT * 0.91) {
              // Helendavad valged & vaseoranžid 2.5GbE / Tailscale andmesillad kahe põlvkonna vahel
              var br2 = i % 3;
              var by2 = (br2 - 1) * 0.18;
              putPt(out, i, -0.24 + th2 * 0.42, by2 + Math.sin(th2 * Math.PI) * 0.08, br2 === 1 ? -0.19 : 0.208);
            } else {
              var l2h = i % 8;
              putPt(out, i, l2h < 2 ? -0.34 : (0.28 + (l2h - 2) * 0.065), l2h < 2 ? (0.28 - l2h * 0.08) : 0.29, 0.242);
            }
          }
          return out;
        }
        if (hlId === 3) {
          // 3 · Open-Bench ATX Emaplaat + GPU + LIVE Pöörlev i7 Jahuti + 4× DDR4 + 2× RAID-1 NVMe (mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th3 = rng(), ah3 = th3 * 6.283;
            if (i < MAIN_COUNT * 0.22) {
              putBoxEdge(out, i, 0.0, 0.02, -0.06, 0.58, 0.48, 0.025, i, th3);
            } else if (i < MAIN_COUNT * 0.50) {
              // Keskne LIVE pöörlev 9-labaga valge CPU jahuti (0,0, z=0.208)
              if (i % 5 === 0) putPt(out, i, Math.cos(ah3) * (i % 10 === 0 ? 0.045 : 0.19), Math.sin(ah3) * (i % 10 === 0 ? 0.045 : 0.19), 0.208);
              else {
                var bl3 = i % 9, rb3 = 0.045 + th3 * 0.14;
                var ab3 = bl3 * 0.6981 + rb3 * 3.1;
                putPt(out, i, Math.cos(ab3) * rb3, Math.sin(ab3) * rb3, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.72) {
              // Alumine väljaulatuv 3D GPU videokaart + paremal 4 püstist DDR4 RAM moodulit
              if (i % 2 === 0) {
                putCorrugatedBox(out, i, -0.04, -0.32, 0.05, 0.44, 0.075, 0.11, Math.floor(i / 2), th3);
              } else {
                var rm3 = Math.floor(i / 2) % 4;
                putPt(out, i, 0.28 + rm3 * 0.052, 0.08 + (th3 - 0.5) * 0.34, -0.03 + rng() * 0.14);
              }
            } else if (i < MAIN_COUNT * 0.92) {
              // Vaseoranžid VRM jahutid, soojustorud & 2× M.2 NVMe RAID-1 pulka vasakul
              if (i % 2 === 0) {
                var nvRow = (Math.floor(i / 2) % 2 === 0 ? 0.28 : 0.18);
                putBoxEdge(out, i, -0.36, nvRow, -0.02, 0.14, 0.028, 0.02, i, th3);
                out[i * 3 + 2] = -0.19;
              } else {
                putPt(out, i, -0.48 + (Math.floor(rng() * 6) / 5.0) * 0.16, -0.06 + th3 * 0.38, -0.19);
              }
            } else {
              var l3h = i % 6;
              putPt(out, i, -0.52, -0.18 + l3h * 0.11, 0.242);
            }
          }
          return out;
        }
        if (hlId === 4) {
          // 4 · Meshify Workstation Torn (28° 3D nurga all: 3 säravvalget esiturbiini + Dual-Tower vasejahuti + 4× HDD kelku + GPU)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th4 = rng(), ah4 = th4 * 6.283;
            if (i < MAIN_COUNT * 0.32) {
              putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.44, 0.52, 0.22, i, th4);
              var p4a = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.48);
              putPt(out, i, p4a[0], p4a[1], Math.min(0.16, Math.max(-0.16, p4a[2])));
            } else if (i < MAIN_COUNT * 0.62) {
              // 3 vertikaalselt reastatud valget 120mm esipaneeli jahutusturbiini (z = 0.208)
              var fn4 = i % 3, fy4 = -0.31 + fn4 * 0.31;
              var bl4m = Math.floor(i / 3) % 7, rb4m = (i % 6 === 0) ? 0.125 : (0.03 + th4 * 0.095);
              var ab4m = (i % 6 === 0) ? ah4 : (bl4m * 0.8976 + rb4m * 3.0);
              var p4f = rotY3(0.44, fy4 + Math.sin(ab4m) * rb4m, Math.cos(ab4m) * rb4m, -0.48);
              putPt(out, i, p4f[0], p4f[1], 0.208);
            } else if (i < MAIN_COUNT * 0.90) {
              // Sees vaseoranž Dual-Tower CPU radiaator + GPU + 4 ZFS HDD sahtlit
              if (i % 2 === 0) {
                var p4h = rotY3(-0.12 + (th4 - 0.5) * 0.24, 0.16 + (Math.floor(rng() * 7) / 6.0 - 0.5) * 0.22, 0.0, -0.48);
                putPt(out, i, p4h[0], p4h[1], -0.19);
              } else {
                var hdS = Math.floor(i / 2) % 4;
                putBoxEdge(out, i, 0.16, -0.36 + hdS * 0.11, 0.0, 0.13, 0.035, 0.11, Math.floor(i / 8), th4);
                var p4d = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.48);
                putPt(out, i, p4d[0], p4d[1], Math.min(0.16, Math.max(-0.16, p4d[2])));
              }
            } else {
              var l4h = i % 4;
              putPt(out, i, 0.12 + l4h * 0.055, 0.49, 0.242);
            }
          }
          return out;
        }
        if (hlId === 5) {
          // 5 · Kuup-NAS / Kodulabori Micro-Server (4× hot-swap ZFS RAID sahtlit kahel pool + keskne suur LIVE pöörlev valge turbiin, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th5 = rng(), ah5 = th5 * 6.283;
            if (i < MAIN_COUNT * 0.30) {
              putCorrugatedBox(out, i, 0.0, 0.0, 0.0, 0.62, 0.38, 0.20, i, th5);
            } else if (i < MAIN_COUNT * 0.60) {
              // Keskne suur LIVE pöörlev valge 10-labaga jahutusturbiin (0,0, z=0.208)
              if (i % 5 === 0) putPt(out, i, Math.cos(ah5) * (i % 10 === 0 ? 0.05 : 0.22), Math.sin(ah5) * (i % 10 === 0 ? 0.05 : 0.22), 0.208);
              else {
                var bl5 = i % 10, rb5 = 0.05 + th5 * 0.165;
                var ab5 = bl5 * 0.6283 + rb5 * 2.8;
                putPt(out, i, Math.cos(ab5) * rb5, Math.sin(ab5) * rb5, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.90) {
              // 4 püstist hot-swap kettasahtlit (2 vasakul, 2 paremal) + ülemine/alumine vaseoranž NVMe & SFX-PSU siin
              if (i % 3 === 0) {
                putPt(out, i, -0.52 + th5 * 1.04, (i % 2 === 0 ? 0.31 : -0.31), -0.19);
              } else {
                var bay5 = i % 4;
                var bx5 = [-0.47, -0.33, 0.33, 0.47][bay5];
                putBoxEdge(out, i, bx5, 0.0, 0.06, 0.052, 0.24, 0.12, Math.floor(i / 4), th5);
              }
            } else {
              var bayL = i % 4;
              var bxL = [-0.47, -0.33, 0.33, 0.47][bayL];
              putPt(out, i, bxL, 0.20, 0.242);
            }
          }
          return out;
        }
        if (hlId === 6) {
          // 6 · 9U Kodulabori Rack-Kapp (16p PoE Switch ülal + keskne 3U Proxmox AI-Server LIVE pöörleva ventilaatoriga + ZFS NAS & UPS all, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th6 = rng(), ah6 = th6 * 6.283;
            if (i < MAIN_COUNT * 0.26) {
              putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.56, 0.50, 0.19, i, th6);
            } else if (i < MAIN_COUNT * 0.54) {
              // Keskse 3U AI-serveri LIVE pöörlev valge esiturbiin (0,0, z=0.208) + šassii
              if (i % 4 === 0) putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.52, 0.16, 0.16, i, th6);
              else if (i % 5 === 0) putPt(out, i, Math.cos(ah6) * 0.135, Math.sin(ah6) * 0.135, 0.208);
              else {
                var bl6 = i % 8, rb6 = 0.032 + th6 * 0.10;
                var ab6 = bl6 * 0.7854 + rb6 * 3.0;
                putPt(out, i, Math.cos(ab6) * rb6, Math.sin(ab6) * rb6, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.88) {
              // Ülal 16p PoE/VLAN Switch (y=0.34), all vaseoranž UPS & 4-bay ZFS NAS (y=-0.34)
              if (i % 2 === 0) {
                if (i % 6 === 0) {
                  var pt6 = Math.floor(i / 6) % 12;
                  putPt(out, i, -0.44 + pt6 * 0.08, 0.34, 0.17);
                } else putBoxEdge(out, i, 0.0, 0.34, 0.0, 0.52, 0.075, 0.16, Math.floor(i / 2), th6);
              } else {
                putCorrugatedBox(out, i, 0.0, -0.34, 0.0, 0.52, 0.085, 0.16, Math.floor(i / 2), th6, -0.19);
              }
            } else {
              var l6h = i % 10;
              putPt(out, i, -0.42 + l6h * 0.092, (i % 2 === 0 ? 0.36 : -0.32), 0.242);
            }
          }
          return out;
        }
        if (hlId === 7) {
          // 7 · 4U Lokaalne AI GPU-Node (avatud rack-server: keskne LIVE pöörlev jahutusturbiin + 2 täispikka vasejahutiga GPU-d + CPU/NVMe plokk, mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var th7 = rng(), ah7 = th7 * 6.283;
            if (i < MAIN_COUNT * 0.28) {
              if (i % 9 === 0) putPt(out, i, (i % 2 === 0 ? -0.74 : 0.74), -0.26 + th7 * 0.52, 0.16);
              else putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.70, 0.26, 0.17, i, th7);
            } else if (i < MAIN_COUNT * 0.54) {
              // Keskne LIVE pöörlev high-airflow valge jahutusturbiin (0,0, z=0.208)
              if (i % 5 === 0) putPt(out, i, Math.cos(ah7) * (i % 10 === 0 ? 0.045 : 0.19), Math.sin(ah7) * (i % 10 === 0 ? 0.045 : 0.19), 0.208);
              else {
                var bl7 = i % 9, rb7 = 0.045 + th7 * 0.14;
                var ab7 = bl7 * 0.6981 + rb7 * 3.0;
                putPt(out, i, Math.cos(ab7) * rb7, Math.sin(ab7) * rb7, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.90) {
              // Paremal 2× horisontaalset vasejahutiga AI GPU-kaarti, vasakul CPU + 4× NVMe RAID massiiv
              if (i % 2 === 0) {
                var gRow = (Math.floor(i / 2) % 2 === 0 ? 0.10 : -0.10);
                putCorrugatedBox(out, i, 0.44, gRow, 0.0, 0.21, 0.065, 0.12, Math.floor(i / 4), th7, (i % 6 === 0 ? -0.19 : undefined));
              } else {
                var nBay = Math.floor(i / 2) % 4;
                putBoxEdge(out, i, -0.46, -0.15 + nBay * 0.10, 0.0, 0.18, 0.032, 0.12, Math.floor(i / 8), th7);
                if (nBay % 2 === 0) out[i * 3 + 2] = -0.19;
              }
            } else {
              var l7h = i % 8;
              putPt(out, i, -0.58 + l7h * 0.165, 0.22, 0.242);
            }
          }
          return out;
        }
        if (hlId === 8) {
          // 8 · Proxmox Koduserveri Tuum + 4 Ühendatud 3D Teenusemoodulit (Ollama, Home Assistant, Tailscale, ZFS RAID-1, mode 18.0)
          var pods8 = [[-0.54, 0.28], [0.54, 0.28], [-0.54, -0.28], [0.54, -0.28]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var th8 = rng(), ah8 = th8 * 6.283;
            if (i < MAIN_COUNT * 0.34) {
              // Keskne serveri/CPU korpus + LIVE pöörlev valge tuumaturbiin (0,0, z=0.208)
              if (i % 3 === 0) putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.22, 0.22, 0.12, i, th8);
              else {
                var bl8h = i % 8, rb8h = (i % 5 === 0) ? 0.16 : (0.04 + th8 * 0.12);
                var ab8h = (i % 5 === 0) ? ah8 : (bl8h * 0.7854 + rb8h * 2.8);
                putPt(out, i, Math.cos(ab8h) * rb8h, Math.sin(ab8h) * rb8h, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.74) {
              var pd8 = pods8[i % 4];
              putCorrugatedBox(out, i, pd8[0], pd8[1], 0.0, 0.16, 0.11, 0.11, Math.floor(i / 4), th8);
            } else if (i < MAIN_COUNT * 0.92) {
              // Vaseoranžid & lillad PCIe/VLAN siinid kesktuumast 4 teenusemoodulisse
              var pd8b = pods8[i % 4];
              putPt(out, i, bez3(0, pd8b[0] * 0.55, pd8b[0] * 0.72, th8), bez3(0, 0, pd8b[1] * 0.72, th8), (i % 2 === 0 ? -0.19 : 0.04));
            } else {
              var pd8l = pods8[i % 4];
              putPt(out, i, pd8l[0] + (pd8l[0] > 0 ? 0.11 : -0.11), pd8l[1] + 0.07, 0.242);
            }
          }
          return out;
        }
        if (hlId === 9) {
          // 9 · 3× Mini-PC Proxmox Koduklaster (3 virnastatud 1L SFF mini-serverit + esivõred + kaarduvad sünkroonsillad & impulsid, mode 19.0)
          var mYs = [0.30, 0.0, -0.30];
          for (i = 0; i < MAIN_COUNT; i++) {
            var th9 = rng();
            if (i < MAIN_COUNT * 0.62) {
              var nd9 = i % 3;
              putCorrugatedBox(out, i, -0.06, mYs[nd9], 0.0, 0.46, 0.082, 0.18, Math.floor(i / 3), th9, (i % 9 === 0 ? -0.19 : undefined));
              var p9r = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.36);
              putPt(out, i, p9r[0], p9r[1], (i % 9 === 0 ? -0.19 : Math.min(0.16, Math.max(-0.16, p9r[2]))));
            } else if (i < MAIN_COUNT * 0.90) {
              // Paremal kaarduvad valged & vaseoranžid ZFS/Tailscale klastri magistraalid
              var lk9 = i % 3;
              var yA9 = mYs[lk9], yB9 = mYs[(lk9 + 1) % 3];
              putPt(out, i, bez3(0.38, 0.66, 0.38, th9), yA9 + (yB9 - yA9) * th9, lk9 === 2 ? -0.19 : 0.208);
            } else {
              var nd9l = i % 3;
              putPt(out, i, -0.38 + (Math.floor(i / 3) % 3) * 0.06, mYs[nd9l] + 0.03, 0.242);
            }
          }
          return out;
        }
        // 10 · Avatud Raamiga Küber-Torn & Hõljuv Pöörlev Valge Ollama AI-Kristall (mode 22.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var th10 = rng();
          if (i < MAIN_COUNT * 0.30) {
            // LIVE mitmeteljeliselt pöörlev valge AI tuumkristall torni keskel (length < 0.29!)
            var ov10 = [[0,0.24,0],[0,-0.24,0],[0.20,0,0],[-0.20,0,0],[0,0,0.20],[0,0,-0.20]];
            var oe10 = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i % 12];
            putPt(out, i, ov10[oe10[0]][0] + (ov10[oe10[1]][0] - ov10[oe10[0]][0]) * th10, ov10[oe10[0]][1] + (ov10[oe10[1]][1] - ov10[oe10[0]][1]) * th10, ov10[oe10[0]][2] + (ov10[oe10[1]][2] - ov10[oe10[0]][2]) * th10);
          } else {
            // Välimine 3D avatud serveriraam + ülemine jahutusradiaator + alumine PSU plokk (kõik length >= 0.35 > 0.31!)
            if (i % 3 === 0) {
              var deckY = (i % 2 === 0 ? 0.44 : -0.44);
              putCorrugatedBox(out, i, 0.0, deckY, 0.0, 0.38, 0.065, 0.24, Math.floor(i / 6), th10);
            } else {
              var pl10 = i % 4;
              var px10 = (pl10 % 2 === 0 ? -0.38 : 0.38), pz10 = (pl10 < 2 ? -0.24 : 0.24);
              putPt(out, i, px10, -0.44 + th10 * 0.88, pz10);
            }
            var p10r = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.42);
            putPt(out, i, p10r[0], p10r[1], p10r[2]);
          }
        }
        return out;
      }

      if (shape.indexOf("lab10-") === 0) {
        var labId = parseInt(shape.slice(6), 10) || 1;
        if (labId === 1) {
          // 1 · Lokaalne AI Aju & Koduserver + 2 LIVE Tiirlevat Token-Orbiiti (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb = rng();
            if (i < MAIN_COUNT * 0.34) {
              putCorrugatedBox(out, i, 0.0, -0.24, 0.0, 0.32, 0.18, 0.18, i, tb);
            } else if (i < MAIN_COUNT * 0.64) {
              var p1 = Math.acos(rng()), q1 = rng() * Math.PI * 2.0, r1 = 0.28;
              putPt(out, i, Math.sin(p1) * Math.cos(q1) * r1 * 1.15, 0.05 + Math.cos(p1) * r1, Math.sin(p1) * Math.sin(q1) * r1 * 0.9);
            } else {
              var o1 = i % 2, a1 = tb * Math.PI * 2.0, ro1 = (o1 === 0 ? 0.65 : 0.80), tlo1 = (o1 === 0 ? 0.48 : -0.54);
              putPt(out, i, Math.cos(a1) * ro1, Math.sin(a1) * ro1 * Math.cos(tlo1), Math.sin(a1) * ro1 * Math.sin(tlo1));
            }
          }
          return out;
        }
        if (labId === 2) {
          // 2 · 9U Mini-Rack Kodulabor (PoE Switch + Proxmox/GPU + RAID-1 NVMe + UPS + 24 LED-i, isomeetrilise sügavusega)
          var uYs = [0.34, 0.12, -0.12, -0.34];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb2 = rng();
            if (i < MAIN_COUNT * 0.30) {
              putBoxEdge(out, i, 0, 0, 0, 0.46, 0.50, 0.20, i, tb2);
              var p2r = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 0.42);
              putPt(out, i, p2r[0], p2r[1], Math.min(0.18, Math.max(-0.16, p2r[2])));
            } else if (i < MAIN_COUNT * 0.72) {
              var slot = i % 4;
              var zOv = (slot === 2 ? -0.19 : (slot === 3 && i % 8 === 3 ? 0.208 : undefined));
              putCorrugatedBox(out, i, 0, uYs[slot], 0, 0.40, 0.075, 0.16, Math.floor(i / 4), tb2);
              var p2s = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 0.42);
              putPt(out, i, p2s[0], p2s[1], zOv !== undefined ? zOv : Math.min(0.18, Math.max(-0.16, p2s[2])));
            } else if (i < MAIN_COUNT * 0.88) {
              // UPS valge siinusriba all
              putPt(out, i, -0.26 + tb2 * 0.52, -0.34 + Math.sin(tb2 * Math.PI * 4.0) * 0.035, 0.208);
            } else {
              var ls = i % 4, lc = Math.floor(i / 4) % 6;
              putPt(out, i, -0.24 + lc * 0.095, uYs[ls] + 0.03, 0.242);
            }
          }
          return out;
        }
        if (labId === 3) {
          // 3 · Ollama LLM Transformer Närvivõrk (4 kihti: 6 -> 10 -> 10 -> 5 sõlme + kihutavad valged inferentsi-impulsid)
          var layers3 = [[-0.68, 6], [-0.22, 10], [0.24, 10], [0.68, 5]];
          var lPts = layers3.map(function (L) {
            var arr = [];
            for (var k = 0; k < L[1]; k++) {
              var yn = -0.42 + (k / Math.max(1, L[1] - 1)) * 0.84;
              var zn = Math.sin(k * 1.7 + L[0] * 3.0) * 0.14;
              arr.push([L[0], yn, zn]);
            }
            return arr;
          });
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb3 = rng();
            if (i < MAIN_COUNT * 0.34) {
              var li = i % 4, ni3 = Math.floor(i / 4) % lPts[li].length;
              var np = lPts[li][ni3];
              var a3 = tb3 * Math.PI * 2.0;
              putPt(out, i, np[0] + Math.cos(a3) * 0.032, np[1] + Math.sin(a3) * 0.032, li === 3 ? 0.208 : np[2]);
            } else {
              var seg3 = i % 3;
              var pA3 = lPts[seg3][Math.floor(i / 3) % lPts[seg3].length];
              var pB3 = lPts[seg3 + 1][Math.floor(i / 11) % lPts[seg3 + 1].length];
              var zW = ((i % 7 === 0) ? -0.19 : (pA3[2] + (pB3[2] - pA3[2]) * tb3));
              putPt(out, i, pA3[0] + (pB3[0] - pA3[0]) * tb3, pA3[1] + (pB3[1] - pA3[1]) * tb3, zW);
            }
          }
          return out;
        }
        if (labId === 4) {
          // 4 · Ümberehitatud Lauaarvuti-Server (i7 LIVE pöörlev valge jahuti tsentris + 4 RAM + 2x RAID-1 NVMe + 4 HDD)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb4 = rng();
            if (i < MAIN_COUNT * 0.28) {
              putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.44, 0.54, 0.17, i, tb4);
            } else if (i < MAIN_COUNT * 0.60) {
              // LIVE 60fps pöörlev valge CPU ventilaator tsentris (0,0, z=0.208)!
              if (i % 4 === 0) {
                var a4r = tb4 * Math.PI * 2.0;
                putPt(out, i, Math.cos(a4r) * (i % 8 === 0 ? 0.05 : 0.21), Math.sin(a4r) * (i % 8 === 0 ? 0.05 : 0.21), 0.208);
              } else {
                var bl4 = i % 7;
                var rb4 = 0.05 + tb4 * 0.155;
                var ab4 = bl4 * (Math.PI * 2.0 / 7.0) + rb4 * 2.8;
                putPt(out, i, Math.cos(ab4) * rb4, Math.sin(ab4) * rb4, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.90) {
              // Paremal 4 HDD sahtlit + vasakul all vaseoranž PSU & 2 RAID-1 NVMe moodulit
              if (i % 2 === 0) {
                var hd4 = Math.floor(i / 2) % 4;
                putBoxEdge(out, i, 0.29, -0.10 + hd4 * 0.15, 0.0, 0.11, 0.045, 0.12, Math.floor(i / 8), tb4);
              } else {
                putPt(out, i, -0.36 + tb4 * 0.34, -0.44 + (Math.floor(rng() * 4) / 3.0) * 0.14, -0.19);
              }
            } else {
              var l4b = i % 6;
              putPt(out, i, 0.36, -0.36 + l4b * 0.14, 0.242);
            }
          }
          return out;
        }
        if (labId === 5) {
          // 5 · Proxmox Hüperviisori Tuum & 6 Hõljuvat VM/LXC Konteinerit (mode 22.0: valge tuum pöörleb!)
          var vms = [[-0.56, 0.26, 0.12], [0.56, 0.26, -0.12], [-0.56, -0.26, -0.12], [0.56, -0.26, 0.12], [0.0, 0.48, -0.08], [0.0, -0.48, 0.08]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb5 = rng();
            if (i < MAIN_COUNT * 0.26) {
              var ov5 = [[0,0.24,0],[0,-0.24,0],[0.24,0,0],[-0.24,0,0],[0,0,0.24],[0,0,-0.24]];
              var oe5 = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i % 12];
              putPt(out, i, ov5[oe5[0]][0] + (ov5[oe5[1]][0] - ov5[oe5[0]][0]) * tb5, ov5[oe5[0]][1] + (ov5[oe5[1]][1] - ov5[oe5[0]][1]) * tb5, ov5[oe5[0]][2] + (ov5[oe5[1]][2] - ov5[oe5[0]][2]) * tb5);
            } else if (i < MAIN_COUNT * 0.78) {
              var vp = vms[i % 6];
              putCorrugatedBox(out, i, vp[0], vp[1], vp[2], 0.13, 0.10, 0.10, Math.floor(i / 6), tb5);
            } else {
              var vp2 = vms[i % 6];
              putPt(out, i, vp2[0] * (0.68 + tb5 * 0.32), vp2[1] * (0.68 + tb5 * 0.32), vp2[2] * (0.68 + tb5 * 0.32));
            }
          }
          return out;
        }
        if (labId === 6) {
          // 6 · 3D Astmeline NPU Tuumprotsessor + LIVE Pöörlev Tensor-Rõngas (mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb6 = rng();
            if (i < MAIN_COUNT * 0.36) {
              var lv6 = i % 3;
              var w6 = 0.48 - lv6 * 0.11;
              putBoxEdge(out, i, 0, 0, -0.06 + lv6 * 0.05, w6, w6, 0.03, Math.floor(i / 3), tb6);
            } else if (i < MAIN_COUNT * 0.68) {
              // LIVE pöörlev valge tensor-turbiin kiibi kohal (z = 0.208)
              var a6 = tb6 * Math.PI * 2.0;
              var r6 = (i % 3 === 0 ? 0.14 : (i % 3 === 1 ? 0.28 : (0.14 + (i % 8) * 0.018)));
              var notch6 = Math.sin(a6 * 6.0) * 0.025;
              putPt(out, i, Math.cos(a6) * (r6 + notch6), Math.sin(a6) * (r6 + notch6), 0.208);
            } else if (i < MAIN_COUNT * 0.92) {
              // 32 painutatud 3D gull-wing viiku + vaseoranžid jootepunktid
              var sd6 = i % 4, pin6 = (Math.floor(i / 4) % 8 - 3.5) * 0.11;
              var len6 = 0.48 + tb6 * 0.24;
              var px6 = (sd6 < 2 ? pin6 : (sd6 === 2 ? -len6 : len6));
              var py6 = (sd6 >= 2 ? pin6 : (sd6 === 0 ? len6 : -len6));
              putPt(out, i, px6, py6, tb6 > 0.72 ? -0.19 : -0.06);
            } else {
              var c6 = i % 4;
              putPt(out, i, (c6 % 2 === 0 ? -0.42 : 0.42), (c6 < 2 ? 0.42 : -0.42), 0.242);
            }
          }
          return out;
        }
        if (labId === 7) {
          // 7 · Tailscale Zero-Trust Mesh Võrk & 2 LIVE Krüpto-Orbiiti (mode 20.0)
          var phi7 = (1 + Math.sqrt(5)) / 2;
          var iv7 = [[-1,phi7,0],[1,phi7,0],[-1,-phi7,0],[1,-phi7,0],[0,-1,phi7],[0,1,phi7],[0,-1,-phi7],[0,1,-phi7],[phi7,0,-1],[phi7,0,1],[-phi7,0,-1],[-phi7,0,1]];
          var ie7 = [[0,1],[0,5],[0,9],[1,5],[1,8],[2,3],[2,4],[2,10],[3,6],[3,8],[4,9],[5,11],[6,7],[7,10],[8,9],[10,11],[0,7],[2,6],[4,5],[1,9]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb7 = rng();
            if (i < MAIN_COUNT * 0.56) {
              var e7 = ie7[i % ie7.length];
              var a7m = iv7[e7[0]], b7m = iv7[e7[1]];
              putPt(out, i, (a7m[0] + (b7m[0] - a7m[0]) * tb7) * 0.25, (a7m[1] + (b7m[1] - a7m[1]) * tb7) * 0.25, (a7m[2] + (b7m[2] - a7m[2]) * tb7) * 0.25);
            } else {
              var ob7 = i % 2, ao7 = tb7 * Math.PI * 2.0, ro7 = (ob7 === 0 ? 0.64 : 0.79), tl7 = (ob7 === 0 ? 0.62 : -0.55);
              putPt(out, i, Math.cos(ao7) * ro7, Math.sin(ao7) * ro7 * Math.cos(tl7), Math.sin(ao7) * ro7 * Math.sin(tl7));
            }
          }
          return out;
        }
        if (labId === 8) {
          // 8 · Dual-GPU Lokaalne AI Compute Rig + LIVE Pöörlev Jahutusturbiin (mode 18.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb8 = rng();
            if (i < MAIN_COUNT * 0.42) {
              var gpuX = (i % 2 === 0 ? -0.46 : 0.46);
              putCorrugatedBox(out, i, gpuX, 0.0, 0.0, 0.18, 0.36, 0.15, Math.floor(i / 2), tb8);
            } else if (i < MAIN_COUNT * 0.74) {
              // Keskne suur pöörlev valge jahutusturbiin (0,0, z=0.208)
              var bl8 = i % 8, rb8 = 0.045 + tb8 * 0.18;
              var ab8 = bl8 * (Math.PI * 0.25) + rb8 * 3.2;
              if (i % 5 === 0) putPt(out, i, Math.cos(tb8 * 6.283) * 0.23, Math.sin(tb8 * 6.283) * 0.23, 0.208);
              else putPt(out, i, Math.cos(ab8) * rb8, Math.sin(ab8) * rb8, 0.208);
            } else if (i < MAIN_COUNT * 0.92) {
              // Vaseoranžid NVLink / PCIe sillad ülal ja all
              putPt(out, i, -0.46 + tb8 * 0.92, (i % 2 === 0 ? 0.32 : -0.32), -0.19);
            } else {
              putPt(out, i, (i % 2 === 0 ? -0.46 : 0.46) + (rng() - 0.5) * 0.18, 0.34, 0.242);
            }
          }
          return out;
        }
        if (labId === 9) {
          // 9 · Koduserver & Uptime Kuma Holograafiline Seirepaneel + Majakad
          for (i = 0; i < MAIN_COUNT; i++) {
            var tb9 = rng();
            if (i < MAIN_COUNT * 0.38) {
              putCorrugatedBox(out, i, -0.38, -0.22, 0.0, 0.24, 0.24, 0.16, i, tb9);
            } else if (i < MAIN_COUNT * 0.78) {
              if (i % 3 === 0) putBoxEdge(out, i, 0.22, 0.14, 0.04, 0.48, 0.28, 0.02, i, tb9);
              else {
                var x9 = -0.20 + tb9 * 0.84;
                var y9 = 0.12 + Math.sin(tb9 * 18.0) * 0.075 + Math.cos(tb9 * 7.0) * 0.05;
                putPt(out, i, x9, y9, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.90) {
              putPt(out, i, -0.38 + tb9 * 0.60, -0.10 + tb9 * 0.24, -0.19);
            } else {
              var b9 = i % 8;
              putPt(out, i, -0.18 + b9 * 0.11, 0.36, 0.242);
            }
          }
          return out;
        }
        // 10 · JARVIS Lokaalne AI Tuuma-Sfäär + LIVE Pöörlev Valge Tuum (mode 22.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var tb10 = rng(), a10 = tb10 * Math.PI * 2.0;
          if (i < MAIN_COUNT * 0.28) {
            var ga10 = i * 2.39996, y10 = 1 - (i / (MAIN_COUNT * 0.28)) * 2, r10 = Math.sqrt(Math.max(0, 1 - y10 * y10));
            putPt(out, i, Math.cos(ga10) * r10 * 0.23, y10 * 0.23, Math.sin(ga10) * r10 * 0.23);
          } else if (i < MAIN_COUNT * 0.82) {
            var cg = i % 3, rc10 = 0.44 + cg * 0.10, tl10 = (cg - 1) * 0.85;
            putPt(out, i, Math.cos(a10) * rc10, Math.sin(a10) * rc10 * Math.cos(tl10), Math.sin(a10) * rc10 * Math.sin(tl10));
          } else {
            var sat = i % 6, sa = sat * (Math.PI / 3.0);
            var p10s = Math.acos(1 - 2 * rng()), q10s = rng() * 6.283, rs = 0.052 * Math.cbrt(rng());
            putPt(out, i, Math.cos(sa) * 0.68 + Math.sin(p10s) * Math.cos(q10s) * rs, Math.sin(sa) * 0.38 + Math.cos(p10s) * rs, Math.sin(sa) * 0.42 + Math.sin(p10s) * Math.sin(q10s) * rs);
          }
        }
        return out;
      }

      if (shape.indexOf("git10-") === 0) {
        var gitId = parseInt(shape.slice(6), 10) || 1;
        if (gitId === 1) {
          // 1 · 3D Helikaalne Git Harude Galaktika (valge main tüvi + 5 ruumilist feature-haru & repo-sfääri + CI LED-id)
          var brAngles = [0.2, 1.45, 2.7, 3.95, 5.2];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tg1 = rng();
            if (i < MAIN_COUNT * 0.24) {
              // Puhas valge main-branch kesktelg (-0.82 .. +0.82)
              putPt(out, i, -0.82 + tg1 * 1.64, (rng() - 0.5) * 0.02, 0.208);
            } else if (i < MAIN_COUNT * 0.76) {
              var bIdx = i % 5;
              var ba = brAngles[bIdx];
              var xStart = -0.62 + bIdx * 0.16, xEnd = xStart + 0.58;
              var arch = Math.sin(tg1 * Math.PI) * 0.38;
              var zBr = (bIdx % 2 === 0 ? -0.19 : Math.sin(ba) * arch * 0.45);
              putPt(out, i, xStart + tg1 * (xEnd - xStart), Math.cos(ba) * arch, zBr);
            } else if (i < MAIN_COUNT * 0.94) {
              var rIdx = i % 5, ba2 = brAngles[rIdx];
              var rx = -0.62 + rIdx * 0.16 + 0.29, ry = Math.cos(ba2) * 0.38;
              var p1g = Math.acos(1 - 2 * rng()), q1g = rng() * 6.283, rr1 = 0.068 * Math.cbrt(rng());
              putPt(out, i, rx + Math.sin(p1g) * Math.cos(q1g) * rr1, ry + Math.cos(p1g) * rr1, Math.sin(p1g) * Math.sin(q1g) * rr1);
            } else {
              var cm = i % 7;
              putPt(out, i, -0.72 + cm * 0.24, 0.0, 0.242);
            }
          }
          return out;
        }
        if (gitId === 2) {
          // 2 · 3D Ekstrudeeritud </> Koodi-Embleem + 2 LIVE Tiirlevat Commit-Orbiiti (mode 20.0)
          var nCode = Math.floor(MAIN_COUNT * 0.58);
          var cd = sampleExtruded3D(function (ctx, w, h) {
            ctx.lineWidth = 22; ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(w * 0.34, h * 0.28); ctx.lineTo(w * 0.14, h * 0.50); ctx.lineTo(w * 0.34, h * 0.72);
            ctx.moveTo(w * 0.66, h * 0.28); ctx.lineTo(w * 0.86, h * 0.50); ctx.lineTo(w * 0.66, h * 0.72);
            ctx.moveTo(w * 0.57, h * 0.22); ctx.lineTo(w * 0.43, h * 0.78);
            ctx.stroke();
          }, nCode, 0.52, 0.44, 0.14, 420, 340, 0.0, 0.68);
          for (i = 0; i < nCode; i++) putPt(out, i, cd[i * 3], cd[i * 3 + 1], cd[i * 3 + 2]);
          for (i = nCode; i < MAIN_COUNT; i++) {
            var ob2 = i % 2, a2g = rng() * Math.PI * 2.0, r2g = (ob2 === 0 ? 0.66 : 0.80), tl2 = (ob2 === 0 ? 0.52 : -0.58);
            putPt(out, i, Math.cos(a2g) * r2g, Math.sin(a2g) * r2g * Math.cos(tl2), Math.sin(a2g) * r2g * Math.sin(tl2));
          }
          return out;
        }
        if (gitId === 3) {
          // 3 · CLI Terminali Konsool & 3 Hõljuvat Tool-Calling Agendikuupi (cli-localagent / ITKit)
          var nTerm = Math.floor(MAIN_COUNT * 0.56);
          var tm = sampleExtruded3D(function (ctx, w, h) {
            ctx.lineWidth = 12; ctx.strokeRect(w * 0.10, h * 0.14, w * 0.80, h * 0.72);
            ctx.lineWidth = 22; ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(w * 0.22, h * 0.36); ctx.lineTo(w * 0.38, h * 0.52); ctx.lineTo(w * 0.22, h * 0.68);
            ctx.moveTo(w * 0.44, h * 0.68); ctx.lineTo(w * 0.64, h * 0.68);
            ctx.stroke();
          }, nTerm, 0.62, 0.46, 0.10, 420, 320, -0.04, 0.68);
          for (i = 0; i < nTerm; i++) putPt(out, i, tm[i * 3] - 0.12, tm[i * 3 + 1], tm[i * 3 + 2]);
          var tools = [[0.64, 0.28, 0.208], [0.68, -0.04, -0.19], [0.58, -0.34, 0.208]];
          for (i = nTerm; i < MAIN_COUNT; i++) {
            var tg3 = rng(), tl3 = tools[i % 3];
            if (i % 4 === 0) putPt(out, i, 0.34 + tg3 * (tl3[0] - 0.34), (tl3[1]) * tg3, tl3[2]);
            else putCorrugatedBox(out, i, tl3[0], tl3[1], 0.0, 0.10, 0.08, 0.08, Math.floor(i / 3), tg3, tl3[2]);
          }
          return out;
        }
        if (gitId === 4) {
          // 4 · Krüptograafiline Seifilukk (local-pwd-manager: LIVE pöörlev valge šifriketas + kuusnurkraam + SHA-256 rõngas)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tg4 = rng(), ag4 = tg4 * Math.PI * 2.0;
            if (i < MAIN_COUNT * 0.38) {
              var hx4 = i % 6, haA = hx4 * (Math.PI / 3.0), haB = (hx4 + 1) * (Math.PI / 3.0);
              putPt(out, i, (Math.cos(haA) + (Math.cos(haB) - Math.cos(haA)) * tg4) * 0.56, (Math.sin(haA) + (Math.sin(haB) - Math.sin(haA)) * tg4) * 0.56, (i % 2 === 0 ? 0.08 : -0.08));
            } else if (i < MAIN_COUNT * 0.76) {
              // LIVE pöörlev valge šifriratas sälgustikuga (z = 0.208 -> mode 18.0!)
              var r4g = (i % 3 === 0 ? 0.12 : (0.32 + (Math.sin(ag4 * 12.0) > 0.0 ? 0.035 : 0.0)));
              if (i % 6 === 0) {
                var sp4 = (Math.floor(i / 6) % 8) * (Math.PI * 0.25);
                putPt(out, i, Math.cos(sp4) * (0.12 + tg4 * 0.20), Math.sin(sp4) * (0.12 + tg4 * 0.20), 0.208);
              } else {
                putPt(out, i, Math.cos(ag4) * r4g, Math.sin(ag4) * r4g, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.94) {
              putPt(out, i, Math.cos(ag4) * 0.44, Math.sin(ag4) * 0.44, -0.19);
            } else {
              var l4g = i % 6, la4 = l4g * (Math.PI / 3.0);
              putPt(out, i, Math.cos(la4) * 0.54, Math.sin(la4) * 0.54, 0.242);
            }
          }
          return out;
        }
        if (gitId === 5) {
          // 5 · 5-Võraline Küber-Koodipuu (tüvi + 5 hargnevat repo-võra helendavate tippudega)
          var crowns = [[-0.58, 0.24, 0.10], [-0.28, 0.46, -0.12], [0.0, 0.52, 0.208], [0.30, 0.44, -0.19], [0.58, 0.22, 0.10]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tg5 = rng();
            if (i < MAIN_COUNT * 0.22) {
              var a5t = rng() * 6.283, r5t = 0.08 * (1.0 - tg5 * 0.45);
              putPt(out, i, Math.cos(a5t) * r5t, -0.52 + tg5 * 0.48, Math.sin(a5t) * r5t);
            } else if (i < MAIN_COUNT * 0.58) {
              var cw = crowns[i % 5];
              putPt(out, i, bez3(0, cw[0] * 0.5, cw[0], tg5), bez3(-0.06, 0.16, cw[1], tg5), cw[2]);
            } else {
              var cw2 = crowns[i % 5];
              var p5 = Math.acos(1 - 2 * rng()), q5 = rng() * 6.283, r5 = 0.14 * Math.cbrt(rng());
              putPt(out, i, cw2[0] + Math.sin(p5) * Math.cos(q5) * r5, cw2[1] + Math.cos(p5) * r5 * 0.75, cw2[2]);
            }
          }
          return out;
        }
        if (gitId === 6) {
          // 6 · Koodi-DNA Topeltheeliks (mode 19.0: valged & vaseoranžid aluspaarid + kihutavad koodi-impulsid)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tg6 = rng();
            if (i < MAIN_COUNT * 0.66) {
              var str6 = (i % 2 === 0 ? 0.0 : Math.PI);
              var y6 = (tg6 - 0.5) * 1.12;
              var a6d = tg6 * Math.PI * 3.4 + str6;
              putPt(out, i, Math.cos(a6d) * 0.44, y6, Math.sin(a6d) * 0.16);
            } else {
              var rungIdx = i % 16;
              var rung = rungIdx / 15.0;
              var yr = (rung - 0.5) * 1.06, ar = rung * Math.PI * 3.4;
              var s6 = (tg6 - 0.5) * 2.0;
              putPt(out, i, Math.cos(ar) * 0.44 * s6, yr, (rungIdx % 2 === 0 ? 0.208 : -0.19));
            }
          }
          return out;
        }
        if (gitId === 7) {
          // 7 · IT-Toolkit Moodul-Tuum (LIVE pöörlev valge AI-mootor + 6 väljatõmmatud diagnostikamoodulit)
          var dirs7 = [[0.52,0,0],[-0.52,0,0],[0,0.46,0],[0,-0.46,0],[0,0,0.46],[0,0,-0.46]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tg7 = rng();
            if (i < MAIN_COUNT * 0.26) {
              var ga7g = i * 2.39996, y7g = 1 - (i / (MAIN_COUNT * 0.26)) * 2, r7g = Math.sqrt(Math.max(0, 1 - y7g * y7g));
              putPt(out, i, Math.cos(ga7g) * r7g * 0.21, y7g * 0.21, Math.sin(ga7g) * r7g * 0.21);
            } else {
              var d7 = dirs7[i % 6];
              putCorrugatedBox(out, i, d7[0], d7[1], d7[2], 0.12, 0.10, 0.10, Math.floor(i / 6), tg7);
              var rp7 = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 0.62);
              putPt(out, i, rp7[0], rp7[1], rp7[2]);
            }
          }
          return out;
        }
        if (gitId === 8) {
          // 8 · Pull-Request Merge-Värav (5 arendusvoogu koonduvad läbi kuusnurkse Merge-portaali 1 valgeks Release-kiireks!)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tg8 = rng();
            if (i < MAIN_COUNT * 0.32) {
              var a8 = tg8 * Math.PI * 2.0;
              var r8 = (i % 2 === 0 ? 0.34 : 0.26);
              putPt(out, i, (rng() - 0.5) * 0.06, Math.cos(a8) * r8, Math.sin(a8) * r8);
            } else if (i < MAIN_COUNT * 0.68) {
              var st8 = i % 5, sy8 = (st8 - 2) * 0.19;
              var z8 = (st8 % 2 === 0 ? -0.19 : 0.02);
              putPt(out, i, -0.84 + tg8 * 0.82, bez3(sy8, sy8 * 0.7, 0.0, tg8), z8);
            } else if (i < MAIN_COUNT * 0.94) {
              var ra8 = rng() * 6.283;
              putPt(out, i, 0.02 + tg8 * 0.84, Math.cos(ra8) * 0.04, 0.208);
            } else {
              var l8g = i % 6, la8g = l8g * (Math.PI / 3.0);
              putPt(out, i, 0.04, Math.cos(la8g) * 0.30, 0.242);
            }
          }
          return out;
        }
        if (gitId === 9) {
          // 9 · Avatud Koodi-Koodeks / Raamat & Üleskerkiv Hologramm (cli-holy-scripture-generator & avatud lähtekood)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tg9 = rng();
            if (i < MAIN_COUNT * 0.58) {
              // Avatud 3D raamatu kaarduvad leheküljed vasakul ja paremal
              var sideB = (i % 2 === 0 ? -1 : 1);
              var uX = tg9;
              var archY = -0.34 + Math.sin(uX * Math.PI) * 0.11;
              var zPage = ((Math.floor(i / 2) % 9) / 8.0 - 0.5) * 0.42;
              putPt(out, i, sideB * (0.03 + uX * 0.66), archY, zPage);
            } else {
              // Raamatust kerkiv helendav valge & merevaigukarva koodi-spiraal
              var hT = tg9;
              var hA = hT * Math.PI * 5.0 + (i % 3) * 2.09;
              var hR = 0.08 + hT * 0.32;
              putPt(out, i, Math.cos(hA) * hR, -0.22 + hT * 0.72, (i % 3 === 0 ? -0.19 : 0.208));
            }
          }
          return out;
        }
        // 10 · CI/CD Release Kristall & 2 LIVE Tiirlevat Pipeline-Orbiiti (mode 20.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var tg10 = rng();
          if (i < MAIN_COUNT * 0.48) {
            var cv = [[0,0.42,0],[0,-0.42,0],[0.34,0,0],[-0.34,0,0],[0,0,0.34],[0,0,-0.34]];
            var ce10 = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i % 12];
            putPt(out, i, cv[ce10[0]][0] + (cv[ce10[1]][0] - cv[ce10[0]][0]) * tg10, cv[ce10[0]][1] + (cv[ce10[1]][1] - cv[ce10[0]][1]) * tg10, cv[ce10[0]][2] + (cv[ce10[1]][2] - cv[ce10[0]][2]) * tg10);
          } else {
            var o10 = i % 2, a10g = tg10 * 6.283, r10g = (o10 === 0 ? 0.66 : 0.81), tl10g = (o10 === 0 ? 0.56 : -0.56);
            putPt(out, i, Math.cos(a10g) * r10g, Math.sin(a10g) * r10g * Math.cos(tl10g), Math.sin(a10g) * r10g * Math.sin(tl10g));
          }
        }
        return out;
      }

      if (shape.indexOf("vlan10-") === 0) {
        var vlId = parseInt(shape.slice(7), 10) || 1;
        if (vlId === 1) {
          // 1 · Isomeetriline 2-Räki Magistraalsild (32° nurga all kaksik-võrgukapp + 3 eri värvi 802.1Q õhusilda + LED-id)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv1 = rng();
            if (i < MAIN_COUNT * 0.56) {
              var rx1 = (i % 2 === 0 ? -0.52 : 0.52);
              if (Math.floor(i / 2) % 4 === 0) {
                var shY = -0.34 + (Math.floor(rng() * 6) / 5.0) * 0.68;
                putPt(out, i, rx1 + (tv1 - 0.5) * 0.34, shY, 0.14);
              } else {
                putBoxEdge(out, i, rx1, 0.0, 0.0, 0.19, 0.44, 0.16, Math.floor(i / 2), tv1);
              }
              var rp1 = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 0.46);
              putPt(out, i, rp1[0], rp1[1], Math.min(0.18, Math.max(-0.16, rp1[2])));
            } else if (i < MAIN_COUNT * 0.88) {
              // 3 helendavat kaarduvat 802.1Q fiiber-õhusilda kahe räki vahel (valge, teal, vaseoranž)
              var br = i % 3;
              var by = (br - 1) * 0.22;
              var bz = (br === 0 ? 0.208 : (br === 2 ? -0.19 : 0.02));
              putPt(out, i, -0.34 + tv1 * 0.68, by + Math.sin(tv1 * Math.PI) * 0.12, bz);
            } else {
              var lr1 = i % 12;
              putPt(out, i, (lr1 < 6 ? -0.44 : 0.56), -0.30 + (lr1 % 6) * 0.12, 0.242);
            }
          }
          return out;
        }
        if (vlId === 2) {
          // 2 · Kuusnurkne L3 Core-Torn & 3 LIVE Tiirlevat VLAN-Orbiiti (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv2 = rng(), av2 = tv2 * 6.283;
            if (i < MAIN_COUNT * 0.48) {
              var h2 = i % 6, ha1 = h2 * 1.0472, ha2 = (h2 + 1) * 1.0472;
              if (i % 3 === 0) putPt(out, i, Math.cos(ha1) * 0.24, -0.44 + tv2 * 0.88, Math.sin(ha1) * 0.24);
              else {
                var lv2 = -0.44 + (Math.floor(rng() * 7) / 6.0) * 0.88;
                putPt(out, i, (Math.cos(ha1) + (Math.cos(ha2) - Math.cos(ha1)) * tv2) * 0.24, lv2, (Math.sin(ha1) + (Math.sin(ha2) - Math.sin(ha1)) * tv2) * 0.24);
              }
            } else {
              var ob = i % 3, ro2 = [0.62, 0.72, 0.83][ob], tl2v = [0.35, -0.52, 0.68][ob];
              putPt(out, i, Math.cos(av2) * ro2, Math.sin(av2) * ro2 * Math.cos(tl2v), Math.sin(av2) * ro2 * Math.sin(tl2v));
            }
          }
          return out;
        }
        if (vlId === 3) {
          // 3 · 28° Isomeetriline 48-Port Switch & 12 Väljavoolavat 3D Fiiberlinti
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv3 = rng();
            if (i < MAIN_COUNT * 0.46) {
              if (i % 4 === 0) {
                var pc3 = Math.floor(i / 4) % 16, pr3 = Math.floor(i / 64) % 2;
                putPt(out, i, -0.58 + pc3 * 0.076, (pr3 === 0 ? 0.16 : 0.08), 0.18);
              } else {
                putBoxEdge(out, i, 0.0, 0.12, 0.0, 0.66, 0.11, 0.18, i, tv3);
              }
              var rp3 = rotY3(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], -0.44);
              putPt(out, i, rp3[0], rp3[1], Math.min(0.18, Math.max(-0.16, rp3[2])));
            } else if (i < MAIN_COUNT * 0.90) {
              var fb3 = i % 12;
              var sx3 = -0.50 + fb3 * 0.09;
              var z3 = (fb3 % 3 === 0 ? 0.208 : (fb3 % 3 === 1 ? -0.19 : 0.02));
              putPt(out, i, bez3(sx3, sx3 * 1.15, -0.72 + fb3 * 0.13, tv3), bez3(0.06, -0.16, -0.46, tv3), z3);
            } else {
              var ld3 = i % 12;
              putPt(out, i, -0.48 + ld3 * 0.085, 0.20, 0.242);
            }
          }
          return out;
        }
        if (vlId === 4) {
          // 4 · BGP/OSPF Pöörlev Marsruutimistuum & 8 Alamvõrgu Kuupi (mode 22.0)
          var c8 = [];
          for (var sx = -1; sx <= 1; sx += 2)
            for (var sy = -1; sy <= 1; sy += 2)
              for (var sz = -1; sz <= 1; sz += 2) c8.push([sx * 0.36, sy * 0.34, sz * 0.32]);
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv4 = rng();
            if (i < MAIN_COUNT * 0.26) {
              var ov4 = [[0,0.23,0],[0,-0.23,0],[0.23,0,0],[-0.23,0,0],[0,0,0.23],[0,0,-0.23]];
              var oe4 = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i % 12];
              putPt(out, i, ov4[oe4[0]][0] + (ov4[oe4[1]][0] - ov4[oe4[0]][0]) * tv4, ov4[oe4[0]][1] + (ov4[oe4[1]][1] - ov4[oe4[0]][1]) * tv4, ov4[oe4[0]][2] + (ov4[oe4[1]][2] - ov4[oe4[0]][2]) * tv4);
            } else if (i < MAIN_COUNT * 0.78) {
              var cb4 = c8[i % 8];
              putBoxEdge(out, i, cb4[0], cb4[1], cb4[2], 0.11, 0.11, 0.11, Math.floor(i / 8), tv4);
            } else {
              var cb4b = c8[i % 8];
              putPt(out, i, cb4b[0] * (0.56 + tv4 * 0.44), cb4b[1] * (0.56 + tv4 * 0.44), cb4b[2] * (0.56 + tv4 * 0.44));
            }
          }
          return out;
        }
        if (vlId === 5) {
          // 5 · Topelt-Core HA Silinderruuterid (valgete X-nooltega) + VRRP Heeliks + 4 VLAN Switchi
          var rtrs = [-0.36, 0.36];
          var sws = [-0.57, -0.19, 0.19, 0.57];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv5 = rng(), av5 = tv5 * 6.283;
            if (i < MAIN_COUNT * 0.34) {
              var rx5 = rtrs[i % 2];
              if (i % 6 < 2) {
                var sgn = (i % 2 === 0 ? 1 : -1);
                var d5 = (tv5 - 0.5) * 0.24;
                putPt(out, i, rx5 + d5, 0.32 + d5 * sgn * 0.35, 0.208);
              } else {
                putPt(out, i, rx5 + Math.cos(av5) * 0.18, 0.28 + (rng() - 0.5) * 0.12 + Math.sin(av5) * 0.05, Math.sin(av5) * 0.16);
              }
            } else if (i < MAIN_COUNT * 0.48) {
              // Vaseoranž VRRP/HA heartbeat heeliks kahe ruuteri vahel
              putPt(out, i, -0.18 + tv5 * 0.36, 0.28 + Math.sin(tv5 * 18.85) * 0.045, -0.19);
            } else if (i < MAIN_COUNT * 0.74) {
              var sx5 = sws[i % 4];
              putBoxEdge(out, i, sx5, -0.32, 0.0, 0.15, 0.06, 0.12, Math.floor(i / 4), tv5);
            } else if (i < MAIN_COUNT * 0.92) {
              var rP = rtrs[i % 2], sP = sws[Math.floor(i / 2) % 4];
              putPt(out, i, rP + (sP - rP) * tv5, 0.22 + (-0.26 - 0.22) * tv5, (i % 3 === 0 ? 0.208 : 0.0));
            } else {
              putPt(out, i, sws[i % 4] + (rng() - 0.5) * 0.18, -0.30, 0.242);
            }
          }
          return out;
        }
        if (vlId === 6) {
          // 6 · Küber-Võrgugloobus Paraboolsete Marsruutide & 2 LIVE Magistraal-Orbiidiga (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv6 = rng(), av6 = tv6 * 6.283;
            if (i < MAIN_COUNT * 0.44) {
              var lat6 = ((i % 9) / 8.0 - 0.5) * Math.PI * 0.85;
              if (i % 2 === 0) putPt(out, i, Math.cos(lat6) * Math.cos(av6) * 0.44, Math.sin(lat6) * 0.44, Math.cos(lat6) * Math.sin(av6) * 0.44);
              else { var lon6 = (i % 10) * 0.31416; putPt(out, i, Math.cos(av6) * Math.cos(lon6) * 0.44, Math.sin(av6) * 0.44, Math.cos(av6) * Math.sin(lon6) * 0.44); }
            } else if (i < MAIN_COUNT * 0.62) {
              var arc6 = i % 6, aA6 = arc6 * 1.047, aB6 = aA6 + 1.9;
              var pA6 = [Math.cos(aA6) * 0.38, 0.22, Math.sin(aA6) * 0.38], pB6 = [Math.cos(aB6) * 0.38, -0.22, Math.sin(aB6) * 0.38];
              var mx = (pA6[0] + pB6[0]) * 0.85, mz = (pA6[2] + pB6[2]) * 0.85;
              putPt(out, i, bez3(pA6[0], mx, pB6[0], tv6), bez3(pA6[1], 0.36, pB6[1], tv6), bez3(pA6[2], mz, pB6[2], tv6));
            } else {
              var o6 = i % 2, r6o = (o6 === 0 ? 0.68 : 0.82), tl6 = (o6 === 0 ? 0.48 : -0.62);
              putPt(out, i, Math.cos(av6) * r6o, Math.sin(av6) * r6o * Math.cos(tl6), Math.sin(av6) * r6o * Math.sin(tl6));
            }
          }
          return out;
        }
        if (vlId === 7) {
          // 7 · DNS & SPF/DKIM/DMARC Turvavärav (ühtne 3D kaksik-kuusnurk prismaraam ILMA nurga-mummudeta + sujuv pöörlev valge skänner + ühendatud andmevood, mode 18.0)
          var vs7 = 1.12;
          var rHx = 0.52 * vs7;
          var zF7 = 0.065, zB7 = -0.065;
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv7 = rng(), av7 = tv7 * 6.2832;
            if (i < MAIN_COUNT * 0.36) {
              // Ühtne suletud 3D kaksik-kuusnurk (esiring + tagaring + 6 sügavussammast nurkades — ei lagune nurga alt!)
              var hx7 = i % 6, h7a = hx7 * 1.0472, h7b = (hx7 + 1) * 1.0472;
              var subF = Math.floor(i / 6) % 7;
              if (subF < 3) {
                putPt(out, i, (Math.cos(h7a) + (Math.cos(h7b) - Math.cos(h7a)) * tv7) * rHx, (Math.sin(h7a) + (Math.sin(h7b) - Math.sin(h7a)) * tv7) * rHx, zF7);
              } else if (subF < 6) {
                putPt(out, i, (Math.cos(h7a) + (Math.cos(h7b) - Math.cos(h7a)) * tv7) * rHx, (Math.sin(h7a) + (Math.sin(h7b) - Math.sin(h7a)) * tv7) * rHx, zB7);
              } else {
                putPt(out, i, Math.cos(h7a) * rHx, Math.sin(h7a) * rHx, zB7 + tv7 * (zF7 - zB7));
              }
            } else if (i < MAIN_COUNT * 0.72) {
              // LIVE 60fps pöörlev valge radari/DKIM kontrollketas (kompaktsemalt raami sees, z = 0.208)
              if (i % 4 === 0) {
                var swA = (i % 3) * 2.0944 + (rng() - 0.5) * 0.16;
                putPt(out, i, Math.cos(swA) * tv7 * 0.39 * vs7, Math.sin(swA) * tv7 * 0.39 * vs7, 0.208);
              } else {
                var r7v = (i % 2 === 0 ? 0.39 : 0.21) * vs7;
                putPt(out, i, Math.cos(av7) * r7v, Math.sin(av7) * r7v, 0.208);
              }
            } else {
              // 5 sisenevat oranži voogu vasakul + 5 väljuvat põhivärvi voogu paremal (lõpevad täpselt kuusnurga välisservas!)
              var lnIdx = i % 5;
              var ln7 = (lnIdx - 2) * 0.125 * vs7;
              var absY = Math.abs(ln7);
              var hexEdgeX = Math.max(0.28 * vs7, rHx - absY * 0.577);
              var isLeft = (Math.floor(i / 5) % 2 === 0);
              var xOuter = 0.88 * vs7;
              if (isLeft) {
                putPt(out, i, -xOuter + tv7 * (xOuter - hexEdgeX), ln7, -0.182);
              } else {
                putPt(out, i, hexEdgeX + tv7 * (xOuter - hexEdgeX), ln7, 0.0);
              }
            }
          }
          return out;
        }
        if (vlId === 8) {
          // 8 · Põimitud Toroidaalne Fiiber-Ringvõrk & LIVE Pöörlev Sisetuum (mode 22.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv8 = rng();
            if (i < MAIN_COUNT * 0.24) {
              var ov8 = [[0,0.22,0],[0,-0.22,0],[0.22,0,0],[-0.22,0,0],[0,0,0.22],[0,0,-0.22]];
              var oe8 = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]][i % 12];
              putPt(out, i, ov8[oe8[0]][0] + (ov8[oe8[1]][0] - ov8[oe8[0]][0]) * tv8, ov8[oe8[0]][1] + (ov8[oe8[1]][1] - ov8[oe8[0]][1]) * tv8, ov8[oe8[0]][2] + (ov8[oe8[1]][2] - ov8[oe8[0]][2]) * tv8);
            } else {
              var u8t = tv8 * Math.PI * 2.0;
              var str8 = (i % 6) * (Math.PI / 3.0) + u8t * 5.0;
              var rM8 = 0.52 + Math.cos(str8) * 0.13;
              putPt(out, i, Math.cos(u8t) * rM8, Math.sin(u8t) * rM8 * 0.86, Math.sin(str8) * 0.13);
            }
          }
          return out;
        }
        if (vlId === 9) {
          // 9 · Isomeetriline 5-Kihiline Teemant-VLAN Torn & 4 Läbivat Trunk-Laserit
          for (i = 0; i < MAIN_COUNT; i++) {
            var tv9 = rng();
            if (i < MAIN_COUNT * 0.74) {
              var ly9 = i % 5, py9 = -0.44 + ly9 * 0.22;
              var w9 = 0.46 - Math.abs(ly9 - 2) * 0.04;
              var e9 = Math.floor(i / 5) % 4;
              var pts9 = [[0, w9 * 0.65], [w9, 0], [0, -w9 * 0.65], [-w9, 0]];
              var a9p = pts9[e9], b9p = pts9[(e9 + 1) % 4];
              var zL9 = (ly9 === 4 ? 0.208 : (ly9 === 0 ? -0.19 : (a9p[1] + (b9p[1] - a9p[1]) * tv9) * 0.45));
              putPt(out, i, a9p[0] + (b9p[0] - a9p[0]) * tv9, py9, zL9);
            } else {
              var tr9 = i % 4;
              var tx9 = [0, 0.34, 0, -0.34][tr9];
              var tz9 = (tr9 % 2 === 0 ? 0.208 : -0.19);
              putPt(out, i, tx9, -0.50 + tv9 * 1.00, tz9);
            }
          }
          return out;
        }
        // 10 · Sõrestik-Võrgumast + 4 MIMO Antenni + 3 LIVE Tiirlevat RF/VLAN Lainehalot (mode 20.0)
        for (i = 0; i < MAIN_COUNT; i++) {
          var tv10 = rng(), av10 = tv10 * 6.283;
          if (i < MAIN_COUNT * 0.46) {
            var h10 = tv10, w10 = 0.22 * (1.0 - h10 * 0.82);
            var lg10 = i % 4;
            if (i % 6 === 0) {
              var antA = lg10 * 1.5708 + 0.7854;
              putPt(out, i, Math.cos(antA) * 0.13, 0.22 + h10 * 0.16, Math.sin(antA) * 0.13);
            } else if (i % 5 === 0) {
              var lv10 = Math.floor(rng() * 6) / 5.0, wl = 0.22 * (1.0 - lv10 * 0.82);
              putBoxEdge(out, i, 0, -0.44 + lv10 * 0.78, 0, wl, 0.005, wl, i, rng());
            } else {
              putPt(out, i, (lg10 % 2 === 0 ? -w10 : w10), -0.44 + h10 * 0.78, (lg10 < 2 ? -w10 : w10));
            }
          } else {
            var wv10 = i % 3, rw10 = [0.63, 0.74, 0.84][wv10], tlw10 = [0.34, -0.52, 0.66][wv10];
            putPt(out, i, Math.cos(av10) * rw10, Math.sin(av10) * rw10 * Math.sin(tlw10), Math.sin(av10) * rw10 * Math.cos(tlw10));
          }
        }
        return out;
      }

      if (shape.indexOf("hw10-") === 0) {
        var hwId = parseInt(shape.slice(5), 10) || 1;
        if (hwId === 1) {
          // 1 · Avatud Enterprise HDD (LIVE 60fps pöörlev mitmerajaline ketas + korpus + vaseoranž lugemispea õlg + LED-id)
          var nCh1 = Math.floor(MAIN_COUNT * 0.34);
          var nPl1 = Math.floor(MAIN_COUNT * 0.74);
          var nArm1 = Math.floor(MAIN_COUNT * 0.92);
          var ch1 = sampleExtruded3D(function (ctx, w, h) {
            ctx.lineWidth = 14;
            ctx.strokeRect(w * 0.14, h * 0.08, w * 0.72, h * 0.84);
            ctx.lineWidth = 6;
            ctx.strokeRect(w * 0.19, h * 0.13, w * 0.62, h * 0.74);
            [[0.20,0.14],[0.80,0.14],[0.20,0.50],[0.80,0.50],[0.20,0.86],[0.80,0.86]].forEach(function (p) {
              ctx.beginPath(); ctx.arc(w * p[0], h * p[1], 10, 0, Math.PI * 2); ctx.stroke();
            });
          }, nCh1, 0.62, 0.72, 0.16, 360, 420, 0.0, 0.65);
          for (i = 0; i < nCh1; i++) putPt(out, i, ch1[i * 3], ch1[i * 3 + 1], ch1[i * 3 + 2] - 0.04);
          for (i = nCh1; i < nPl1; i++) {
            // Pöörlev ketas tsentris (0,0), z = 0.208 (mode 18.0 paneb sujuvalt pöörlema!)
            var u1 = rng();
            var trk = [0.065, 0.13, 0.20, 0.27, 0.34, 0.38][i % 6];
            if (i % 7 === 0) {
              var spk = (Math.floor(i / 7) % 12) * (Math.PI / 6.0);
              var rr1 = 0.065 + u1 * 0.315;
              putPt(out, i, Math.cos(spk) * rr1, Math.sin(spk) * rr1, 0.208);
            } else {
              var a1 = u1 * Math.PI * 2.0;
              putPt(out, i, Math.cos(a1) * trk, Math.sin(a1) * trk, 0.208 + (rng() - 0.5) * 0.006);
            }
          }
          for (i = nPl1; i < nArm1; i++) {
            // Vaseoranž Voice-Coil lugemispea õlg + mähis (z = -0.19)
            var tA = rng();
            if (i % 4 === 0) {
              var ca = tA * Math.PI * 2.0;
              putPt(out, i, -0.28 + Math.cos(ca) * 0.085, -0.42 + Math.sin(ca) * 0.085, -0.19);
            } else {
              var spread = (1.0 - tA) * 0.045;
              putPt(out, i, -0.28 + tA * 0.36 + (rng() - 0.5) * spread, -0.42 + tA * 0.44 + (rng() - 0.5) * spread, -0.19);
            }
          }
          for (i = nArm1; i < MAIN_COUNT; i++) {
            var l1 = i % 6;
            putPt(out, i, -0.20 + l1 * 0.08 + (rng() - 0.5) * 0.012, -0.58 + (rng() - 0.5) * 0.012, 0.242);
          }
          return out;
        }
        if (hwId === 2) {
          // 2 · RAID-10 Peegel-Tuuma Reaktor (4 radiaalset 6-kettaga salvestusmoodulit + keskne helendav pariteedisfäär + peegelduskaared)
          var pods = [[-0.56, 0.30], [0.56, 0.30], [-0.56, -0.30], [0.56, -0.30]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var t2 = rng();
            if (i < MAIN_COUNT * 0.52) {
              var pd = pods[i % 4];
              var bay2 = Math.floor(i / 4) % 5;
              if (bay2 < 4) {
                putCorrugatedBox(out, i, pd[0], pd[1], 0.0, 0.21, 0.19, 0.12, Math.floor(i / 20), t2);
              } else {
                var slY = pd[1] - 0.13 + (Math.floor(rng() * 5) / 4.0) * 0.26;
                putPt(out, i, pd[0] + (t2 - 0.5) * 0.38, slY, 0.125);
              }
            } else if (i < MAIN_COUNT * 0.72) {
              // Keskne valge geodeetiline RAID-pariteedituum (z = 0.208)
              var p2 = Math.acos(1 - 2 * rng()), q2 = rng() * Math.PI * 2.0, r2 = (i % 2 === 0 ? 0.17 : 0.09);
              putPt(out, i, Math.sin(p2) * Math.cos(q2) * r2, Math.cos(p2) * r2, 0.208);
            } else if (i < MAIN_COUNT * 0.90) {
              // Vaseoranžid & valged sünkroon-kaared moodulite ja tuuma vahel
              var arcIdx = i % 6;
              if (arcIdx < 4) {
                var pdA = pods[arcIdx];
                putPt(out, i, bez3(0, pdA[0] * 0.45, pdA[0] * 0.74, t2), bez3(0, pdA[1] * 1.35, pdA[1], t2), -0.19);
              } else {
                var sy2 = (arcIdx === 4 ? 0.30 : -0.30);
                putPt(out, i, -0.35 + t2 * 0.70, sy2 + Math.sin(t2 * Math.PI) * (arcIdx === 4 ? 0.12 : -0.12), 0.208);
              }
            } else {
              var pdL = pods[i % 4];
              var rowL = Math.floor(i / 4) % 4;
              putPt(out, i, pdL[0] + 0.15 + (rng() - 0.5) * 0.012, pdL[1] - 0.12 + rowL * 0.08, 0.242);
            }
          }
          return out;
        }
        if (hwId === 3) {
          // 3 · Zabbix NOC 130° Kumer Komandokuppel (3D silindriline panoraamekraan + radiaalmõõdik + lainegraafikud + IOPS tulbad + häiremajakad)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t3 = rng();
            var mapPanel = function (ux, uy, zBias) {
              var ang = ux * 1.18;
              return [Math.sin(ang) * 0.86, uy, -0.32 + (1.0 - Math.cos(ang)) * 0.42 + (zBias || 0)];
            };
            if (i < MAIN_COUNT * 0.26) {
              // Kumera ekraani raam + HUD võrgustik
              var edge3 = i % 8;
              var ux3 = (edge3 < 4) ? (t3 * 2 - 1) : ((edge3 - 4) / 1.5 - 1);
              var uy3 = (edge3 < 4) ? (-0.44 + (edge3 / 3.0) * 0.88) : ((t3 - 0.5) * 0.88);
              var mp = mapPanel(ux3, uy3, 0.0);
              putPt(out, i, mp[0], mp[1], mp[2]);
            } else if (i < MAIN_COUNT * 0.48) {
              // Vasak paneel: radiaalne CPU koormuse spidomeeter + osuti
              var ga = -Math.PI * 0.75 + t3 * Math.PI * 1.5;
              var gr = (i % 5 === 0) ? (t3 * 0.19) : ((i % 2 === 0) ? 0.21 : 0.16);
              var gx = -0.58 + (i % 5 === 0 ? Math.cos(0.65) * gr : Math.cos(ga) * gr);
              var gy = -0.02 + (i % 5 === 0 ? Math.sin(0.65) * gr : Math.sin(ga) * gr);
              putPt(out, i, gx, gy, i % 5 === 0 ? -0.19 : 0.208);
            } else if (i < MAIN_COUNT * 0.74) {
              // Keskpaneel: 2 kõrge resolutsiooniga reaalaja telemeetrialainet
              var wv = i % 2;
              var wx = -0.26 + t3 * 0.56;
              var wy = (wv === 0 ? 0.10 : -0.14) + Math.sin(t3 * 16.0 + wv * 1.7) * 0.08 + Math.cos(t3 * 31.0) * 0.035;
              putPt(out, i, wx, wy, wv === 0 ? 0.208 : -0.19);
            } else if (i < MAIN_COUNT * 0.90) {
              // Parem paneel: 6-tulbaline IOPS histogramm
              var bIdx = i % 6;
              var bH = [0.16, 0.34, 0.24, 0.46, 0.38, 0.28][bIdx];
              putPt(out, i, 0.38 + bIdx * 0.072 + (rng() - 0.5) * 0.028, -0.32 + t3 * bH, -0.19);
            } else {
              var bcn = i % 10;
              putPt(out, i, -0.68 + bcn * 0.15 + (rng() - 0.5) * 0.012, 0.38 + (rng() - 0.5) * 0.012, 0.242);
            }
          }
          return out;
        }
        if (hwId === 4) {
          // 4 · Turbiin-Jahuti & 4 Vaseoranži U-Soojustoru (suurendatud 1.18x, LIVE 60fps pöörlev 9-labaline valge ventilaator!)
          var hs4 = 1.18;
          for (i = 0; i < MAIN_COUNT; i++) {
            var t4 = rng();
            if (i < MAIN_COUNT * 0.44) {
              var finIdx = i % 18;
              var fy = -0.42 + (finIdx / 17.0) * 0.84;
              var side4 = (Math.floor(i / 18) % 2 === 0);
              var fx = side4 ? (-0.54 + t4 * 1.08) : (rng() > 0.5 ? -0.54 : 0.54);
              if (Math.abs(fx) < 0.36 && Math.abs(fy) < 0.36 && rng() < 0.65) fx = (fx < 0 ? -0.46 : 0.46);
              putPt(out, i, fx * hs4, fy * hs4, (rng() - 0.5) * 0.22);
            } else if (i < MAIN_COUNT * 0.78) {
              if (i % 5 === 0) {
                var ra = t4 * Math.PI * 2.0;
                var rr = (i % 10 === 0 ? 0.075 : 0.35) * hs4;
                putPt(out, i, Math.cos(ra) * rr, Math.sin(ra) * rr, 0.208);
              } else {
                var bl = i % 9;
                var rB = (0.075 + t4 * 0.27) * hs4;
                var angB = bl * (Math.PI * 2.0 / 9.0) + (rB / hs4) * 2.6 + (rng() - 0.5) * 0.11;
                putPt(out, i, Math.cos(angB) * rB, Math.sin(angB) * rB, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.93) {
              var hp = i % 4;
              var hx = (hp - 1.5) * 0.22;
              if (t4 < 0.25) {
                putPt(out, i, (t4 * 4.0 - 0.5) * 0.42 * hs4, (-0.52 + (rng() - 0.5) * 0.04) * hs4, -0.19);
              } else {
                var uHp = (t4 - 0.25) / 0.75;
                putPt(out, i, hx * (0.35 + 0.65 * Math.sin(uHp * Math.PI * 0.85)) * hs4, (-0.50 + uHp * 0.98) * hs4, -0.19);
              }
            } else {
              var l4 = i % 4;
              putPt(out, i, (l4 % 2 === 0 ? -0.48 : 0.48) * hs4, (l4 < 2 ? 0.38 : -0.38) * hs4, 0.242);
            }
          }
          return out;
        }
        if (hwId === 5) {
          // 5 · Dual-Socket Serveri Emaplaat (16× DDR5 RAM, 2× LGA CPU vasejahutiga, 4× PCIe Gen5, VRM & I/O tornid)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t5 = rng();
            if (i < MAIN_COUNT * 0.20) {
              putBoxEdge(out, i, 0.0, 0.0, -0.08, 0.76, 0.48, 0.025, i, t5);
            } else if (i < MAIN_COUNT * 0.44) {
              // 2 detailset CPU soklit + vaseoranžid ribijahutid
              var cx5 = (i % 2 === 0 ? -0.22 : 0.22);
              var fin5 = Math.floor(rng() * 9);
              putPt(out, i, cx5 - 0.13 + (fin5 / 8.0) * 0.26, 0.12 + (t5 - 0.5) * 0.24, (i % 4 < 2 ? -0.19 : 0.08));
            } else if (i < MAIN_COUNT * 0.72) {
              // 16 püstist DDR5 ECC RAM moodulit (4 panka x 4)
              var bk = i % 16;
              var rx5 = bk < 4 ? (-0.68 + bk * 0.042) : (bk < 8 ? (-0.49 + (bk - 4) * 0.042) : (bk < 12 ? (0.39 + (bk - 8) * 0.042) : (0.58 + (bk - 12) * 0.042)));
              putPt(out, i, rx5, 0.12 + (t5 - 0.5) * 0.34, -0.04 + rng() * 0.16);
            } else if (i < MAIN_COUNT * 0.91) {
              // 4 PCIe Gen5 siini + valge PCH kiibistiku radiaator
              if (i % 5 === 0) {
                var a5 = t5 * Math.PI * 2.0;
                putPt(out, i, 0.48 + Math.cos(a5) * 0.10, -0.28 + Math.sin(a5) * 0.10, 0.208);
              } else {
                var sl5 = i % 4;
                putPt(out, i, -0.56 + t5 * 0.86, -0.16 - sl5 * 0.075, 0.04);
              }
            } else {
              var l5 = i % 8;
              putPt(out, i, -0.62 + l5 * 0.17, 0.44, 0.242);
            }
          }
          return out;
        }
        if (hwId === 6) {
          // 6 · 42U Klaasuksega Serverikapp (18° paokil kumer võrkuks + ToR Switch + 4 Blade'i + 16-bay RAID + UPS + 32 LED-i)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t6 = rng();
            if (i < MAIN_COUNT * 0.28) {
              putBoxEdge(out, i, -0.04, 0.0, -0.02, 0.38, 0.58, 0.19, i, t6);
            } else if (i < MAIN_COUNT * 0.46) {
              // Paokil kumer esivõrkuks (valge helgiga esiserv)
              var uDoor = t6;
              var dx6 = -0.42 + uDoor * 0.76 * Math.cos(0.32);
              var dz6 = 0.17 + uDoor * 0.76 * Math.sin(0.32) * 0.22;
              var dy6 = (i % 2 === 0) ? ((Math.floor(rng() * 14) / 13.0 - 0.5) * 1.12) : ((rng() - 0.5) * 1.12);
              putPt(out, i, dx6, dy6, Math.min(0.225, dz6));
            } else if (i < MAIN_COUNT * 0.74) {
              var slot6 = i % 9;
              var sy6 = -0.48 + (slot6 / 8.0) * 0.96;
              putPt(out, i, -0.04 + (t6 - 0.5) * 0.68, sy6, 0.15);
            } else if (i < MAIN_COUNT * 0.88) {
              // Vaseoranž 16-bay Storage sektsioon keskel + valge UPS OLED riba all
              if (i % 3 === 0) {
                putPt(out, i, -0.28 + t6 * 0.48, -0.48 + Math.sin(t6 * 12.0) * 0.025, 0.208);
              } else {
                var col6 = i % 8;
                putPt(out, i, -0.32 + col6 * 0.08, -0.14 + (t6 - 0.5) * 0.18, -0.19);
              }
            } else {
              var lr6 = i % 10;
              putPt(out, i, 0.26 + (Math.floor(i / 10) % 2) * 0.04, -0.48 + (lr6 / 9.0) * 0.96, 0.242);
            }
          }
          return out;
        }
        if (hwId === 7) {
          // 7 · Kuumvahetatav SAN Kettakarussell (12 radiaalset NVMe blade'i ümber vaseoranži tuuma + LIVE pöörlevad valged I/O rõngad)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t7 = rng();
            if (i < MAIN_COUNT * 0.52) {
              var vane = i % 12;
              var va7 = vane * (Math.PI / 6.0);
              var vr7 = 0.22 + t7 * 0.34;
              var vy7 = (Math.floor(i / 12) % 6 / 5.0 - 0.5) * 0.38;
              putPt(out, i, Math.cos(va7) * vr7, Math.sin(va7) * vr7, vy7 * 0.45);
            } else if (i < MAIN_COUNT * 0.74) {
              // Pöörlevad valged I/O telemeetriarõngad + radiaallabad (z = 0.208 -> mode 18 spin!)
              var a7 = t7 * Math.PI * 2.0;
              var r7 = (i % 3 === 0 ? 0.20 : (i % 3 === 1 ? 0.44 : 0.58));
              var notch = (Math.sin(a7 * 8.0) > 0.2 ? 0.0 : 0.02);
              putPt(out, i, Math.cos(a7) * (r7 + notch), Math.sin(a7) * (r7 + notch), 0.208);
            } else if (i < MAIN_COUNT * 0.90) {
              // Vaseoranž PCIe tuumsilinder
              var a7c = t7 * Math.PI * 2.0;
              putPt(out, i, Math.cos(a7c) * 0.15, Math.sin(a7c) * 0.15, -0.19);
            } else {
              var lk7 = i % 12;
              var la7 = lk7 * (Math.PI / 6.0);
              putPt(out, i, Math.cos(la7) * 0.52, Math.sin(la7) * 0.52, 0.242);
            }
          }
          return out;
        }
        if (hwId === 8) {
          // 8 · BMC / iDRAC Holograafiline Südamemonitor & 1U Pizza-Box Server
          for (i = 0; i < MAIN_COUNT; i++) {
            var t8 = rng();
            if (i < MAIN_COUNT * 0.42) {
              // Alumine detailne 1U serverišassii
              putCorrugatedBox(out, i, 0.0, -0.34, 0.0, 0.74, 0.10, 0.18, i, t8);
            } else if (i < MAIN_COUNT * 0.56) {
              // Tagumised vaseoranžid PSU-d + holograafilised projektsioonikiired
              if (i % 2 === 0) putPt(out, i, (i % 4 === 0 ? -0.54 : 0.54) + (t8 - 0.5) * 0.28, -0.34, -0.19);
              else putPt(out, i, (t8 - 0.5) * 1.15 * (0.4 + 0.6 * rng()), -0.22 + t8 * 0.34, -0.14);
            } else if (i < MAIN_COUNT * 0.89) {
              // Hõljuv 3D HUD paneel + terav valge EKG/IOPS impulsslaine
              if (i % 3 === 0) {
                putBoxEdge(out, i, 0.0, 0.20, 0.12, 0.66, 0.26, 0.01, i, t8);
              } else {
                var x8 = -0.58 + t8 * 1.16;
                var spike = Math.exp(-Math.pow((t8 - 0.38) * 18.0, 2.0)) * 0.24 - Math.exp(-Math.pow((t8 - 0.43) * 24.0, 2.0)) * 0.12 + Math.exp(-Math.pow((t8 - 0.72) * 18.0, 2.0)) * 0.20;
                putPt(out, i, x8, 0.16 + spike + Math.sin(t8 * 24.0) * 0.015, 0.208);
              }
            } else {
              var l8 = i % 8;
              putPt(out, i, -0.56 + l8 * 0.16, (i % 2 === 0 ? -0.30 : 0.40), 0.242);
            }
          }
          return out;
        }
        if (hwId === 9) {
          // 9 · Enterprise GPU / Tensor Kiirendi (skulptuurne ribikorpus, 2× 11-labaga valget turbiini, vasktorud & PCIe I/O kronstein)
          for (i = 0; i < MAIN_COUNT; i++) {
            var t9 = rng();
            if (i < MAIN_COUNT * 0.34) {
              if (i % 7 === 0) {
                var fn9 = Math.floor(rng() * 26);
                putPt(out, i, -0.74 + (fn9 / 25.0) * 1.48, -0.24 + t9 * 0.48, -0.06);
              } else {
                putBoxEdge(out, i, 0.02, 0.02, 0.0, 0.74, 0.25, 0.14, i, t9);
              }
            } else if (i < MAIN_COUNT * 0.72) {
              // 2 detailset 11-labaga turbiinventilaatorit (valge z = 0.208)
              var fc9 = (i % 2 === 0 ? -0.32 : 0.36);
              if (Math.floor(i / 2) % 4 === 0) {
                var a9 = t9 * Math.PI * 2.0;
                putPt(out, i, fc9 + Math.cos(a9) * (i % 8 < 2 ? 0.055 : 0.20), 0.02 + Math.sin(a9) * (i % 8 < 2 ? 0.055 : 0.20), 0.208);
              } else {
                var b9 = Math.floor(i / 2) % 11;
                var rb9 = 0.055 + t9 * 0.145;
                var ab9 = b9 * (Math.PI * 2.0 / 11.0) + rb9 * 3.0;
                putPt(out, i, fc9 + Math.cos(ab9) * rb9, 0.02 + Math.sin(ab9) * rb9, 0.208);
              }
            } else if (i < MAIN_COUNT * 0.91) {
              // Vaseoranžid aurukambri torud + PCIe x16 klemmid + vasak I/O plaat
              if (i % 3 === 0) putPt(out, i, -0.76, -0.34 + t9 * 0.66, (rng() - 0.5) * 0.22);
              else if (i % 3 === 1) putPt(out, i, -0.46 + t9 * 0.74, -0.27, -0.19);
              else putPt(out, i, -0.66 + t9 * 1.34, 0.22 + Math.sin(t9 * Math.PI) * 0.04, -0.19);
            } else {
              var l9 = i % 8;
              putPt(out, i, 0.18 + l9 * 0.07, 0.25, 0.242);
            }
          }
          return out;
        }
        // 10 · Redundantne UPS & Toroid-Trafo Siinusgeneraator (2 akupanka + keskne 3D toroidmähis + valge 3D siinuslint)
        for (i = 0; i < MAIN_COUNT; i++) {
          var t10 = rng();
          if (i < MAIN_COUNT * 0.36) {
            var side10 = (i % 2 === 0 ? -0.58 : 0.58);
            putCorrugatedBox(out, i, side10, 0.0, 0.0, 0.18, 0.42, 0.16, Math.floor(i / 2), t10);
          } else if (i < MAIN_COUNT * 0.52) {
            // Vaseoranžid akuelemendid tornide sees
            var side10b = (i % 2 === 0 ? -0.58 : 0.58);
            var cellY = -0.32 + (Math.floor(rng() * 6) / 5.0) * 0.64;
            putPt(out, i, side10b + (t10 - 0.5) * 0.28, cellY, -0.19);
          } else if (i < MAIN_COUNT * 0.76) {
            // Keskne 3D spiraalne toroid-trafo mähis
            var uT10 = t10 * Math.PI * 2.0;
            var vT10 = uT10 * 18.0;
            var rMaj = 0.22 + Math.cos(vT10) * 0.065;
            putPt(out, i, Math.cos(uT10) * rMaj, Math.sin(uT10) * rMaj, Math.sin(vT10) * 0.065);
          } else if (i < MAIN_COUNT * 0.91) {
            // Puhas valge 3D vahelduvvoolu siinuslaine lint läbi südamiku
            var sx10 = -0.38 + t10 * 0.76;
            putPt(out, i, sx10, Math.sin(t10 * Math.PI * 4.0) * 0.16, 0.208);
          } else {
            var l10 = i % 8;
            putPt(out, i, (l10 < 4 ? -0.58 : 0.58) + ((l10 % 2) - 0.5) * 0.14, (l10 % 4 < 2 ? 0.34 : -0.34), 0.242);
          }
        }
        return out;
      }

      if (shape.indexOf("net10-") === 0) {
        var netId = parseInt(shape.slice(6), 10) || 1;
        if (netId === 1) {
          // 1 · 48-Port ToR Switch & Patch-Kaskaad (racki siinid + Patch Panel + 48 RJ45 pesaga Switch + 16 Bézier kaablit + 24 LED-i)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn1 = rng();
            if (i < MAIN_COUNT * 0.16) {
              var rl1 = (i % 2 === 0 ? -0.78 : 0.78);
              putPt(out, i, rl1 + (rng() - 0.5) * 0.04, -0.44 + tn1 * 0.88, (i % 4 < 2 ? 0.16 : -0.14));
            } else if (i < MAIN_COUNT * 0.44) {
              var uy1 = (i % 2 === 0 ? 0.22 : -0.16);
              putBoxEdge(out, i, 0.0, uy1, 0.0, 0.74, 0.11, 0.16, Math.floor(i / 2), tn1);
            } else if (i < MAIN_COUNT * 0.68) {
              // 48 individuaalset RJ45 + 4 QSFP28 porti
              var pCol = i % 16;
              var pRow = Math.floor(i / 16) % 3;
              var py1 = pRow === 0 ? 0.22 : (pRow === 1 ? -0.12 : -0.20);
              var px1 = -0.66 + pCol * 0.088;
              putPt(out, i, px1 + (rng() - 0.5) * 0.045, py1 + (rng() - 0.5) * 0.035, 0.168);
            } else if (i < MAIN_COUNT * 0.90) {
              // 16 kaarduvat 3D kaskaadkaablit (vaheldumisi valge VLAN ja vaseoranž trunk!)
              var cb1 = i % 16;
              var cx1 = -0.62 + cb1 * 0.082;
              var zCab = (cb1 % 3 === 0 ? -0.19 : 0.208);
              putPt(out, i, cx1 + Math.sin(tn1 * Math.PI) * 0.025, bez3(0.22, 0.03, -0.14, tn1), zCab);
            } else {
              var ld1 = i % 16;
              putPt(out, i, -0.66 + ld1 * 0.088, (Math.floor(i / 16) % 2 === 0 ? -0.07 : 0.28), 0.242);
            }
          }
          return out;
        }
        if (netId === 2) {
          // 2 · 802.1Q VLAN Prisma-Splitter (vasakult valge Trunk kiir -> keskne kuusnurkne L3 Switch Prisma -> 3 eraldi värvi VLAN kiirteed + lõppsõlmed)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn2 = rng();
            if (i < MAIN_COUNT * 0.34) {
              // Keskne 3D kuusnurkne Switch-Prisma
              var hIdx = i % 6;
              var a2a = hIdx * (Math.PI / 3.0), a2b = (hIdx + 1) * (Math.PI / 3.0);
              var rP = 0.26;
              if (i % 18 < 12) {
                var zP = (i % 2 === 0 ? 0.16 : -0.16);
                putPt(out, i, (Math.cos(a2a) + (Math.cos(a2b) - Math.cos(a2a)) * tn2) * rP, (Math.sin(a2a) + (Math.sin(a2b) - Math.sin(a2a)) * tn2) * rP, zP);
              } else {
                putPt(out, i, Math.cos(a2a) * rP, Math.sin(a2a) * rP, -0.16 + tn2 * 0.32);
              }
            } else if (i < MAIN_COUNT * 0.52) {
              // Vasak jäme valge 802.1Q Trunk toru (-0.84 -> -0.22)
              var ta2 = rng() * Math.PI * 2.0;
              putPt(out, i, -0.84 + tn2 * 0.62, Math.cos(ta2) * 0.045, 0.208);
            } else if (i < MAIN_COUNT * 0.88) {
              // 3 hargnevat VLAN kiirteed: Ülemine valge (VLAN 10), Keskmine teal (VLAN 66), Alumine vaseoranž (VLAN 77)
              var vl = i % 3;
              var targetY = (vl === 0 ? 0.38 : (vl === 1 ? 0.0 : -0.38));
              var zVl = (vl === 0 ? 0.208 : (vl === 1 ? 0.02 : -0.19));
              if (tn2 > 0.86) {
                var epA = rng() * Math.PI * 2.0;
                putPt(out, i, 0.74 + Math.cos(epA) * 0.075, targetY + Math.sin(epA) * 0.075, zVl);
              } else {
                var uV = tn2 / 0.86;
                putPt(out, i, 0.20 + uV * 0.48, bez3(0.0, targetY * 0.85, targetY, uV) + (rng() - 0.5) * 0.022, zVl);
              }
            } else {
              var l2 = i % 6;
              var aL2 = l2 * (Math.PI / 3.0);
              putPt(out, i, Math.cos(aL2) * 0.16, Math.sin(aL2) * 0.16, 0.242);
            }
          }
          return out;
        }
        if (netId === 3) {
          // 3 · 3-Kihiline Enterprise Campus Püramiid (2× Core silinder-ruuterit X-nooltega + 4× L3 Switchi täisvõrgus + 12× Access sõlme)
          var core3 = [[-0.22, 0.42, 0.0], [0.22, 0.42, 0.0]];
          var dist3 = [[-0.46, 0.04, 0.14], [-0.15, 0.04, -0.14], [0.15, 0.04, 0.14], [0.46, 0.04, -0.14]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn3 = rng();
            if (i < MAIN_COUNT * 0.22) {
              // 2 Cisco stiilis silindrilist Core ruuterit + valged X-nooled peal
              var cr = core3[i % 2];
              var ca3 = tn3 * Math.PI * 2.0;
              if (i % 6 < 2) putPt(out, i, cr[0] + (tn3 - 0.5) * 0.18, cr[1] + 0.055, (i % 2 === 0 ? 0.208 : 0.208));
              else putPt(out, i, cr[0] + Math.cos(ca3) * 0.13, cr[1] + (rng() - 0.5) * 0.09, Math.sin(ca3) * 0.11);
            } else if (i < MAIN_COUNT * 0.44) {
              var ds = dist3[i % 4];
              putBoxEdge(out, i, ds[0], ds[1], ds[2], 0.11, 0.05, 0.08, Math.floor(i / 4), tn3);
            } else if (i < MAIN_COUNT * 0.62) {
              var acIdx = i % 12;
              var acX = -0.72 + (acIdx / 11.0) * 1.44;
              var acZ = Math.sin(acIdx * 1.2) * 0.14;
              var pa3 = tn3 * Math.PI * 2.0;
              putPt(out, i, acX + Math.cos(pa3) * 0.042, -0.40 + Math.sin(pa3) * 0.042, acZ);
            } else if (i < MAIN_COUNT * 0.92) {
              // Redundantsed Core<->Dist (vaseoranžid) ja Dist<->Access (teal/valge) kiired
              if (i % 3 === 0) {
                var cP = core3[i % 2], dP = dist3[Math.floor(i / 2) % 4];
                putPt(out, i, cP[0] + (dP[0] - cP[0]) * tn3, cP[1] + (dP[1] - cP[1]) * tn3, -0.19);
              } else {
                var acI = i % 12;
                var dP2 = dist3[Math.floor(acI / 3)];
                var ax2 = -0.72 + (acI / 11.0) * 1.44, az2 = Math.sin(acI * 1.2) * 0.14;
                putPt(out, i, dP2[0] + (ax2 - dP2[0]) * tn3, dP2[1] + (-0.40 - dP2[1]) * tn3, dP2[2] + (az2 - dP2[2]) * tn3);
              }
            } else {
              var dL = dist3[i % 4];
              putPt(out, i, dL[0] + (rng() - 0.5) * 0.14, dL[1], 0.242);
            }
          }
          return out;
        }
        if (netId === 4) {
          // 4 · Makro RJ45 Kristallpistik & 4 Põimitud 3D Keerdpaari (Cat6A Twisted-Pair Helix)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn4 = rng();
            if (i < MAIN_COUNT * 0.34) {
              // Astmeline läbipaistev RJ45 pea vasakul
              var isNose = (i % 4 === 0);
              putBoxEdge(out, i, isNose ? -0.58 : -0.40, 0.0, 0.0, isNose ? 0.12 : 0.22, isNose ? 0.15 : 0.21, 0.16, i, tn4);
            } else if (i < MAIN_COUNT * 0.46) {
              // Elastne lukustusklamber peal + 8 kullatud/helendavat kontakti
              if (i % 2 === 0) putPt(out, i, -0.62 + tn4 * 0.46, 0.21 + tn4 * 0.15, (rng() - 0.5) * 0.10);
              else { var pin = i % 8; putPt(out, i, -0.68 + tn4 * 0.16, -0.11 + (pin / 7.0) * 0.22, 0.242); }
            } else {
              // 4 põimitud 3D topelt-heeliks keerdpaari paremal (-0.18 .. +0.82)
              var pair = i % 4;
              var strand = (Math.floor(i / 4) % 2 === 0 ? 1.0 : -1.0);
              var baseY = (pair - 1.5) * 0.135;
              var x4 = -0.18 + tn4 * 1.02;
              var twist = tn4 * Math.PI * 7.0 + pair * 1.3;
              var spreadY = baseY * (0.35 + 0.65 * tn4) + Math.sin(twist) * 0.042 * strand;
              var zPair = (pair === 0 ? 0.208 : (pair === 3 ? -0.19 : Math.cos(twist) * 0.042 * strand));
              putPt(out, i, x4, spreadY, zPair);
            }
          }
          return out;
        }
        if (netId === 5) {
          // 5 · Tulemüüri Küberkilp (3D ekstrudeeritud kuusnurkkilp + punased blokeeritud ründevood vasakul + valged lubatud LAN vood paremal)
          var nSh5 = Math.floor(MAIN_COUNT * 0.48);
          var sh5 = sampleExtruded3D(function (ctx, w, h) {
            ctx.lineWidth = 16;
            ctx.beginPath();
            ctx.moveTo(w * 0.50, h * 0.07);
            ctx.lineTo(w * 0.84, h * 0.22);
            ctx.lineTo(w * 0.78, h * 0.64);
            ctx.lineTo(w * 0.50, h * 0.93);
            ctx.lineTo(w * 0.22, h * 0.64);
            ctx.lineTo(w * 0.16, h * 0.22);
            ctx.closePath();
            ctx.stroke();
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(w * 0.50, h * 0.18);
            ctx.lineTo(w * 0.72, h * 0.29);
            ctx.lineTo(w * 0.68, h * 0.59);
            ctx.lineTo(w * 0.50, h * 0.80);
            ctx.lineTo(w * 0.32, h * 0.59);
            ctx.lineTo(w * 0.28, h * 0.29);
            ctx.closePath();
            ctx.stroke();
            ctx.moveTo(w * 0.50, h * 0.18); ctx.lineTo(w * 0.50, h * 0.80); ctx.stroke();
            ctx.moveTo(w * 0.28, h * 0.44); ctx.lineTo(w * 0.72, h * 0.44); ctx.stroke();
          }, nSh5, 0.44, 0.58, 0.14, 360, 420, 0.0, 0.72);
          for (i = 0; i < nSh5; i++) putPt(out, i, sh5[i * 3], sh5[i * 3 + 1], sh5[i * 3 + 2]);
          for (i = nSh5; i < MAIN_COUNT; i++) {
            var tn5 = rng();
            var lane = i % 7;
            if (lane < 3) {
              // 3 punast/oranži ründevoogu vasakult, mis põrkavad kilbilt tagasi! (z = -0.25 -> punane!)
              var ly5 = (lane - 1) * 0.24;
              if (tn5 < 0.72) {
                putPt(out, i, -0.86 + (tn5 / 0.72) * 0.62, ly5 + Math.sin(tn5 * 14.0) * 0.025, -0.25);
              } else {
                var sp = (tn5 - 0.72) / 0.28;
                var defAng = (lane === 0 ? 0.9 : (lane === 2 ? -0.9 : (i % 2 === 0 ? 1.1 : -1.1)));
                putPt(out, i, -0.24 - sp * 0.26, ly5 + Math.sin(defAng) * sp * 0.32, -0.25);
              }
            } else {
              // 4 puhast autoriseeritud voogu läbi tulemüüri paremale (valge & teal!)
              var okL = lane - 3;
              var oy5 = (okL - 1.5) * 0.16;
              putPt(out, i, -0.84 + tn5 * 1.68, oy5, tn5 > 0.5 ? 0.208 : 0.02);
            }
          }
          return out;
        }
        if (netId === 6) {
          // 6 · WireGuard / IPSec Kübertunnel (LIVE vastassuunas pöörlevad šifrirõngad + keskne kapseldatud laservoog)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn6 = rng();
            if (i < MAIN_COUNT * 0.32) {
              // Keskne kapseldatud andmelaser (r < 0.58)
              var a6c = rng() * Math.PI * 2.0;
              var x6c = (tn6 - 0.5) * 1.04;
              putPt(out, i, x6c, Math.cos(a6c) * 0.045, Math.sin(a6c) * 0.045);
            } else {
              // Välimised pöörlevad kuusnurksed/ümarad krüptorõngad (length >= 0.60 -> mode 20.0 live orbit!)
              var ring6 = i % 6;
              var rad6 = 0.62 + (ring6 % 2) * 0.16;
              var zRing = -0.38 + (ring6 / 5.0) * 0.76;
              var a6 = tn6 * Math.PI * 2.0;
              var hexR = rad6 * (0.92 + 0.08 * Math.cos(a6 * 6.0));
              putPt(out, i, Math.cos(a6) * hexR * 0.85, Math.sin(a6) * hexR * 0.68, zRing);
            }
          }
          return out;
        }
        if (netId === 7) {
          // 7 · Geodeetiline Küber-Gloobus + 12 PoP Linnamajakat + LIVE Sõltumatud Orbiidikaared (mode 20.0)
          var phiG = (1 + Math.sqrt(5)) / 2;
          var ivG = [[-1,phiG,0],[1,phiG,0],[-1,-phiG,0],[1,-phiG,0],[0,-1,phiG],[0,1,phiG],[0,-1,-phiG],[0,1,-phiG],[phiG,0,-1],[phiG,0,1],[-phiG,0,-1],[-phiG,0,1]];
          var ieG = [[0,1],[0,5],[0,7],[0,10],[0,11],[1,5],[1,7],[1,8],[1,9],[2,3],[2,4],[2,6],[2,10],[2,11],[3,4],[3,6],[3,8],[3,9],[4,5],[4,9],[4,11],[5,9],[5,11],[6,7],[6,8],[6,10],[7,8],[7,10],[8,9],[10,11]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn7 = rng();
            if (i < MAIN_COUNT * 0.48) {
              // Sfäärile projitseeritud geodeetilised kolmnurk-kaared (r = 0.46 < 0.58)
              var eg = ieG[i % ieG.length];
              var va7 = ivG[eg[0]], vb7 = ivG[eg[1]];
              var vx = va7[0] + (vb7[0] - va7[0]) * tn7;
              var vy = va7[1] + (vb7[1] - va7[1]) * tn7;
              var vz = va7[2] + (vb7[2] - va7[2]) * tn7;
              var vl7 = Math.hypot(vx, vy, vz) || 1;
              putPt(out, i, (vx / vl7) * 0.46, (vy / vl7) * 0.46, (vz / vl7) * 0.46);
            } else if (i < MAIN_COUNT * 0.60) {
              // 12 PoP sõlme majakat tippudel
              var hub = ivG[i % 12];
              var hl = Math.hypot(hub[0], hub[1], hub[2]) || 1;
              putPt(out, i, (hub[0] / hl) * 0.48 + (rng() - 0.5) * 0.025, (hub[1] / hl) * 0.48 + (rng() - 0.5) * 0.025, (hub[2] / hl) * 0.48 + (rng() - 0.5) * 0.025);
            } else {
              // 2 ülipeenet iseseisvalt tiirlevat satelliit-magistraalhalot (r = 0.70 ja 0.84 >= 0.58)
              var orb = i % 2;
              var a7o = tn7 * Math.PI * 2.0;
              var r7o = (orb === 0 ? 0.69 : 0.83);
              var tl7 = (orb === 0 ? 0.58 : -0.62);
              putPt(out, i, Math.cos(a7o) * r7o, Math.sin(a7o) * r7o * Math.cos(tl7), Math.sin(a7o) * r7o * Math.sin(tl7));
            }
          }
          return out;
        }
        if (netId === 8) {
          // 8 · SFP+ Optiline Transiiver & 8 Helendavat Valguskiu Juga
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn8 = rng();
            if (i < MAIN_COUNT * 0.34) {
              // Detailne SFP+ metallmoodul + lukustussang vasakul
              putCorrugatedBox(out, i, -0.52, 0.0, 0.0, 0.28, 0.12, 0.13, i, tn8);
            } else if (i < MAIN_COUNT * 0.44) {
              // Duplex LC optilised pordid
              var lcY = (i % 2 === 0 ? 0.048 : -0.048);
              var la8 = tn8 * Math.PI * 2.0;
              putPt(out, i, -0.22 + (rng() - 0.5) * 0.04, lcY + Math.cos(la8) * 0.032, Math.sin(la8) * 0.032);
            } else if (i < MAIN_COUNT * 0.94) {
              // 8 sujuvat 3D Bézier fiiberkiudu (valge laserituum + teal & vaseoranž kest)
              var fb = i % 8;
              var startY = (fb % 2 === 0 ? 0.048 : -0.048);
              var endY = -0.44 + (fb / 7.0) * 0.88;
              var endZ = Math.sin(fb * 1.1) * 0.14;
              var zFb = (fb % 3 === 0 ? 0.208 : (fb % 3 === 1 ? -0.19 : endZ * tn8));
              putPt(out, i, bez3(-0.20, 0.22, 0.84, tn8), bez3(startY, startY * 1.4, endY, tn8), zFb);
            } else {
              putPt(out, i, -0.26, (i % 2 === 0 ? 0.09 : -0.09), 0.242);
            }
          }
          return out;
        }
        if (netId === 9) {
          // 9 · Enterprise Wi-Fi 7 MIMO Access Point + LIVE Pöörlevad RF Leviala Kuplid (mode 20.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var tn9 = rng();
            var a9n = tn9 * Math.PI * 2.0;
            if (i < MAIN_COUNT * 0.44) {
              // Skulptuurne ümar lae/laua AP taldrik keskel (r <= 0.44 < 0.58)
              var r9 = (i % 4 === 0 ? 0.14 : (i % 4 === 1 ? 0.42 : Math.sqrt(rng()) * 0.42));
              var dishY = -0.26 + Math.cos((r9 / 0.42) * Math.PI * 0.5) * 0.08;
              putPt(out, i, Math.cos(a9n) * r9, dishY, Math.sin(a9n) * r9);
            } else {
              // 3 kontsentrilist 3D kuplikujulist RF signaalilainet (length >= 0.62 -> mode 20.0 live valge liikumine!)
              var sh9 = i % 3;
              var rad9 = 0.62 + sh9 * 0.13;
              var el9 = (0.12 + rng() * 0.72) * Math.PI * 0.5;
              putPt(out, i, Math.cos(a9n) * Math.cos(el9) * rad9, -0.18 + Math.sin(el9) * rad9 * 0.82, Math.sin(a9n) * Math.cos(el9) * rad9);
            }
          }
          return out;
        }
        // 10 · Täiustatud ISP Telekomi Keskjaama 42U Räkk (7 seadet, port-detailid, külgmised kaablikanalid + 42 vilkuvat LED-i)
        var ispYs = [-0.45, -0.30, -0.15, 0.0, 0.15, 0.30, 0.45];
        for (i = 0; i < MAIN_COUNT; i++) {
          var tn10 = rng();
          if (i < MAIN_COUNT * 0.24) {
            // Väline 42U raam + põhja- ja ülaäärik
            if (i % 10 === 0) {
              putPt(out, i, (rng() - 0.5) * 1.12, (i % 20 < 10 ? 0.58 : -0.58), (rng() > 0.5 ? 0.165 : -0.165));
            } else {
              putBoxEdge(out, i, 0.0, 0.0, 0.0, 0.38, 0.58, 0.165, i, tn10);
            }
          } else if (i < MAIN_COUNT * 0.54) {
            // 7 selgelt defineeritud võrguseadet (Core Router, ODF, 3x Switch, Firewall, PDU)
            var eq = i % 7;
            var ey10 = ispYs[eq];
            if (Math.floor(i / 7) % 4 === 0) {
              // Portide rida esipaneelil
              var p10 = Math.floor(rng() * 12);
              putPt(out, i, -0.28 + (p10 / 11.0) * 0.56, ey10 + (rng() - 0.5) * 0.025, 0.168);
            } else {
              putBoxEdge(out, i, 0.0, ey10, 0.015, 0.33, 0.048, 0.145, Math.floor(i / 7), tn10);
            }
          } else if (i < MAIN_COUNT * 0.85) {
            // Vasak & parem struktureeritud kaablikanal + kaarduvad patch-juhtmed seadmetest kanalisse (valge & vaseoranž)
            var side10n = (i % 2 === 0 ? -1 : 1);
            if (Math.floor(i / 2) % 3 === 0) {
              var eqY = ispYs[Math.floor(rng() * 7)];
              var zC10 = (i % 4 === 0 ? -0.19 : 0.208);
              putPt(out, i, side10n * (0.31 + tn10 * 0.21), eqY + Math.sin(tn10 * Math.PI) * 0.022, zC10);
            } else {
              var trkX = side10n * (0.52 + (Math.floor(i / 4) % 2 - 0.5) * 0.035);
              putPt(out, i, trkX, -0.56 + tn10 * 1.12, (Math.floor(i / 4) % 3 === 0 ? 0.208 : -0.19));
            }
          } else {
            // 42 vilkuvat punast & rohelist staatuse LED-i kõigil 7 seadmel
            var lr10 = i % 7;
            var lc10 = Math.floor(i / 7) % 6;
            putPt(out, i, -0.25 + lc10 * 0.10 + (rng() - 0.5) * 0.010, ispYs[lr10] + 0.022 + (rng() - 0.5) * 0.008, 0.242);
          }
        }
        return out;
      }

      if (shape.indexOf("dw10-") === 0) {
        var dwId = parseInt(shape.slice(5), 10) || 1;
        if (dwId === 1) {
          // 1 · Selge & Sõbralik 3D Docker Vaal (tugevdatud vaalakontuur + 6 ühtlast sama värvi konteinerit + madalamal asuv rahulik valge laine)
          var nWhale = Math.floor(MAIN_COUNT * 0.56);
          var nConts = Math.floor(MAIN_COUNT * 0.84);
          var wh = sampleExtruded3D(function (ctx, w, h) {
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            ctx.moveTo(w * 0.11, h * 0.50);
            ctx.quadraticCurveTo(w * 0.10, h * 0.82, w * 0.45, h * 0.84);
            ctx.quadraticCurveTo(w * 0.74, h * 0.84, w * 0.84, h * 0.52);
            ctx.quadraticCurveTo(w * 0.92, h * 0.34, w * 0.97, h * 0.21);
            ctx.quadraticCurveTo(w * 0.87, h * 0.23, w * 0.83, h * 0.35);
            ctx.quadraticCurveTo(w * 0.78, h * 0.21, w * 0.70, h * 0.24);
            ctx.quadraticCurveTo(w * 0.74, h * 0.37, w * 0.73, h * 0.50);
            ctx.closePath();
            ctx.fill();
            ctx.globalCompositeOperation = "destination-out";
            ctx.beginPath(); ctx.arc(w * 0.25, h * 0.64, 13, 0, Math.PI * 2); ctx.fill();
            ctx.globalCompositeOperation = "source-over";
          }, nWhale, 0.88, 0.68, 0.16, 440, 340, 0.04, 0.78);
          for (i = 0; i < nWhale; i++) {
            putPt(out, i, wh[i * 3], Math.max(-0.32, wh[i * 3 + 1]), wh[i * 3 + 2] * 0.62);
          }
          // 6 klassikalist Dockeri konteinerit (3 all + 2 keskel + 1 tipus), KÕIK ühtlast sama põhivärvi (z hoitud -0.08..+0.08 vahemikus!)
          var cPos1 = [
            [-0.37, 0.14], [-0.16, 0.14], [0.05, 0.14],
            [-0.265, 0.285], [-0.055, 0.285],
            [-0.16, 0.43]
          ];
          for (i = nWhale; i < nConts; i++) {
            var ci1 = i % 6;
            var cp1 = cPos1[ci1];
            putCorrugatedBox(out, i, cp1[0], cp1[1], 0.0, 0.092, 0.064, 0.075, Math.floor(i / 6), rng());
          }
          for (i = nConts; i < MAIN_COUNT; i++) {
            // Madalamale toodud puhas valge rahulik lainepind (y = -0.49 < -0.40)
            var wxW = (rng() - 0.5) * 1.66;
            var wzW = (rng() - 0.5) * 0.44;
            putPt(out, i, wxW, -0.49 + Math.sin(wxW * 4.5) * 0.015 + (rng() - 0.5) * 0.010, wzW);
          }
          return out;
        }
        if (dwId === 2) {
          // 2 · Sadamakraana & Konteinerite Orkestreerimine (3D sõrestikkraana langetamas helendavat valget konteinerit 3x2 virnale)
          var stack2 = [[-0.42, -0.20], [-0.10, -0.20], [0.22, -0.20], [-0.42, -0.02], [0.22, -0.02]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var td2 = rng();
            if (i < MAIN_COUNT * 0.34) {
              // Kraana tugisambad + ülemine konsoolpoom
              if (i % 3 === 0) putBoxEdge(out, i, 0.62, 0.06, 0.0, 0.09, 0.48, 0.12, i, td2);
              else putBoxEdge(out, i, 0.04, 0.46, 0.0, 0.68, 0.055, 0.09, i, td2);
            } else if (i < MAIN_COUNT * 0.50) {
              // Tõstetrossid + langetatav helendav valge peakonteiner keskel
              if (i % 4 === 0) putPt(out, i, -0.10 + (i % 8 === 0 ? -0.10 : 0.10), 0.24 + td2 * 0.20, 0.208);
              else putCorrugatedBox(out, i, -0.10, 0.16, 0.0, 0.14, 0.08, 0.10, i, td2, 0.208);
            } else {
              var stIdx = i % 5;
              var sp2d = stack2[stIdx];
              var zSt = (stIdx === 1 ? -0.19 : (stIdx === 4 ? 0.175 : undefined));
              putCorrugatedBox(out, i, sp2d[0], sp2d[1], 0.0, 0.14, 0.08, 0.12, Math.floor(i / 5), td2, zSt);
            }
          }
          return out;
        }
        if (dwId === 3) {
          // 3 · GLSL Trefoil Torus-Sõlm + LIVE Vastassuunas Pöörlev Valge Kristalltuum (mode 22.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var td3 = rng();
            if (i < MAIN_COUNT * 0.22) {
              // Sisemine valge pöörlev kristalltuum (length < 0.31)
              var octV = [[0,0.24,0],[0,-0.24,0],[0.24,0,0],[-0.24,0,0],[0,0,0.24],[0,0,-0.24]];
              var octE = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
              var oe = octE[i % 12];
              putPt(out, i, octV[oe[0]][0] + (octV[oe[1]][0] - octV[oe[0]][0]) * td3, octV[oe[0]][1] + (octV[oe[1]][1] - octV[oe[0]][1]) * td3, octV[oe[0]][2] + (octV[oe[1]][2] - octV[oe[0]][2]) * td3);
            } else {
              // Kõrge tihedusega spiraalsete pikisuunaliste ribidega (2,3) Torus-Knot (length >= 0.34)
              var u3k = td3 * Math.PI * 2.0;
              var ribA = ((i % 8) / 8.0) * Math.PI * 2.0 + u3k * 6.0;
              var r3k = 0.44 + 0.16 * Math.cos(3.0 * u3k);
              var cx3 = r3k * Math.cos(2.0 * u3k);
              var cy3 = r3k * Math.sin(2.0 * u3k);
              var cz3 = 0.22 * Math.sin(3.0 * u3k);
              var tube = 0.075;
              putPt(out, i, cx3 + Math.cos(ribA) * tube * Math.cos(2.0 * u3k), cy3 + Math.cos(ribA) * tube * Math.sin(2.0 * u3k), cz3 + Math.sin(ribA) * tube);
            }
          }
          return out;
        }
        if (dwId === 4) {
          // 4 · Holograafiline Brauseri Lava (angro-raja.me sidebar + foorituled + ekraanist välja purskav 3D kristallspiraal!)
          for (i = 0; i < MAIN_COUNT; i++) {
            var td4 = rng();
            if (i < MAIN_COUNT * 0.34) {
              putBoxEdge(out, i, 0.0, 0.02, -0.12, 0.78, 0.48, 0.02, i, td4);
            } else if (i < MAIN_COUNT * 0.48) {
              // Ülemine URL-riba + vasak sidebar + 3 värvilist foorinuppu!
              if (i % 4 === 0) {
                var dotIdx = i % 3;
                var dotZ = (dotIdx === 0 ? 0.242 : (dotIdx === 1 ? -0.19 : -0.25));
                putPt(out, i, -0.68 + dotIdx * 0.06 + (rng() - 0.5) * 0.018, 0.42 + (rng() - 0.5) * 0.018, dotZ);
              } else if (i % 2 === 0) {
                putPt(out, i, -0.78 + td4 * 1.56, 0.35, -0.11);
              } else {
                var sbRow = Math.floor(rng() * 6);
                putPt(out, i, -0.68 + td4 * 0.18, 0.22 - sbRow * 0.09, -0.11);
              }
            } else {
              // Ekraanist ettepoole (z -> +0.22) välja purskav valge 3D WebGL topeltspiraal & kristall!
              if (i % 3 === 0) {
                var spT = td4;
                var spA = spT * Math.PI * 6.0 + (i % 2) * Math.PI;
                var spR = 0.08 + spT * 0.26;
                putPt(out, i, 0.08 + Math.cos(spA) * spR, -0.02 + Math.sin(spA) * spR, -0.08 + spT * 0.30);
              } else {
                var crV = [[0.08,0.28,0.21],[0.08,-0.32,0.21],[0.36,-0.02,0.21],[-0.20,-0.02,0.21],[0.08,-0.02,0.23],[0.08,-0.02,-0.02]];
                var crE = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
                var ce = crE[i % 12];
                putPt(out, i, crV[ce[0]][0] + (crV[ce[1]][0] - crV[ce[0]][0]) * td4, crV[ce[0]][1] + (crV[ce[1]][1] - crV[ce[0]][1]) * td4, 0.21);
              }
            }
          }
          return out;
        }
        if (dwId === 5) {
          // 5 · Güroskoopiline 4-Rõngaline Astrolaab + LIVE Pöörlev Valge Teemanttuum (mode 22.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var td5 = rng();
            if (i < MAIN_COUNT * 0.24) {
              // Sisemine valge pöörlev teemanttuum (length < 0.31)
              var dmV = [[0,0.25,0],[0,-0.25,0],[0.20,0,0],[-0.20,0,0],[0,0,0.20],[0,0,-0.20]];
              var dmE = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
              var de = dmE[i % 12];
              putPt(out, i, dmV[de[0]][0] + (dmV[de[1]][0] - dmV[de[0]][0]) * td5, dmV[de[0]][1] + (dmV[de[1]][1] - dmV[de[0]][1]) * td5, dmV[de[0]][2] + (dmV[de[1]][2] - dmV[de[0]][2]) * td5);
            } else {
              // 4 kalibreeritud kraadimärgistusega astrolaabirõngast eri telgedel
              var rg = i % 4;
              var rad5 = 0.40 + rg * 0.10;
              var a5g = td5 * Math.PI * 2.0;
              var tick = (i % 12 === 0 ? (rng() - 0.5) * 0.045 : 0.0);
              var rT = rad5 + tick;
              var tx = Math.cos(a5g) * rT, ty = Math.sin(a5g) * rT, tz = (rng() - 0.5) * 0.025;
              var tlX = [0.2, 0.95, -0.85, 1.52][rg];
              var tlZ = [0.0, 0.45, -0.50, 0.35][rg];
              var y1 = ty * Math.cos(tlX) - tz * Math.sin(tlX), z1 = ty * Math.sin(tlX) + tz * Math.cos(tlX);
              var x2 = tx * Math.cos(tlZ) - y1 * Math.sin(tlZ), y2 = tx * Math.sin(tlZ) + y1 * Math.cos(tlZ);
              putPt(out, i, x2, y2, z1);
            }
          }
          return out;
        }
        if (dwId === 6) {
          // 6 · Plahvatusvaates Docker Compose Mikroteenuste Klaster (7 gofreeritud konteinerit + ühendustorud)
          var nodes6 = [
            [0.0, 0.04, 0.208],
            [-0.52, 0.30, 0.0], [0.52, 0.30, -0.19],
            [-0.56, -0.24, -0.19], [0.56, -0.24, 0.0],
            [0.0, 0.42, 0.175], [0.0, -0.36, 0.175]
          ];
          for (i = 0; i < MAIN_COUNT; i++) {
            var td6 = rng();
            if (i < MAIN_COUNT * 0.74) {
              var nIdx = i % 7;
              var nd6 = nodes6[nIdx];
              var sc6 = (nIdx === 0 ? 1.25 : 0.92);
              putCorrugatedBox(out, i, nd6[0], nd6[1], 0.0, 0.15 * sc6, 0.085 * sc6, 0.10 * sc6, Math.floor(i / 7), td6, nd6[2] !== 0.0 ? nd6[2] : undefined);
            } else {
              var lk6 = (i % 6) + 1;
              var tg6 = nodes6[lk6];
              putPt(out, i, tg6[0] * td6, 0.04 + (tg6[1] - 0.04) * td6, 0.208);
            }
          }
          return out;
        }
        if (dwId === 7) {
          // 7 · Parametriline GLSL Helikoid-Lint & LIVE Pöörlev Fibonacci Tuum (mode 22.0)
          for (i = 0; i < MAIN_COUNT; i++) {
            var td7 = rng();
            if (i < MAIN_COUNT * 0.24) {
              var ga7 = i * 2.3999632;
              var fy7 = 1.0 - (i / (MAIN_COUNT * 0.24)) * 2.0;
              var fr7 = Math.sqrt(Math.max(0, 1.0 - fy7 * fy7));
              putPt(out, i, Math.cos(ga7) * fr7 * 0.23, fy7 * 0.23, Math.sin(ga7) * fr7 * 0.23);
            } else {
              // Topelt-keerdus Enneper/Helikoid skulptuuripind (length >= 0.34)
              var u7 = td7 * Math.PI * 4.0;
              var v7 = 0.35 + ((i % 16) / 15.0) * 0.36;
              putPt(out, i, Math.cos(u7) * v7, (td7 - 0.5) * 0.96 + Math.sin(u7 * 2.0) * 0.06, Math.sin(u7) * v7);
            }
          }
          return out;
        }
        if (dwId === 8) {
          // 8 · 3D Konteinerlaev LIVE Lainetaval Ookeanil (kaarduv vöör, kaptenisild radariga & 9 värvilist konteinerit)
          for (i = 0; i < MAIN_COUNT; i++) {
            var td8 = rng();
            if (i < MAIN_COUNT * 0.32) {
              // Skulptuurne V-profiiliga laevakere (-0.82 .. +0.76, y >= -0.28)
              var sx8 = -0.82 + td8 * 1.58;
              var beam = (td8 < 0.72) ? 0.22 : (0.22 * (1.0 - Math.pow((td8 - 0.72) / 0.28, 1.5)));
              var deckY = -0.10 + (td8 > 0.70 ? (td8 - 0.70) * 0.22 : 0.0);
              var keelY = -0.27 + (td8 > 0.78 ? (td8 - 0.78) * 0.35 : 0.0);
              var hSide = (i % 2 === 0 ? 1 : -1);
              var hLvl = (Math.floor(i / 2) % 4) / 3.0;
              putPt(out, i, sx8, keelY + hLvl * (deckY - keelY), hSide * beam * (0.45 + 0.55 * hLvl));
            } else if (i < MAIN_COUNT * 0.72) {
              // 9 mitmevärvilist gofreeritud konteinerit tekil
              var c8 = i % 9;
              var col8 = c8 % 3, row8 = Math.floor(c8 / 3);
              var cx8 = -0.28 + col8 * 0.27;
              var cy8 = -0.02 + row8 * 0.13;
              var zC8 = (c8 === 4 ? 0.208 : (c8 === 1 || c8 === 7 ? -0.19 : (c8 === 8 ? 0.175 : undefined)));
              putCorrugatedBox(out, i, cx8, cy8, 0.0, 0.12, 0.058, 0.15, Math.floor(i / 9), td8, zC8);
            } else if (i < MAIN_COUNT * 0.84) {
              // Ahtri kaptenisild + valge radarimast
              if (i % 5 === 0) putPt(out, i, -0.62 + (rng() - 0.5) * 0.08, 0.26 + td8 * 0.16, 0.208);
              else putBoxEdge(out, i, -0.62, 0.08, 0.0, 0.12, 0.18, 0.16, i, td8);
            } else {
              // Reaalajas lainetav ookean laeva all (y < -0.30 -> mode 21.0 lained!)
              putPt(out, i, (rng() - 0.5) * 1.80, -0.38 + (rng() - 0.5) * 0.02, (rng() - 0.5) * 0.78);
            }
          }
          return out;
        }
        if (dwId === 9) {
          // 9 · 4D Arhitektuurne Tesseract-Võre + LIVE Pöörlev Valge Tuum (mode 22.0)
          var tv = [];
          for (var tx9 = -1; tx9 <= 1; tx9 += 2)
            for (var ty9 = -1; ty9 <= 1; ty9 += 2)
              for (var tz9 = -1; tz9 <= 1; tz9 += 2) tv.push([tx9, ty9, tz9]);
          var te = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
          for (i = 0; i < MAIN_COUNT; i++) {
            var td9 = rng();
            if (i < MAIN_COUNT * 0.24) {
              // Pöörlev valge sisemine kuup-okta tuum (length < 0.31)
              var ie9 = te[i % 12];
              var a9t = tv[ie9[0]], b9t = tv[ie9[1]];
              putPt(out, i, (a9t[0] + (b9t[0] - a9t[0]) * td9) * 0.15, (a9t[1] + (b9t[1] - a9t[1]) * td9) * 0.15, (a9t[2] + (b9t[2] - a9t[2]) * td9) * 0.15);
            } else if (i < MAIN_COUNT * 0.80) {
              // 2 välimist astmelist raami (0.36 ja 0.56)
              var sc9 = (i % 2 === 0 ? 0.56 : 0.36);
              var oe9 = te[Math.floor(i / 2) % 12];
              var oa = tv[oe9[0]], ob = tv[oe9[1]];
              putPt(out, i, (oa[0] + (ob[0] - oa[0]) * td9) * sc9, (oa[1] + (ob[1] - oa[1]) * td9) * sc9, (oa[2] + (ob[2] - oa[2]) * td9) * sc9);
            } else {
              // 8 diagonaalset 4D projektsioonitala (0.36 -> 0.56)
              var cn = tv[i % 8];
              var r9p = 0.36 + td9 * 0.20;
              putPt(out, i, cn[0] * r9p, cn[1] * r9p, cn[2] * r9p);
            }
          }
          return out;
        }
        // 10 · 3D Optiline WebGL Prisma & 5-Värviline Valgusspektri Murdumine (Pink Floyd / Raytracing!)
        var pVerts = [[0.0, 0.46], [-0.42, -0.34], [0.42, -0.34]];
        for (i = 0; i < MAIN_COUNT; i++) {
          var td10 = rng();
          if (i < MAIN_COUNT * 0.42) {
            // Terav 3D kolmnurkne klaasprisma keskel
            var pe10 = i % 9;
            if (pe10 < 6) {
              var pvA = pVerts[pe10 % 3], pvB = pVerts[(pe10 + 1) % 3];
              var pz10 = (pe10 < 3 ? 0.14 : -0.14);
              putPt(out, i, pvA[0] + (pvB[0] - pvA[0]) * td10, pvA[1] + (pvB[1] - pvA[1]) * td10, pz10);
            } else {
              var pvC = pVerts[pe10 - 6];
              putPt(out, i, pvC[0], pvC[1], -0.14 + td10 * 0.28);
            }
          } else if (i < MAIN_COUNT * 0.60) {
            // Vasakult sisenev kontsentreeritud puhas valge valguskiir (-0.92 -> -0.18) + dispersioon prisma sees
            if (i % 3 === 0) {
              putPt(out, i, -0.18 + td10 * 0.38, 0.04 + (rng() - 0.5) * (0.02 + td10 * 0.14), 0.208);
            } else {
              putPt(out, i, -0.92 + td10 * 0.74, -0.12 + td10 * 0.16 + (rng() - 0.5) * 0.018, 0.208);
            }
          } else {
            // Paremale lehvikuna murduvad 5 eri värvi 3D spektrikiirt! (Punane, Oranž, Laimiroheline, Smaragd, Tsüaan-Valge)
            var ray = i % 5;
            var rayAngles = [0.34, 0.16, -0.02, -0.20, -0.38];
            var rayZs = [0.242, -0.19, 0.175, -0.25, 0.208];
            var rAng = rayAngles[ray];
            putPt(out, i, 0.20 + td10 * 0.74, 0.08 - ray * 0.03 + Math.sin(rAng) * td10 * 0.68 + (rng() - 0.5) * 0.018, rayZs[ray]);
          }
        }
        return out;
      }

      if (shape === "webgl-prism") {
        // Isiklik projekt 01: 3D topelt-oktaeeder kristallvõre + sisemine tuum + orbiit (kompaktne split-raami keskel)
        var vertsP = [[0,0.78,0],[0,-0.78,0],[0.78,0,0],[-0.78,0,0],[0,0,0.78],[0,0,-0.78]];
        var edgesP = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
        var nEdgesP = Math.floor(PARTICLE_COUNT * 0.62);
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < nEdgesP) {
            var ep = edgesP[i % edgesP.length];
            var layerScale = (i % 2 === 0) ? 1.0 : 0.56;
            var tp = rng();
            var va = vertsP[ep[0]], vb = vertsP[ep[1]];
            out[i * 3] = (va[0] + (vb[0] - va[0]) * tp) * layerScale + (rng() - 0.5) * 0.02;
            out[i * 3 + 1] = (va[1] + (vb[1] - va[1]) * tp) * layerScale + (rng() - 0.5) * 0.02;
            out[i * 3 + 2] = (va[2] + (vb[2] - va[2]) * tp) * layerScale + (rng() - 0.5) * 0.02;
          } else {
            ang = ((i - nEdgesP) / Math.max(1, PARTICLE_COUNT - nEdgesP)) * Math.PI * 2.0 * 2.0;
            var pr = 0.98 + (rng() - 0.5) * 0.05;
            out[i * 3] = Math.cos(ang) * pr;
            out[i * 3 + 1] = Math.sin(ang * 2.0) * 0.19;
            out[i * 3 + 2] = Math.sin(ang) * pr;
          }
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "homelab-stack") {
        // Kuidas ma õpin ja töötan?: puhtad, väiksemad tõusvad riisttahukad (ilma alumise bleedita) + kõrgem noolekaar
        var nSteps = Math.floor(MAIN_COUNT * 0.72);
        var nCurve = Math.floor(MAIN_COUNT * 0.92);
        var sG = 0.90;
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nSteps) {
            var stepIdx = i % 5;
            var stepX = (-0.80 + stepIdx * 0.40) * sG;
            var stepTop = (-0.42 + stepIdx * 0.20) * sG;
            var stepBot = -0.56 * sG;
            var stepH = stepTop - stepBot;
            var hw = 0.125 * sG;
            var hd = 0.10 * sG;
            var tE = rng();
            var rPick = rng();
            var horizWeight = 8.0 * (hw * 2.0);
            var vertWeight = 4.0 * stepH * 2.35;
            if (rPick < vertWeight / (vertWeight + horizWeight)) {
              var vIdx = Math.floor(rng() * 4);
              var vx = (vIdx % 2 === 0 ? -hw : hw);
              var vz = (vIdx < 2 ? hd : -hd);
              out[i * 3] = stepX + vx;
              out[i * 3 + 1] = stepBot + tE * stepH;
              out[i * 3 + 2] = vz;
            } else {
              var hIdx = Math.floor(rng() * 8);
              var hy = (hIdx < 4 ? stepTop : stepBot);
              var eSub = hIdx % 4;
              if (eSub === 0) { out[i * 3] = stepX - hw + tE * hw * 2.0; out[i * 3 + 1] = hy; out[i * 3 + 2] = hd; }
              else if (eSub === 1) { out[i * 3] = stepX - hw + tE * hw * 2.0; out[i * 3 + 1] = hy; out[i * 3 + 2] = -hd; }
              else if (eSub === 2) { out[i * 3] = stepX - hw; out[i * 3 + 1] = hy; out[i * 3 + 2] = -hd + tE * hd * 2.0; }
              else { out[i * 3] = stepX + hw; out[i * 3 + 1] = hy; out[i * 3 + 2] = -hd + tE * hd * 2.0; }
            }
            out[i * 3] += (rng() - 0.5) * 0.004;
            out[i * 3 + 1] += (rng() - 0.5) * 0.004;
            out[i * 3 + 2] += (rng() - 0.5) * 0.004;
          } else if (i < nCurve) {
            var uG = (i - nSteps) / Math.max(1, nCurve - nSteps);
            out[i * 3] = (-0.94 + uG * 1.94) * sG;
            out[i * 3 + 1] = (-0.24 + Math.pow(uG, 1.32) * 1.08) * sG;
            out[i * 3 + 2] = (0.14 + Math.sin(uG * Math.PI) * 0.08) * sG;
          } else {
            var wSide = (i % 2 === 0) ? 0.0 : 1.0;
            var tA = rng();
            var tipX = 1.00 * sG, tipY = 0.84 * sG;
            if (wSide === 0.0) { out[i * 3] = tipX - tA * 0.22 * sG; out[i * 3 + 1] = tipY - tA * 0.04 * sG; }
            else { out[i * 3] = tipX - tA * 0.05 * sG; out[i * 3 + 1] = tipY - tA * 0.22 * sG; }
            out[i * 3 + 2] = 0.14 * sG;
          }
        }
        return out;
      }

      if (shape === "homelab-core") {
        // Kodulabor & lokaalne AI-platvorm: otsevaates CPU/AI kiibistik ERINEVATE viigupikkustega + eelmine sujuv valge pulse-efekt üle kiibi
        var nFrame = Math.floor(MAIN_COUNT * 0.34);
        var nInner = Math.floor(MAIN_COUNT * 0.58);
        var pinLens = [0.64, 0.78, 0.70, 0.88, 0.66, 0.82, 0.72];
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nFrame) {
            var ringF = (i % 2 === 0) ? 0.48 : 0.43;
            var sideF = Math.floor(i / 2) % 4;
            var uF = (rng() - 0.5) * 2.0 * ringF;
            if (sideF === 0) { out[i * 3] = uF; out[i * 3 + 1] = ringF; }
            else if (sideF === 1) { out[i * 3] = uF; out[i * 3 + 1] = -ringF; }
            else if (sideF === 2) { out[i * 3] = -ringF; out[i * 3 + 1] = uF; }
            else { out[i * 3] = ringF; out[i * 3 + 1] = uF; }
            out[i * 3 + 2] = (rng() - 0.5) * 0.04;
          } else if (i < nInner) {
            var rIn = 0.24;
            var sI = i % 8;
            if (sI < 4) {
              var uI = (rng() - 0.5) * 2.0 * rIn;
              if (sI === 0) { out[i * 3] = uI; out[i * 3 + 1] = rIn; }
              else if (sI === 1) { out[i * 3] = uI; out[i * 3 + 1] = -rIn; }
              else if (sI === 2) { out[i * 3] = -rIn; out[i * 3 + 1] = uI; }
              else { out[i * 3] = rIn; out[i * 3 + 1] = uI; }
            } else {
              var sxD = (sI % 2 === 0 ? -1.0 : 1.0);
              var syD = (sI < 6 ? -1.0 : 1.0);
              var tD = rng();
              var dPos = rIn + tD * (0.43 - rIn);
              out[i * 3] = sxD * dPos;
              out[i * 3 + 1] = syD * dPos;
            }
            out[i * 3 + 2] = (rng() - 0.5) * 0.025;
          } else {
            // Erineva pikkusega IC viigud & täpselt nende otstes olevad jootepunktid
            var pSide = i % 4;
            var pSlot = Math.floor(i / 4) % 7;
            var pOff = (pSlot - 3) * 0.11;
            var pMax = pinLens[(pSlot + pSide * 2) % 7];
            if (rng() < 0.18) {
              var angD = rng() * Math.PI * 2.0;
              var dr = 0.022;
              if (pSide === 0) { out[i * 3] = pOff + Math.cos(angD) * dr; out[i * 3 + 1] = pMax + Math.sin(angD) * dr; }
              else if (pSide === 1) { out[i * 3] = pOff + Math.cos(angD) * dr; out[i * 3 + 1] = -pMax + Math.sin(angD) * dr; }
              else if (pSide === 2) { out[i * 3] = -pMax + Math.cos(angD) * dr; out[i * 3 + 1] = pOff + Math.sin(angD) * dr; }
              else { out[i * 3] = pMax + Math.cos(angD) * dr; out[i * 3 + 1] = pOff + Math.sin(angD) * dr; }
            } else {
              var pLen = 0.49 + rng() * (pMax - 0.51);
              if (pSide === 0) { out[i * 3] = pOff; out[i * 3 + 1] = pLen; }
              else if (pSide === 1) { out[i * 3] = pOff; out[i * 3 + 1] = -pLen; }
              else if (pSide === 2) { out[i * 3] = -pLen; out[i * 3 + 1] = pOff; }
              else { out[i * 3] = pLen; out[i * 3 + 1] = pOff; }
            }
            out[i * 3 + 2] = (rng() - 0.5) * 0.02;
          }
        }
        return out;
      }

      if (shape === "monogram") {
        var isCompact = width < 760;
        var monoTmp = sampleExtruded3D(function (octx, ow, oh) {
          octx.textAlign = "center";
          octx.textBaseline = "middle";
          octx.font = "700 158px 'Space Grotesk', Inter, sans-serif";
          octx.fillText("ANGRO", ow / 2, oh * 0.295);
          octx.fillText("RAJA", ow / 2, oh * 0.715);
        }, MAIN_COUNT, isCompact ? 0.90 : 1.05, isCompact ? 0.475 : 0.553, 0.082, 740, 390, 0.125, 0.46);
        for (i = 0; i < MAIN_COUNT * 3; i++) out[i] = monoTmp[i];
        return out;
      }

      if (shape.indexOf("cnt10-") === 0) {
        var ctId = parseInt(shape.slice(6), 10) || 1;
        for (i = 0; i < MAIN_COUNT; i++) {
          var tC10 = rng(), aC10 = tC10 * 6.2832;
          if (ctId === 1) {
            // 1 · Majakas-Rõngad (3 kallutatud signaalirõngast + kesk-tuum)
            if (i < MAIN_COUNT * 0.22) {
              var ph1 = Math.acos(2 * rng() - 1), th1 = aC10;
              var rr1 = 0.085;
              putPt(out, i, rr1 * Math.sin(ph1) * Math.cos(th1), rr1 * Math.cos(ph1), rr1 * Math.sin(ph1) * Math.sin(th1));
            } else {
              var rg1 = i % 3;
              var rd1 = 0.22 + rg1 * 0.135;
              var px1 = Math.cos(aC10) * rd1, py1 = Math.sin(aC10) * rd1 * 0.36, pz1 = Math.sin(aC10) * rd1 * 0.92;
              var q1 = rotY3(px1, py1, pz1, rg1 * 0.62);
              putPt(out, i, q1[0], q1[1], q1[2]);
            }
          } else if (ctId === 2) {
            // 2 · Signaal-Taldrik (paraboolantenn + 3 levivat signaalikaart)
            if (i < MAIN_COUNT * 0.56) {
              var u2 = Math.sqrt(rng()) * 0.36;
              var z2 = u2 * u2 * 1.45 - 0.14;
              var p2 = rotY3(Math.cos(aC10) * u2, Math.sin(aC10) * u2, z2, -0.45);
              putPt(out, i, p2[0] - 0.06, p2[1] - 0.02, p2[2]);
            } else if (i < MAIN_COUNT * 0.68) {
              var st2 = tC10 * 0.32;
              putPt(out, i, -0.04 + st2 * 0.62, -0.02 + st2 * 0.42, st2 * 0.28);
            } else {
              var arc2 = i % 3;
              var rad2 = 0.24 + arc2 * 0.13;
              var aa2 = (rng() - 0.5) * 1.25 + 0.52;
              putPt(out, i, 0.14 + Math.cos(aa2) * rad2, 0.10 + Math.sin(aa2) * rad2, (rng() - 0.5) * 0.06);
            }
          } else if (ctId === 3) {
            // 3 · Ümbrik-Prism (3D e-posti ümbrik + klapp + helendav südametäpp)
            var hw3 = 0.46, hh3 = 0.29, hd3 = 0.06;
            if (i < MAIN_COUNT * 0.52) {
              putBoxEdge(out, i, 0, -0.02, 0, hw3, hh3, hd3, i, tC10);
            } else if (i < MAIN_COUNT * 0.84) {
              var side3 = i % 2 === 0 ? -1 : 1;
              var tx3 = tC10;
              var fz3 = (i % 4 < 2 ? hd3 : -hd3);
              putPt(out, i, side3 * hw3 * (1 - tx3), 0.27 - tx3 * 0.28, fz3);
            } else {
              var r3 = 0.062 * Math.sqrt(rng());
              putPt(out, i, Math.cos(aC10) * r3, -0.02 + Math.sin(aC10) * r3, 0.208);
            }
          } else if (ctId === 4) {
            // 4 · Planeet & Lingid (traadist maakera + 3 ühenduskaart ümber)
            if (i < MAIN_COUNT * 0.58) {
              var r4 = 0.31;
              var ring4 = i % 6;
              if (ring4 < 3) {
                var lat = (ring4 - 1) * 0.65;
                var rr4 = Math.cos(lat) * r4;
                putPt(out, i, Math.cos(aC10) * rr4, Math.sin(lat) * r4, Math.sin(aC10) * rr4);
              } else {
                var lon = (ring4 - 3) * (Math.PI / 3);
                var q4 = rotY3(Math.cos(aC10) * r4, Math.sin(aC10) * r4, 0, lon);
                putPt(out, i, q4[0], q4[1], q4[2]);
              }
            } else {
              var ar4 = i % 3;
              var rad4 = 0.42 + ar4 * 0.065;
              var q4a = rotY3(Math.cos(aC10) * rad4, Math.sin(aC10) * rad4 * 0.34, Math.sin(aC10) * rad4, ar4 * 1.05);
              putPt(out, i, q4a[0], q4a[1], q4a[2]);
            }
          } else if (ctId === 5) {
            // 5 · Raadiomast (3D mast + 3 laienevat signaalirõngast tipus)
            if (i < MAIN_COUNT * 0.54) {
              var h5 = tC10;
              var y5 = -0.36 + h5 * 0.60;
              var w5 = (1 - h5 * 0.72) * 0.22;
              var leg5 = i % 4;
              var sx5 = (leg5 < 2 ? -1 : 1) * w5;
              var sz5 = (leg5 % 2 === 0 ? -1 : 1) * w5 * 0.6;
              putPt(out, i, sx5, y5, sz5);
            } else if (i < MAIN_COUNT * 0.68) {
              var tier5 = (i % 5) / 4;
              var yt5 = -0.30 + tier5 * 0.48;
              var wt5 = (1 - (tier5 * 0.8 + 0.1) * 0.72) * 0.22;
              putPt(out, i, (tC10 - 0.5) * 2 * wt5, yt5, (i % 2 === 0 ? 1 : -1) * wt5 * 0.4);
            } else {
              var rw5 = i % 3;
              var rad5 = 0.12 + rw5 * 0.11;
              putPt(out, i, Math.cos(aC10) * rad5, 0.28 + Math.sin(aC10) * rad5 * 0.42, Math.sin(aC10) * rad5 * 0.65);
            }
          } else if (ctId === 6) {
            // 6 · Partnerlus-Rõngad (2 omavahel põimunud 3D torust)
            var left6 = i % 2 === 0;
            var R6 = 0.27, r6 = 0.055;
            var v6 = rng() * 6.2832;
            var x6 = (R6 + r6 * Math.cos(v6)) * Math.cos(aC10);
            var y6 = (R6 + r6 * Math.cos(v6)) * Math.sin(aC10);
            var z6 = r6 * Math.sin(v6);
            if (left6) {
              putPt(out, i, x6 - 0.14, y6, z6);
            } else {
              putPt(out, i, x6 + 0.14, z6, y6);
            }
          } else if (ctId === 7) {
            // 7 · Optika-Kiud (ekraani külgedelt keskpunkti koonduvad valgusjäljed)
            var br7 = i % 8;
            var side7 = br7 < 4 ? -1 : 1;
            var k7 = br7 % 4;
            var u7 = tC10;
            var bx7 = side7 * (0.58 * (1 - u7));
            var by7 = (k7 - 1.5) * 0.22 * (1 - u7) + Math.sin(u7 * Math.PI) * (k7 - 1.5) * 0.07;
            var bz7 = Math.cos(u7 * Math.PI) * (k7 % 2 === 0 ? 0.12 : -0.12);
            if (i < MAIN_COUNT * 0.88) {
              putPt(out, i, bx7, by7, bz7);
            } else {
              var rr7 = 0.068 * Math.sqrt(rng());
              putPt(out, i, Math.cos(aC10) * rr7, Math.sin(aC10) * rr7, 0.208);
            }
          } else if (ctId === 8) {
            // 8 · Armillaarne Majakas (3 teljerõngast + kesk-sfäär + 2 satelliiti)
            if (i < MAIN_COUNT * 0.18) {
              var p8 = Math.acos(2 * rng() - 1);
              putPt(out, i, 0.11 * Math.sin(p8) * Math.cos(aC10), 0.11 * Math.cos(p8), 0.11 * Math.sin(p8) * Math.sin(aC10));
            } else {
              var g8 = i % 3;
              var R8 = 0.34 + g8 * 0.06;
              if (g8 === 0) putPt(out, i, Math.cos(aC10) * R8, Math.sin(aC10) * R8, 0);
              else if (g8 === 1) putPt(out, i, Math.cos(aC10) * R8, 0, Math.sin(aC10) * R8);
              else putPt(out, i, 0, Math.cos(aC10) * R8, Math.sin(aC10) * R8);
            }
          } else if (ctId === 9) {
            // 9 · Sõnumi-Mull ULTRA (volüümline 3D ümardatud jutumull + 3 sfääri + peen vestluse järelkaar)
            var bw9 = 0.44, bh9 = 0.25, bz9 = 0.075, nExp9 = 0.34;
            if (i < MAIN_COUNT * 0.56) {
              // Eesmine ja tagumine 3D kontuuriraam + ühendavad sügavusjooned
              var layer9 = i % 5;
              var ca9 = Math.cos(aC10), sa9 = Math.sin(aC10);
              var px9 = (ca9 < 0 ? -1 : 1) * Math.pow(Math.abs(ca9), nExp9) * bw9;
              var py9 = (sa9 < 0 ? -1 : 1) * Math.pow(Math.abs(sa9), nExp9) * bh9 + 0.05;
              var pz9 = layer9 < 2 ? bz9 : (layer9 < 4 ? -bz9 : (rng() - 0.5) * 2.0 * bz9);
              // Jäta all-vasakule puhas ava integreeritud saba jaoks
              if (py9 < -0.175 && px9 > -0.26 && px9 < -0.07) {
                var uTail9 = (px9 - (-0.26)) / 0.19;
                if (uTail9 < 0.55) {
                  var ft9 = uTail9 / 0.55;
                  px9 = -0.26 - ft9 * 0.05;
                  py9 = -0.195 - ft9 * 0.145;
                } else {
                  var ft9b = (uTail9 - 0.55) / 0.45;
                  px9 = -0.31 + ft9b * 0.24;
                  py9 = -0.34 + ft9b * 0.145;
                }
              }
              putPt(out, i, px9, py9, pz9);
            } else if (i < MAIN_COUNT * 0.70) {
              // Peen sisemine raam eesmisel pinnal parema 3D sügavuse jaoks
              var ca9i = Math.cos(aC10), sa9i = Math.sin(aC10);
              var px9i = (ca9i < 0 ? -1 : 1) * Math.pow(Math.abs(ca9i), nExp9) * (bw9 * 0.87);
              var py9i = (sa9i < 0 ? -1 : 1) * Math.pow(Math.abs(sa9i), nExp9) * (bh9 * 0.82) + 0.05;
              putPt(out, i, px9i, py9i, bz9 + 0.008);
            } else if (i < MAIN_COUNT * 0.88) {
              // 3 täpset 3D tippimistäppi (sfäärid) jutumulli keskel
              var dIdx9 = i % 3;
              var dCx9 = (dIdx9 - 1) * 0.165;
              var ph9 = Math.acos(2.0 * rng() - 1.0);
              var rad9 = (i % 6 < 3 ? 0.048 : 0.028);
              putPt(out, i, dCx9 + Math.sin(ph9) * Math.cos(aC10) * rad9, 0.05 + Math.cos(ph9) * rad9, Math.sin(ph9) * Math.sin(aC10) * rad9 + 0.02);
            } else {
              // 2 peent kajarõngast / vestluskaarekest ülal paremal (sümboliseerib vastust ja dialoogi)
              var arc9 = i % 2;
              var rA9 = 0.13 + arc9 * 0.085;
              var ang9a = -0.15 + tC10 * 1.35;
              putPt(out, i, 0.44 + Math.cos(ang9a) * rA9, 0.24 + Math.sin(ang9a) * rA9, (arc9 === 0 ? 0.04 : -0.04));
            }
          } else {
            // 10 · Portaal-Sild (minimalistlik 3D kaarvärav + läbivad andmepunktid)
            if (i < MAIN_COUNT * 0.70) {
              var depth10 = (i % 2 === 0 ? 0.08 : -0.08);
              if (tC10 < 0.65) {
                var ang10 = (tC10 / 0.65) * Math.PI;
                putPt(out, i, Math.cos(ang10) * 0.34, Math.sin(ang10) * 0.34 - 0.04, depth10);
              } else {
                var s10 = i % 4 < 2 ? -1 : 1;
                var y10 = -0.04 - ((tC10 - 0.65) / 0.35) * 0.32;
                putPt(out, i, s10 * 0.34, y10, depth10);
              }
            } else {
              var ln10 = i % 3;
              putPt(out, i, (ln10 - 1) * 0.12, -0.34 + tC10 * 0.56, (rng() - 0.5) * 0.16);
            }
          }
        }
        return out;
      }

      if (shape === "overview-halo" || shape.indexOf("voco5-") === 0) {
        // Mida olen VOCO's õppinud?: puhas, rahulik taust rangelt ülemises 75% tsoonis (ilma ribakujutisteta)
        for (i = 0; i < MAIN_COUNT; i++) {
          out[i * 3] = (rng() - 0.5) * 4.8;
          out[i * 3 + 1] = -0.18 + rng() * 1.72;
          out[i * 3 + 2] = -2.4 - rng() * 1.6;
        }
        return out;
      }

      if (shape === "about-field") {
        // Kogu valge tutvustuslehe tausta kattev skulpturaalne topograafiline kontuurväli (ANGRO RAJA muundub selleks)
        var nContours = Math.floor(PARTICLE_COUNT * 0.78);
        var lines = 22;
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < nContours) {
            var ln = i % lines;
            var tLine = Math.floor(i / lines) / Math.max(1, Math.floor(nContours / lines));
            var lx = (tLine - 0.5) * 3.9 + (rng() - 0.5) * 0.02;
            var baseRow = ((ln / (lines - 1)) - 0.5) * 1.85;
            var ridge = Math.sin(lx * 1.55 + ln * 0.32) * 0.18 + Math.cos(lx * 0.85 - ln * 0.48) * 0.14;
            var envOut = 0.35 + 0.65 * Math.min(1.0, (lx * lx * 0.28 + baseRow * baseRow * 0.75));
            out[i * 3] = lx;
            out[i * 3 + 1] = baseRow + ridge * envOut;
            out[i * 3 + 2] = Math.sin(lx * 1.2 + baseRow * 1.9) * 0.38 + (rng() - 0.5) * 0.04;
          } else {
            // Peened meridiaankaared ja hõljuvad koordinaatpunktid servades
            ang = ((i - nContours) / Math.max(1, PARTICLE_COUNT - nContours)) * Math.PI * 2.0 * 4.0;
            var radA = 0.95 + (i % 6) * 0.18;
            out[i * 3] = Math.cos(ang) * radA * 1.38;
            out[i * 3 + 1] = Math.sin(ang) * radA * 0.68;
            out[i * 3 + 2] = Math.cos(ang * 2.0) * 0.34;
          }
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "sphere") {
        // Lai, madala profiiliga 3D süsteemiarhitektuuri horisont (3 kihti + ühendatud tuumasõlm — mahub puhtalt pealkirja kohale!)
        var nRing = Math.floor(PARTICLE_COUNT * 0.54);
        var nLayers = Math.floor(PARTICLE_COUNT * 0.32);
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < nRing) {
            // Lai 3D elliptiline süsteemide orbiidivöö
            ang = (i / nRing) * Math.PI * 2.0 * 3.0;
            var bandR = 0.85 + (i % 5) * 0.14 + (rng() - 0.5) * 0.04;
            out[i * 3] = Math.cos(ang) * bandR * 1.25;
            out[i * 3 + 1] = Math.sin(ang * 2.0) * 0.12 + (rng() - 0.5) * 0.04;
            out[i * 3 + 2] = Math.sin(ang) * bandR * 0.72;
          } else if (i < nRing + nLayers) {
            // 3 horisontaalset taristukihti (Riistvara / Võrk / Teenused)
            var tier = i % 3;
            var ty = (tier - 1) * 0.22;
            var uL = (rng() - 0.5) * 1.75;
            var vL = (rng() - 0.5) * 0.55;
            out[i * 3] = uL;
            out[i * 3 + 1] = ty + (rng() - 0.5) * 0.025;
            out[i * 3 + 2] = vL;
          } else {
            // Keskne helendav 3D tuumasfäär
            phi = Math.acos(1 - 2 * rng());
            theta = rng() * Math.PI * 2;
            r = 0.28 + (rng() - 0.5) * 0.03;
            out[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            out[i * 3 + 1] = r * Math.cos(phi);
            out[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
          }
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "hospital-ha") {
        // Suuremad Proxmox HA serverid lähestikku, punane rahulik südamelöök & punane meditsiinirist (ilma üla-/alajooneta ja põrandapuru-ta)
        var nRacks = Math.floor(MAIN_COUNT * 0.58);
        var nBridge = Math.floor(MAIN_COUNT * 0.80);
        var rackEdges = [
          [[-1, -1, -1], [ 1, -1, -1]], [[ 1, -1, -1], [ 1, -1,  1]],
          [[ 1, -1,  1], [-1, -1,  1]], [[-1, -1,  1], [-1, -1, -1]],
          [[-1,  1, -1], [ 1,  1, -1]], [[ 1,  1, -1], [ 1,  1,  1]],
          [[ 1,  1,  1], [-1,  1,  1]], [[-1,  1,  1], [-1,  1, -1]],
          [[-1, -1, -1], [-1,  1, -1]], [[ 1, -1, -1], [ 1,  1, -1]],
          [[ 1, -1,  1], [ 1,  1,  1]], [[-1, -1,  1], [-1,  1,  1]]
        ];
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nRacks) {
            var rSide = i % 2 === 0 ? -0.64 : 0.64;
            var ri2 = (i / 2) | 0;
            var hxR = 0.28, hyR = 0.48, hzR = 0.25;
            if (ri2 % 5 < 3) {
              var re2 = rackEdges[ri2 % 12];
              var tr2 = rng();
              x = rSide + (re2[0][0] + (re2[1][0] - re2[0][0]) * tr2) * hxR;
              y = (re2[0][1] + (re2[1][1] - re2[0][1]) * tr2) * hyR;
              z = (re2[0][2] + (re2[1][2] - re2[0][2]) * tr2) * hzR;
            } else {
              var bladeIdx = ri2 % 7;
              var byR = ((bladeIdx / 6) - 0.5) * 1.62 * hyR;
              x = rSide + (rng() - 0.5) * 1.88 * hxR;
              y = byR + (rng() - 0.5) * 0.008;
              z = (ri2 % 2 === 0 ? 1 : -1) * hzR;
            }
            out[i * 3] = x + (rng() - 0.5) * 0.004;
            out[i * 3 + 1] = y + (rng() - 0.5) * 0.004;
            out[i * 3 + 2] = z + (rng() - 0.5) * 0.004;
          } else if (i < nBridge) {
            u = rng();
            out[i * 3] = (u - 0.5) * 0.72;
            out[i * 3 + 1] = (rng() - 0.5) * 0.012;
            out[i * 3 + 2] = (rng() - 0.5) * 0.025;
          } else {
            var horiz = i % 2 === 0;
            if (horiz) {
              out[i * 3] = (rng() - 0.5) * 0.36;
              out[i * 3 + 1] = 0.58 + (rng() - 0.5) * 0.10;
            } else {
              out[i * 3] = (rng() - 0.5) * 0.10;
              out[i * 3 + 1] = 0.58 + (rng() - 0.5) * 0.36;
            }
            out[i * 3 + 2] = (rng() - 0.5) * 0.055;
          }
        }
        return out;
      }

      if (shape === "github-logo") {
        // Puhas 3D Git harude & commit-sõlmede graaf (main trunk + feature branch + merge + helendavad commit-kerad)
        var nodes = [
          [-0.95, 0.00, 0.00],
          [-0.45, 0.00, 0.00],
          [ 0.05, 0.00, 0.00],
          [ 0.55, 0.00, 0.00],
          [ 0.98, 0.00, 0.00],
          [-0.18, 0.44, 0.08],
          [ 0.30, 0.44, 0.08],
          [ 0.08,-0.40,-0.08],
          [ 0.56,-0.40,-0.08]
        ];
        var nNodes = Math.floor(PARTICLE_COUNT * 0.50);
        var nEdges = PARTICLE_COUNT - nNodes;
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < nNodes) {
            var nd = nodes[i % nodes.length];
            var phiG = Math.acos(2.0 * rng() - 1.0);
            var thG = rng() * Math.PI * 2.0;
            var rG = (i % 7 === 0 ? 0.115 : 0.088) + (rng() - 0.5) * 0.018;
            out[i * 3] = nd[0] + rG * Math.sin(phiG) * Math.cos(thG);
            out[i * 3 + 1] = nd[1] + rG * Math.cos(phiG);
            out[i * 3 + 2] = nd[2] + rG * Math.sin(phiG) * Math.sin(thG);
          } else {
            var eiG = i % 7;
            var tG = rng();
            if (eiG < 3) {
              // main trunk
              out[i * 3] = -0.95 + tG * 1.93;
              out[i * 3 + 1] = (rng() - 0.5) * 0.016;
              out[i * 3 + 2] = (rng() - 0.5) * 0.016;
            } else if (eiG === 3) {
              // fork ülemisele harule (-0.45,0) -> (-0.18,0.44)
              var ease1 = tG * tG * (3 - 2 * tG);
              out[i * 3] = -0.45 + tG * 0.27;
              out[i * 3 + 1] = ease1 * 0.44 + (rng() - 0.5) * 0.014;
              out[i * 3 + 2] = ease1 * 0.08;
            } else if (eiG === 4) {
              // ülemine haru (-0.18,0.44) -> (0.30,0.44)
              out[i * 3] = -0.18 + tG * 0.48;
              out[i * 3 + 1] = 0.44 + (rng() - 0.5) * 0.014;
              out[i * 3 + 2] = 0.08 + (rng() - 0.5) * 0.014;
            } else if (eiG === 5) {
              // merge tagasi main'i (0.30,0.44) -> (0.55,0)
              var ease2 = tG * tG * (3 - 2 * tG);
              out[i * 3] = 0.30 + tG * 0.25;
              out[i * 3 + 1] = (1 - ease2) * 0.44 + (rng() - 0.5) * 0.014;
              out[i * 3 + 2] = (1 - ease2) * 0.08;
            } else {
              // alumine haru (-0.45,0) -> (0.08,-0.40) -> (0.56,-0.40) -> (0.98,0)
              var seg = rng();
              if (seg < 0.34) {
                var st = seg / 0.34;
                out[i * 3] = -0.45 + st * 0.53;
                out[i * 3 + 1] = -Math.sin(st * Math.PI * 0.5) * 0.40;
                out[i * 3 + 2] = -st * 0.08;
              } else if (seg < 0.68) {
                var st2 = (seg - 0.34) / 0.34;
                out[i * 3] = 0.08 + st2 * 0.48;
                out[i * 3 + 1] = -0.40 + (rng() - 0.5) * 0.014;
                out[i * 3 + 2] = -0.08;
              } else {
                var st3 = (seg - 0.68) / 0.32;
                out[i * 3] = 0.56 + st3 * 0.42;
                out[i * 3 + 1] = -Math.cos(st3 * Math.PI * 0.5) * 0.40;
                out[i * 3 + 2] = -(1 - st3) * 0.08;
              }
            }
          }
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "server-room" || shape === "raid" || shape === "srv-var-1" || shape === "srv-var-2" || shape === "srv-var-3" || shape === "srv-var-4" || shape === "srv-var-5" || shape === "srv-var-6" || shape === "srv-var-7" || shape === "srv-var-8" || shape === "srv-var-9" || shape === "srv-var-10" || shape === "dc-var-1" || shape === "dc-var-2" || shape === "dc-var-3" || shape === "dc-var-4" || shape === "dc-var-5" || shape === "hw-var-1" || shape === "hw-var-2" || shape === "hw-var-3" || shape === "hw-var-4" || shape === "hw-var-5") {
        // 5 uut arvuti & serveririistvara 3D varianti (hw-var-1..5): kuldne raam, vaseoranžid jahutid/PSU (z <= -0.175), valged ventilaatorid (z = 0.205), vilkuvad punased/rohelised LED-id (z = 0.242)
        if (shape === "hw-var-1") {
          // 1 · Dual-CPU Serveri Emaplaat (PCB + 2 ribidega CPU jahutit + 8 RAM moodulit + 3 PCIe slotti + 2 NVMe ketast + POST LED-id)
          var nP1 = Math.floor(MAIN_COUNT * 0.24);
          var nC1 = Math.floor(MAIN_COUNT * 0.50);
          var nR1 = Math.floor(MAIN_COUNT * 0.72);
          var nS1 = Math.floor(MAIN_COUNT * 0.89);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t1 = rng();
            if (i < nP1) {
              var ep1 = i % 12;
              var pw1 = 0.74, ph1 = 0.46, pd1 = 0.04;
              if (ep1 < 4) { out[i * 3] = -pw1 + t1 * 2 * pw1; out[i * 3 + 1] = (ep1 < 2 ? ph1 : -ph1); out[i * 3 + 2] = (ep1 % 2 === 0 ? pd1 : -pd1); }
              else if (ep1 < 8) { out[i * 3] = (ep1 % 2 === 0 ? -pw1 : pw1); out[i * 3 + 1] = -ph1 + t1 * 2 * ph1; out[i * 3 + 2] = (ep1 < 6 ? pd1 : -pd1); }
              else { out[i * 3] = (ep1 % 2 === 0 ? -pw1 : pw1); out[i * 3 + 1] = (ep1 < 10 ? ph1 : -ph1); out[i * 3 + 2] = -pd1 + t1 * 2 * pd1; }
            } else if (i < nC1) {
              // 2 vaseoranži ribidega CPU jahutit + soklid
              var cs1 = (i % 2 === 0 ? -0.22 : 0.22);
              var fn1 = Math.floor(rng() * 8);
              out[i * 3] = cs1 - 0.13 + (fn1 / 7.0) * 0.26;
              out[i * 3 + 1] = 0.08 + (rng() - 0.5) * 0.24;
              out[i * 3 + 2] = (rng() < 0.45) ? (-0.19 - rng() * 0.03) : (0.04 + rng() * 0.14);
            } else if (i < nR1) {
              // 8 kõrget DDR5 ECC RAM moodulit
              var rs1 = i % 8;
              var rx1 = (rs1 < 4) ? (-0.62 + rs1 * 0.056) : (0.45 + (rs1 - 4) * 0.056);
              out[i * 3] = rx1 + (rng() - 0.5) * 0.010;
              out[i * 3 + 1] = 0.08 + (rng() - 0.5) * 0.36;
              out[i * 3 + 2] = 0.04 + rng() * 0.13;
            } else if (i < nS1) {
              // 3 PCIe x16 pesa all + 2 M.2 NVMe ketast
              if (i % 4 < 3) {
                var pc1 = i % 3;
                out[i * 3] = -0.34 + t1 * 0.68;
                out[i * 3 + 1] = -0.36 + pc1 * 0.08;
                out[i * 3 + 2] = 0.04 + rng() * 0.09;
              } else {
                var nv1 = (i % 8 < 4 ? -0.52 : 0.52);
                out[i * 3] = nv1 + (rng() - 0.5) * 0.24;
                out[i * 3 + 1] = -0.28 + (rng() - 0.5) * 0.06;
                out[i * 3 + 2] = 0.205;
              }
            } else {
              var l1 = i % 8;
              out[i * 3] = -0.56 + l1 * 0.16 + (rng() - 0.5) * 0.014;
              out[i * 3 + 1] = -0.43 + (rng() - 0.5) * 0.012;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "hw-var-2") {
          // 2 · Dual-Fan GPU / AI-kiirendi (metallist korpus + 2 suurt valget turbiinventilaatorit + vaseoranžid soojustorud + PCIe klemmirida)
          var gw2 = 0.78, gh2 = 0.26, gd2 = 0.16;
          var nSh2 = Math.floor(MAIN_COUNT * 0.32);
          var nFn2 = Math.floor(MAIN_COUNT * 0.68);
          var nHp2 = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t2 = rng();
            if (i < nSh2) {
              var e2 = i % 12;
              if (e2 < 4) { out[i * 3] = -gw2 + t2 * 2 * gw2; out[i * 3 + 1] = (e2 < 2 ? gh2 : -gh2); out[i * 3 + 2] = (e2 % 2 === 0 ? gd2 : -gd2); }
              else if (e2 < 8) { out[i * 3] = (e2 % 2 === 0 ? -gw2 : gw2); out[i * 3 + 1] = -gh2 + t2 * 2 * gh2; out[i * 3 + 2] = (e2 < 6 ? gd2 : -gd2); }
              else { out[i * 3] = (e2 % 2 === 0 ? -gw2 : gw2); out[i * 3 + 1] = (e2 < 10 ? gh2 : -gh2); out[i * 3 + 2] = -gd2 + t2 * 2 * gd2; }
            } else if (i < nFn2) {
              // 2 suurt valget jahutusventilaatorit (z = 0.205)
              var fx2 = (i % 2 === 0 ? -0.34 : 0.34);
              var fa2 = t2 * Math.PI * 2.0;
              var fp2 = Math.floor(i / 2) % 6;
              if (fp2 < 4) {
                var fr2 = (fp2 === 0 ? 0.055 : (fp2 === 1 ? 0.13 : 0.21));
                out[i * 3] = fx2 + Math.cos(fa2) * fr2;
                out[i * 3 + 1] = Math.sin(fa2) * fr2;
              } else {
                var blA = (Math.floor(rng() * 7) / 7.0) * Math.PI * 2.0;
                var blR = 0.055 + rng() * 0.155;
                out[i * 3] = fx2 + Math.cos(blA + blR * 2.2) * blR;
                out[i * 3 + 1] = Math.sin(blA + blR * 2.2) * blR;
              }
              out[i * 3 + 2] = 0.205;
            } else if (i < nHp2) {
              // Vaseoranžid soojustorud taga/ülal + alumine PCIe klemmirida
              if (i % 3 !== 0) {
                var pipeRow = (i % 2 === 0 ? 0.14 : -0.14);
                out[i * 3] = -0.68 + t2 * 1.36;
                out[i * 3 + 1] = pipeRow + (rng() - 0.5) * 0.025;
                out[i * 3 + 2] = -0.19;
              } else {
                out[i * 3] = -0.54 + t2 * 0.72;
                out[i * 3 + 1] = -gh2 - 0.065 + (rng() - 0.5) * 0.04;
                out[i * 3 + 2] = 0.0;
              }
            } else {
              var l2 = i % 6;
              out[i * 3] = 0.42 + l2 * 0.055 + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = gh2 - 0.03 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "hw-var-3") {
          // 3 · Server CPU Protsessor (Xeon/EPYC: astmeline IHS jahutuskaas + PCB + tagumine LGA kuldsete viikude maatriks)
          var nSub3 = Math.floor(MAIN_COUNT * 0.30);
          var nIhs3 = Math.floor(MAIN_COUNT * 0.64);
          var nPins3 = Math.floor(MAIN_COUNT * 0.90);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t3 = rng();
            if (i < nSub3) {
              var s3 = 0.52;
              var es3 = i % 8;
              var z3 = (es3 < 4 ? 0.04 : -0.04);
              var sIdx3 = es3 % 4;
              var u3 = (t3 - 0.5) * 2 * s3;
              out[i * 3] = (sIdx3 < 2 ? u3 : (sIdx3 === 2 ? -s3 : s3));
              out[i * 3 + 1] = (sIdx3 >= 2 ? u3 : (sIdx3 === 0 ? s3 : -s3));
              out[i * 3 + 2] = z3;
            } else if (i < nIhs3) {
              // Tõstetud IHS jahutuskaas & keskne tuumaraam (valge esikaas z = 0.205)
              var isCore3 = (i % 3 === 0);
              var sz3 = isCore3 ? 0.20 : 0.38;
              var se3 = i % 4;
              var u3b = (t3 - 0.5) * 2 * sz3;
              out[i * 3] = (se3 < 2 ? u3b : (se3 === 2 ? -sz3 : sz3));
              out[i * 3 + 1] = (se3 >= 2 ? u3b : (se3 === 0 ? sz3 : -sz3));
              out[i * 3 + 2] = isCore3 ? 0.205 : 0.14;
            } else if (i < nPins3) {
              // Tagakülje LGA kontaktraster (vaseoranž z = -0.19)
              var gx3 = (Math.floor(rng() * 11) - 5) * 0.082;
              var gy3 = (Math.floor(rng() * 11) - 5) * 0.082;
              out[i * 3] = gx3 + (rng() - 0.5) * 0.008;
              out[i * 3 + 1] = gy3 + (rng() - 0.5) * 0.008;
              out[i * 3 + 2] = -0.19;
            } else {
              var l3 = i % 4;
              out[i * 3] = (l3 % 2 === 0 ? -0.44 : 0.44) + (rng() - 0.5) * 0.015;
              out[i * 3 + 1] = (l3 < 2 ? 0.44 : -0.44) + (rng() - 0.5) * 0.015;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "hw-var-4") {
          // 4 · Avatud 2U Server (Seestvaade: 8 NVMe ketast ees + 4 valget jahutusventilaatorit keskel + 2 CPU & 2 vaseoranži PSU taga)
          var sw4 = 0.78, sh4 = 0.17, sd4 = 0.17;
          var nBox4 = Math.floor(MAIN_COUNT * 0.28);
          var nFan4 = Math.floor(MAIN_COUNT * 0.56);
          var nRear4 = Math.floor(MAIN_COUNT * 0.76);
          var nBay4 = Math.floor(MAIN_COUNT * 0.89);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t4 = rng();
            if (i < nBox4) {
              var e4 = i % 12;
              if (e4 < 4) { out[i * 3] = -sw4 + t4 * 2 * sw4; out[i * 3 + 1] = (e4 < 2 ? sh4 : -sh4); out[i * 3 + 2] = (e4 % 2 === 0 ? sd4 : -sd4); }
              else if (e4 < 8) { out[i * 3] = (e4 % 2 === 0 ? -sw4 : sw4); out[i * 3 + 1] = -sh4 + t4 * 2 * sh4; out[i * 3 + 2] = (e4 < 6 ? sd4 : -sd4); }
              else { out[i * 3] = (e4 % 2 === 0 ? -sw4 : sw4); out[i * 3 + 1] = (e4 < 10 ? sh4 : -sh4); out[i * 3 + 2] = -sd4 + t4 * 2 * sd4; }
            } else if (i < nFan4) {
              var f4 = i % 4;
              var fx4 = -0.52 + f4 * 0.346;
              var fa4 = t4 * Math.PI * 2.0;
              var fr4 = (Math.floor(i / 4) % 3 === 0 ? 0.045 : 0.125);
              out[i * 3] = fx4 + Math.cos(fa4) * fr4;
              out[i * 3 + 1] = Math.sin(fa4) * fr4;
              out[i * 3 + 2] = 0.205;
            } else if (i < nRear4) {
              // 2 vaseoranži redundantset PSU-d taga (z = -0.19)
              var ps4 = (i % 2 === 0 ? -0.52 : 0.52);
              out[i * 3] = ps4 + (t4 - 0.5) * 0.42;
              out[i * 3 + 1] = -0.12 + (Math.floor(rng() * 4) / 3.0) * 0.24;
              out[i * 3 + 2] = -0.19;
            } else if (i < nBay4) {
              var b4 = i % 8;
              out[i * 3] = -0.66 + b4 * 0.188;
              out[i * 3 + 1] = (t4 - 0.5) * 0.26;
              out[i * 3 + 2] = sd4;
            } else {
              var l4 = i % 8;
              out[i * 3] = -0.66 + l4 * 0.188 + 0.03 + (rng() - 0.5) * 0.014;
              out[i * 3 + 1] = 0.08 + (rng() - 0.5) * 0.012;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "hw-var-5") {
          // 5 · Workstation / Server-torn (avatud külg: 3 esiventilaatorit, torn-CPU jahuti, horisontaalne GPU, alumine vaseoranž PSU)
          var tw5 = 0.34, th5 = 0.54, td5 = 0.17;
          var nCase5 = Math.floor(MAIN_COUNT * 0.34);
          var nFans5 = Math.floor(MAIN_COUNT * 0.62);
          var nInt5 = Math.floor(MAIN_COUNT * 0.89);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t5 = rng();
            if (i < nCase5) {
              var e5 = i % 12;
              if (e5 < 4) { out[i * 3] = -tw5 + t5 * 2 * tw5; out[i * 3 + 1] = (e5 < 2 ? th5 : -th5); out[i * 3 + 2] = (e5 % 2 === 0 ? td5 : -td5); }
              else if (e5 < 8) { out[i * 3] = (e5 % 2 === 0 ? -tw5 : tw5); out[i * 3 + 1] = -th5 + t5 * 2 * th5; out[i * 3 + 2] = (e5 < 6 ? td5 : -td5); }
              else { out[i * 3] = (e5 % 2 === 0 ? -tw5 : tw5); out[i * 3 + 1] = (e5 < 10 ? th5 : -th5); out[i * 3 + 2] = -td5 + t5 * 2 * td5; }
            } else if (i < nFans5) {
              // 3 valget esiventilaatorit + CPU jahuti rõngas (z = 0.205)
              var fi5 = i % 4;
              var fa5 = t5 * Math.PI * 2.0;
              var fr5 = (Math.floor(i / 4) % 3 === 0 ? 0.035 : 0.095);
              if (fi5 < 3) {
                out[i * 3] = 0.22 + Math.cos(fa5) * fr5 * 0.55;
                out[i * 3 + 1] = -0.26 + fi5 * 0.26 + Math.sin(fa5) * fr5;
              } else {
                out[i * 3] = -0.08 + Math.cos(fa5) * fr5 * 1.15;
                out[i * 3 + 1] = 0.20 + Math.sin(fa5) * fr5 * 1.15;
              }
              out[i * 3 + 2] = 0.205;
            } else if (i < nInt5) {
              // Horisontaalne GPU kaart keskel + alumine vaseoranž PSU kate (z = -0.19)
              if (i % 2 === 0) {
                out[i * 3] = -0.28 + t5 * 0.46;
                out[i * 3 + 1] = -0.05 + (rng() - 0.5) * 0.055;
                out[i * 3 + 2] = (rng() - 0.5) * 0.16;
              } else {
                out[i * 3] = -tw5 + 0.03 + t5 * (2 * tw5 - 0.06);
                out[i * 3 + 1] = -th5 + 0.04 + (Math.floor(rng() * 4) / 3.0) * 0.16;
                out[i * 3 + 2] = -0.19;
              }
            } else {
              var l5 = i % 4;
              out[i * 3] = 0.16 + l5 * 0.04 + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = th5 - 0.05 + (rng() - 0.5) * 0.012;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "dc-var-1") {
          // 1 · Cold-Aisle Corridor: 2 rida x 2 räkkide seina + kaarduv klaasist containment-lagi vahekäigu kohal
          var dcXs1 = [-0.66, -0.34, 0.34, 0.66];
          var dcW1 = 0.13, dcH1 = 0.44, dcD1 = 0.21;
          var nRacks1 = Math.floor(MAIN_COUNT * 0.68);
          var nArch1 = Math.floor(MAIN_COUNT * 0.86);
          for (i = 0; i < MAIN_COUNT; i++) {
            var td1 = rng();
            if (i < nRacks1) {
              var cx1 = dcXs1[i % 4];
              if (Math.floor(i / 4) % 5 === 0) {
                var sr1 = Math.floor(rng() * 6);
                out[i * 3] = cx1 + (td1 - 0.5) * 2 * dcW1;
                out[i * 3 + 1] = -dcH1 + 0.08 + (sr1 / 5.0) * (2 * dcH1 - 0.16);
                out[i * 3 + 2] = dcD1;
              } else {
                var ed1 = Math.floor(i / 4) % 12;
                out[i * 3] = cx1 + (ed1 < 4 ? (-dcW1 + td1 * 2 * dcW1) : (ed1 % 2 === 0 ? -dcW1 : dcW1));
                out[i * 3 + 1] = (ed1 < 4 ? (ed1 < 2 ? dcH1 : -dcH1) : (ed1 < 8 ? (-dcH1 + td1 * 2 * dcH1) : (ed1 < 10 ? dcH1 : -dcH1)));
                out[i * 3 + 2] = (ed1 < 8 ? (ed1 % 2 === 0 ? dcD1 : -dcD1) : (-dcD1 + td1 * 2 * dcD1));
              }
            } else if (i < nArch1) {
              // Ülemine kaarduv Cold-Aisle Containment raam üle keskvahekäigu
              var arcZ1 = (i % 2 === 0 ? -0.20 : 0.20);
              var isBeam = (Math.floor(i / 2) % 4 === 0);
              if (isBeam) {
                var ba1 = (Math.floor(rng() * 5) / 4.0) * Math.PI;
                out[i * 3] = Math.cos(ba1) * 0.26;
                out[i * 3 + 1] = dcH1 + Math.sin(ba1) * 0.12;
                out[i * 3 + 2] = -0.20 + td1 * 0.40;
              } else {
                var aa1 = td1 * Math.PI;
                out[i * 3] = Math.cos(aa1) * 0.26;
                out[i * 3 + 1] = dcH1 + Math.sin(aa1) * 0.12;
                out[i * 3 + 2] = arcZ1;
              }
            } else {
              var lc1 = dcXs1[i % 4];
              var lr1 = Math.floor(i / 4) % 6;
              out[i * 3] = lc1 + 0.06 + (rng() - 0.5) * 0.016;
              out[i * 3 + 1] = -dcH1 + 0.08 + (lr1 / 5.0) * (2 * dcH1 - 0.16) + 0.025 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "dc-var-2") {
          // 2 · Hyperscale Ring: 6 serverimoniiti ringis ümber keskse jahutus-/tuumsamba + ülemine sõrestikurõngas
          var nRing2 = Math.floor(MAIN_COUNT * 0.58);
          var nCore2 = Math.floor(MAIN_COUNT * 0.72);
          var nHalo2 = Math.floor(MAIN_COUNT * 0.87);
          for (i = 0; i < MAIN_COUNT; i++) {
            var td2 = rng();
            if (i < nRing2) {
              var k2 = i % 6;
              var ang2 = k2 * (Math.PI / 3.0) + 0.26;
              var px2 = Math.cos(ang2) * 0.58;
              var pz2 = Math.sin(ang2) * 0.16;
              var rw2 = 0.10, rh2 = 0.42;
              var e2d = Math.floor(i / 6) % 10;
              if (e2d < 4) { out[i * 3] = px2 + (e2d % 2 === 0 ? -rw2 : rw2); out[i * 3 + 1] = -rh2 + td2 * 2 * rh2; out[i * 3 + 2] = pz2 + (e2d < 2 ? 0.055 : -0.055); }
              else if (e2d < 8) { out[i * 3] = px2 + (td2 - 0.5) * 2 * rw2; out[i * 3 + 1] = (e2d < 6 ? rh2 : -rh2); out[i * 3 + 2] = pz2 + (e2d % 2 === 0 ? 0.055 : -0.055); }
              else { var sr2 = Math.floor(rng() * 5); out[i * 3] = px2 + (td2 - 0.5) * 2 * rw2; out[i * 3 + 1] = -rh2 + 0.09 + (sr2 / 4.0) * (2 * rh2 - 0.18); out[i * 3 + 2] = pz2 + 0.055; }
            } else if (i < nCore2) {
              var ca2 = td2 * Math.PI * 2.0;
              out[i * 3] = Math.cos(ca2) * 0.14;
              out[i * 3 + 1] = -0.46 + (Math.floor(rng() * 9) / 8.0) * 0.92;
              out[i * 3 + 2] = Math.sin(ca2) * 0.11;
            } else if (i < nHalo2) {
              var ha2 = td2 * Math.PI * 2.0;
              out[i * 3] = Math.cos(ha2) * 0.62;
              out[i * 3 + 1] = (i % 2 === 0 ? 0.44 : -0.44);
              out[i * 3 + 2] = Math.sin(ha2) * 0.18;
            } else {
              var lk2 = i % 6;
              var la2 = lk2 * (Math.PI / 3.0) + 0.26;
              var lr2 = Math.floor(i / 6) % 5;
              out[i * 3] = Math.cos(la2) * 0.58 + 0.05 + (rng() - 0.5) * 0.015;
              out[i * 3 + 1] = -0.33 + lr2 * 0.165 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "dc-var-3") {
          // 3 · Tiered Rack Wall: 5 kõrvuti panoraamkappi (astmelised kõrgused + ühtne ülemine sillaraam)
          var xs3 = [-0.74, -0.37, 0.0, 0.37, 0.74];
          var hs3 = [0.36, 0.44, 0.54, 0.44, 0.36];
          var rw3 = 0.14, rd3 = 0.21;
          var nWall3 = Math.floor(MAIN_COUNT * 0.58);
          var nSh3 = Math.floor(MAIN_COUNT * 0.82);
          var nCap3 = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var k3 = i % 5;
            var cx3 = xs3[k3], hh3 = hs3[k3];
            var td3 = rng();
            if (i < nWall3) {
              var ed3 = Math.floor(i / 5) % 12;
              out[i * 3] = cx3 + (ed3 < 4 ? (-rw3 + td3 * 2 * rw3) : (ed3 % 2 === 0 ? -rw3 : rw3));
              out[i * 3 + 1] = (ed3 < 4 ? (ed3 < 2 ? hh3 : -0.44) : (ed3 < 8 ? (-0.44 + td3 * (hh3 + 0.44)) : (ed3 < 10 ? hh3 : -0.44)));
              out[i * 3 + 2] = (ed3 < 8 ? (ed3 % 2 === 0 ? rd3 : -rd3) : (-rd3 + td3 * 2 * rd3));
            } else if (i < nSh3) {
              var sr3 = Math.floor(rng() * 6);
              out[i * 3] = cx3 + (td3 - 0.5) * 2 * (rw3 - 0.02);
              out[i * 3 + 1] = -0.36 + (sr3 / 5.0) * (hh3 + 0.28);
              out[i * 3 + 2] = rd3;
            } else if (i < nCap3) {
              out[i * 3] = -0.88 + td3 * 1.76;
              out[i * 3 + 1] = -0.46;
              out[i * 3 + 2] = (i % 2 === 0 ? rd3 : -rd3);
            } else {
              var lr3 = Math.floor(i / 5) % 6;
              out[i * 3] = cx3 + 0.07 + (rng() - 0.5) * 0.015;
              out[i * 3 + 1] = -0.36 + (lr3 / 5.0) * (hh3 + 0.28) + 0.02 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "dc-var-4") {
          // 4 · Cloud Cube (Containerized Data Center Pod): ISO-konteiner + ribad + 4 sisemist räkki + külgmised jahutusribid
          var cw4 = 0.78, ch4 = 0.34, cd4 = 0.22;
          var nCont4 = Math.floor(MAIN_COUNT * 0.42);
          var nIn4 = Math.floor(MAIN_COUNT * 0.76);
          var nCool4 = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var td4 = rng();
            if (i < nCont4) {
              var e4d = i % 12;
              out[i * 3] = (e4d < 4 ? (-cw4 + td4 * 2 * cw4) : (e4d % 2 === 0 ? -cw4 : cw4));
              out[i * 3 + 1] = (e4d < 4 ? (e4d < 2 ? ch4 : -ch4) : (e4d < 8 ? (-ch4 + td4 * 2 * ch4) : (e4d < 10 ? ch4 : -ch4)));
              out[i * 3 + 2] = (e4d < 8 ? (e4d % 2 === 0 ? cd4 : -cd4) : (-cd4 + td4 * 2 * cd4));
            } else if (i < nIn4) {
              // 4 sisemist serveriräkki konteineri sees
              var rk4 = i % 4;
              var rx4 = -0.42 + rk4 * 0.28;
              var er4 = Math.floor(i / 4) % 8;
              if (er4 < 4) { out[i * 3] = rx4 + (er4 % 2 === 0 ? -0.10 : 0.10); out[i * 3 + 1] = -0.26 + td4 * 0.52; out[i * 3 + 2] = (er4 < 2 ? 0.16 : -0.16); }
              else { var sr4d = Math.floor(rng() * 5); out[i * 3] = rx4 + (td4 - 0.5) * 0.18; out[i * 3 + 1] = -0.22 + (sr4d / 4.0) * 0.44; out[i * 3 + 2] = 0.16; }
            } else if (i < nCool4) {
              // Vasak- ja parempoolne CRAC jahutusvõre (ribid)
              var side4 = (i % 2 === 0 ? -cw4 + 0.08 : cw4 - 0.08);
              var rib4 = Math.floor(rng() * 7);
              out[i * 3] = side4 + (rng() - 0.5) * 0.008;
              out[i * 3 + 1] = -0.24 + (rib4 / 6.0) * 0.48;
              out[i * 3 + 2] = -0.18 + td4 * 0.36;
            } else {
              var lk4 = i % 4;
              var lr4d = Math.floor(i / 4) % 5;
              out[i * 3] = -0.42 + lk4 * 0.28 + 0.05 + (rng() - 0.5) * 0.015;
              out[i * 3 + 1] = -0.22 + (lr4d / 4.0) * 0.44 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "dc-var-5") {
          // 5 · Täiustatud Multi-Tier Campus (mitmevärviline, puhta katusega): kuldne raam & 4 Compute Hall räkki, vaseoranžid UPS-akud, valged CRAC jahutusturbiinid + punased/rohelised vilkuvad LED-id
          var bw5 = 0.78, bd5 = 0.22;
          var nShell5 = Math.floor(MAIN_COUNT * 0.32);
          var nUp5 = Math.floor(MAIN_COUNT * 0.61);
          var nLow5 = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var td5 = rng();
            if (i < nShell5) {
              // 3 teravat vahelage (-0.48, 0.0, +0.48) + 4 nurgasammast + külgmised diagonaaltrussid
              if (i % 5 === 0) {
                var col5 = Math.floor(i / 5) % 4;
                out[i * 3] = (col5 % 2 === 0 ? -bw5 : bw5);
                out[i * 3 + 1] = -0.48 + td5 * 0.96;
                out[i * 3 + 2] = (col5 < 2 ? bd5 : -bd5);
              } else if (i % 5 === 1 && rng() < 0.45) {
                var sideTr = (Math.floor(i / 5) % 2 === 0 ? -bw5 : bw5);
                var diagSign = (rng() > 0.5 ? 1 : -1);
                out[i * 3] = sideTr;
                out[i * 3 + 1] = -0.48 + td5 * 0.48;
                out[i * 3 + 2] = (-bd5 + td5 * 2 * bd5) * diagSign;
              } else {
                var flY = (i % 3 === 0 ? 0.48 : (i % 3 === 1 ? 0.0 : -0.48));
                var fe5 = Math.floor(i / 3) % 4;
                out[i * 3] = (fe5 < 2 ? (-bw5 + td5 * 2 * bw5) : (fe5 === 2 ? -bw5 : bw5));
                out[i * 3 + 1] = flY;
                out[i * 3 + 2] = (fe5 >= 2 ? (-bd5 + td5 * 2 * bd5) : (fe5 === 0 ? bd5 : -bd5));
              }
              out[i * 3] += (rng() - 0.5) * 0.002;
              out[i * 3 + 1] += (rng() - 0.5) * 0.002;
              out[i * 3 + 2] += (rng() - 0.5) * 0.002;
            } else if (i < nUp5) {
              // Ülakorrus (Compute Hall): 4 detailset serveriräkki 5 riiuliga
              var rX5 = -0.525 + (i % 4) * 0.35;
              var er5 = Math.floor(i / 4) % 7;
              if (er5 < 4) { out[i * 3] = rX5 + (er5 % 2 === 0 ? -0.115 : 0.115); out[i * 3 + 1] = 0.04 + td5 * 0.39; out[i * 3 + 2] = (er5 < 2 ? 0.165 : -0.165); }
              else if (er5 < 6) { var sr5 = Math.floor(rng() * 5); out[i * 3] = rX5 + (td5 - 0.5) * 0.21; out[i * 3 + 1] = 0.08 + (sr5 / 4.0) * 0.31; out[i * 3 + 2] = 0.165; }
              else { out[i * 3] = rX5 + (td5 - 0.5) * 0.23; out[i * 3 + 1] = (rng() > 0.5 ? 0.43 : 0.04); out[i * 3 + 2] = (rng() > 0.5 ? 0.165 : -0.165); }
            } else if (i < nLow5) {
              // Alakorrus (Power & Cooling): 2 vaseoranži UPS akupanka külgedel + 2 valget CRAC jahutusturbiini keskel
              if (i % 2 === 0) {
                var upsX = (Math.floor(i / 2) % 2 === 0 ? -0.57 : 0.57);
                var uPart = Math.floor(i / 4) % 6;
                if (uPart < 4) {
                  out[i * 3] = upsX + (td5 - 0.5) * 0.28;
                  out[i * 3 + 1] = -0.43 + (Math.floor(rng() * 5) / 4.0) * 0.34;
                  out[i * 3 + 2] = (uPart % 2 === 0 ? 0.165 : -0.165);
                } else {
                  out[i * 3] = upsX + (uPart === 4 ? -0.14 : 0.14);
                  out[i * 3 + 1] = -0.43 + td5 * 0.34;
                  out[i * 3 + 2] = (rng() > 0.5 ? 0.165 : -0.165);
                }
              } else {
                var fanX5 = (Math.floor(i / 2) % 2 === 0 ? -0.19 : 0.19);
                var fa5 = td5 * Math.PI * 2.0;
                var bladePick = Math.floor(i / 4) % 5;
                if (bladePick < 3) {
                  var fr5 = (bladePick === 0 ? 0.045 : (bladePick === 1 ? 0.115 : 0.148));
                  out[i * 3] = fanX5 + Math.cos(fa5) * fr5;
                  out[i * 3 + 1] = -0.24 + Math.sin(fa5) * fr5;
                } else {
                  var spokeA = (Math.floor(rng() * 4) * Math.PI * 0.5) + 0.3;
                  out[i * 3] = fanX5 + Math.cos(spokeA) * (rng() * 0.145);
                  out[i * 3 + 1] = -0.24 + Math.sin(spokeA) * (rng() * 0.145);
                }
                out[i * 3 + 2] = 0.12 + (rng() - 0.5) * 0.01;
              }
            } else {
              // Compute Hall räkkide esipaneeli vilkuvad punased & rohelised staatuse LED-id (z = 0.242)
              var lk5d = i % 4;
              var lr5d = Math.floor(i / 4) % 5;
              var lp5d = (Math.floor(i / 20) % 2 === 0 ? 0.035 : 0.072);
              out[i * 3] = -0.525 + lk5d * 0.35 + lp5d + (rng() - 0.5) * 0.015;
              out[i * 3 + 1] = 0.08 + (lr5d / 4.0) * 0.31 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "srv-var-6") {
          // 1 · Emaplaat & Dual-CPU serveriplaat (PCB raam + 2 CPU jahutit + 8 RAM moodulit + 3 PCIe slotti + eesmised POST LED-id)
          var mw6 = 0.72, mh6 = 0.44, mz6 = -0.06;
          var nPcb = Math.floor(MAIN_COUNT * 0.24);
          var nCpu = Math.floor(MAIN_COUNT * 0.50);
          var nRam = Math.floor(MAIN_COUNT * 0.72);
          var nPcie = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t6 = rng();
            if (i < nPcb) {
              var ep6 = i % 12;
              if (ep6 < 4) { out[i * 3] = -mw6 + t6 * 2 * mw6; out[i * 3 + 1] = (ep6 < 2 ? mh6 : -mh6); out[i * 3 + 2] = (ep6 % 2 === 0 ? 0.22 : -0.22); }
              else if (ep6 < 8) { out[i * 3] = (ep6 % 2 === 0 ? -mw6 : mw6); out[i * 3 + 1] = -mh6 + t6 * 2 * mh6; out[i * 3 + 2] = (ep6 < 6 ? 0.22 : -0.22); }
              else { out[i * 3] = (ep6 % 2 === 0 ? -mw6 : mw6); out[i * 3 + 1] = (ep6 < 10 ? mh6 : -mh6); out[i * 3 + 2] = -0.22 + t6 * 0.44; }
            } else if (i < nCpu) {
              // 2 suurt CPU jahutusribidega soklit keskel
              var cSide = (i % 2 === 0 ? -0.22 : 0.22);
              var fin = Math.floor(rng() * 7);
              out[i * 3] = cSide - 0.12 + (fin / 6.0) * 0.24;
              out[i * 3 + 1] = 0.04 + (rng() - 0.5) * 0.24;
              out[i * 3 + 2] = mz6 + rng() * 0.24;
            } else if (i < nRam) {
              // 8 kõrget DDR4/DDR5 RAM moodulit kahel pool CPU-sid
              var rSlot = i % 8;
              var rx6 = (rSlot < 4) ? (-0.60 + rSlot * 0.055) : (0.43 + (rSlot - 4) * 0.055);
              out[i * 3] = rx6 + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = 0.04 + (rng() - 0.5) * 0.34;
              out[i * 3 + 2] = mz6 + rng() * 0.14;
            } else if (i < nPcie) {
              // 3 horisontaalset PCIe x16 pesa allosas
              var pRow6 = i % 3;
              out[i * 3] = -0.26 + t6 * 0.52;
              out[i * 3 + 1] = -0.34 + pRow6 * 0.075;
              out[i * 3 + 2] = mz6 + rng() * 0.12;
            } else {
              // Esiserva POST/BMC staatuse LED-id
              var l6 = i % 8;
              out[i * 3] = -0.56 + l6 * 0.16 + (rng() - 0.5) * 0.014;
              out[i * 3 + 1] = -mh6 + 0.04 + (rng() - 0.5) * 0.012;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "srv-var-7") {
          // 2 · 2U Storage Array (12 hot-swap HDD/NVMe sahtlit 4x3 maatriksis + rack-kõrvad + 24 LED-i)
          var sw7 = 0.76, sh7 = 0.28, sd7 = 0.22;
          var nBox7 = Math.floor(MAIN_COUNT * 0.30);
          var nBays7 = Math.floor(MAIN_COUNT * 0.80);
          var nEars7 = Math.floor(MAIN_COUNT * 0.86);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t7 = rng();
            if (i < nBox7) {
              var e7 = i % 12;
              if (e7 < 4) { out[i * 3] = -sw7 + t7 * 2 * sw7; out[i * 3 + 1] = (e7 < 2 ? sh7 : -sh7); out[i * 3 + 2] = (e7 % 2 === 0 ? sd7 : -sd7); }
              else if (e7 < 8) { out[i * 3] = (e7 % 2 === 0 ? -sw7 : sw7); out[i * 3 + 1] = -sh7 + t7 * 2 * sh7; out[i * 3 + 2] = (e7 < 6 ? sd7 : -sd7); }
              else { out[i * 3] = (e7 % 2 === 0 ? -sw7 : sw7); out[i * 3 + 1] = (e7 < 10 ? sh7 : -sh7); out[i * 3 + 2] = -sd7 + t7 * 2 * sd7; }
            } else if (i < nBays7) {
              // 4x3 hot-swap kettasahtlite raamid + sangajooned
              var bCol = i % 4;
              var bRow = Math.floor(i / 4) % 3;
              var bx7 = -0.52 + bCol * 0.346;
              var by7 = -0.15 + bRow * 0.15;
              var be7 = Math.floor(i / 12) % 5;
              var bw7 = 0.145, bh7 = 0.056;
              if (be7 === 0) { out[i * 3] = bx7 + (t7 - 0.5) * 2 * bw7; out[i * 3 + 1] = by7 + bh7; }
              else if (be7 === 1) { out[i * 3] = bx7 + (t7 - 0.5) * 2 * bw7; out[i * 3 + 1] = by7 - bh7; }
              else if (be7 === 2) { out[i * 3] = bx7 - bw7; out[i * 3 + 1] = by7 + (t7 - 0.5) * 2 * bh7; }
              else if (be7 === 3) { out[i * 3] = bx7 + bw7; out[i * 3 + 1] = by7 + (t7 - 0.5) * 2 * bh7; }
              else { out[i * 3] = bx7 - bw7 + 0.04; out[i * 3 + 1] = by7 + (t7 - 0.5) * 1.4 * bh7; }
              out[i * 3 + 2] = sd7;
            } else if (i < nEars7) {
              var ea7 = (i % 2 === 0 ? -1 : 1);
              out[i * 3] = ea7 * (sw7 + 0.03 + t7 * 0.05);
              out[i * 3 + 1] = (rng() - 0.5) * 2 * sh7;
              out[i * 3 + 2] = sd7;
            } else {
              var lbCol = i % 4;
              var lbRow = Math.floor(i / 4) % 3;
              var pairOff = (Math.floor(i / 12) % 2 === 0 ? 0.095 : 0.125);
              out[i * 3] = -0.52 + lbCol * 0.346 + pairOff + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = -0.15 + lbRow * 0.15 + (rng() - 0.5) * 0.012;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "srv-var-8") {
          // 3 · Dual-PSU & Jahutus (avatud serverišassii: 4 turbiinventilaatorit + 2 tagumist PSU plokki + 6 eesmist kettasahtlit)
          var cw8 = 0.74, ch8 = 0.18, cd8 = 0.22;
          var nCh8 = Math.floor(MAIN_COUNT * 0.28);
          var nFans8 = Math.floor(MAIN_COUNT * 0.62);
          var nPsu8 = Math.floor(MAIN_COUNT * 0.80);
          var nLed8 = Math.floor(MAIN_COUNT * 0.89);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t8 = rng();
            if (i < nCh8) {
              var e8 = i % 12;
              if (e8 < 4) { out[i * 3] = -cw8 + t8 * 2 * cw8; out[i * 3 + 1] = (e8 < 2 ? ch8 : -ch8); out[i * 3 + 2] = (e8 % 2 === 0 ? cd8 : -cd8); }
              else if (e8 < 8) { out[i * 3] = (e8 % 2 === 0 ? -cw8 : cw8); out[i * 3 + 1] = -ch8 + t8 * 2 * ch8; out[i * 3 + 2] = (e8 < 6 ? cd8 : -cd8); }
              else { out[i * 3] = (e8 % 2 === 0 ? -cw8 : cw8); out[i * 3 + 1] = (e8 < 10 ? ch8 : -ch8); out[i * 3 + 2] = -cd8 + t8 * 2 * cd8; }
            } else if (i < nFans8) {
              // 4 jahutusventilaatorit keskel reas
              var fIdx8 = i % 4;
              var fx8 = -0.51 + fIdx8 * 0.34;
              var fa8 = t8 * Math.PI * 2.0;
              var fr8 = (Math.floor(i / 4) % 3 === 0) ? 0.042 : 0.132;
              out[i * 3] = fx8 + Math.cos(fa8) * fr8;
              out[i * 3 + 1] = Math.sin(fa8) * fr8;
              out[i * 3 + 2] = 0.02 + (rng() - 0.5) * 0.02;
            } else if (i < nPsu8) {
              // 2 tagumist redundantset PSU toiteplokki
              var psSide8 = (i % 2 === 0 ? -0.46 : 0.46);
              var pe8 = Math.floor(i / 2) % 8;
              out[i * 3] = psSide8 + (pe8 < 4 ? (t8 - 0.5) * 0.40 : (pe8 % 2 === 0 ? -0.20 : 0.20));
              out[i * 3 + 1] = (pe8 < 4 ? (pe8 < 2 ? 0.13 : -0.13) : (t8 - 0.5) * 0.26);
              out[i * 3 + 2] = -cd8 + (rng() - 0.5) * 0.03;
            } else if (i < nLed8) {
              var bay8 = i % 6;
              out[i * 3] = -0.55 + bay8 * 0.22;
              out[i * 3 + 1] = (t8 - 0.5) * 0.24;
              out[i * 3 + 2] = cd8;
            } else {
              var l8 = i % 6;
              out[i * 3] = -0.55 + l8 * 0.22 + 0.04 + (rng() - 0.5) * 0.015;
              out[i * 3 + 1] = 0.07 + (rng() - 0.5) * 0.015;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "srv-var-9") {
          // 4 · NIC Bonding & LACP (2 ülestikust 1U switchi + 16 porti kummalgi + 4 LACP liitesilda keskel)
          var sw9 = 0.74, sh9 = 0.09, sd9 = 0.22;
          var ys9 = [0.24, -0.24];
          var nSw9 = Math.floor(MAIN_COUNT * 0.44);
          var nPrt9 = Math.floor(MAIN_COUNT * 0.72);
          var nLnk9 = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t9 = rng();
            var sy9 = ys9[i % 2];
            if (i < nSw9) {
              var e9 = Math.floor(i / 2) % 12;
              if (e9 < 4) { out[i * 3] = -sw9 + t9 * 2 * sw9; out[i * 3 + 1] = sy9 + (e9 < 2 ? sh9 : -sh9); out[i * 3 + 2] = (e9 % 2 === 0 ? sd9 : -sd9); }
              else if (e9 < 8) { out[i * 3] = (e9 % 2 === 0 ? -sw9 : sw9); out[i * 3 + 1] = sy9 - sh9 + t9 * 2 * sh9; out[i * 3 + 2] = (e9 < 6 ? sd9 : -sd9); }
              else { out[i * 3] = (e9 % 2 === 0 ? -sw9 : sw9); out[i * 3 + 1] = sy9 + (e9 < 10 ? sh9 : -sh9); out[i * 3 + 2] = -sd9 + t9 * 2 * sd9; }
            } else if (i < nPrt9) {
              var pc9 = Math.floor(i / 2) % 12;
              out[i * 3] = -0.64 + pc9 * 0.116 + (rng() - 0.5) * 0.055;
              out[i * 3 + 1] = sy9 + (rng() - 0.5) * 0.045;
              out[i * 3 + 2] = sd9;
            } else if (i < nLnk9) {
              // 4 LACP Bonded link silda kahe switchi vahel
              var b9 = i % 4;
              var bx9 = -0.24 + b9 * 0.16;
              out[i * 3] = bx9 + (rng() - 0.5) * 0.008;
              out[i * 3 + 1] = -0.15 + t9 * 0.30;
              out[i * 3 + 2] = sd9 + 0.008 + Math.sin(t9 * Math.PI) * 0.05;
            } else {
              var lp9 = Math.floor(i / 2) % 12;
              out[i * 3] = -0.64 + lp9 * 0.116 + (rng() - 0.5) * 0.014;
              out[i * 3 + 1] = sy9 + 0.045 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "srv-var-10") {
          // 5 · Mini-DataCenter Cluster (keskne compute torn + 2 külgmist RAID pod'i + tagumised iSCSI siinid)
          var nCtr = Math.floor(MAIN_COUNT * 0.38);
          var nPod = Math.floor(MAIN_COUNT * 0.74);
          var nBus = Math.floor(MAIN_COUNT * 0.87);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t10 = rng();
            if (i < nCtr) {
              var cw10 = 0.24, ch10 = 0.48, cd10 = 0.22;
              if (i % 5 === 0) {
                var sr10 = Math.floor(rng() * 6);
                out[i * 3] = (rng() - 0.5) * 2 * cw10;
                out[i * 3 + 1] = -ch10 + 0.09 + (sr10 / 5.0) * (2 * ch10 - 0.18);
                out[i * 3 + 2] = cd10;
              } else {
                var ec10 = i % 12;
                out[i * 3] = (ec10 < 4 ? (-cw10 + t10 * 2 * cw10) : (ec10 % 2 === 0 ? -cw10 : cw10));
                out[i * 3 + 1] = (ec10 < 4 ? (ec10 < 2 ? ch10 : -ch10) : (ec10 < 8 ? (-ch10 + t10 * 2 * ch10) : (ec10 < 10 ? ch10 : -ch10)));
                out[i * 3 + 2] = (ec10 < 8 ? (ec10 % 2 === 0 ? cd10 : -cd10) : (-cd10 + t10 * 2 * cd10));
              }
            } else if (i < nPod) {
              var pdX = (i % 2 === 0 ? -0.62 : 0.62);
              var pw10 = 0.18, ph10 = 0.30, pd10 = 0.20;
              if (Math.floor(i / 2) % 4 === 0) {
                var pr10 = Math.floor(rng() * 4);
                out[i * 3] = pdX + (rng() - 0.5) * 2 * pw10;
                out[i * 3 + 1] = -ph10 + 0.07 + (pr10 / 3.0) * (2 * ph10 - 0.14);
                out[i * 3 + 2] = pd10;
              } else {
                var ep10 = Math.floor(i / 2) % 12;
                out[i * 3] = pdX + (ep10 < 4 ? (-pw10 + t10 * 2 * pw10) : (ep10 % 2 === 0 ? -pw10 : pw10));
                out[i * 3 + 1] = (ep10 < 4 ? (ep10 < 2 ? ph10 : -ph10) : (ep10 < 8 ? (-ph10 + t10 * 2 * ph10) : (ep10 < 10 ? ph10 : -ph10)));
                out[i * 3 + 2] = (ep10 < 8 ? (ep10 % 2 === 0 ? pd10 : -pd10) : (-pd10 + t10 * 2 * pd10));
              }
            } else if (i < nBus) {
              // 2 iSCSI fabric siini ühendamas keskset serverit mõlema RAID-podiga
              var by10 = (i % 2 === 0 ? 0.12 : -0.12);
              out[i * 3] = -0.44 + t10 * 0.88;
              out[i * 3 + 1] = by10 + (rng() - 0.5) * 0.008;
              out[i * 3 + 2] = -0.14;
            } else {
              var grp10 = i % 3;
              var lx10 = grp10 === 0 ? 0.12 : (grp10 === 1 ? -0.52 : 0.72);
              var lr10 = Math.floor(i / 3) % (grp10 === 0 ? 6 : 4);
              var ly10 = grp10 === 0 ? (-0.36 + lr10 * 0.144) : (-0.21 + lr10 * 0.14);
              out[i * 3] = lx10 + (rng() - 0.5) * 0.016;
              out[i * 3 + 1] = ly10 + (rng() - 0.5) * 0.012;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "srv-var-2") {
          // 2 · 42U Kapp Detailne: 1 suur kapp + 10 erinevat U-seadet (switch, blade, RAID, UPS) + tagumine PDU
          var rw2 = 0.42, rh2 = 0.62, rd2 = 0.22;
          var nF2 = Math.floor(MAIN_COUNT * 0.36);
          var nS2 = Math.floor(MAIN_COUNT * 0.78);
          var nP2 = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t2 = rng();
            if (i < nF2) {
              var e2 = i % 16;
              if (e2 < 4) { out[i * 3] = (e2 % 2 === 0 ? -rw2 : rw2); out[i * 3 + 1] = -rh2 + t2 * 2 * rh2; out[i * 3 + 2] = (e2 < 2 ? rd2 : -rd2); }
              else if (e2 < 8) { out[i * 3] = -rw2 + t2 * 2 * rw2; out[i * 3 + 1] = (e2 < 6 ? rh2 : -rh2); out[i * 3 + 2] = (e2 % 2 === 0 ? rd2 : -rd2); }
              else if (e2 < 12) { out[i * 3] = (e2 % 2 === 0 ? -rw2 : rw2); out[i * 3 + 1] = (e2 < 10 ? rh2 : -rh2); out[i * 3 + 2] = -rd2 + t2 * 2 * rd2; }
              else { out[i * 3] = (e2 % 2 === 0 ? -rw2 : rw2); out[i * 3 + 1] = -0.30 + (e2 - 12) * 0.20; out[i * 3 + 2] = -rd2 + t2 * 2 * rd2; }
              out[i * 3] += (rng() - 0.5) * 0.002; out[i * 3 + 1] += (rng() - 0.5) * 0.002; out[i * 3 + 2] += (rng() - 0.5) * 0.002;
            } else if (i < nS2) {
              var uRow = i % 10;
              var uy = -rh2 + 0.08 + (uRow / 9.0) * (2 * rh2 - 0.16);
              if (uRow >= 3 && uRow <= 6 && rng() < 0.35) {
                var bx = -rw2 + 0.06 + Math.floor(rng() * 8) * 0.088;
                out[i * 3] = bx; out[i * 3 + 1] = uy + (rng() - 0.5) * 0.08;
              } else {
                out[i * 3] = (rng() - 0.5) * (2 * rw2 - 0.04); out[i * 3 + 1] = uy + (rng() - 0.5) * 0.004;
              }
              out[i * 3 + 2] = rd2;
            } else if (i < nP2) {
              // 2 tagumist vertikaalset PDU toitelatti
              out[i * 3] = (i % 2 === 0 ? -rw2 + 0.06 : rw2 - 0.06);
              out[i * 3 + 1] = -rh2 + 0.05 + t2 * (2 * rh2 - 0.10);
              out[i * 3 + 2] = -rd2 + 0.02;
            } else {
              var lRow2 = i % 10;
              var lp2 = (Math.floor(i / 10) % 2 === 0 ? -0.05 : -0.10);
              out[i * 3] = rw2 + lp2 + (rng() - 0.5) * 0.018;
              out[i * 3 + 1] = -rh2 + 0.08 + (lRow2 / 9.0) * (2 * rh2 - 0.16) + 0.028 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = rd2 + 0.022;
            }
          }
        } else if (shape === "srv-var-3") {
          // 3 · Blade & RAID šassii: lai 12-blade korpus + 2 alumist SAN/iSCSI kettamassiivi
          var bw = 0.72, bh1 = 0.02, bh2 = 0.44, bd = 0.22;
          var nBl = Math.floor(MAIN_COUNT * 0.56);
          var nRa = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t3 = rng();
            if (i < nBl) {
              if (i % 3 === 0) {
                var sl = Math.floor(rng() * 13);
                out[i * 3] = -bw + (sl / 12.0) * 2 * bw;
                out[i * 3 + 1] = bh1 + t3 * (bh2 - bh1);
                out[i * 3 + 2] = (i % 6 < 3 ? bd : -bd);
              } else {
                var e3 = i % 12;
                if (e3 < 4) { out[i * 3] = -bw + t3 * 2 * bw; out[i * 3 + 1] = (e3 < 2 ? bh2 : bh1); out[i * 3 + 2] = (e3 % 2 === 0 ? bd : -bd); }
                else if (e3 < 8) { out[i * 3] = (e3 % 2 === 0 ? -bw : bw); out[i * 3 + 1] = bh1 + t3 * (bh2 - bh1); out[i * 3 + 2] = (e3 < 6 ? bd : -bd); }
                else { out[i * 3] = (e3 % 2 === 0 ? -bw : bw); out[i * 3 + 1] = (e3 < 10 ? bh2 : bh1); out[i * 3 + 2] = -bd + t3 * 2 * bd; }
              }
            } else if (i < nRa) {
              var arrIdx = (i % 2 === 0 ? 0 : 1);
              var ry1 = arrIdx === 0 ? -0.24 : -0.48;
              var ry2 = arrIdx === 0 ? -0.06 : -0.30;
              if (rng() < 0.45) {
                var dCol = Math.floor(rng() * 9);
                out[i * 3] = -bw + (dCol / 8.0) * 2 * bw;
                out[i * 3 + 1] = ry1 + t3 * (ry2 - ry1);
                out[i * 3 + 2] = bd;
              } else {
                var er3 = i % 8;
                out[i * 3] = (er3 < 4 ? (-bw + t3 * 2 * bw) : (er3 % 2 === 0 ? -bw : bw));
                out[i * 3 + 1] = (er3 < 4 ? (er3 < 2 ? ry2 : ry1) : (ry1 + t3 * (ry2 - ry1)));
                out[i * 3 + 2] = (er3 % 2 === 0 ? bd : -bd);
              }
            } else {
              var ledIdx3 = i % 12;
              var isTopRow = (Math.floor(i / 12) % 3 !== 2);
              out[i * 3] = -bw + 0.06 + (ledIdx3 / 11.0) * (2 * bw - 0.12) + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = (isTopRow ? bh2 - 0.06 : -0.15) + (rng() - 0.5) * 0.012;
              out[i * 3 + 2] = bd + 0.022;
            }
          }
        } else if (shape === "srv-var-4") {
          // 4 · 3-Räkiline rivi: 3 kõrvuti kappi + ülemine sillaraam + 7 riiulit kapi kohta (ilma põrandata)
          var xs4 = [-0.62, 0.0, 0.62];
          var rw4 = 0.22, rh4 = 0.46, rd4 = 0.21;
          var nF4 = Math.floor(MAIN_COUNT * 0.54);
          var nS4 = Math.floor(MAIN_COUNT * 0.80);
          var nBar4 = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var cx4 = xs4[i % 3];
            var t4 = rng();
            if (i < nF4) {
              var e4 = Math.floor(i / 3) % 16;
              if (e4 < 4) { out[i * 3] = cx4 + (e4 % 2 === 0 ? -rw4 : rw4); out[i * 3 + 1] = -rh4 + t4 * 2 * rh4; out[i * 3 + 2] = (e4 < 2 ? rd4 : -rd4); }
              else if (e4 < 8) { out[i * 3] = cx4 - rw4 + t4 * 2 * rw4; out[i * 3 + 1] = (e4 < 6 ? rh4 : -rh4); out[i * 3 + 2] = (e4 % 2 === 0 ? rd4 : -rd4); }
              else if (e4 < 12) { out[i * 3] = cx4 + (e4 % 2 === 0 ? -rw4 : rw4); out[i * 3 + 1] = (e4 < 10 ? rh4 : -rh4); out[i * 3 + 2] = -rd4 + t4 * 2 * rd4; }
              else { out[i * 3] = cx4 + (e4 % 2 === 0 ? -rw4 : rw4); out[i * 3 + 1] = (e4 < 14 ? -0.15 : 0.15); out[i * 3 + 2] = -rd4 + t4 * 2 * rd4; }
            } else if (i < nS4) {
              var sr4 = Math.floor(i / 3) % 7;
              out[i * 3] = cx4 + (rng() - 0.5) * (2 * rw4 - 0.03);
              out[i * 3 + 1] = -rh4 + 0.09 + (sr4 / 6.0) * (2 * rh4 - 0.18);
              out[i * 3 + 2] = rd4;
            } else if (i < nBar4) {
              // Ühtne ülemine kanderaam üle 3 kapi
              out[i * 3] = -0.84 + t4 * 1.68;
              out[i * 3 + 1] = rh4 + 0.05;
              out[i * 3 + 2] = (i % 2 === 0 ? 0.10 : -0.10);
            } else {
              var lr4 = Math.floor(i / 3) % 7;
              var lp4 = (Math.floor(i / 21) % 2 === 0 ? -0.045 : -0.095);
              out[i * 3] = cx4 + rw4 + lp4 + (rng() - 0.5) * 0.016;
              out[i * 3 + 1] = -rh4 + 0.09 + (lr4 / 6.0) * (2 * rh4 - 0.18) + 0.025 + (rng() - 0.5) * 0.010;
              out[i * 3 + 2] = rd4 + 0.022;
            }
          }
        } else if (shape === "srv-var-5") {
          // 5 · Server & Kettamassiiv: 2U rack-server ülal + 4 avatud HDD/NVMe ketast all (pöörlevad kettarõngad)
          var sw5 = 0.72, sh1 = 0.10, sh2 = 0.36, sd5 = 0.22;
          var nTop5 = Math.floor(MAIN_COUNT * 0.42);
          var nDrv5 = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t5 = rng();
            if (i < nTop5) {
              var e5 = i % 12;
              if (e5 < 4) { out[i * 3] = -sw5 + t5 * 2 * sw5; out[i * 3 + 1] = (e5 < 2 ? sh2 : sh1); out[i * 3 + 2] = (e5 % 2 === 0 ? sd5 : -sd5); }
              else if (e5 < 8) { out[i * 3] = (e5 % 2 === 0 ? -sw5 : sw5); out[i * 3 + 1] = sh1 + t5 * (sh2 - sh1); out[i * 3 + 2] = (e5 < 6 ? sd5 : -sd5); }
              else { out[i * 3] = (e5 % 2 === 0 ? -sw5 : sw5); out[i * 3 + 1] = (e5 < 10 ? sh2 : sh1); out[i * 3 + 2] = -sd5 + t5 * 2 * sd5; }
            } else if (i < nDrv5) {
              var dIdx5 = i % 4;
              var dx5 = -0.54 + dIdx5 * 0.36;
              var isPlatter = (Math.floor(i / 4) % 2 === 0);
              if (isPlatter) {
                var a5 = rng() * Math.PI * 2.0;
                var rp5 = (rng() < 0.7 ? 0.11 : 0.04);
                out[i * 3] = dx5 + Math.cos(a5) * rp5;
                out[i * 3 + 1] = -0.22 + (Math.floor(i / 8) % 2 === 0 ? 0.03 : -0.03);
                out[i * 3 + 2] = Math.sin(a5) * rp5;
              } else {
                var de5 = Math.floor(i / 4) % 4;
                var u5 = (rng() - 0.5) * 0.28;
                out[i * 3] = dx5 + (de5 < 2 ? u5 : (de5 === 2 ? -0.14 : 0.14));
                out[i * 3 + 1] = -0.22;
                out[i * 3 + 2] = (de5 >= 2 ? u5 * 1.1 : (de5 === 0 ? 0.16 : -0.16));
              }
            } else {
              var lk5 = i % 8;
              out[i * 3] = -0.56 + lk5 * 0.16 + (rng() - 0.5) * 0.016;
              out[i * 3 + 1] = 0.23 + (rng() - 0.5) * 0.016;
              out[i * 3 + 2] = sd5 + 0.022;
            }
          }
        } else {
          // 1 · 2x2 Räkid (ilma põrandata, teravad külgseinte vahepuud, 6U riiulid & vilkuvad punased/rohelised LED-id)
          var rackList = [
            [-0.48, -0.32], [0.48, -0.32],
            [-0.48,  0.28], [0.48,  0.28]
          ];
          var hwR = 0.25, hhR = 0.44, hdR = 0.21;
          var nFrame = Math.floor(MAIN_COUNT * 0.62);
          var nShelf = Math.floor(MAIN_COUNT * 0.88);
          for (i = 0; i < MAIN_COUNT; i++) {
            var rk = rackList[i % 4];
            var cxR = rk[0], czR = rk[1];
            if (i < nFrame) {
              var eR = Math.floor(i / 4) % 16;
              var tR = rng();
              if (eR < 4) {
                out[i * 3] = cxR + (eR % 2 === 0 ? -hwR : hwR);
                out[i * 3 + 1] = -hhR + tR * 2.0 * hhR;
                out[i * 3 + 2] = czR + (eR < 2 ? hdR : -hdR);
              } else if (eR < 8) {
                out[i * 3] = cxR - hwR + tR * 2.0 * hwR;
                out[i * 3 + 1] = (eR < 6 ? hhR : -hhR);
                out[i * 3 + 2] = czR + (eR % 2 === 0 ? hdR : -hdR);
              } else if (eR < 12) {
                out[i * 3] = cxR + (eR % 2 === 0 ? -hwR : hwR);
                out[i * 3 + 1] = (eR < 10 ? hhR : -hhR);
                out[i * 3 + 2] = czR - hdR + tR * 2.0 * hdR;
              } else {
                out[i * 3] = cxR + (eR % 2 === 0 ? -hwR : hwR);
                out[i * 3 + 1] = (eR < 14 ? -0.14 : 0.14);
                out[i * 3 + 2] = czR - hdR + tR * 2.0 * hdR;
              }
              out[i * 3] += (rng() - 0.5) * 0.0015;
              out[i * 3 + 1] += (rng() - 0.5) * 0.0015;
              out[i * 3 + 2] += (rng() - 0.5) * 0.0015;
            } else if (i < nShelf) {
              var sRow = Math.floor(i / 4) % 6;
              var syR = -hhR + 0.11 + (sRow / 5.0) * (2.0 * hhR - 0.22);
              var isVertSlot = (sRow === 5 && rng() < 0.25);
              if (isVertSlot) {
                var slotIdx = Math.floor(rng() * 6);
                out[i * 3] = cxR - hwR + 0.05 + slotIdx * 0.072;
                out[i * 3 + 1] = syR + (rng() - 0.5) * 0.05;
              } else {
                out[i * 3] = cxR + (rng() - 0.5) * (2.0 * hwR - 0.035);
                out[i * 3 + 1] = syR + (rng() - 0.5) * 0.005;
              }
              out[i * 3 + 2] = czR + hdR;
            } else {
              var lRow = Math.floor(i / 4) % 6;
              var ledPair = (Math.floor(i / 24) % 2 === 0) ? -0.055 : -0.112;
              var lyR = -hhR + 0.11 + (lRow / 5.0) * (2.0 * hhR - 0.22) + 0.032;
              out[i * 3] = cxR + hwR + ledPair + (rng() - 0.5) * 0.022;
              out[i * 3 + 1] = lyR + (rng() - 0.5) * 0.012;
              out[i * 3 + 2] = czR + hdR + 0.016;
            }
          }
        }
        return out;
      }

      if (shape === "tree") {
        var winCount = PARTICLE_COUNT;
        var winFaceEnd = Math.floor(winCount * 0.56);
        var winEdgeEnd = Math.floor(winCount * 0.90);
        var winGap = 0.055;
        var winSize = 0.42;
        var winHalfZ = 0.095;
        var winOffsets = [
          [-winGap - winSize * 0.5,  winGap + winSize * 0.5],
          [ winGap + winSize * 0.5,  winGap + winSize * 0.5],
          [-winGap - winSize * 0.5, -winGap - winSize * 0.5],
          [ winGap + winSize * 0.5, -winGap - winSize * 0.5]
        ];
        var hs = winSize * 0.5;
        for (i = 0; i < winFaceEnd; i++) {
          var fp = winOffsets[i % 4];
          out[i * 3] = fp[0] + (rng() - 0.5) * winSize;
          out[i * 3 + 1] = fp[1] + (rng() - 0.5) * winSize;
          out[i * 3 + 2] = (i % 2 === 0 ? winHalfZ : -winHalfZ) + (rng() - 0.5) * 0.012;
        }
        for (i = winFaceEnd; i < winEdgeEnd; i++) {
          var ep = winOffsets[i % 4];
          var side = Math.floor(rng() * 4);
          var tEdge = (rng() - 0.5) * winSize;
          var ez = (i % 8 < 4) ? winHalfZ : -winHalfZ;
          var ex = ep[0], ey = ep[1];
          if (side === 0) { ex += tEdge; ey += hs; }
          else if (side === 1) { ex += hs; ey += tEdge; }
          else if (side === 2) { ex += tEdge; ey -= hs; }
          else { ex -= hs; ey += tEdge; }
          out[i * 3] = ex + (rng() - 0.5) * 0.006;
          out[i * 3 + 1] = ey + (rng() - 0.5) * 0.006;
          out[i * 3 + 2] = ez + (rng() - 0.5) * 0.008;
        }
        var winCorners = [[-hs, hs], [hs, hs], [hs, -hs], [-hs, -hs]];
        for (i = winEdgeEnd; i < winCount; i++) {
          var cp = winOffsets[i % 4];
          var cr = winCorners[Math.floor(rng() * 4)];
          out[i * 3] = cp[0] + cr[0] + (rng() - 0.5) * 0.006;
          out[i * 3 + 1] = cp[1] + cr[1] + (rng() - 0.5) * 0.006;
          out[i * 3 + 2] = (rng() - 0.5) * (winHalfZ * 2.0);
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "linux-var-1") {
        // Linux Variant 1: 3D Kernel / failisüsteemi harupuu (/ -> etc, var, home, usr, boot, opt)
        var nBranches = Math.floor(MAIN_COUNT * 0.66);
        var nodes = [
          [0.0, 0.44, 0.0],
          [-0.78, 0.06, 0.14], [-0.46, -0.34, -0.10], [-0.14, 0.02, -0.18],
          [0.18, -0.36, 0.14], [0.50, 0.02, -0.12], [0.78, -0.32, 0.10]
        ];
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nBranches) {
            var bIdx = 1 + (i % 6);
            var tBr = rng();
            var root = nodes[0], leaf = nodes[bIdx];
            out[i * 3] = root[0] + (leaf[0] - root[0]) * tBr + (rng() - 0.5) * 0.015;
            out[i * 3 + 1] = root[1] + (leaf[1] - root[1]) * tBr + (rng() - 0.5) * 0.015;
            out[i * 3 + 2] = root[2] + (leaf[2] - root[2]) * tBr + (rng() - 0.5) * 0.015;
          } else {
            var nd = nodes[i % nodes.length];
            var pP = Math.acos(1 - 2 * rng()), tP = rng() * Math.PI * 2.0;
            var rNd = (i % nodes.length === 0 ? 0.12 : 0.085) * Math.cbrt(rng());
            out[i * 3] = nd[0] + Math.sin(pP) * Math.cos(tP) * rNd;
            out[i * 3 + 1] = nd[1] + Math.cos(pP) * rNd;
            out[i * 3 + 2] = nd[2] + Math.sin(pP) * Math.sin(tP) * rNd;
          }
        }
        return out;
      }

      if (shape === "linux-var-2") {
        // Linux Variant 2: minimalistlik 3D SSH krüptovõti (rõngas, vars & hambad)
        var nBow = Math.floor(MAIN_COUNT * 0.44);
        var nShaft = Math.floor(MAIN_COUNT * 0.78);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nBow) {
            var aK = rng() * Math.PI * 2.0;
            var rK = 0.25 + (rng() - 0.5) * 0.055;
            out[i * 3] = -0.44 + Math.cos(aK) * rK;
            out[i * 3 + 1] = Math.sin(aK) * rK;
            out[i * 3 + 2] = (rng() - 0.5) * 0.06;
          } else if (i < nShaft) {
            out[i * 3] = -0.19 + rng() * 0.94;
            out[i * 3 + 1] = (rng() - 0.5) * 0.055;
            out[i * 3 + 2] = (rng() - 0.5) * 0.055;
          } else {
            var tooth = i % 3;
            var tx = 0.44 + tooth * 0.14;
            var tH = (tooth === 1 ? 0.16 : 0.24);
            out[i * 3] = tx + (rng() - 0.5) * 0.045;
            out[i * 3 + 1] = -rng() * tH;
            out[i * 3 + 2] = (rng() - 0.5) * 0.05;
          }
        }
        return out;
      }

      if (shape === "linux-var-3") {
        // Linux Variant 3: 3D Systemd teenustetsükkel (ring + 4 aktiivset teenusesõlme + keskpunkt)
        var nRingS = Math.floor(MAIN_COUNT * 0.56);
        var nNodesS = Math.floor(MAIN_COUNT * 0.86);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nRingS) {
            var aS = (i / nRingS) * Math.PI * 2.0;
            var rS = 0.50 + (rng() - 0.5) * 0.03;
            out[i * 3] = Math.cos(aS) * rS;
            out[i * 3 + 1] = Math.sin(aS) * rS;
            out[i * 3 + 2] = (rng() - 0.5) * 0.06;
          } else if (i < nNodesS) {
            var sIdx = i % 4;
            var sAng = (sIdx / 4.0) * Math.PI * 2.0 + Math.PI * 0.25;
            var sx = Math.cos(sAng) * 0.50;
            var sy = Math.sin(sAng) * 0.50;
            var pS = Math.acos(1 - 2 * rng()), tS = rng() * Math.PI * 2.0;
            var rs = 0.09 * Math.cbrt(rng());
            out[i * 3] = sx + Math.sin(pS) * Math.cos(tS) * rs;
            out[i * 3 + 1] = sy + Math.cos(pS) * rs;
            out[i * 3 + 2] = Math.sin(pS) * Math.sin(tS) * rs;
          } else {
            // Sisemine diagonaalne rist / orkestraator
            var ax = (i % 2 === 0 ? 1.0 : -1.0);
            var tX = (rng() - 0.5) * 0.68;
            out[i * 3] = tX;
            out[i * 3 + 1] = tX * ax;
            out[i * 3 + 2] = (rng() - 0.5) * 0.04;
          }
        }
        return out;
      }

      if (shape === "linux-penguin") {
        // Klassikaline Tux logo (pic1): sile pea, suured silmad, lai sõbralik nokk, suur kõht, sissepoole tiivad, suured 3-varbalised lestad (suurem skaala!)
        var tuxMainEnd = Math.floor(MAIN_COUNT * 0.68);

        var tuxSil = sampleExtruded3D(function (octx, ow, oh) {
          var cx = ow * 0.5, cy = oh * 0.5;
          octx.fillStyle = "#fff";
          // Pea (veidi ümar, klassikaline Tuxi kuppel)
          octx.beginPath();
          octx.ellipse(cx - 2, cy - 108, 56, 58, -0.05, 0, Math.PI * 2);
          octx.fill();
          // Kere + õlad (laienev pirnikuju)
          octx.beginPath();
          octx.moveTo(cx - 50, cy - 72);
          octx.bezierCurveTo(cx - 88, cy - 14, cx - 126, cy + 56, cx - 110, cy + 106);
          octx.bezierCurveTo(cx - 84, cy + 148, cx + 84, cy + 148, cx + 110, cy + 106);
          octx.bezierCurveTo(cx + 126, cy + 56, cx + 88, cy - 14, cx + 50, cy - 72);
          octx.closePath();
          octx.fill();
          // Suur vasak lest (3-lobeline ujulest)
          octx.beginPath();
          octx.moveTo(cx - 42, cy + 144);
          octx.quadraticCurveTo(cx - 106, cy + 158, cx - 156, cy + 128);
          octx.quadraticCurveTo(cx - 152, cy + 88, cx - 134, cy + 68);
          octx.quadraticCurveTo(cx - 98, cy + 44, cx - 72, cy + 62);
          octx.quadraticCurveTo(cx - 42, cy + 100, cx - 42, cy + 144);
          octx.closePath();
          octx.fill();
          // Suur parem lest (3-lobeline ujulest)
          octx.beginPath();
          octx.moveTo(cx + 42, cy + 144);
          octx.quadraticCurveTo(cx + 106, cy + 158, cx + 156, cy + 128);
          octx.quadraticCurveTo(cx + 152, cy + 88, cx + 134, cy + 68);
          octx.quadraticCurveTo(cx + 98, cy + 44, cx + 72, cy + 62);
          octx.quadraticCurveTo(cx + 42, cy + 100, cx + 42, cy + 144);
          octx.closePath();
          octx.fill();
          // Väljalõige: suur valge kõhuala + silmakoopad
          octx.globalCompositeOperation = "destination-out";
          octx.beginPath();
          octx.moveTo(cx - 2, cy - 50);
          octx.bezierCurveTo(cx + 68, cy - 36, cx + 88, cy + 52, cx + 52, cy + 114);
          octx.bezierCurveTo(cx + 24, cy + 132, cx - 28, cy + 132, cx - 56, cy + 114);
          octx.bezierCurveTo(cx - 92, cy + 52, cx - 72, cy - 36, cx - 2, cy - 50);
          octx.closePath();
          octx.fill();
          // Suured ovaalsed silmad
          octx.beginPath();
          octx.ellipse(cx - 24, cy - 102, 17, 24, -0.06, 0, Math.PI * 2);
          octx.ellipse(cx + 18, cy - 102, 18, 25, 0.06, 0, Math.PI * 2);
          octx.fill();
          octx.globalCompositeOperation = "source-over";
        }, tuxMainEnd, 0.86, 0.94, 0.24, 440, 440, 0.0, 0.50);
        for (i = 0; i < tuxMainEnd * 3; i++) out[i] = tuxSil[i];

        // Detailikiht: kõhu pehme kaar, silmapupillid, lai nokk ja suurte lestade esikontuur
        for (i = tuxMainEnd; i < MAIN_COUNT; i++) {
          var dr = rng();
          var dx = 0, dy = 0, dz = 0.14;
          if (dr < 0.38) {
            ang = rng() * Math.PI * 2;
            var rrB = rng() < 0.54 ? 1.0 : Math.sqrt(rng()) * 0.90;
            var yN = Math.sin(ang);
            dx = Math.cos(ang) * 0.23 * (yN < 0 ? 1.18 : 0.84) * rrB;
            dy = -0.14 + yN * 0.30 * rrB;
            dz = 0.14 + (1 - rrB) * 0.06;
          } else if (dr < 0.58) {
            // Lai sõbralik Tuxi nokk
            ang = rng() * Math.PI * 2;
            var bkR = rng() < 0.55 ? 1.0 : Math.sqrt(rng());
            dx = -0.015 + Math.cos(ang) * 0.155 * bkR;
            dy = 0.28 + Math.sin(ang) * 0.075 * bkR;
            dz = 0.19 + (1 - bkR) * 0.07;
          } else if (dr < 0.72) {
            var eyeS = (i % 2 === 0) ? -1 : 1;
            ang = rng() * Math.PI * 2;
            var eR = Math.sqrt(rng()) * 0.028;
            dx = (eyeS < 0 ? -0.095 : 0.068) + Math.cos(ang) * eR;
            dy = 0.43 + Math.sin(ang) * eR;
            dz = 0.17;
          } else {
            var fS = (i % 2 === 0) ? -1 : 1;
            ang = rng() * Math.PI * 2;
            var fR = rng() < 0.62 ? 1.0 : Math.sqrt(rng());
            dx = fS * 0.36 + Math.cos(ang) * 0.24 * fR;
            dy = -0.52 + Math.sin(ang) * 0.15 * fR;
            dz = 0.16 + (rng() - 0.5) * 0.03;
          }
          out[i * 3] = dx; out[i * 3 + 1] = dy; out[i * 3 + 2] = dz;
        }
        return out;
      }

      if (shape === "learning-growth") {
        // Kes ma olen?: paksud, selged, ilma üleliigse taustapilveta DNA topeltheeliksi jooned
        var nStrands = Math.floor(MAIN_COUNT * 0.74);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nStrands) {
            var uD = (i / nStrands);
            var strand = (i % 2 === 0) ? 0.0 : Math.PI;
            var angD = uD * Math.PI * 3.8 + strand;
            out[i * 3] = (uD - 0.5) * 2.34 + (rng() - 0.5) * 0.022;
            out[i * 3 + 1] = Math.sin(angD) * 0.34 + (rng() - 0.5) * 0.056;
            out[i * 3 + 2] = Math.cos(angD) * 0.34 + (rng() - 0.5) * 0.056;
          } else {
            var rung = Math.floor(rng() * 14);
            var uR = (rung + 0.5) / 14;
            var angR = uR * Math.PI * 3.8;
            var tR = (rng() - 0.5) * 2.0;
            out[i * 3] = (uR - 0.5) * 2.34 + (rng() - 0.5) * 0.02;
            out[i * 3 + 1] = Math.sin(angR) * 0.34 * tR + (rng() - 0.5) * 0.03;
            out[i * 3 + 2] = Math.cos(angR) * 0.34 * tR + (rng() - 0.5) * 0.03;
          }
        }
        return out;
      }

      if (shape === "topology" || shape === "vlan-var-1" || shape === "vlan-var-2" || shape === "vlan-var-3" || shape === "vlan-var-4" || shape === "vlan-var-5" || shape === "vlan-var-6" || shape === "vlan-var-7" || shape === "net-rack-1" || shape === "net-rack-2" || shape === "net-rack-3" || shape === "net-rack-4" || shape === "net-rack-5") {
        // 5 uut Switch & Ruuter Racki küljes 3D varianti (net-rack-1..5, vilkuvad pordi LED-id z = 0.242)
        if (shape === "net-rack-1") {
          // 1 · 6U Võrguräkk: Patch Panel (ülal) + 24-pordiline Switch (keskel) + Ruuter (all) + eesmised patch-kaablid
          var rw1 = 0.72, rd1 = 0.20;
          var nRails1 = Math.floor(MAIN_COUNT * 0.22);
          var nUnits1 = Math.floor(MAIN_COUNT * 0.56);
          var nPorts1 = Math.floor(MAIN_COUNT * 0.78);
          var nPatch1 = Math.floor(MAIN_COUNT * 0.90);
          var unitYs1 = [0.28, 0.0, -0.28];
          for (i = 0; i < MAIN_COUNT; i++) {
            var t1n = rng();
            if (i < nRails1) {
              var rc1 = i % 4;
              out[i * 3] = (rc1 % 2 === 0 ? -rw1 : rw1) + (rng() - 0.5) * 0.014;
              out[i * 3 + 1] = -0.44 + t1n * 0.88;
              out[i * 3 + 2] = (rc1 < 2 ? rd1 : -rd1);
            } else if (i < nUnits1) {
              var uy1 = unitYs1[i % 3];
              var uh1 = 0.08;
              var eu1 = Math.floor(i / 3) % 12;
              if (eu1 < 4) { out[i * 3] = -rw1 + t1n * 2 * rw1; out[i * 3 + 1] = uy1 + (eu1 < 2 ? uh1 : -uh1); out[i * 3 + 2] = (eu1 % 2 === 0 ? rd1 : -rd1); }
              else if (eu1 < 8) { out[i * 3] = (eu1 % 2 === 0 ? -rw1 : rw1); out[i * 3 + 1] = uy1 - uh1 + t1n * 2 * uh1; out[i * 3 + 2] = (eu1 < 6 ? rd1 : -rd1); }
              else { out[i * 3] = (eu1 % 2 === 0 ? -rw1 : rw1); out[i * 3 + 1] = uy1 + (eu1 < 10 ? uh1 : -uh1); out[i * 3 + 2] = -rd1 + t1n * 2 * rd1; }
            } else if (i < nPorts1) {
              var pU1 = i % 3;
              var pCol1 = Math.floor(i / 3) % (pU1 === 2 ? 8 : 16);
              var px1 = (pU1 === 2) ? (-0.54 + pCol1 * 0.14) : (-0.60 + pCol1 * 0.078);
              out[i * 3] = px1 + (rng() - 0.5) * 0.036;
              out[i * 3 + 1] = unitYs1[pU1] + (rng() - 0.5) * 0.042;
              out[i * 3 + 2] = rd1 + 0.006;
            } else if (i < nPatch1) {
              // 6 lühikest kaarduvat patch-juhet patch-paneelist switchi portidesse
              var pc1n = i % 6;
              var xC1 = -0.46 + pc1n * 0.17;
              out[i * 3] = xC1 + Math.sin(t1n * Math.PI) * 0.02;
              out[i * 3 + 1] = 0.0 + t1n * 0.28;
              out[i * 3 + 2] = rd1 + 0.015 + Math.sin(t1n * Math.PI) * 0.055;
            } else {
              var lU1 = i % 3;
              var lC1 = Math.floor(i / 3) % 10;
              out[i * 3] = -0.56 + lC1 * 0.12 + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = unitYs1[lU1] + 0.042 + (rng() - 0.5) * 0.008;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "net-rack-2") {
          // 2 · Top-of-Rack Stack: Core Ruuter + Distribution Switch + Access Switch + paremal 2 SFP+ DAC trunk-kaablit
          var rw2n = 0.74, rd2n = 0.20;
          var ys2n = [0.24, 0.0, -0.24];
          var nSt2 = Math.floor(MAIN_COUNT * 0.52);
          var nPr2 = Math.floor(MAIN_COUNT * 0.76);
          var nTr2 = Math.floor(MAIN_COUNT * 0.90);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t2n = rng();
            if (i < nSt2) {
              var uy2 = ys2n[i % 3];
              var uh2 = 0.078;
              var eu2 = Math.floor(i / 3) % 12;
              if (eu2 < 4) { out[i * 3] = -rw2n + t2n * 2 * rw2n; out[i * 3 + 1] = uy2 + (eu2 < 2 ? uh2 : -uh2); out[i * 3 + 2] = (eu2 % 2 === 0 ? rd2n : -rd2n); }
              else if (eu2 < 8) { out[i * 3] = (eu2 % 2 === 0 ? -rw2n : rw2n); out[i * 3 + 1] = uy2 - uh2 + t2n * 2 * uh2; out[i * 3 + 2] = (eu2 < 6 ? rd2n : -rd2n); }
              else { out[i * 3] = (eu2 % 2 === 0 ? -rw2n : rw2n); out[i * 3 + 1] = uy2 + (eu2 < 10 ? uh2 : -uh2); out[i * 3 + 2] = -rd2n + t2n * 2 * rd2n; }
            } else if (i < nPr2) {
              var u2i = i % 3;
              var col2 = Math.floor(i / 3) % 14;
              out[i * 3] = -0.62 + col2 * 0.082 + (rng() - 0.5) * 0.036;
              out[i * 3 + 1] = ys2n[u2i] + (rng() - 0.5) * 0.044;
              out[i * 3 + 2] = rd2n + 0.005;
            } else if (i < nTr2) {
              // 2 vertikaalset SFP+ DAC kaablit paremal + rack-kõrvad
              if (rng() < 0.65) {
                var dacX = (i % 2 === 0 ? 0.56 : 0.64);
                out[i * 3] = dacX + Math.sin(t2n * Math.PI) * 0.03;
                out[i * 3 + 1] = -0.24 + t2n * 0.48;
                out[i * 3 + 2] = rd2n + 0.015 + Math.sin(t2n * Math.PI) * 0.06;
              } else {
                var ear2 = (i % 2 === 0 ? -1 : 1);
                out[i * 3] = ear2 * (rw2n + 0.045);
                out[i * 3 + 1] = -0.34 + t2n * 0.68;
                out[i * 3 + 2] = rd2n;
              }
            } else {
              var lU2 = i % 3;
              var lC2 = Math.floor(i / 3) % 12;
              out[i * 3] = -0.62 + lC2 * 0.095 + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = ys2n[lU2] + 0.044 + (rng() - 0.5) * 0.008;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "net-rack-3") {
          // 3 · Avatud 2-Post Telekom-räkk: kõrged C-postid + raske alusjalg + ülal Ruuter + 2× VLAN Switch + kaablihari
          var rw3n = 0.64, rd3n = 0.18;
          var nPost3 = Math.floor(MAIN_COUNT * 0.34);
          var nEq3 = Math.floor(MAIN_COUNT * 0.72);
          var nPr3 = Math.floor(MAIN_COUNT * 0.89);
          var ys3n = [0.34, 0.14, -0.06];
          for (i = 0; i < MAIN_COUNT; i++) {
            var t3n = rng();
            if (i < nPost3) {
              if (i % 5 < 3) {
                var ps3 = (i % 2 === 0 ? -rw3n : rw3n);
                out[i * 3] = ps3 + (rng() - 0.5) * 0.032;
                out[i * 3 + 1] = -0.50 + t3n * 1.00;
                out[i * 3 + 2] = (rng() - 0.5) * 0.08;
              } else if (i % 5 === 3) {
                // Ülemine ja alumine risttala
                out[i * 3] = -rw3n + t3n * 2 * rw3n;
                out[i * 3 + 1] = (i % 10 < 5 ? 0.50 : -0.50);
                out[i * 3 + 2] = 0.0;
              } else {
                // 2-post alusjalad (ees-taga)
                out[i * 3] = (i % 2 === 0 ? -rw3n : rw3n);
                out[i * 3 + 1] = -0.50;
                out[i * 3 + 2] = -0.22 + t3n * 0.44;
              }
            } else if (i < nEq3) {
              var uy3 = ys3n[i % 3];
              var uh3 = 0.065;
              var eu3 = Math.floor(i / 3) % 12;
              if (eu3 < 4) { out[i * 3] = -rw3n + t3n * 2 * rw3n; out[i * 3 + 1] = uy3 + (eu3 < 2 ? uh3 : -uh3); out[i * 3 + 2] = (eu3 % 2 === 0 ? rd3n : -rd3n); }
              else if (eu3 < 8) { out[i * 3] = (eu3 % 2 === 0 ? -rw3n : rw3n); out[i * 3 + 1] = uy3 - uh3 + t3n * 2 * uh3; out[i * 3 + 2] = (eu3 < 6 ? rd3n : -rd3n); }
              else { out[i * 3] = (eu3 % 2 === 0 ? -rw3n : rw3n); out[i * 3 + 1] = uy3 + (eu3 < 10 ? uh3 : -uh3); out[i * 3 + 2] = -rd3n + t3n * 2 * rd3n; }
            } else if (i < nPr3) {
              var u3i = i % 3;
              var c3 = Math.floor(i / 3) % 12;
              out[i * 3] = -0.52 + c3 * 0.092 + (rng() - 0.5) * 0.032;
              out[i * 3 + 1] = ys3n[u3i] + (rng() - 0.5) * 0.036;
              out[i * 3 + 2] = rd3n + 0.006;
            } else {
              var lU3 = i % 3;
              var lC3 = Math.floor(i / 3) % 10;
              out[i * 3] = -0.50 + lC3 * 0.11 + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = ys3n[lU3] + 0.035 + (rng() - 0.5) * 0.008;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "net-rack-4") {
          // 4 · Seinakapp 9U (Wall-Mount Network Cabinet): klaasuks, külgmised jahutusribid + sees Ruuter, Patch Panel & PoE Switch
          var cw4n = 0.66, ch4n = 0.44, cd4n = 0.21;
          var nCab4 = Math.floor(MAIN_COUNT * 0.36);
          var nIn4n = Math.floor(MAIN_COUNT * 0.72);
          var nPr4n = Math.floor(MAIN_COUNT * 0.89);
          var ys4n = [0.24, 0.0, -0.24];
          for (i = 0; i < MAIN_COUNT; i++) {
            var t4n = rng();
            if (i < nCab4) {
              var ec4 = i % 16;
              if (ec4 < 4) { out[i * 3] = -cw4n + t4n * 2 * cw4n; out[i * 3 + 1] = (ec4 < 2 ? ch4n : -ch4n); out[i * 3 + 2] = (ec4 % 2 === 0 ? cd4n : -cd4n); }
              else if (ec4 < 8) { out[i * 3] = (ec4 % 2 === 0 ? -cw4n : cw4n); out[i * 3 + 1] = -ch4n + t4n * 2 * ch4n; out[i * 3 + 2] = (ec4 < 6 ? cd4n : -cd4n); }
              else if (ec4 < 12) { out[i * 3] = (ec4 % 2 === 0 ? -cw4n : cw4n); out[i * 3 + 1] = (ec4 < 10 ? ch4n : -ch4n); out[i * 3 + 2] = -cd4n + t4n * 2 * cd4n; }
              else {
                // Külgmised jahutusribid
                out[i * 3] = (ec4 % 2 === 0 ? -cw4n : cw4n);
                out[i * 3 + 1] = -0.26 + (Math.floor(rng() * 6) / 5.0) * 0.52;
                out[i * 3 + 2] = -0.14 + t4n * 0.28;
              }
            } else if (i < nIn4n) {
              var uy4 = ys4n[i % 3];
              var uw4 = 0.56, uh4 = 0.068, ud4 = 0.16;
              var eu4 = Math.floor(i / 3) % 8;
              out[i * 3] = (eu4 < 4 ? (-uw4 + t4n * 2 * uw4) : (eu4 % 2 === 0 ? -uw4 : uw4));
              out[i * 3 + 1] = uy4 + (eu4 < 4 ? (eu4 < 2 ? uh4 : -uh4) : (-uh4 + t4n * 2 * uh4));
              out[i * 3 + 2] = (eu4 % 2 === 0 ? ud4 : -ud4);
            } else if (i < nPr4n) {
              var u4i = i % 3;
              var c4 = Math.floor(i / 3) % 12;
              out[i * 3] = -0.46 + c4 * 0.084 + (rng() - 0.5) * 0.028;
              out[i * 3 + 1] = ys4n[u4i] + (rng() - 0.5) * 0.036;
              out[i * 3 + 2] = 0.165;
            } else {
              var lU4 = i % 3;
              var lC4 = Math.floor(i / 3) % 8;
              out[i * 3] = -0.42 + lC4 * 0.12 + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = ys4n[lU4] + 0.038 + (rng() - 0.5) * 0.008;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "net-rack-5") {
          // 5 · Ruuter + 24p Switch Lähiplaan (rack-kõrvad, suured RJ45 + SFP+ pordid & 4 eesmist patch-silda)
          var rw5n = 0.78, rd5n = 0.20;
          var ys5n = [0.16, -0.16];
          var nBox5 = Math.floor(MAIN_COUNT * 0.44);
          var nPr5 = Math.floor(MAIN_COUNT * 0.74);
          var nJmp5 = Math.floor(MAIN_COUNT * 0.89);
          for (i = 0; i < MAIN_COUNT; i++) {
            var t5n = rng();
            if (i < nBox5) {
              var uy5 = ys5n[i % 2];
              var uh5 = 0.105;
              var eu5 = Math.floor(i / 2) % 12;
              if (eu5 < 4) { out[i * 3] = -rw5n + t5n * 2 * rw5n; out[i * 3 + 1] = uy5 + (eu5 < 2 ? uh5 : -uh5); out[i * 3 + 2] = (eu5 % 2 === 0 ? rd5n : -rd5n); }
              else if (eu5 < 8) { out[i * 3] = (eu5 % 2 === 0 ? -rw5n : rw5n); out[i * 3 + 1] = uy5 - uh5 + t5n * 2 * uh5; out[i * 3 + 2] = (eu5 < 6 ? rd5n : -rd5n); }
              else { out[i * 3] = (eu5 % 2 === 0 ? -rw5n : rw5n); out[i * 3 + 1] = uy5 + (eu5 < 10 ? uh5 : -uh5); out[i * 3 + 2] = -rd5n + t5n * 2 * rd5n; }
            } else if (i < nPr5) {
              var u5i = i % 2;
              var col5n = Math.floor(i / 2) % 12;
              var px5 = -0.66 + col5n * 0.118;
              var pe5 = Math.floor(i / 24) % 4;
              var uP5 = (t5n - 0.5) * 0.068;
              out[i * 3] = px5 + (pe5 < 2 ? uP5 : (pe5 === 2 ? -0.034 : 0.034));
              out[i * 3 + 1] = ys5n[u5i] + (pe5 >= 2 ? uP5 * 0.78 : (pe5 === 0 ? 0.028 : -0.028));
              out[i * 3 + 2] = rd5n + 0.008;
            } else if (i < nJmp5) {
              // 4 lühikest kaarduvat patch-kaablit ruuteri ja switchi vahel + rack-kinnitusäärikud
              if (rng() < 0.72) {
                var jc5 = i % 4;
                var jx5 = -0.42 + jc5 * 0.28;
                out[i * 3] = jx5 + Math.sin(t5n * Math.PI) * 0.025;
                out[i * 3 + 1] = -0.16 + t5n * 0.32;
                out[i * 3 + 2] = rd5n + 0.014 + Math.sin(t5n * Math.PI) * 0.06;
              } else {
                var ea5 = (i % 2 === 0 ? -1 : 1);
                out[i * 3] = ea5 * (rw5n + 0.05);
                out[i * 3 + 1] = -0.28 + t5n * 0.56;
                out[i * 3 + 2] = rd5n;
              }
            } else {
              var lU5 = i % 2;
              var lC5 = Math.floor(i / 2) % 12;
              out[i * 3] = -0.66 + lC5 * 0.118 + (rng() - 0.5) * 0.012;
              out[i * 3 + 1] = ys5n[lU5] + 0.058 + (rng() - 0.5) * 0.008;
              out[i * 3 + 2] = 0.242;
            }
          }
        } else if (shape === "vlan-var-7") {
          // 7 · Cisco Packet Tracer 3D lab: Router (silinder+X), Switch (kast+nooled), WAN Cloud, Server & 2 PC-d + Ethernet lingid
          var ptNodes = [
            { x: 0.0,   y: 0.34,  z: 0.0,  type: "router" },
            { x: 0.0,   y: -0.08, z: 0.0,  type: "switch" },
            { x: 0.58,  y: 0.36,  z: 0.0,  type: "cloud" },
            { x: -0.60, y: 0.14,  z: 0.0,  type: "server" },
            { x: -0.58, y: -0.36, z: 0.0,  type: "pc" },
            { x: 0.58,  y: -0.36, z: 0.0,  type: "pc" }
          ];
          var ptLinks = [
            [0, 1], [0, 2], [1, 3], [1, 4], [1, 5]
          ];
          var nPtNodes = Math.floor(MAIN_COUNT * 0.72);
          for (i = 0; i < MAIN_COUNT; i++) {
            var u7 = rng();
            if (i < nPtNodes) {
              var nd7 = ptNodes[i % ptNodes.length];
              if (nd7.type === "router") {
                var ar7 = u7 * Math.PI * 2.0;
                if (i % 18 < 6) {
                  var rr7 = 0.15;
                  out[i * 3] = nd7.x + Math.cos(ar7) * rr7;
                  out[i * 3 + 1] = nd7.y + ((i % 2 === 0) ? 0.065 : -0.065);
                  out[i * 3 + 2] = nd7.z + Math.sin(ar7) * rr7;
                } else if (i % 18 < 12) {
                  out[i * 3] = nd7.x + Math.cos(ar7) * 0.15;
                  out[i * 3 + 1] = nd7.y + (rng() - 0.5) * 0.13;
                  out[i * 3 + 2] = nd7.z + Math.sin(ar7) * 0.15;
                } else {
                  // Cisco ruuteri X-ristnooled peal
                  var d7 = (u7 - 0.5) * 0.20;
                  var sgn7 = (i % 2 === 0 ? 1 : -1);
                  out[i * 3] = nd7.x + d7;
                  out[i * 3 + 1] = nd7.y + 0.070;
                  out[i * 3 + 2] = nd7.z + d7 * sgn7;
                }
              } else if (nd7.type === "switch") {
                var swx = 0.21, swy = 0.065, swz = 0.13;
                var es7 = Math.floor(i / 6) % 12;
                if (es7 < 4) { out[i * 3] = nd7.x + (u7 - 0.5) * 2 * swx; out[i * 3 + 1] = nd7.y + (es7 < 2 ? swy : -swy); out[i * 3 + 2] = nd7.z + (es7 % 2 === 0 ? swz : -swz); }
                else if (es7 < 8) { out[i * 3] = nd7.x + (es7 % 2 === 0 ? -swx : swx); out[i * 3 + 1] = nd7.y + (u7 - 0.5) * 2 * swy; out[i * 3 + 2] = nd7.z + (es7 < 6 ? swz : -swz); }
                else { out[i * 3] = nd7.x + (es7 % 2 === 0 ? -swx : swx); out[i * 3 + 1] = nd7.y + (es7 < 10 ? swy : -swy); out[i * 3 + 2] = nd7.z + (u7 - 0.5) * 2 * swz; }
              } else if (nd7.type === "cloud") {
                var cAng = u7 * Math.PI * 2.0;
                var puff = Math.abs(Math.sin(cAng * 2.5)) * 0.045;
                out[i * 3] = nd7.x + Math.cos(cAng) * (0.14 + puff);
                out[i * 3 + 1] = nd7.y + Math.sin(cAng) * (0.09 + puff * 0.7);
                out[i * 3 + 2] = nd7.z + (rng() - 0.5) * 0.06;
              } else if (nd7.type === "server") {
                var svx = 0.09, svy = 0.16, svz = 0.09;
                var esv = Math.floor(i / 6) % 12;
                out[i * 3] = nd7.x + (esv < 4 ? (u7 - 0.5) * 2 * svx : (esv % 2 === 0 ? -svx : svx));
                out[i * 3 + 1] = nd7.y + (esv < 4 ? (esv < 2 ? svy : -svy) : (esv < 8 ? (u7 - 0.5) * 2 * svy : (esv < 10 ? svy : -svy)));
                out[i * 3 + 2] = nd7.z + (esv < 8 ? (esv % 2 === 0 ? svz : -svz) : (u7 - 0.5) * 2 * svz);
              } else {
                // Desktop PC monitor + alus
                var isBase = (Math.floor(i / 6) % 5 === 0);
                if (isBase) {
                  out[i * 3] = nd7.x + (u7 - 0.5) * 0.16;
                  out[i * 3 + 1] = nd7.y - 0.09;
                  out[i * 3 + 2] = nd7.z + (rng() - 0.5) * 0.08;
                } else {
                  var pcE = Math.floor(i / 6) % 4;
                  out[i * 3] = nd7.x + (pcE < 2 ? (u7 - 0.5) * 0.22 : (pcE === 2 ? -0.11 : 0.11));
                  out[i * 3 + 1] = nd7.y + (pcE >= 2 ? (u7 - 0.5) * 0.15 : (pcE === 0 ? 0.075 : -0.075));
                  out[i * 3 + 2] = nd7.z + (rng() - 0.5) * 0.04;
                }
              }
            } else {
              // Ethernet lingid seadmete vahel
              var lk7 = ptLinks[i % ptLinks.length];
              var pA7 = ptNodes[lk7[0]], pB7 = ptNodes[lk7[1]];
              out[i * 3] = pA7.x + (pB7.x - pA7.x) * u7 + (rng() - 0.5) * 0.005;
              out[i * 3 + 1] = pA7.y + (pB7.y - pA7.y) * u7 + (rng() - 0.5) * 0.005;
              out[i * 3 + 2] = pA7.z + (pB7.z - pA7.z) * u7 + (rng() - 0.5) * 0.005;
            }
          }
        } else if (shape === "vlan-var-2") {
          // 2 · VLAN-kihid: 3 eraldatud horisontaalset 802.1Q tasandit + 4 läbivat trunk-sammast
          var nPlanes = Math.floor(MAIN_COUNT * 0.80);
          var planeYs = [0.34, 0.0, -0.34];
          var pw = 0.56, pd = 0.36;
          for (i = 0; i < MAIN_COUNT; i++) {
            if (i < nPlanes) {
              var pIdx = i % 3;
              var py = planeYs[pIdx];
              var pRole = Math.floor(i / 3) % 8;
              var uP = (rng() - 0.5) * 2.0;
              if (pRole < 4) {
                if (pRole === 0) { out[i * 3] = uP * pw; out[i * 3 + 2] = pd; }
                else if (pRole === 1) { out[i * 3] = uP * pw; out[i * 3 + 2] = -pd; }
                else if (pRole === 2) { out[i * 3] = -pw; out[i * 3 + 2] = uP * pd; }
                else { out[i * 3] = pw; out[i * 3 + 2] = uP * pd; }
              } else {
                if (pRole % 2 === 0) {
                  var gx = (Math.floor(rng() * 5) - 2) * (pw * 0.42);
                  out[i * 3] = gx;
                  out[i * 3 + 2] = uP * pd;
                } else {
                  var gz = (Math.floor(rng() * 3) - 1) * (pd * 0.62);
                  out[i * 3] = uP * pw;
                  out[i * 3 + 2] = gz;
                }
              }
              out[i * 3 + 1] = py + (rng() - 0.5) * 0.005;
            } else {
              var trk = i % 4;
              var tx = (trk % 2 === 0 ? -0.36 : 0.36);
              var tz = (trk < 2 ? -0.22 : 0.22);
              out[i * 3] = tx + (rng() - 0.5) * 0.009;
              out[i * 3 + 1] = -0.36 + rng() * 0.72;
              out[i * 3 + 2] = tz + (rng() - 0.5) * 0.009;
            }
          }
        } else if (shape === "vlan-var-3") {
          // 3 · Täht-topoloogia: keskne Core-ruuter + 3 jaotus-switchi + 9 kliendisõlme & selged ühendusliinid
          var distPts = [];
          var endPts = [];
          for (var di = 0; di < 3; di++) {
            var dAng = di * (Math.PI * 2.0 / 3.0) + 0.3;
            distPts.push([Math.cos(dAng) * 0.48, -0.02, Math.sin(dAng) * 0.48]);
            for (var ei = -1; ei <= 1; ei++) {
              var eAng = dAng + ei * 0.36;
              endPts.push([Math.cos(eAng) * 0.80, -0.34, Math.sin(eAng) * 0.80, di]);
            }
          }
          var coreEnd = Math.floor(MAIN_COUNT * 0.18);
          var distEnd = Math.floor(MAIN_COUNT * 0.34);
          var endEnd = Math.floor(MAIN_COUNT * 0.58);
          for (i = 0; i < MAIN_COUNT; i++) {
            var spPhi = Math.acos(1 - 2 * rng()), spTh = rng() * Math.PI * 2.0;
            if (i < coreEnd) {
              var rc = 0.14 * Math.cbrt(rng());
              out[i * 3] = Math.sin(spPhi) * Math.cos(spTh) * rc;
              out[i * 3 + 1] = 0.30 + Math.cos(spPhi) * rc;
              out[i * 3 + 2] = Math.sin(spPhi) * Math.sin(spTh) * rc;
            } else if (i < distEnd) {
              var dp = distPts[i % 3];
              var rd = 0.075 * Math.cbrt(rng());
              out[i * 3] = dp[0] + Math.sin(spPhi) * Math.cos(spTh) * rd;
              out[i * 3 + 1] = dp[1] + Math.cos(spPhi) * rd;
              out[i * 3 + 2] = dp[2] + Math.sin(spPhi) * Math.sin(spTh) * rd;
            } else if (i < endEnd) {
              var ep = endPts[i % 9];
              var re = 0.052 * Math.cbrt(rng());
              out[i * 3] = ep[0] + Math.sin(spPhi) * Math.cos(spTh) * re;
              out[i * 3 + 1] = ep[1] + Math.cos(spPhi) * re;
              out[i * 3 + 2] = ep[2] + Math.sin(spPhi) * Math.sin(spTh) * re;
            } else if (i < Math.floor(MAIN_COUNT * 0.78)) {
              var dpL = distPts[i % 3];
              var uL = rng();
              out[i * 3] = dpL[0] * uL + (rng() - 0.5) * 0.006;
              out[i * 3 + 1] = 0.30 + (dpL[1] - 0.30) * uL + (rng() - 0.5) * 0.006;
              out[i * 3 + 2] = dpL[2] * uL + (rng() - 0.5) * 0.006;
            } else {
              var epL = endPts[i % 9];
              var dpParent = distPts[epL[3]];
              var uL2 = rng();
              out[i * 3] = dpParent[0] + (epL[0] - dpParent[0]) * uL2 + (rng() - 0.5) * 0.005;
              out[i * 3 + 1] = dpParent[1] + (epL[1] - dpParent[1]) * uL2 + (rng() - 0.5) * 0.005;
              out[i * 3 + 2] = dpParent[2] + (epL[2] - dpParent[2]) * uL2 + (rng() - 0.5) * 0.005;
            }
          }
        } else if (shape === "vlan-var-4") {
          // 4 · Firewall-kilp: keskne turvakilbi-värav + sissetulevad & filtreeritud liiklusvood
          var fwWall = Math.floor(MAIN_COUNT * 0.36);
          var fwShield = Math.floor(MAIN_COUNT * 0.68);
          for (i = 0; i < MAIN_COUNT; i++) {
            if (i < fwWall) {
              var uFw = (rng() - 0.5) * 2.0;
              var isH = (i % 2 === 0);
              var rowFw = Math.floor(rng() * 7) - 3;
              out[i * 3] = (rng() - 0.5) * 0.018;
              out[i * 3 + 1] = isH ? (rowFw * 0.13) : (uFw * 0.42);
              out[i * 3 + 2] = isH ? (uFw * 0.48) : (rowFw * 0.15);
            } else if (i < fwShield) {
              // 3D kilbikontuur keskse värava ees
              var tSh = rng();
              var shPts = [[0, 0.48], [0.34, 0.30], [0.30, -0.10], [0, -0.46], [-0.30, -0.10], [-0.34, 0.30]];
              var siFw = i % 6;
              var aSh = shPts[siFw], bSh = shPts[(siFw + 1) % 6];
              var shScale = (i % 12 < 6) ? 1.0 : 0.72;
              out[i * 3] = (rng() > 0.5 ? 0.03 : -0.03);
              out[i * 3 + 1] = (aSh[1] + (bSh[1] - aSh[1]) * tSh) * shScale;
              out[i * 3 + 2] = (aSh[0] + (bSh[0] - aSh[0]) * tSh) * shScale;
            } else {
              var isIn = (i % 2 === 0);
              var laneFw = isIn ? ((i % 5) - 2) * 0.16 : ((i % 3) - 1) * 0.18;
              var uLane = rng();
              out[i * 3] = isIn ? (-0.82 + uLane * 0.76) : (0.06 + uLane * 0.76);
              out[i * 3 + 1] = laneFw + (rng() - 0.5) * 0.008;
              out[i * 3 + 2] = (Math.floor(i / 5) % 3 - 1) * 0.14 + (rng() - 0.5) * 0.008;
            }
          }
        } else if (shape === "vlan-var-5") {
          // 5 · Mesh-kuup (Tesseract / Hypercube): välimine & sisemine ruutmaatriks + 16 marsruutimissõlme
          var hVerts = [];
          for (var hx = -1; hx <= 1; hx += 2) {
            for (var hy = -1; hy <= 1; hy += 2) {
              for (var hz = -1; hz <= 1; hz += 2) {
                hVerts.push([hx * 0.52, hy * 0.52, hz * 0.52]);
              }
            }
          }
          for (var ix = -1; ix <= 1; ix += 2) {
            for (var iy = -1; iy <= 1; iy += 2) {
              for (var iz = -1; iz <= 1; iz += 2) {
                hVerts.push([ix * 0.25, iy * 0.25, iz * 0.25]);
              }
            }
          }
          var hEdges = [];
          for (var vA = 0; vA < 8; vA++) {
            for (var vB = vA + 1; vB < 8; vB++) {
              var diffO = (Math.abs(hVerts[vA][0] - hVerts[vB][0]) > 0.1 ? 1 : 0) + (Math.abs(hVerts[vA][1] - hVerts[vB][1]) > 0.1 ? 1 : 0) + (Math.abs(hVerts[vA][2] - hVerts[vB][2]) > 0.1 ? 1 : 0);
              if (diffO === 1) {
                hEdges.push([vA, vB]);
                hEdges.push([vA + 8, vB + 8]);
              }
            }
            hEdges.push([vA, vA + 8]);
          }
          var nHEdges = Math.floor(MAIN_COUNT * 0.78);
          for (i = 0; i < MAIN_COUNT; i++) {
            if (i < nHEdges) {
              var ed = hEdges[i % hEdges.length];
              var va = hVerts[ed[0]], vb = hVerts[ed[1]];
              var tE = rng();
              out[i * 3] = va[0] + (vb[0] - va[0]) * tE + (rng() - 0.5) * 0.005;
              out[i * 3 + 1] = va[1] + (vb[1] - va[1]) * tE + (rng() - 0.5) * 0.005;
              out[i * 3 + 2] = va[2] + (vb[2] - va[2]) * tE + (rng() - 0.5) * 0.005;
            } else {
              var nv = hVerts[i % 16];
              var nPhi = Math.acos(1 - 2 * rng()), nTh = rng() * Math.PI * 2.0;
              var nr = 0.044 * Math.cbrt(rng());
              out[i * 3] = nv[0] + Math.sin(nPhi) * Math.cos(nTh) * nr;
              out[i * 3 + 1] = nv[1] + Math.cos(nPhi) * nr;
              out[i * 3 + 2] = nv[2] + Math.sin(nPhi) * Math.sin(nTh) * nr;
            }
          }
        } else if (shape === "vlan-var-6") {
          // 6 · Wi-Fi / RF-mast: sõrestik-antennimast + 3 kiirgavat signaalilaine rõngast tipus
          var nMast = Math.floor(MAIN_COUNT * 0.44);
          var nBeacon = Math.floor(MAIN_COUNT * 0.52);
          for (i = 0; i < MAIN_COUNT; i++) {
            if (i < nMast) {
              var yM = rng();
              var wM = 0.22 * (1.0 - yM) + 0.025;
              var yPos = -0.52 + yM * 0.80;
              if (i % 5 === 0) {
                // Horisontaalsed sõrestiku rõngad
                var lvl = Math.floor(rng() * 5) / 4.0;
                var wL = 0.22 * (1.0 - lvl) + 0.025;
                var sL = i % 4;
                var uL6 = (rng() - 0.5) * 2.0 * wL;
                out[i * 3] = (sL < 2 ? uL6 : (sL === 2 ? -wL : wL));
                out[i * 3 + 1] = -0.52 + lvl * 0.80;
                out[i * 3 + 2] = (sL >= 2 ? uL6 : (sL === 0 ? wL : -wL));
              } else {
                // 4 diagonaalset tugijalga
                var leg = i % 4;
                out[i * 3] = (leg % 2 === 0 ? -wM : wM) + (rng() - 0.5) * 0.005;
                out[i * 3 + 1] = yPos;
                out[i * 3 + 2] = (leg < 2 ? -wM : wM) + (rng() - 0.5) * 0.005;
              }
            } else if (i < nBeacon) {
              var bPhi = Math.acos(1 - 2 * rng()), bTh = rng() * Math.PI * 2.0;
              var rb = 0.056 * Math.cbrt(rng());
              out[i * 3] = Math.sin(bPhi) * Math.cos(bTh) * rb;
              out[i * 3 + 1] = 0.34 + Math.cos(bPhi) * rb;
              out[i * 3 + 2] = Math.sin(bPhi) * Math.sin(bTh) * rb;
            } else {
              var rwIdx = i % 3;
              var sideW = (i % 6 < 3 ? 1.0 : -1.0);
              var radW = 0.22 + rwIdx * 0.16;
              var angW = (rng() - 0.5) * 1.45;
              out[i * 3] = sideW * Math.cos(angW) * radW;
              out[i * 3 + 1] = 0.34 + Math.sin(angW) * radW;
              out[i * 3 + 2] = (rng() - 0.5) * 0.012;
            }
          }
        } else {
          // 1 · Layer-3 Switch (vlan-var-1 / topology): 24-pordiline rack-switch + 4 SFP+ uplink-porti + rack-kõrvad
          var swW = 0.78, swH = 0.13, swD = 0.28;
          var nBox = Math.floor(MAIN_COUNT * 0.52);
          var nPorts = Math.floor(MAIN_COUNT * 0.86);
          for (i = 0; i < MAIN_COUNT; i++) {
            if (i < nBox) {
              var es = i % 12;
              var ts = rng();
              if (es < 4) { out[i * 3] = -swW + ts * 2 * swW; out[i * 3 + 1] = (es < 2 ? swH : -swH); out[i * 3 + 2] = (es % 2 === 0 ? swD : -swD); }
              else if (es < 8) { out[i * 3] = (es % 2 === 0 ? -swW : swW); out[i * 3 + 1] = -swH + ts * 2 * swH; out[i * 3 + 2] = (es < 6 ? swD : -swD); }
              else { out[i * 3] = (es % 2 === 0 ? -swW : swW); out[i * 3 + 1] = (es < 10 ? swH : -swH); out[i * 3 + 2] = -swD + ts * 2 * swD; }
              out[i * 3] += (rng() - 0.5) * 0.004;
              out[i * 3 + 1] += (rng() - 0.5) * 0.004;
              out[i * 3 + 2] += (rng() - 0.5) * 0.004;
            } else if (i < nPorts) {
              // 2x12 RJ45 võrguporti esipaneelil
              var pCol = i % 12;
              var pRow = Math.floor(i / 12) % 2;
              var px = -0.66 + pCol * 0.092;
              var py = pRow === 0 ? 0.042 : -0.042;
              var ps = i % 4;
              var uSw = (rng() - 0.5) * 0.056;
              out[i * 3] = px + (ps < 2 ? uSw : (ps === 2 ? -0.028 : 0.028));
              out[i * 3 + 1] = py + (ps >= 2 ? uSw * 0.85 : (ps === 0 ? 0.024 : -0.024));
              out[i * 3 + 2] = swD + 0.008;
            } else {
              // Paremal pool 4 SFP+ fiiberporti + vasakul/paremal rack-kinnitusäärikud
              if (rng() < 0.72) {
                var sfpC = i % 2;
                var sfpR = Math.floor(i / 2) % 2;
                out[i * 3] = 0.52 + sfpC * 0.11 + (rng() - 0.5) * 0.058;
                out[i * 3 + 1] = (sfpR === 0 ? 0.042 : -0.042) + (rng() - 0.5) * 0.036;
                out[i * 3 + 2] = swD + 0.008;
              } else {
                var earSide = (i % 2 === 0 ? -1 : 1);
                out[i * 3] = earSide * (swW + 0.04 + rng() * 0.04);
                out[i * 3 + 1] = (rng() - 0.5) * 2.0 * swH;
                out[i * 3 + 2] = swD;
              }
            }
          }
        }
        return out;
      }

      if (shape === "linux-terminal") {
        var ltTmp = sampleExtruded3D(function (octx, ow, oh) {
          octx.lineWidth = 26;
          octx.lineCap = "round";
          octx.lineJoin = "round";
          octx.beginPath();
          octx.moveTo(ow * 0.24, oh * 0.26);
          octx.lineTo(ow * 0.48, oh * 0.50);
          octx.lineTo(ow * 0.24, oh * 0.74);
          octx.stroke();
          octx.beginPath();
          octx.moveTo(ow * 0.55, oh * 0.72);
          octx.lineTo(ow * 0.79, oh * 0.72);
          octx.stroke();
          octx.lineWidth = 10;
          octx.strokeRect(ow * 0.10, oh * 0.12, ow * 0.80, oh * 0.76);
        }, MAIN_COUNT, 0.86, 0.60, 0.22, 440, 320, 0.0, 0.56);
        for (i = 0; i < MAIN_COUNT * 3; i++) out[i] = ltTmp[i];
        return out;
      }

      if (shape === "ai-agents") {
        // LLM'id & Agendid: puhas keskne Fibonacci orb + 3 sujuvat valget orbiidirõngast & 6 agendisõlme
        var nCore = Math.floor(MAIN_COUNT * 0.42);
        var nOrbits = Math.floor(MAIN_COUNT * 0.88);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nCore) {
            phi = Math.acos(1 - (2 * (i + 0.5)) / nCore);
            theta = Math.PI * (1 + Math.sqrt(5)) * i;
            r = 0.33 + (rng() - 0.5) * 0.025;
            out[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            out[i * 3 + 1] = r * Math.cos(phi);
            out[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
          } else if (i < nOrbits) {
            var oIdx = i % 3;
            var uO = ((i - nCore) / Math.max(1, nOrbits - nCore)) * Math.PI * 2.0 * 3.0;
            var rO = 0.68 + oIdx * 0.14 + (rng() - 0.5) * 0.004;
            var ox = Math.cos(uO) * rO;
            var oy = Math.sin(uO) * rO;
            var oz = (rng() - 0.5) * 0.004;
            var tX = (oIdx === 0 ? 0.58 : (oIdx === 1 ? -0.68 : 1.18));
            var tZ = oIdx * 1.05;
            var y1 = oy * Math.cos(tX) - oz * Math.sin(tX);
            var z1 = oy * Math.sin(tX) + oz * Math.cos(tX);
            out[i * 3] = ox * Math.cos(tZ) - y1 * Math.sin(tZ);
            out[i * 3 + 1] = ox * Math.sin(tZ) + y1 * Math.cos(tZ);
            out[i * 3 + 2] = z1;
          } else {
            var sIdx = i % 6;
            var oS = sIdx % 3;
            var angS = (sIdx < 3 ? 0.0 : Math.PI) + 0.55 * oS;
            var rS = 0.68 + oS * 0.14;
            var sx0 = Math.cos(angS) * rS;
            var sy0 = Math.sin(angS) * rS;
            var tXs = (oS === 0 ? 0.58 : (oS === 1 ? -0.68 : 1.18));
            var tZs = oS * 1.05;
            var sy1 = sy0 * Math.cos(tXs);
            var sz1 = sy0 * Math.sin(tXs);
            var pPhi = Math.acos(1 - 2 * rng()), pTh = rng() * Math.PI * 2;
            var pr = rng() * 0.048;
            out[i * 3] = sx0 * Math.cos(tZs) - sy1 * Math.sin(tZs) + pr * Math.sin(pPhi) * Math.cos(pTh);
            out[i * 3 + 1] = sx0 * Math.sin(tZs) + sy1 * Math.cos(tZs) + pr * Math.cos(pPhi);
            out[i * 3 + 2] = sz1 + pr * Math.sin(pPhi) * Math.sin(pTh);
          }
        }
        return out;
      }

      if (shape === "daw-workspace") {
        // 3D DAW töökoht: lai monitor ajajoone ja helilainega + 2 stuudiomonitori (vasak/parem) + MIDI klaviatuur/mikserlaud
        function dawBox(idx, cx, cy, cz, wx, wy, wz) {
          var e = Math.floor(rng() * 12);
          var t = rng() - 0.5;
          var x0 = cx, y0 = cy, z0 = cz;
          if (e < 4) { x0 += t * wx; y0 += (e & 1 ? 0.5 : -0.5) * wy; z0 += (e & 2 ? 0.5 : -0.5) * wz; }
          else if (e < 8) { y0 += t * wy; x0 += (e & 1 ? 0.5 : -0.5) * wx; z0 += (e & 2 ? 0.5 : -0.5) * wz; }
          else { z0 += t * wz; x0 += (e & 1 ? 0.5 : -0.5) * wx; y0 += (e & 2 ? 0.5 : -0.5) * wy; }
          out[idx * 3] = x0 + (rng() - 0.5) * 0.006;
          out[idx * 3 + 1] = y0 + (rng() - 0.5) * 0.006;
          out[idx * 3 + 2] = z0 + (rng() - 0.5) * 0.006;
        }
        var dMonEnd = Math.floor(MAIN_COUNT * 0.48);
        var dSpkEnd = Math.floor(MAIN_COUNT * 0.74);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < dMonEnd) {
            if (rng() < 0.36) {
              dawBox(i, 0.0, 0.22, -0.10, 1.06, 0.56, 0.05);
            } else if (rng() < 0.72) {
              var lane = Math.floor(rng() * 5);
              var ly = 0.02 + lane * 0.095;
              out[i * 3] = (rng() - 0.5) * 0.92;
              out[i * 3 + 1] = ly + (rng() - 0.5) * 0.015;
              out[i * 3 + 2] = -0.07;
            } else {
              var wxA = (rng() - 0.5) * 0.92;
              out[i * 3] = wxA;
              out[i * 3 + 1] = 0.22 + Math.sin(wxA * 18.0) * 0.09 * Math.cos(wxA * 2.1);
              out[i * 3 + 2] = -0.05;
            }
          } else if (i < dSpkEnd) {
            var sSide = i % 2 === 0 ? -1 : 1;
            var sCx = sSide * 0.76;
            if (rng() < 0.56) {
              dawBox(i, sCx, 0.18, 0.0, 0.28, 0.42, 0.24);
            } else {
              ang = rng() * Math.PI * 2;
              var wR = (rng() < 0.65) ? 0.088 : 0.042;
              var wY = (wR > 0.06) ? 0.10 : 0.29;
              out[i * 3] = sCx + Math.cos(ang) * wR;
              out[i * 3 + 1] = wY + Math.sin(ang) * wR;
              out[i * 3 + 2] = 0.125;
            }
          } else {
            if (rng() < 0.42) {
              dawBox(i, 0.0, -0.22, 0.08, 1.82, 0.04, 0.58);
            } else {
              var kIdx = Math.floor(rng() * 14);
              out[i * 3] = -0.52 + kIdx * 0.08 + (rng() - 0.5) * 0.015;
              out[i * 3 + 1] = -0.17 + (rng() - 0.5) * 0.015;
              out[i * 3 + 2] = 0.22 + (rng() - 0.5) * 0.16;
            }
          }
        }
        return out;
      }

      if (shape === "graphic-design") {
        // Puhas, terav 3D sulepea (Pen Tool Nib) + kuldlõike vektorkaared ja ankurpunktid (ilma liigse taustamürata!)
        var nibEnd = Math.floor(MAIN_COUNT * 0.56);
        var curveEnd = Math.floor(MAIN_COUNT * 0.84);
        var nibOut = sampleExtruded3D(function (octx, ow, oh) {
          var cx = ow * 0.5, cy = oh * 0.5;
          octx.lineWidth = 14;
          octx.lineJoin = "round";
          octx.lineCap = "round";
          // Klassikaline vektor-sulepea ots
          octx.beginPath();
          octx.moveTo(cx, cy - 138);
          octx.lineTo(cx + 76, cy - 16);
          octx.lineTo(cx + 44, cy + 78);
          octx.lineTo(cx - 44, cy + 78);
          octx.lineTo(cx - 76, cy - 16);
          octx.closePath();
          octx.stroke();
          // Sulepea alusplaat
          octx.strokeRect(cx - 52, cy + 88, 104, 34);
          // Keskjoon ja silm
          octx.beginPath();
          octx.moveTo(cx, cy - 134);
          octx.lineTo(cx, cy - 18);
          octx.stroke();
          octx.beginPath();
          octx.arc(cx, cy - 6, 17, 0, Math.PI * 2);
          octx.stroke();
        }, nibEnd, 0.52, 0.64, 0.16, 400, 400, 0.02, 0.52);
        for (i = 0; i < nibEnd * 3; i++) out[i] = nibOut[i];

        // Terav Bezier vektorikõver + käepidemed ümber sulepea
        for (i = nibEnd; i < curveEnd; i++) {
          var tb = rng(), mt = 1 - tb;
          var bx0 = -0.92, by0 = -0.30, bx1 = -0.42, by1 = 0.68, bx2 = 0.42, by2 = 0.68, bx3 = 0.92, by3 = -0.30;
          out[i * 3] = mt*mt*mt*bx0 + 3*mt*mt*tb*bx1 + 3*mt*tb*tb*bx2 + tb*tb*tb*bx3 + (rng() - 0.5) * 0.008;
          out[i * 3 + 1] = mt*mt*mt*by0 + 3*mt*mt*tb*by1 + 3*mt*tb*tb*by2 + tb*tb*tb*by3 + (rng() - 0.5) * 0.008;
          out[i * 3 + 2] = -0.06 + (rng() - 0.5) * 0.015;
        }

        // Puhas sulepea + Bezier kaar (ILMA väikeste "o" mummudeta!) + roheline #cee49f ring taustal + crop-mark nurgaraamid
        for (i = curveEnd; i < MAIN_COUNT; i++) {
          var subG = i % 10;
          if (subG < 7) {
            // Tihedam kuldlõike / disaini ring tagaplaanil (roheline #cee49f)
            var gAng = rng() * Math.PI * 2.0;
            out[i * 3] = Math.cos(gAng) * 0.62;
            out[i * 3 + 1] = Math.sin(gAng) * 0.54;
            out[i * 3 + 2] = -0.14;
          } else {
            // 4 täpset graafikadisaini crop-mark nurgaraami
            var cIdx = i % 4;
            var sxC = (cIdx % 2 === 0 ? -1.0 : 1.0);
            var syC = (cIdx < 2 ? 1.0 : -1.0);
            var tCr = rng() * 0.18;
            var isHor = (Math.floor(i / 4) % 2 === 0);
            out[i * 3] = sxC * (isHor ? (1.06 - tCr) : 1.06);
            out[i * 3 + 1] = syC * (isHor ? 0.64 : (0.64 - tCr));
            out[i * 3 + 2] = -0.08;
          }
        }
        return out;
      }

      if (shape === "fitness-barbell") {
        // Kuldne 3D olümpiakang + väike punane particle-süda ja pulsi joon kangi keskel kohal
        var barEnd = Math.floor(MAIN_COUNT * 0.22);
        var plateEnd = Math.floor(MAIN_COUNT * 0.78);
        var heartEnd = Math.floor(MAIN_COUNT * 0.90);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < barEnd) {
            ang = rng() * Math.PI * 2;
            var bx = (rng() - 0.5) * 2.18;
            var isCollar = Math.abs(Math.abs(bx) - 0.54) < 0.036;
            var isSleeve = Math.abs(bx) > 0.54;
            var barR = isCollar ? 0.072 : (isSleeve ? 0.046 : 0.030);
            out[i * 3] = bx;
            out[i * 3 + 1] = Math.cos(ang) * barR;
            out[i * 3 + 2] = Math.sin(ang) * barR;
          } else if (i < plateEnd) {
            var pSide = (i % 2 === 0) ? -1 : 1;
            var pTier = i % 3;
            var pX = pSide * (0.64 + pTier * 0.135);
            var pRad = pTier === 0 ? 0.44 : (pTier === 1 ? 0.36 : 0.27);
            var pThick = 0.075;
            ang = rng() * Math.PI * 2;
            var rpPick = rng();
            var radF;
            if (rpPick < 0.46) { radF = pRad; }
            else if (rpPick < 0.62) { radF = pRad * 0.76; }
            else if (rpPick < 0.76) { radF = 0.085; }
            else { radF = 0.085 + Math.sqrt(rng()) * (pRad - 0.085); }
            var zEdge = (rpPick < 0.46) ? (rng() - 0.5) * pThick : ((i % 4 < 2 ? 0.5 : -0.5) * pThick);
            out[i * 3] = pX + zEdge + (rng() - 0.5) * 0.005;
            out[i * 3 + 1] = Math.cos(ang) * radF;
            out[i * 3 + 2] = Math.sin(ang) * radF;
          } else if (i < heartEnd) {
            // Väike punane 3D süda kangi keskel kohal (y ~ 0.34, pisut väiksem)
            var tHrt = rng() * Math.PI * 2.0;
            var hScale = 0.0082;
            var hx = 16.0 * Math.pow(Math.sin(tHrt), 3) * hScale;
            var hy = (13.0 * Math.cos(tHrt) - 5.0 * Math.cos(2.0 * tHrt) - 2.0 * Math.cos(3.0 * tHrt) - Math.cos(4.0 * tHrt)) * hScale;
            out[i * 3] = hx + (rng() - 0.5) * 0.009;
            out[i * 3 + 1] = 0.34 + hy + (rng() - 0.5) * 0.009;
            out[i * 3 + 2] = (rng() - 0.5) * 0.036;
          } else {
            // Väike punane pulsi / EKG joon mõlemalt poolt südant
            var sideP = (i % 2 === 0) ? -1.0 : 1.0;
            var uP = rng();
            var px = sideP * (0.15 + uP * 0.25);
            var py = 0.33;
            if (uP > 0.25 && uP < 0.36) py += ((uP - 0.25) / 0.11) * -0.035;
            else if (uP >= 0.36 && uP < 0.48) py += -0.035 + ((uP - 0.36) / 0.12) * 0.15;
            else if (uP >= 0.48 && uP < 0.60) py += 0.115 - ((uP - 0.48) / 0.12) * 0.175;
            else if (uP >= 0.60 && uP < 0.72) py += -0.06 + ((uP - 0.60) / 0.12) * 0.06;
            out[i * 3] = px;
            out[i * 3 + 1] = py + (rng() - 0.5) * 0.007;
            out[i * 3 + 2] = (rng() - 0.5) * 0.012;
          }
          out[i * 3] *= 1.08;
          out[i * 3 + 1] *= 1.08;
          out[i * 3 + 2] *= 1.08;
        }
        return out;
      }

      if (shape === "ha-var-1") {
        // Koduautomaatika Variant 1: 3D isomeetriline nutikodu kuupmaja + katuseantenn + 2 signaalikaart
        var nCube = Math.floor(MAIN_COUNT * 0.64);
        var nAnt = Math.floor(MAIN_COUNT * 0.74);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nCube) {
            var eH = i % 12;
            var tH1 = rng();
            var hw1 = 0.38, hh1 = 0.28, hd1 = 0.34;
            if (eH < 4) {
              out[i * 3] = -hw1 + tH1 * 2 * hw1;
              out[i * 3 + 1] = (eH < 2 ? hh1 : -hh1);
              out[i * 3 + 2] = (eH % 2 === 0 ? hd1 : -hd1);
            } else if (eH < 8) {
              out[i * 3] = (eH % 2 === 0 ? -hw1 : hw1);
              out[i * 3 + 1] = -hh1 + tH1 * 2 * hh1;
              out[i * 3 + 2] = (eH < 6 ? hd1 : -hd1);
            } else {
              out[i * 3] = (eH % 2 === 0 ? -hw1 : hw1);
              out[i * 3 + 1] = (eH < 10 ? hh1 : -hh1);
              out[i * 3 + 2] = -hd1 + tH1 * 2 * hd1;
            }
            out[i * 3 + 1] -= 0.14;
          } else if (i < nAnt) {
            out[i * 3] = (rng() - 0.5) * 0.016;
            out[i * 3 + 1] = 0.14 + rng() * 0.28;
            out[i * 3 + 2] = (rng() - 0.5) * 0.016;
          } else {
            var rRing = (i % 2 === 0) ? 0.26 : 0.44;
            var aRing = rng() * Math.PI * 2.0;
            out[i * 3] = Math.cos(aRing) * rRing;
            out[i * 3 + 1] = 0.44 + (rng() - 0.5) * 0.02;
            out[i * 3 + 2] = Math.sin(aRing) * rRing;
          }
        }
        return out;
      }

      if (shape === "ha-var-2") {
        // Koduautomaatika Variant 2: keskne nutisõlm (Hub) + 6 ühendatud andurisõlme (temp, uks, liikumine, energia, valgus, relee)
        var nHub = Math.floor(MAIN_COUNT * 0.28);
        var nSpoke = Math.floor(MAIN_COUNT * 0.62);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nHub) {
            phi = Math.acos(1 - 2 * rng());
            theta = rng() * Math.PI * 2;
            var rh = 0.18 + (rng() - 0.5) * 0.02;
            out[i * 3] = Math.sin(phi) * Math.cos(theta) * rh;
            out[i * 3 + 1] = Math.cos(phi) * rh;
            out[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rh;
          } else if (i < nSpoke) {
            var spIdx = i % 6;
            var spAng = (spIdx / 6.0) * Math.PI * 2.0;
            var spT = 0.20 + rng() * 0.54;
            out[i * 3] = Math.cos(spAng) * spT;
            out[i * 3 + 1] = Math.sin(spAng) * spT * 0.78;
            out[i * 3 + 2] = Math.sin(spAng * 2.0) * 0.16;
          } else {
            var ndIdx = i % 6;
            var ndAng = (ndIdx / 6.0) * Math.PI * 2.0;
            var nx = Math.cos(ndAng) * 0.76;
            var ny = Math.sin(ndAng) * 0.76 * 0.78;
            var nz = Math.sin(ndAng * 2.0) * 0.16;
            var rN = rng() * 0.085;
            var pP = Math.acos(1 - 2 * rng()), tP = rng() * Math.PI * 2;
            out[i * 3] = nx + Math.sin(pP) * Math.cos(tP) * rN;
            out[i * 3 + 1] = ny + Math.cos(pP) * rN;
            out[i * 3 + 2] = nz + Math.sin(pP) * Math.sin(tP) * rN;
          }
        }
        return out;
      }

      if (shape === "ha-var-3") {
        // Koduautomaatika Variant 3: minimalistlik 3D targa kodu põhiplaan koos anduripunktidega
        var nWalls = Math.floor(MAIN_COUNT * 0.78);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nWalls) {
            var wIdx = i % 7;
            var tWl = rng();
            if (wIdx === 0) { out[i * 3] = -0.82 + tWl * 1.64; out[i * 3 + 1] = 0.42; }
            else if (wIdx === 1) { out[i * 3] = -0.82 + tWl * 1.64; out[i * 3 + 1] = -0.42; }
            else if (wIdx === 2) { out[i * 3] = -0.82; out[i * 3 + 1] = -0.42 + tWl * 0.84; }
            else if (wIdx === 3) { out[i * 3] = 0.82; out[i * 3 + 1] = -0.42 + tWl * 0.84; }
            else if (wIdx === 4) { out[i * 3] = -0.18; out[i * 3 + 1] = -0.42 + tWl * 0.84; }
            else if (wIdx === 5) { out[i * 3] = -0.18 + tWl * 1.00; out[i * 3 + 1] = 0.04; }
            else { out[i * 3] = 0.34; out[i * 3 + 1] = -0.42 + tWl * 0.46; }
            out[i * 3 + 2] = (rng() - 0.5) * 0.14;
          } else {
            var rPts = [[-0.50, 0.0], [0.32, 0.24], [0.08, -0.20], [0.58, -0.20]];
            var rp = rPts[i % 4];
            var ra = rng() * Math.PI * 2.0;
            var rr = rng() * 0.075;
            out[i * 3] = rp[0] + Math.cos(ra) * rr;
            out[i * 3 + 1] = rp[1] + Math.sin(ra) * rr;
            out[i * 3 + 2] = (rng() - 0.5) * 0.04;
          }
        }
        return out;
      }

      if (shape === "smart-home") {
        // Ruumiline 3D Home Assistant logo: sügav 3D sinine (#41bdf5) maja (z: -0.34..-0.05) + puhas valge 3-haruline puu & sõlmed ees (z: 0.07..0.11)
        var haVerts = [
          [0.00, 0.62],
          [0.66, 0.04],
          [0.47, 0.04],
          [0.47, -0.56],
          [-0.47, -0.56],
          [-0.47, 0.04],
          [-0.66, 0.04]
        ];
        var haLens = [];
        var haTotalLen = 0;
        var eIdx, v0, v1, dxE, dyE, segLen;
        for (eIdx = 0; eIdx < haVerts.length; eIdx++) {
          v0 = haVerts[eIdx];
          v1 = haVerts[(eIdx + 1) % haVerts.length];
          segLen = Math.hypot(v1[0] - v0[0], v1[1] - v0[1]);
          haLens.push(segLen);
          haTotalLen += segLen;
        }
        function sampleHouseEdgePt(uPos) {
          var dist = uPos * haTotalLen;
          var acc = 0;
          for (var k = 0; k < haVerts.length; k++) {
            if (dist <= acc + haLens[k] || k === haVerts.length - 1) {
              var localU = (dist - acc) / Math.max(0.0001, haLens[k]);
              var a = haVerts[k];
              var b = haVerts[(k + 1) % haVerts.length];
              return [a[0] + (b[0] - a[0]) * localU, a[1] + (b[1] - a[1]) * localU];
            }
            acc += haLens[k];
          }
          return [0, 0];
        }
        var zFront = -0.05;
        var zBack = -0.34;
        var nFront = Math.floor(MAIN_COUNT * 0.25);
        var nBack = nFront + Math.floor(MAIN_COUNT * 0.14);
        var nPillars = nBack + Math.floor(MAIN_COUNT * 0.13);
        var nRibs = nPillars + Math.floor(MAIN_COUNT * 0.08);
        var nSides = nRibs + Math.floor(MAIN_COUNT * 0.08);
        var hPt;
        for (i = 0; i < nSides; i++) {
          if (i < nFront) {
            hPt = sampleHouseEdgePt(rng());
            out[i * 3] = hPt[0] + (rng() - 0.5) * 0.008;
            out[i * 3 + 1] = hPt[1] + (rng() - 0.5) * 0.008;
            out[i * 3 + 2] = zFront + (rng() - 0.5) * 0.008;
          } else if (i < nBack) {
            hPt = sampleHouseEdgePt(rng());
            out[i * 3] = hPt[0] + (rng() - 0.5) * 0.009;
            out[i * 3 + 1] = hPt[1] + (rng() - 0.5) * 0.009;
            out[i * 3 + 2] = zBack + (rng() - 0.5) * 0.009;
          } else if (i < nPillars) {
            var pCorner = haVerts[i % haVerts.length];
            var tzP = rng();
            out[i * 3] = pCorner[0] + (rng() - 0.5) * 0.007;
            out[i * 3 + 1] = pCorner[1] + (rng() - 0.5) * 0.007;
            out[i * 3 + 2] = zBack + tzP * (zFront - zBack);
          } else if (i < nRibs) {
            var ribZ = (i % 2 === 0) ? (zBack + (zFront - zBack) * 0.34) : (zBack + (zFront - zBack) * 0.67);
            hPt = sampleHouseEdgePt(rng());
            out[i * 3] = hPt[0] + (rng() - 0.5) * 0.008;
            out[i * 3 + 1] = hPt[1] + (rng() - 0.5) * 0.008;
            out[i * 3 + 2] = ribZ + (rng() - 0.5) * 0.008;
          } else {
            // Õrn poolläbipaistev täide külgseintel ja katusel, esiosa jääb puhtaks
            hPt = sampleHouseEdgePt(rng());
            out[i * 3] = hPt[0] + (rng() - 0.5) * 0.006;
            out[i * 3 + 1] = hPt[1] + (rng() - 0.5) * 0.006;
            out[i * 3 + 2] = zBack + rng() * (zFront - zBack);
          }
        }
        // Esikihis hõljuv puhas valge 3-haruline Home Assistant puu & 3 rõngassõlme (z: 0.07..0.11)
        var nTree = MAIN_COUNT - nSides;
        var treeSegs = [
          [0.00, -0.55, 0.00, 0.17, 0.028],
          [0.00, -0.23, -0.23, -0.02, 0.024],
          [0.00, -0.10, 0.23, 0.10, 0.024]
        ];
        var treeNodes = [
          [0.00, 0.26, 0.092],
          [-0.29, 0.04, 0.076],
          [0.29, 0.16, 0.076]
        ];
        var nSegsEnd = nSides + Math.floor(nTree * 0.54);
        for (i = nSides; i < MAIN_COUNT; i++) {
          var zT = 0.09 + ((i % 2 === 0 ? 1 : -1) * 0.014) + (rng() - 0.5) * 0.010;
          if (i < nSegsEnd) {
            var sg = treeSegs[(i % 10 < 5) ? 0 : ((i % 2 === 0) ? 1 : 2)];
            dxE = sg[2] - sg[0];
            dyE = sg[3] - sg[1];
            segLen = Math.hypot(dxE, dyE);
            var nx = -dyE / segLen;
            var ny = dxE / segLen;
            var uS = rng();
            var sidePick = rng();
            var offN = (sidePick < 0.72) ? ((sidePick < 0.36 ? 1 : -1) * sg[4]) : ((rng() - 0.5) * sg[4] * 1.6);
            out[i * 3] = sg[0] + dxE * uS + nx * offN;
            out[i * 3 + 1] = sg[1] + dyE * uS + ny * offN;
            out[i * 3 + 2] = zT;
          } else {
            var nd = treeNodes[i % 3];
            var angN = rng() * Math.PI * 2.0;
            var rPick = rng();
            var rN = (rPick < 0.68) ? nd[2] : ((rPick < 0.88) ? (nd[2] * 0.58) : (nd[2] * Math.sqrt(rng()) * 0.90));
            out[i * 3] = nd[0] + Math.cos(angN) * rN;
            out[i * 3 + 1] = nd[1] + Math.sin(angN) * rN;
            out[i * 3 + 2] = zT;
          }
        }
        return out;
      }

      if (shape === "hobbies-audio") {
        var cols = Math.floor(Math.sqrt(PARTICLE_COUNT * 2.2));
        var rows = Math.ceil(PARTICLE_COUNT / cols);
        for (i = 0; i < PARTICLE_COUNT; i++) {
          var c = i % cols;
          var rw = Math.floor(i / cols);
          out[i * 3] = ((c / Math.max(1, cols - 1)) - 0.5) * 2.15;
          out[i * 3 + 1] = (rng() - 0.5) * 0.02;
          out[i * 3 + 2] = ((rw / Math.max(1, rows - 1)) - 0.5) * 1.15;
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "design-mechanics") {
        // Detailne 3D sisepõlemismootor (inline-4): plokk & karter + 4 liikuvat ORANŽI kolbi koos kepsudega + süüteküünlad + klapikambrikaas + 4-toruline sisselaskekollektor + rihmaratas & kett
        var nBlock = Math.floor(MAIN_COUNT * 0.24);
        var nPist = Math.floor(MAIN_COUNT * 0.50);
        var nCover = Math.floor(MAIN_COUNT * 0.64);
        var nIntake = Math.floor(MAIN_COUNT * 0.80);
        var nTiming = Math.floor(MAIN_COUNT * 0.91);
        for (i = 0; i < MAIN_COUNT; i++) {
          if (i < nBlock) {
            // Mootoriplokk ja kitsam karteripõhi
            var eM = i % 16;
            var tM = rng();
            var mw = 0.86, mh1 = -0.34, mh2 = 0.16, md = 0.24;
            if (eM < 4) {
              out[i * 3] = -mw + tM * 2 * mw;
              out[i * 3 + 1] = (eM < 2 ? mh1 : mh2);
              out[i * 3 + 2] = (eM % 2 === 0 ? md : -md);
            } else if (eM < 8) {
              out[i * 3] = (eM % 2 === 0 ? -mw : mw);
              out[i * 3 + 1] = mh1 + tM * (mh2 - mh1);
              out[i * 3 + 2] = (eM < 6 ? md : -md);
            } else if (eM < 12) {
              out[i * 3] = (eM % 2 === 0 ? -mw : mw);
              out[i * 3 + 1] = (eM < 10 ? mh1 : mh2);
              out[i * 3 + 2] = -md + tM * 2 * md;
            } else {
              // Karteripõhi (sump) all
              var sw = 0.72, sh = -0.50, sd = 0.18;
              var se = eM - 12;
              if (se < 2) { out[i * 3] = -sw + tM * 2 * sw; out[i * 3 + 1] = sh; out[i * 3 + 2] = (se === 0 ? sd : -sd); }
              else { out[i * 3] = (se === 2 ? -sw : sw); out[i * 3 + 1] = sh + tM * (mh1 - sh); out[i * 3 + 2] = (rng() > 0.5 ? sd : -sd); }
            }
          } else if (i < nPist) {
            // 4 IDENTSET terviklikku oranži kolbi koos kepsudega (ei ole i%4 kokkupõrget!)
            var cIdx = i % 4;
            var pPart = Math.floor(i / 4) % 5;
            var cxM = -0.54 + cIdx * 0.36;
            var pistonOff = (cIdx === 0 || cIdx === 3) ? 0.06 : -0.06;
            var angP = rng() * Math.PI * 2.0;
            if (pPart === 0) {
              // Keps
              out[i * 3] = cxM + (rng() - 0.5) * 0.032;
              out[i * 3 + 1] = -0.34 + rng() * (0.16 + pistonOff);
              out[i * 3 + 2] = (rng() - 0.5) * 0.032;
            } else if (pPart === 1) {
              // Kolvikrooni tasapind (üleval)
              var rTop = Math.sqrt(rng()) * 0.112;
              out[i * 3] = cxM + Math.cos(angP) * rTop;
              out[i * 3 + 1] = 0.00 + pistonOff;
              out[i * 3 + 2] = Math.sin(angP) * rTop;
            } else {
              // Terviklik silindriline kolvikest + 2 surverõngast
              out[i * 3] = cxM + Math.cos(angP) * 0.112;
              out[i * 3 + 1] = -0.18 + pistonOff + rng() * 0.18;
              out[i * 3 + 2] = Math.sin(angP) * 0.112;
            }
          } else if (i < nCover) {
            // Ümar ribidega klapikambrikaas + 4 süüteküünla / pooli torni
            if (i % 5 === 0) {
              var spIdx = i % 4;
              out[i * 3] = -0.54 + spIdx * 0.36 + (rng() - 0.5) * 0.035;
              out[i * 3 + 1] = 0.36 + rng() * 0.13;
              out[i * 3 + 2] = (rng() - 0.5) * 0.035;
            } else {
              var tCv = rng();
              var zRow = ((i % 4) / 3.0 - 0.5) * 0.38;
              out[i * 3] = -0.84 + tCv * 1.68;
              out[i * 3 + 1] = 0.22 + Math.cos(zRow * 4.2) * 0.14;
              out[i * 3 + 2] = zRow;
            }
          } else if (i < nIntake) {
            // 4 kaarduvat sisselaskekollektori toru esiküljel
            if (i % 5 === 0) {
              var aPl = rng() * Math.PI * 2.0;
              out[i * 3] = -0.68 + rng() * 1.36;
              out[i * 3 + 1] = 0.28 + Math.sin(aPl) * 0.065;
              out[i * 3 + 2] = 0.42 + Math.cos(aPl) * 0.065;
            } else {
              var inIdx = i % 4;
              var ix = -0.54 + inIdx * 0.36;
              var aIn = rng() * Math.PI * 0.85;
              out[i * 3] = ix + (rng() - 0.5) * 0.025;
              out[i * 3 + 1] = 0.26 + Math.sin(aIn) * 0.20;
              out[i * 3 + 2] = 0.18 + Math.cos(aIn) * 0.24;
            }
          } else if (i < nTiming) {
            // Väntvõlli rihmaratas + nukaratas + hammasrihma kontuur vasakul
            var tBl = rng();
            if (i % 3 === 0) {
              var aPul = rng() * Math.PI * 2.0;
              out[i * 3] = -0.96 + (rng() - 0.5) * 0.04;
              out[i * 3 + 1] = -0.22 + Math.sin(aPul) * 0.18;
              out[i * 3 + 2] = Math.cos(aPul) * 0.18;
            } else if (i % 3 === 1) {
              var aCam = rng() * Math.PI * 2.0;
              out[i * 3] = -0.96 + (rng() - 0.5) * 0.04;
              out[i * 3 + 1] = 0.22 + Math.sin(aCam) * 0.14;
              out[i * 3 + 2] = Math.cos(aCam) * 0.14;
            } else {
              out[i * 3] = -0.96 + (rng() - 0.5) * 0.03;
              out[i * 3 + 1] = -0.22 + tBl * 0.44;
              out[i * 3 + 2] = (i % 2 === 0 ? 1 : -1) * (0.18 - tBl * 0.04);
            }
          } else {
            // 4-toruline väljalaskekollektor tagaküljel
            var exIdx = i % 4;
            var exX = -0.54 + exIdx * 0.36;
            out[i * 3] = exX + (rng() - 0.5) * 0.03;
            out[i * 3 + 1] = 0.08 - rng() * 0.22;
            out[i * 3 + 2] = -0.26 - rng() * 0.16;
          }
        }
        return out;
      }

      // Kontakt ("halo"): kompaktsem ja 20% väiksem 3D signaalilainete & raadiokaarte horisont
      var haloScale = 0.80;
      var waveEnd = Math.floor(MAIN_COUNT * 0.68);
      for (i = 0; i < MAIN_COUNT; i++) {
        if (i < waveEnd) {
          var lane = i % 3;
          u = rng();
          var wx = (u - 0.5) * 2.35;
          var phase = lane * 1.15;
          var wy = Math.sin(u * Math.PI * 3.0 + phase) * (0.17 - lane * 0.03) + (lane - 1) * 0.15;
          var wz = Math.cos(u * Math.PI * 2.0 + phase) * 0.18 + (rng() - 0.5) * 0.025;
          out[i * 3] = wx * haloScale;
          out[i * 3 + 1] = (wy + (rng() - 0.5) * 0.012) * haloScale;
          out[i * 3 + 2] = wz * haloScale;
        } else {
          var ringIdx = i % 3;
          var rRad = 0.30 + ringIdx * 0.28;
          ang = (rng() - 0.5) * Math.PI * 0.80;
          out[i * 3] = Math.sin(ang) * rRad * 1.65 * haloScale;
          out[i * 3 + 1] = ((Math.cos(ang) * rRad - 0.20) * 0.65 + (rng() - 0.5) * 0.012) * haloScale;
          out[i * 3 + 2] = (rng() - 0.5) * 0.10 * haloScale;
        }
      }
      return out;
    }

    setTimeout(function () {
      ["systems-backbone", "learning-growth", "comp5-4", "overview-halo", "hospital-ha", "dw10-1", "dlab15-1", "ha-house-only", "github-logo", "hw10-4", "tree", "vlan10-7", "linux-terminal", "code5-5", "ai-agents", "smart-home", "hobbies-audio", "daw-workspace", "graphic-design", "design-mechanics", "fitness-barbell", "halo"].forEach(function (sh) {
        buildShape3D(sh);
      });
    }, 320);

    function setWebGLTargets(newShape, newLift, instant, isCategorySwitch, goingDown, isReturnHome) {
      if ((newShape === "monogram" || newShape === "loader-space") && currentIndex !== 0 && slidesData[currentIndex] && slidesData[currentIndex].shape) {
        newShape = slidesData[currentIndex].shape;
      }
      var nextArr = buildShape3D(newShape);
      var nextMode = modeForShape(newShape);
      if (instant || prefersReduced) {
        arrFrom.set(nextArr);
        arrTo.set(nextArr);
        fromMode = nextMode;
        toMode = nextMode;
        fromObjLift = newLift;
        toObjLift = newLift;
        morphProgress = 1.0;
        morphCategoryWarp = 0.0;
      } else {
        var tCur = Math.max(0, Math.min(1, morphProgress));
        var eCur = tCur * tCur * tCur * (tCur * (tCur * 6 - 15) + 10);
        for (var k = 0; k < arrFrom.length; k++) {
          arrFrom[k] = arrFrom[k] + (arrTo[k] - arrFrom[k]) * eCur;
        }
        arrTo.set(nextArr);
        fromMode = eCur > 0.5 ? toMode : fromMode;
        fromObjLift = fromObjLift + (toObjLift - fromObjLift) * eCur;
        toMode = nextMode;
        toObjLift = newLift;
        morphProgress = 0.0;
        morphDuration = isReturnHome ? 1.85 : (isCategorySwitch ? 1.38 : 1.12);
        morphDir = goingDown ? 1.0 : -1.0;
        morphCategoryWarp = isReturnHome ? 1.35 : (isCategorySwitch ? 1.0 : 0.0);
      }
      currentMode = nextMode;
      if (gl && glProgram) {
        gl.bindBuffer(gl.ARRAY_BUFFER, bufFrom);
        gl.bufferData(gl.ARRAY_BUFFER, arrFrom, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufTo);
        gl.bufferData(gl.ARRAY_BUFFER, arrTo, gl.DYNAMIC_DRAW);
      }
    }

    var SLIDE_SLUGS = [
      "",
      "kes-ma-olen",
      "kuidas-ma-opin-ja-tootan",
      "mida-olen-vocos-oppinud",
      "majutuskeskkonna-riistvara",
      "windows-serverid",
      "linux-serverid",
      "arvutivorgud-vlan",
      "skriptimine",
      "majutuskeskkonna-loputoo",
      "docker-webgl",
      "kodulabor-ai",
      "github-projektid",
      "llm-agendid",
      "dante-helivorgud",
      "muusika-helidisain",
      "koduautomaatika",
      "graafika-veebidisain",
      "tehnika-automaatika",
      "tervis-joutreening",
      "kontakt"
    ];

    function slideIndexFromHash(h) {
      var clean = String(h || "").replace(/^#\/?/, "").toLowerCase().trim();
      if (!clean || clean === "avaleht") return 0;
      if (clean === "projektid") return workOffset;
      if (clean === "ulevaade") return 3;
      for (var si = 1; si < SLIDE_SLUGS.length; si++) {
        if (SLIDE_SLUGS[si] === clean) return si;
      }
      return -1;
    }

    function applySlide(index, instant) {
      closeSidePanel();
      var myGen = ++slideGen;
      if (textSwapTimer) {
        clearTimeout(textSwapTimer);
        textSwapTimer = null;
      }
      var prevIndex = currentIndex;
      currentIndex = Math.max(0, Math.min(slidesData.length - 1, index));
      if (window.history && window.history.replaceState) {
        var nextSlug = SLIDE_SLUGS[currentIndex] || "";
        var nextUrl = nextSlug ? ("#" + nextSlug) : (window.location.pathname + window.location.search);
        if ((window.location.hash || "") !== (nextSlug ? ("#" + nextSlug) : "")) {
          try { window.history.replaceState(null, "", nextUrl); } catch (eHist) {}
        }
      }
      slideEnteredAt = performance.now();
      var slide = slidesData[currentIndex];
      var isWork = slide.section === "work";
      activeShape = slide.shape || "monogram";

      var prevSlide = slidesData[prevIndex];
      var categoryChanged = Boolean(prevSlide && (prevSlide.section !== slide.section || prevSlide.group !== slide.group));
      var goingDown = currentIndex >= prevIndex;

      if (catCurtainEl) {
        catCurtainEl.classList.remove("is-active");
        if (catCurtainTimer) clearTimeout(catCurtainTimer);
      }

      var isSlideToneLight = false;
      stage.classList.remove("is-slide-light");
      document.body.classList.remove("is-stage-light-slide");
      enforceDarkTheme();

      var slideAccentHex = slide.color || "#cee49f";
      stage.style.setProperty("--slide-accent", slideAccentHex);
      if (slide.bg) stage.style.setProperty("--stage-bg", slide.bg);
      if (centerWrap) {
        centerWrap.classList.toggle("is-dir-down", goingDown);
        centerWrap.classList.toggle("is-dir-up", !goingDown);
      }
      if (heroSubEl) heroSubEl.classList.toggle("is-hidden", currentIndex !== 0);

      if (currentIndex !== 0 && loaderOn > 0.0) {
        loaderOn = 0.0;
        loaderExiting = true;
        if (window.vocoRevealChrome) window.vocoRevealChrome();
      }

      var isTopLayout = slide.layout === "top";
      var isSplitLayout = slide.layout === "split";
      var isCenterLayout = slide.layout === "center";
      var isOverviewLayout = slide.layout === "overview";
      var isIntroBottom = Boolean(slide.introBottom);
      targetObjLift = (isSplitLayout ? 0.08 : (isTopLayout ? -0.68 : (isIntroBottom ? 0.72 : 0.70))) + (Number(slide.objLiftOffset) || 0);
      var shapeLiftForSlide = (activeShape === "monogram" || activeShape.indexOf("mono10-") === 0) ? 0.0 : targetObjLift;
      var heroCleanSwirl = currentIndex === 0 && !instant;
      var isReturnHome = heroCleanSwirl && prevIndex >= 1;
      setWebGLTargets(activeShape, shapeLiftForSlide, instant, heroCleanSwirl ? false : categoryChanged, heroCleanSwirl ? true : goingDown, isReturnHome);
      if (isReturnHome && shockwaveEl) {
        shockwaveEl.classList.remove("is-firing");
        void shockwaveEl.offsetWidth;
        shockwaveEl.classList.add("is-firing");
      }
      targetHasUI = (slide.title || slide.subtitle || isOverviewLayout) ? 1.0 : 0.0;
      targetFullBackdrop = slide.fullBackdrop ? 1.0 : 0.0;
      targetSlideLight = 0.0;
      targetUiSpawnY = isSplitLayout ? -0.52 : (isTopLayout ? 0.44 : -0.46);
      targetUiCenterY = isSplitLayout ? 0.16 : ((isCenterLayout || isOverviewLayout) ? 0.50 : (isTopLayout ? 0.72 : 0.30));
      if (instant) {
        currentObjLift = targetObjLift;
        currentUiCenterY = targetUiCenterY;
        currentFullBackdrop = targetFullBackdrop;
        lightModeSmooth = 0.0;
      }

      var isOvTone = activeShape === "overview-halo" || activeShape.indexOf("voco5-") === 0;
      var rgb = isOvTone
        ? (currentTheme() === "light" ? [140, 145, 138] : [168, 196, 132])
        : (slide.color ? hexToRgb(slide.color) : (currentTheme() === "light" ? [28, 26, 23] : [234, 237, 242]));
      targetColorA = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255];
      var rgbB = isOvTone
        ? (currentTheme() === "light" ? [120, 132, 118] : [214, 236, 168])
        : ((activeShape === "monogram" || activeShape.indexOf("mono10-") === 0 || activeShape === "systems-backbone" || activeShape === "learning-growth")
          ? (currentTheme() === "light" ? [56, 102, 46] : [206, 228, 159])
          : [Math.min(255, rgb[0] + 45), Math.min(255, rgb[1] + 45), Math.min(255, rgb[2] + 45)]);
      targetColorB = [rgbB[0] / 255, rgbB[1] / 255, rgbB[2] / 255];

      function updateCenterDom() {
        if (myGen !== slideGen) return;
        var hasCards = Array.isArray(slide.cards) && slide.cards.length > 0;
        var hasOverview = isOverviewLayout && Array.isArray(slide.overviewGroups) && slide.overviewGroups.length > 0;
        var hasActions = Array.isArray(slide.actions) && slide.actions.length > 0;
        if (centerWrap) {
          centerWrap.style.setProperty("--slide-accent", slideAccentHex);
          var hasAnyChoices = Array.isArray(slide.shapeChoices) && slide.shapeChoices.length > 0;
          centerWrap.classList.toggle("is-empty", !slide.title && !slide.subtitle && !hasCards && !hasOverview && !hasAnyChoices);
          centerWrap.classList.toggle("is-work", isWork);
          centerWrap.classList.toggle("has-cards", hasCards);
          centerWrap.classList.toggle("is-layout-top", isTopLayout);
          centerWrap.classList.toggle("is-layout-split", isSplitLayout);
          centerWrap.classList.toggle("is-layout-center", isCenterLayout);
          centerWrap.classList.toggle("is-layout-overview", isOverviewLayout);
          centerWrap.classList.toggle("is-scrollable-intro", Boolean(slide.scrollableIntro));
          if (slide.scrollableIntro) centerWrap.scrollTop = 0;
          centerWrap.classList.toggle("is-intro-bottom", isIntroBottom);
          centerWrap.classList.toggle("is-about-wide", Boolean(slide.about));
        }
        if (centerKicker) {
          centerKicker.hidden = !slide.kicker;
          centerKicker.textContent = slide.kicker || "";
        }
        if (slide.titleOpensSide && slide.caseData && centerTitleLink && centerTitleText && centerTitle) {
          centerTitle.hidden = true;
          centerTitleLink.hidden = false;
          centerTitleLink.setAttribute("href", "#detail");
          centerTitleLink.onclick = function (ev) {
            ev.preventDefault();
            openSidePanel(slide);
          };
          centerTitleText.innerHTML = slide.title || "";
        } else if (slide.url && centerTitleLink && centerTitleText && centerTitle) {
          centerTitle.hidden = true;
          centerTitleLink.hidden = false;
          centerTitleLink.onclick = null;
          centerTitleLink.setAttribute("href", slide.url);
          centerTitleText.innerHTML = slide.title || "";
        } else if (centerTitle && centerTitleLink) {
          centerTitleLink.hidden = true;
          centerTitleLink.onclick = null;
          centerTitle.hidden = !slide.title;
          centerTitle.innerHTML = slide.title || "";
        }
        if (centerSubtitle) {
          centerSubtitle.hidden = !slide.subtitle;
          centerSubtitle.textContent = slide.subtitle || "";
        }
        if (centerOverview) {
          if (hasOverview) {
            centerOverview.hidden = false;
            var colsHtml = "";
            var mcCards = [
              { num: "01", code: "KOOLI LÕPUTÖÖ", title: "Majutuskeskkonna lõputöö", meta: "28 VDI · HA · ~60s", desc: "Kriitiliste meditsiiniteenuste katastroofitaaste Proxmox VE 9.1 klastris ilma SAN-ita.", jump: 4, color: "#e88472" },
              { num: "02", code: "ISIKLIKUD PROJEKTID", title: "Oma pilv, 3D & AI", meta: "Docker · LLM · 5 repo", desc: "WebGL e-portfoolio, 24/7 Proxmox koduserver lokaalse AI-ga ja avalikud GitHubi tööriistad.", jump: 5, color: "#a89cf5" },
              { num: "03", code: "VOCO PÕHIVALDKONNAD", title: "Koolis omandatu", meta: "5 valdkonda", desc: "Serveririistvara, Windows, Linux, VLAN/DNS-võrgud ning Bash & PowerShell skriptimine.", jump: 8, color: "#6ecfb2" },
              { num: "04", code: "OSKUSED & HUVID", title: "Kogemus väljaspool kooli", meta: "AI · Dante · Stuudio", desc: "AI-agendid, koduautomaatika, Dante helivõrgud, muusika, disain, mehhaanika ja jõutreening.", jump: 13, color: "#cee49f" }
            ];
            mcCards.forEach(function (mc) {
              colsHtml +=
                '<button type="button" class="ov-mc-card" data-ov-jump="' + mc.jump + '" data-mc-color="' + mc.color + '">' +
                '<div class="ov-mc-top mono">' +
                '<span class="ov-mc-num">' + mc.num + '</span>' +
                '<span class="ov-mc-sep">/</span>' +
                '<span class="ov-mc-code">' + mc.code + '</span>' +
                '<span class="ov-mc-meta">' + mc.meta + '</span>' +
                '</div>' +
                '<h3 class="ov-mc-title">' + escHtml(mc.title) + '</h3>' +
                '<p class="ov-mc-desc">' + escHtml(mc.desc) + '</p>' +
                '<span class="ov-mc-arrow mono" aria-hidden="true">Ava peatükk →</span>' +
                '</button>';
            });
            centerOverview.innerHTML = '<div class="ov-mc-grid">' + colsHtml + '</div>';
            centerOverview.scrollTop = 0;
            centerOverview.querySelectorAll(".ov-mc-card").forEach(function (cardEl) {
              cardEl.addEventListener("mouseenter", function () {
                var cHex = cardEl.getAttribute("data-mc-color") || "#cee49f";
                var rgbMc = hexToRgb(cHex);
                targetColorA = [rgbMc[0] / 255, rgbMc[1] / 255, rgbMc[2] / 255];
                targetColorB = [Math.min(1, rgbMc[0] / 255 + 0.16), Math.min(1, rgbMc[1] / 255 + 0.16), Math.min(1, rgbMc[2] / 255 + 0.16)];
                if (stageGlow) stageGlow.style.setProperty("--glow-color", cHex);
                stage.style.setProperty("--slide-accent", cHex);
              });
              cardEl.addEventListener("mouseleave", function () {
                targetColorA = [78 / 255, 86 / 255, 82 / 255];
                targetColorB = [98 / 255, 112 / 255, 96 / 255];
                if (stageGlow) stageGlow.style.setProperty("--glow-color", "#cee49f");
                stage.style.setProperty("--slide-accent", "#cee49f");
              });
            });
            centerOverview.querySelectorAll("[data-ov-jump]").forEach(function (el) {
              el.addEventListener("click", function () {
                var jIdx = parseInt(el.getAttribute("data-ov-jump"), 10);
                var wantSide = el.getAttribute("data-ov-open-side") === "1";
                if (!isNaN(jIdx)) {
                  applySlide(jIdx, false);
                  if (wantSide && slidesData[jIdx] && slidesData[jIdx].caseData) {
                    setTimeout(function () { openSidePanel(slidesData[jIdx]); }, 340);
                  }
                }
              });
            });
            centerOverview.querySelectorAll("[data-ov-all-modules]").forEach(function (el) {
              el.addEventListener("click", function () {
                var donor = null;
                for (var di = 0; di < slidesData.length; di++) {
                  if (slidesData[di] && slidesData[di].altCaseData) { donor = slidesData[di]; break; }
                }
                if (donor && donor.altCaseData) openSidePanel(donor, donor.altCaseData);
              });
            });
          } else {
            centerOverview.hidden = true;
            centerOverview.innerHTML = "";
          }
        }
        if (centerCards) {
          if (hasCards) {
            centerCards.hidden = false;
            centerCards.classList.toggle("is-cols-6", slide.cards.length === 6);
            centerCards.classList.toggle("is-featured-5", slide.cards.length === 5);
            centerCards.classList.toggle("is-cols-4", slide.cards.length === 4);
            centerCards.classList.toggle("is-cols-2", slide.cards.length === 2);
            centerCards.innerHTML = "";
            slide.cards.forEach(function (cardData) {
              var isJump = typeof cardData.jump === "number";
              var isCopy = Boolean(cardData.copy);
              var el = document.createElement(cardData.href ? "a" : ((isJump || isCopy) ? "button" : "div"));
              if (isJump || isCopy) el.type = "button";
              el.className = "hx-ledger-cell" + ((cardData.href || isJump || isCopy) ? " is-clickable" : "") + (isCopy ? " is-copy-cell" : "");
              if (cardData.href) {
                el.setAttribute("href", cardData.href);
                if (cardData.href.indexOf("http") === 0) {
                  el.setAttribute("target", "_blank");
                  el.setAttribute("rel", "noopener noreferrer");
                }
              }
              if (isJump) el.addEventListener("click", function () { applySlide(cardData.jump, false); });
              var badgeHtml = "";
              if (isCopy) {
                badgeHtml = '<span class="hx-cell-badge mono">KOPEERI ⎘</span>';
              } else if (cardData.href && cardData.href.indexOf("http") === 0) {
                badgeHtml = '<span class="hx-cell-badge mono">' + escHtml(cardData.badge || "GITHUB ↗") + '</span>';
              }
              el.innerHTML =
                '<div class="hx-cell-top"><h3>' + cardData.title + '</h3>' + badgeHtml + '</div>' +
                '<p>' + cardData.desc + '</p>';
              if (isCopy) {
                el.addEventListener("click", function () {
                  if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(cardData.copy).catch(function () {});
                  }
                  var b = el.querySelector(".hx-cell-badge");
                  if (b) {
                    b.textContent = "KOPEERITUD ✓";
                    el.classList.add("is-copied");
                    setTimeout(function () {
                      b.textContent = "KOPEERI ⎘";
                      el.classList.remove("is-copied");
                    }, 1600);
                  }
                });
              }
              centerCards.appendChild(el);
            });
          } else {
            centerCards.hidden = true;
            centerCards.classList.remove("is-cols-6");
            centerCards.classList.remove("is-cols-4");
            centerCards.classList.remove("is-cols-2");
            centerCards.innerHTML = "";
          }
        }
        if (centerExtra) {
          var hasExtra = Array.isArray(slide.extraStrip) && slide.extraStrip.length > 0;
          if (hasExtra) {
            centerExtra.hidden = false;
            centerExtra.innerHTML = "";
            slide.extraStrip.forEach(function (ex) {
              var item = document.createElement("div");
              item.className = "stage-extra-item";
              item.innerHTML = '<span class="stage-extra-label mono">' + escHtml(ex.label) + '</span><span class="stage-extra-val">' + escHtml(ex.value) + '</span>';
              centerExtra.appendChild(item);
            });
          } else {
            centerExtra.hidden = true;
            centerExtra.innerHTML = "";
          }
        }
        var vocoDuoEl = document.getElementById("stage-voco-duo-foot");
        if (slide.duoSplit && slide.duoFoot) {
          if (vocoDuoHideTimer) clearTimeout(vocoDuoHideTimer);
          if (!vocoDuoEl) {
            vocoDuoEl = document.createElement("div");
            vocoDuoEl.id = "stage-voco-duo-foot";
            vocoDuoEl.className = "voco-duo-foot";
            stage.appendChild(vocoDuoEl);
          }
          vocoDuoEl.classList.remove("is-visible");
          vocoDuoEl.hidden = false;
          var duoKickerHtml = slide.duoFoot.kicker
            ? '<span class="voco-duo-kicker mono">' + escHtml(slide.duoFoot.kicker) + '</span>'
            : '';
          vocoDuoEl.innerHTML =
            '<div class="voco-duo-inner">' +
              duoKickerHtml +
              '<p class="voco-duo-text">' + escHtml(slide.duoFoot.text || "") + '</p>' +
              '<button type="button" class="voco-duo-link mono" id="voco-duo-enter">' + escHtml(slide.duoFoot.cta || "Keri alla, et avada E-portfoolio ↓") + '</button>' +
            '</div>';
          var duoBtn = document.getElementById("voco-duo-enter");
          if (duoBtn) duoBtn.addEventListener("click", function () { applySlide(9, false); });
          void vocoDuoEl.offsetWidth;
          requestAnimationFrame(function () {
            if (slidesData[currentIndex] && slidesData[currentIndex].duoSplit) {
              vocoDuoEl.classList.add("is-visible");
            }
          });
        } else if (vocoDuoEl) {
          vocoDuoEl.classList.remove("is-visible");
        }
        if (centerActions) {
          var headGrpEl = document.querySelector(".stage-head-group");
          var footGrpEl = document.querySelector(".stage-foot-group");
          if (slide.actionBetweenSubAndStrip && headGrpEl) {
            if (centerActions.parentElement !== headGrpEl) headGrpEl.appendChild(centerActions);
            centerActions.classList.add("is-between-sub-strip");
          } else if (footGrpEl) {
            if (centerActions.parentElement !== footGrpEl) footGrpEl.appendChild(centerActions);
            centerActions.classList.remove("is-between-sub-strip");
          }
          var hasChoices = Array.isArray(slide.shapeChoices) && slide.shapeChoices.length > 0;
          if (hasActions || hasChoices) {
            centerActions.hidden = false;
            centerActions.innerHTML = "";
            if (hasChoices) {
              var chWrap = document.createElement("div");
              chWrap.className = "shape-choice-bar";
              slide.shapeChoices.forEach(function (ch) {
                var cb = document.createElement("button");
                cb.type = "button";
                cb.className = "shape-choice-btn mono" + (activeShape === ch.shape ? " is-active" : "");
                cb.textContent = ch.label;
                cb.addEventListener("click", function () {
                  slide.shape = ch.shape;
                  activeShape = ch.shape;
                  setWebGLTargets(ch.shape, shapeLiftForSlide, false, false, true);
                  chWrap.querySelectorAll(".shape-choice-btn").forEach(function (b) { b.classList.remove("is-active"); });
                  cb.classList.add("is-active");
                });
                chWrap.appendChild(cb);
              });
              centerActions.appendChild(chWrap);
            }
            (slide.actions || []).forEach(function (act, aIdx) {
              if (aIdx > 0) {
                var sep = document.createElement("span");
                sep.className = "hx-action-sep mono";
                sep.setAttribute("aria-hidden", "true");
                sep.textContent = "/";
                centerActions.appendChild(sep);
              }
              var btn;
              if (typeof act.jump === "number") {
                btn = document.createElement("button");
                btn.type = "button";
                btn.addEventListener("click", function () {
                  applySlide(act.jump, false);
                  if (act.openSide && slidesData[act.jump] && slidesData[act.jump].caseData) {
                    setTimeout(function () { openSidePanel(slidesData[act.jump]); }, 340);
                  }
                });
              } else if (act.openAllModules) {
                btn = document.createElement("button");
                btn.type = "button";
                btn.addEventListener("click", function () {
                  var donor = null;
                  for (var di = 0; di < slidesData.length; di++) {
                    if (slidesData[di] && slidesData[di].altCaseData) { donor = slidesData[di]; break; }
                  }
                  if (donor && donor.altCaseData) openSidePanel(donor, donor.altCaseData);
                });
              } else if (act.altSideOpen && slide.altCaseData) {
                btn = document.createElement("button");
                btn.type = "button";
                btn.addEventListener("click", function () { openSidePanel(slide, slide.altCaseData); });
              } else if (act.sideOpen && slide.caseData) {
                btn = document.createElement("button");
                btn.type = "button";
                btn.addEventListener("click", function () { openSidePanel(slide); });
              } else if (act.viewSwitch) {
                btn = document.createElement("button");
                btn.type = "button";
                btn.addEventListener("click", function () { setHomeViewMode(act.viewSwitch); });
              } else {
                btn = document.createElement("a");
                btn.setAttribute("href", act.url || "#");
              }
              btn.className = "hx-stage-link mono" + (act.primary ? " is-primary" : "") + (act.large ? " is-hero-cta" : "") + (act.scrollPrompt ? " is-scroll-prompt" : "") + (act.subtleGray ? " is-subtle-gray" : "");
              if (act.scrollPrompt) {
                btn.innerHTML = '<span>' + escHtml(act.label || "") + '</span><svg class="scroll-chev" width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4.5 7L9 11.5L13.5 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
              } else {
                var suffix = act.primary && (act.label || "").indexOf("→") === -1 && (act.label || "").indexOf("↑") === -1 && (act.label || "").indexOf("↓") === -1 ? " →" : "";
                btn.textContent = (act.label || "") + suffix;
              }
              centerActions.appendChild(btn);
            });
          } else {
            centerActions.hidden = true;
            centerActions.innerHTML = "";
          }
        }
        if (centerWrap) {
          centerWrap.classList.remove("is-transitioning");
          centerWrap.classList.remove("is-particle-emerge");
          void centerWrap.offsetWidth;
          if (!instant && !prefersReduced && (slide.title || hasCards || hasOverview)) {
            centerWrap.classList.add("is-particle-emerge");
          }
        }
      }

      // Peida alumine duo-riba KOHE slaidilt lahkudes, et nupud ei vilguks üleminekul õhus
      var vocoDuoImmediate = document.getElementById("stage-voco-duo-foot");
      if (!slide.duoSplit && vocoDuoImmediate) {
        if (vocoDuoHideTimer) clearTimeout(vocoDuoHideTimer);
        vocoDuoImmediate.classList.remove("is-visible");
        vocoDuoImmediate.hidden = true;
      }

      if (textSwapTimer) { clearTimeout(textSwapTimer); textSwapTimer = null; }
      if (instant || prefersReduced || !centerWrap || currentIndex === 0) {
        updateCenterDom();
      } else {
        centerWrap.classList.remove("is-particle-emerge");
        centerWrap.classList.add("is-transitioning");
        textSwapTimer = setTimeout(function () {
          textSwapTimer = null;
          updateCenterDom();
        }, categoryChanged ? 260 : 190);
      }

      var isFirstSlide = currentIndex === 0;
      var isLastSlide = currentIndex === slidesData.length - 1;
      stage.classList.toggle("is-landing", isFirstSlide);
      stage.classList.toggle("is-work-active", isWork);
      stage.classList.toggle("is-work-overview", false);
      var hasBottomCta = Boolean(slide.bottomLinkLabel);
      if (scrollHint) {
        scrollHint.classList.toggle("is-hidden", !isFirstSlide && !isLastSlide && !hasBottomCta);
        scrollHint.classList.toggle("is-back-top", isLastSlide);
        scrollHint.classList.toggle("is-bottom-cta", hasBottomCta);
        scrollHint.setAttribute("aria-label", isLastSlide ? "Tagasi algusesse" : (hasBottomCta ? slide.bottomLinkLabel : "Keri alla jätkamiseks"));
        if (scrollHint.parentElement) {
          if (isFirstSlide) {
            scrollHint.parentElement.classList.add("is-hero-scroll");
          } else if (hasBottomCta || isLastSlide) {
            scrollHint.parentElement.classList.remove("is-hero-scroll");
          }
        }
      }
      if (scrollLabel) {
        scrollLabel.textContent = isLastSlide
          ? tUi("backTop", "Tagasi üles ↑")
          : (hasBottomCta ? (slide.bottomLinkLabel + " ↓") : tUi("scrollDown", "Keri alla jätkamiseks ↓"));
      }
      if (stageCounter) {
        var curStr = (currentIndex + 1 < 10 ? "0" : "") + (currentIndex + 1);
        var totStr = (slidesData.length < 10 ? "0" : "") + slidesData.length;
        stageCounter.textContent = curStr + " / " + totStr;
      }
      stageDots.forEach(function (dot) {
        var dIdx = parseInt(dot.getAttribute("data-slide-jump"), 10);
        dot.classList.toggle("is-active", dIdx === currentIndex);
      });
      if (stageGlow) {
        stageGlow.style.setProperty("--glow-color", slide.color || (currentTheme() === "light" ? "#8c877c" : "#6c7699"));
      }

      var isSkills = slide.section === "skills";
      var isContact = slide.section === "contact";
      stage.classList.toggle("is-skills-active", isSkills);
      stage.classList.toggle("is-contact-active", isContact);
      stage.classList.toggle("is-duo-voco", Boolean(slide.duoSplit));
      if (railHomeBtn) railHomeBtn.classList.toggle("is-active", currentIndex <= 8);
      if (currentIndex >= 1 && currentIndex <= 8) railHomeSubUnlocked = true;
      if (railHomeSublist) railHomeSublist.classList.toggle("is-open", railHomeSubUnlocked && currentIndex <= 8);
      if (railTrackFillHome) {
        if (currentIndex === 1 || currentIndex === 2) {
          railTrackFillHome.style.opacity = "1";
          railTrackFillHome.style.transform = "translateY(" + ((currentIndex - 1) * 27) + "px)";
        } else if (currentIndex >= 3 && currentIndex <= 8) {
          railTrackFillHome.style.opacity = "1";
          railTrackFillHome.style.transform = "translateY(54px)";
        } else {
          railTrackFillHome.style.opacity = "0";
        }
      }
      var railVocoBtn = document.getElementById("rail-voco-btn");
      var railVocoSublist = document.getElementById("rail-voco-sublist");
      var inVocoGroup = currentIndex >= 4 && currentIndex <= 8;
      if (railVocoBtn) railVocoBtn.classList.toggle("is-active", currentIndex >= 3 && currentIndex <= 8);
      if (railVocoSublist) railVocoSublist.classList.toggle("is-open", inVocoGroup);
      var railEl = document.querySelector(".stage-rail");
      if (railEl) railEl.classList.toggle("is-voco-focus", inVocoGroup);
      if (railWorkBtn) railWorkBtn.classList.toggle("is-active", isWork);
      if (railSkillsBtn) railSkillsBtn.classList.toggle("is-active", isSkills);
      if (railContactBtn) railContactBtn.classList.toggle("is-active", isContact);
      if (railWorkSublist) railWorkSublist.classList.toggle("is-open", isWork);
      if (railSkillsSublist) railSkillsSublist.classList.toggle("is-open", isSkills);
      if (!instant && !prefersReduced && isWork && prevSlide && prevSlide.section !== "work") {
        if (railWorkBtn) {
          railWorkBtn.classList.remove("is-rail-cue");
          void railWorkBtn.offsetWidth;
          railWorkBtn.classList.add("is-rail-cue");
        }
        if (railWorkSublist) {
          railWorkSublist.classList.remove("is-rail-cue");
          void railWorkSublist.offsetWidth;
          railWorkSublist.classList.add("is-rail-cue");
        }
      } else if (!isWork) {
        if (railWorkBtn) railWorkBtn.classList.remove("is-rail-cue");
        if (railWorkSublist) railWorkSublist.classList.remove("is-rail-cue");
      }

      railSubButtons.forEach(function (btn) {
        var idx = parseInt(btn.getAttribute("data-slide-jump"), 10);
        btn.classList.toggle("is-active", idx === currentIndex);
      });

      if (railTrackFill1 && railTrackFill2) {
        var grp = slide.group || 0;
        var grpIdx = 0;
        if (grp === 2 && currentIndex >= 4 && currentIndex <= 8) {
          grpIdx = currentIndex - 4;
        } else if (grp && isWork) {
          for (var gi = workOffset; gi < currentIndex; gi++) {
            if (slidesData[gi] && slidesData[gi].group === grp) grpIdx++;
          }
        }
        railTrackFill1.style.opacity = (isWork && grp === 1) ? "1" : "0";
        if (isWork && grp === 1) railTrackFill1.style.transform = "translateY(" + (grpIdx * 27) + "px)";
        if (railTrackFillPersonal) {
          railTrackFillPersonal.style.opacity = (isWork && grp === 3) ? "1" : "0";
          if (isWork && grp === 3) railTrackFillPersonal.style.transform = "translateY(" + (grpIdx * 27) + "px)";
        }
        railTrackFill2.style.opacity = (currentIndex >= 4 && currentIndex <= 8) ? "1" : "0";
        if (currentIndex >= 4 && currentIndex <= 8) railTrackFill2.style.transform = "translateY(" + (grpIdx * 27) + "px)";
      }
      if (railTrackFill3) {
        var skillsOffset = workOffset + workCount;
        var skillsSubIdx = currentIndex - skillsOffset;
        if (isSkills && skillsSubIdx >= 0 && skillsSubIdx <= 6) {
          railTrackFill3.style.opacity = "1";
          railTrackFill3.style.transform = "translateY(" + (skillsSubIdx * 27) + "px)";
        } else {
          railTrackFill3.style.opacity = "0";
        }
      }
      stage.classList.toggle("is-hero-slide", currentIndex === 0);
      if (prefersReduced && gl && glProgram) {
        hasUISmooth = targetHasUI;
        currentObjLift = targetObjLift;
        currentUiCenterY = targetUiCenterY;
        currentFullBackdrop = targetFullBackdrop;
        for (var ciR = 0; ciR < 3; ciR++) {
          currentColorA[ciR] = targetColorA[ciR];
          currentColorB[ciR] = targetColorB[ciR];
        }
        window.requestAnimationFrame(render);
      }
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2.0);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
      if (prefersReduced && gl && glProgram) window.requestAnimationFrame(render);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });

    window.addEventListener("mousemove", function (e) {
      pointer.x = (e.clientX / (width || 1)) * 2 - 1;
      pointer.y = -((e.clientY / (height || 1)) * 2 - 1);
      pointer.active = true;
    }, { passive: true });
    window.addEventListener("mouseleave", function () { pointer.active = false; });

    window.addEventListener("wheel", function (e) {
      if (isAnyOverlayOpen()) return;
      if (isSideOpen && sideInner) {
        var isScrollableSide = sideInner.scrollHeight > sideInner.clientHeight + 4;
        var canDown = isScrollableSide && (sideInner.scrollTop + sideInner.clientHeight < sideInner.scrollHeight - 3);
        var canUp = isScrollableSide && (sideInner.scrollTop > 3);
        if ((e.deltaY > 0 && canDown) || (e.deltaY < 0 && canUp)) {
          if (!sideInner.contains(e.target)) {
            sideInner.scrollTop += e.deltaY;
          }
          lastSideScrollTime = Date.now();
          wheelAccum = 0;
          if (sideEdgeArmedDir !== 0) resetSideEdgeLatch();
          return;
        }
        // Inerts- ja kiirkerimise kaitse: vahetult pärast akna sisu kerimist ei lase ülejäägil teemat vahetada
        if (Date.now() - lastSideScrollTime < 850) {
          wheelAccum = 0;
          return;
        }
      }
      if (centerWrap && centerWrap.classList.contains("is-scrollable-intro")) {
        var scDown = centerWrap.scrollTop + centerWrap.clientHeight < centerWrap.scrollHeight - 4;
        var scUp = centerWrap.scrollTop > 4;
        if ((e.deltaY > 0 && scDown) || (e.deltaY < 0 && scUp)) {
          if (!centerWrap.contains(e.target)) centerWrap.scrollTop += e.deltaY;
          wheelAccum = 0;
          return;
        }
      }
      if (centerOverview && !centerOverview.hidden && centerOverview.contains(e.target)) {
        var ovDown = centerOverview.scrollTop + centerOverview.clientHeight < centerOverview.scrollHeight - 4;
        var ovUp = centerOverview.scrollTop > 4;
        if ((e.deltaY > 0 && ovDown) || (e.deltaY < 0 && ovUp)) return;
      }
      var now = Date.now();
      if (now - lastWheelTime < 950) {
        wheelAccum = 0;
        return;
      }
      if (Math.abs(e.deltaY) < 4) return;
      wheelAccum += e.deltaY;
      if (wheelResetTimer) clearTimeout(wheelResetTimer);
      wheelResetTimer = setTimeout(function () { wheelAccum = 0; }, 220);
      if (Math.abs(wheelAccum) < (isSideOpen ? 95 : 85)) return;
      var dir = wheelAccum > 0 ? 1 : -1;
      wheelAccum = 0;

      if (isSideOpen) {
        // Sidescroll väljalülitatud: paneel kerib normaalselt ja ei hüppa kogemata järgmisele slaidile
        return;
      }

      lastWheelTime = now;
      if (dir > 0) {
        if (currentIndex === 3) applySlide(9, false);
        else if (currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      } else if (dir < 0) {
        if (currentIndex === 9) applySlide(3, false);
        else if (currentIndex > 0) applySlide(currentIndex - 1, false);
      }
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (isAnyOverlayOpen()) return;
      if (e.key === "Escape" && isSideOpen) { e.preventDefault(); closeSidePanel(); }
      else if (e.key === "ArrowLeft" && isSideOpen) { e.preventDefault(); closeSidePanel(); }
      else if (e.key === "ArrowRight" && !isSideOpen && slidesData[currentIndex] && slidesData[currentIndex].caseData) { e.preventDefault(); openSidePanel(slidesData[currentIndex]); }
      else if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); if (currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false); }
      else if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); if (currentIndex > 0) applySlide(currentIndex - 1, false); }
    });

    var touchStartX = 0;
    var touchInScrollable = false;
    var lastTouchNavTime = 0;
    window.addEventListener("touchstart", function (e) {
      if (isAnyOverlayOpen()) return;
      if (e.touches && e.touches.length) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        var tgt = e.target;
        var cardBox = tgt && tgt.closest ? tgt.closest(".stage-cards") : null;
        var ovBox = tgt && tgt.closest ? tgt.closest(".stage-overview-board") : null;
        var sideBox = tgt && tgt.closest ? tgt.closest(".stage-side-inner") : null;
        touchInScrollable = false;
        if (sideBox && sideBox.scrollHeight > sideBox.clientHeight + 4) {
          touchInScrollable = "side";
        } else if (ovBox && ovBox.scrollHeight > ovBox.clientHeight + 4) {
          touchInScrollable = "overview";
        } else if (cardBox && cardBox.scrollHeight > cardBox.clientHeight + 4) {
          touchInScrollable = "cards";
        }
      }
    }, { passive: true });
    window.addEventListener("touchend", function (e) {
      if (isAnyOverlayOpen()) return;
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = touchStartY - e.changedTouches[0].clientY;

      // Horisontaalne pühkimine: sulge detailpaneel paremale pühkides
      if (isSideOpen && dx > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        closeSidePanel();
        return;
      }

      if (touchInScrollable === "side" && sideInner) {
        var atTop = sideInner.scrollTop <= 2;
        var atBottom = sideInner.scrollTop + sideInner.clientHeight >= sideInner.scrollHeight - 2;
        if (!((dy > 0 && atBottom) || (dy < 0 && atTop))) return;
      } else if (touchInScrollable === "overview" && centerOverview) {
        var oTop = centerOverview.scrollTop <= 2;
        var oBot = centerOverview.scrollTop + centerOverview.clientHeight >= centerOverview.scrollHeight - 2;
        if (!((dy > 0 && oBot) || (dy < 0 && oTop))) return;
      } else if (touchInScrollable === "cards") {
        var cardsEl = document.getElementById("stage-cards");
        if (cardsEl) {
          var cTop = cardsEl.scrollTop <= 2;
          var cBot = cardsEl.scrollTop + cardsEl.clientHeight >= cardsEl.scrollHeight - 2;
          if (!((dy > 0 && cBot) || (dy < 0 && cTop))) return;
        }
      }

      if (Math.abs(dy) < 48 || Math.abs(dy) < Math.abs(dx)) return;
      var nowT = Date.now();
      if (isSideOpen) {
        return;
      }
      if (nowT - lastTouchNavTime < 650) return;
      lastTouchNavTime = nowT;
      if (dy > 0 && currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      else if (dy < 0 && currentIndex > 0) applySlide(currentIndex - 1, false);
    }, { passive: true });

    if (railHomeBtn) railHomeBtn.addEventListener("click", function () {
      railHomeSubUnlocked = false;
      applySlide(0, false);
    });
    (function setupVocoHoverPeek() {
      var vBtn = document.getElementById("rail-voco-btn");
      var vSub = document.getElementById("rail-voco-sublist");
      if (!vBtn || !vSub) return;
      var hideTimer = null;
      function showPeek() {
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
        vSub.classList.add("is-hover-peek");
      }
      function scheduleHide() {
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          vSub.classList.remove("is-hover-peek");
          hideTimer = null;
        }, 160);
      }
      vBtn.addEventListener("mouseenter", showPeek);
      vBtn.addEventListener("mouseleave", scheduleHide);
      vSub.addEventListener("mouseenter", showPeek);
      vSub.addEventListener("mouseleave", scheduleHide);
      vBtn.addEventListener("focus", showPeek);
      vBtn.addEventListener("blur", scheduleHide);
    })();
    if (railWorkBtn) railWorkBtn.addEventListener("click", function () { applySlide(workOffset, false); });
    railSubButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-slide-jump"), 10);
        if (!isNaN(idx)) applySlide(idx, false);
      });
    });
    if (scrollHint) {
      scrollHint.addEventListener("click", function () {
        var curSlide = slidesData[currentIndex];
        if (currentIndex === slidesData.length - 1) applySlide(0, false);
        else if (curSlide && typeof curSlide.bottomLinkJump === "number") applySlide(curSlide.bottomLinkJump, false);
        else if (currentIndex <= 3 && currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      });
    }

    function findSlideIndexBySlug(slugKey) {
      for (var si = 0; si < slidesData.length; si++) {
        if (slidesData[si] && slidesData[si].caseData && slidesData[si].caseData.slug === slugKey) return si;
      }
      return -1;
    }

    // Hoia kogu portfoolio navigeerimine (sh mobiilisahtel ja Ctrl+K otsing) otse avalehe slaidide ja küljepaneelide sees
    function routeHrefToStage(href) {
      if (!href) return false;
      var h = href.toLowerCase();
      if (h.indexOf("mailto:") === 0 || h.indexOf("tel:") === 0 || h.indexOf("github.com") !== -1 || h.indexOf("docs.google.com") !== -1) return false;
      var knownSlugs = [
        "proxmox-ha-katastroofitaaste",
        "serveri-riistvara-ja-salvestuslaborid",
        "windows-ad-gpo-dhcp-praktikumid",
        "arvutivorgud-vlan-ja-marsruutimine",
        "taristuteenused-linux-ja-skriptimine"
      ];
      for (var ki = 0; ki < knownSlugs.length; ki++) {
        var sk = knownSlugs[ki];
        if (h.indexOf(sk) !== -1) {
          var foundIdx = findSlideIndexBySlug(sk);
          if (foundIdx !== -1) {
            applySlide(foundIdx, false);
            setTimeout(function () { openSidePanel(slidesData[foundIdx]); }, 260);
            return true;
          }
        }
      }
      var skillsStart = workOffset + workCount;
      if (h.indexOf("minust") !== -1) { applySlide(1, false); setTimeout(function () { openSidePanel(slidesData[1]); }, 260); return true; }
      if (h.indexOf("opingud") !== -1 || h.indexOf("praktilised-tood") !== -1) {
        var vocoIdx = findSlideIndexBySlug("serveri-riistvara-ja-salvestuslaborid");
        if (vocoIdx === -1) vocoIdx = workOffset;
        applySlide(vocoIdx, false);
        setTimeout(function () { if (slidesData[vocoIdx] && slidesData[vocoIdx].altCaseData) openSidePanel(slidesData[vocoIdx], slidesData[vocoIdx].altCaseData); }, 260);
        return true;
      }
      if (h.indexOf("projektid") !== -1) { applySlide(workOffset, false); return true; }
      if (h.indexOf("dante") !== -1) { applySlide(skillsStart + 2, false); setTimeout(function () { openSidePanel(slidesData[skillsStart + 2]); }, 260); return true; }
      if (h.indexOf("oskused") !== -1) { applySlide(skillsStart, false); return true; }
      if (h.indexOf("kontakt") !== -1) { applySlide(slidesData.length - 1, false); setTimeout(function () { openSidePanel(slidesData[slidesData.length - 1]); }, 260); return true; }
      return false;
    }

    document.querySelectorAll("#mobile-drawer a, #hx-command-modal a.hx-cmd-row").forEach(function (lnk) {
      lnk.addEventListener("click", function (ev) {
        var href = lnk.getAttribute("href") || "";
        if (routeHrefToStage(href)) {
          ev.preventDefault();
          setDrawerOpen(false);
          var cmdModal = document.getElementById("hx-command-modal");
          if (cmdModal) cmdModal.hidden = true;
        }
      });
    });

    var lastFrameTime = performance.now();
    var tElapsed = 0;

    function render(nowMs) {
      var dt = Math.min(0.05, Math.max(0.001, ((nowMs || performance.now()) - lastFrameTime) / 1000));
      lastFrameTime = nowMs || performance.now();
      tElapsed += dt;

      if (morphProgress < 1.0) {
        morphProgress = Math.min(1.0, morphProgress + dt / morphDuration);
      }

      var targetCamY = pointer.active ? pointer.x * 0.62 : 0;
      var targetCamX = pointer.active ? pointer.y * 0.42 : 0;
      camRotY += (targetCamY - camRotY) * 0.055;
      camRotX += (targetCamX - camRotX) * 0.055;
      mouseSmooth.x += (pointer.x - mouseSmooth.x) * 0.1;
      mouseSmooth.y += (pointer.y - mouseSmooth.y) * 0.1;
      mouseSmooth.active += ((pointer.active ? 1.0 : 0.0) - mouseSmooth.active) * 0.08;
      if (loaderOn > 0.001) {
        if (loaderExiting) {
          loaderOn = Math.max(0.0, loaderOn - dt * 1.15);
        } else if (loaderState && loaderState.done) {
          loaderExiting = true;
          if (currentIndex === 0) {
            delete shapeCache.monogram;
            setWebGLTargets("monogram", 0.0, false, false, true);
            morphDuration = loaderState.fast ? 1.55 : 2.10;
          } else {
            var curS = slidesData[currentIndex];
            var curL = (curS.layout === "split" ? 0.08 : (curS.layout === "top" ? -0.68 : (curS.introBottom ? 0.72 : 0.70))) + (Number(curS.objLiftOffset) || 0);
            setWebGLTargets(curS.shape || activeShape, curL, true, false, true);
          }
          setTimeout(function () { if (window.vocoRevealChrome) window.vocoRevealChrome(); }, loaderState.fast ? 460 : 780);
        }
      }
      hasUISmooth += (targetHasUI - hasUISmooth) * 0.07;
      currentObjLift += (targetObjLift - currentObjLift) * 0.055;
      currentUiSpawnY += (targetUiSpawnY - currentUiSpawnY) * 0.08;
      currentUiCenterY += (targetUiCenterY - currentUiCenterY) * 0.06;
      currentFullBackdrop += (targetFullBackdrop - currentFullBackdrop) * 0.06;
      var effectiveTargetLight = 0.0;
      lightModeSmooth = 0.0;

      for (var cIdx = 0; cIdx < 3; cIdx++) {
        currentColorA[cIdx] += (targetColorA[cIdx] - currentColorA[cIdx]) * 0.06;
        currentColorB[cIdx] += (targetColorB[cIdx] - currentColorB[cIdx]) * 0.06;
      }

      if (gl && glProgram) {
        if (currentIndex !== 0 && toMode === 0.0 && slidesData[currentIndex] && slidesData[currentIndex].shape && slidesData[currentIndex].shape !== "monogram") {
          var fixS = slidesData[currentIndex];
          var fixL = (fixS.layout === "split" ? 0.08 : (fixS.layout === "top" ? -0.68 : (fixS.introBottom ? 0.72 : 0.70))) + (Number(fixS.objLiftOffset) || 0);
          setWebGLTargets(fixS.shape, fixL, true, false, true);
        }
        var useLightBlend = lightModeSmooth > 0.45;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (useLightBlend) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        else gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        gl.useProgram(glProgram);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufFrom);
        gl.enableVertexAttribArray(loc.aFrom);
        gl.vertexAttribPointer(loc.aFrom, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, bufTo);
        gl.enableVertexAttribArray(loc.aTo);
        gl.vertexAttribPointer(loc.aTo, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, bufMeta);
        gl.enableVertexAttribArray(loc.aMeta);
        gl.vertexAttribPointer(loc.aMeta, 4, gl.FLOAT, false, 0, 0);

        var dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2.0);
        gl.uniform1f(loc.uTime, tElapsed);
      if (loc.uSlideAge) gl.uniform1f(loc.uSlideAge, (performance.now() - slideEnteredAt) * 0.001);
        gl.uniform1f(loc.uMorph, morphProgress);
        gl.uniform1f(loc.uMorphDir, morphDir);
        gl.uniform1f(loc.uCategoryWarp, morphCategoryWarp);
        gl.uniform1f(loc.uRotX, camRotX);
        gl.uniform1f(loc.uRotY, camRotY);
        gl.uniform1f(loc.uFromMode, fromMode);
        gl.uniform1f(loc.uToMode, toMode);
        gl.uniform1f(loc.uFromLift, fromObjLift);
        gl.uniform1f(loc.uToLift, toObjLift);
        gl.uniform1f(loc.uUiSpawnY, currentUiSpawnY);
        gl.uniform1f(loc.uFullBackdrop, currentFullBackdrop);
        gl.uniform1f(loc.uLoader, loaderOn);
        gl.uniform1f(loc.uLoad, loadDisplay);
        gl.uniform1f(loc.uAspect, (width || 1) / (height || 1));
        gl.uniform1f(loc.uVhScale, Math.min(1.0, Math.max(0.74, (height || 900) / 920)));
        gl.uniform1f(loc.uDpr, dpr);
        gl.uniform2f(loc.uMouse, mouseSmooth.x, mouseSmooth.y);
        gl.uniform1f(loc.uMouseActive, mouseSmooth.active);
        gl.uniform3f(loc.uColorA, currentColorA[0], currentColorA[1], currentColorA[2]);
        gl.uniform3f(loc.uColorB, currentColorB[0], currentColorB[1], currentColorB[2]);
        gl.uniform2f(loc.uResolution, canvas.width, canvas.height);
        gl.uniform1f(loc.uHasUI, hasUISmooth);
        gl.uniform1f(loc.uUiCenterY, currentUiCenterY);
        gl.uniform1f(loc.uLightMode, lightModeSmooth);

        gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);
      }

      if (!prefersReduced) window.requestAnimationFrame(render);
    }

    if (!gl || !glProgram) {
      stage.classList.add("is-webgl-fallback");
    }

    var isPageReload = false;
    try {
      var navEntries = window.performance && window.performance.getEntriesByType ? window.performance.getEntriesByType("navigation") : null;
      if (navEntries && navEntries.length > 0) {
        isPageReload = navEntries[0].type === "reload";
      } else if (window.performance && window.performance.navigation) {
        isPageReload = window.performance.navigation.type === 1;
      }
    } catch (eNav) {}
    if (isPageReload) {
      try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (eClr) {}
      applyLanguageUi(currentLang);
      applySlide(0, true);
    } else {
      applyLanguageUi(currentLang);
      var initHashIdx = slideIndexFromHash(window.location.hash);
      if (initHashIdx >= 0) applySlide(initHashIdx, true);
      else applySlide(0, true);
    }
    window.addEventListener("hashchange", function () {
      var hIdx = slideIndexFromHash(window.location.hash);
      if (hIdx >= 0 && hIdx !== currentIndex) applySlide(hIdx, false);
    });

    if (currentIndex === 0 && gl && glProgram && !prefersReduced && document.documentElement.classList.contains("is-loading")) {
      window.vocoStageLoader = true;
      var spaceArr = buildShape3D("loader-space");
      arrFrom.set(spaceArr);
      arrTo.set(spaceArr);
      morphProgress = 1.0;
      morphCategoryWarp = 0.0;
      gl.bindBuffer(gl.ARRAY_BUFFER, bufFrom);
      gl.bufferData(gl.ARRAY_BUFFER, arrFrom, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufTo);
      gl.bufferData(gl.ARRAY_BUFFER, arrTo, gl.DYNAMIC_DRAW);
      loaderOn = 1.0;
    } else {
      document.documentElement.classList.remove("is-loading");
      if (window.vocoRevealChrome) window.vocoRevealChrome();
      setTimeout(function () {
        if (currentIndex === 0 && gl && glProgram && !prefersReduced) {
          setWebGLTargets("monogram", 0.0, false, false, true);
        }
      }, 60);
    }
    window.requestAnimationFrame(render);
  }

  /* ========================================================================
     4. Alamlehtede osakeste taust ja filtrid
     ======================================================================== */
  function initSubpageAmbientCanvas() {
    var canvas = document.getElementById("ambient-particles");
    var prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext("2d");
    var w = 0, h = 0, dots = [];

    function setup() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = w < 768 ? 20 : 42;
      if (dots.length !== count) {
        dots = [];
        for (var i = 0; i < count; i++) {
          dots.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.2,
            vy: (Math.random() - 0.5) * 0.2,
            r: 0.9 + Math.random() * 1.0,
            a: 0.14 + Math.random() * 0.18
          });
        }
      }
    }

    setup();
    window.addEventListener("resize", setup, { passive: true });

    function tick() {
      ctx.clearRect(0, 0, w, h);
      var rgb = currentTheme() === "light" ? "45,42,38" : "215,218,226";
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        if (!prefersReduced) {
          d.x += d.vx; d.y += d.vy;
          if (d.x < -8) d.x = w + 8; if (d.x > w + 8) d.x = -8;
          if (d.y < -8) d.y = h + 8; if (d.y > h + 8) d.y = -8;
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + rgb + "," + d.a + ")";
        ctx.fill();
      }
      if (!prefersReduced) window.requestAnimationFrame(tick);
    }
    tick();
  }

  var projectFilterBtns = document.querySelectorAll("[data-filter]");
  var projectEntries = document.querySelectorAll(".project-entry[data-project-types]");
  projectFilterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var selected = btn.getAttribute("data-filter") || "all";
      projectFilterBtns.forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      projectEntries.forEach(function (entry) {
        var types = (entry.getAttribute("data-project-types") || "").split(/\s+/);
        entry.classList.toggle("is-hidden", !(selected === "all" || types.indexOf(selected) !== -1));
      });
    });
  });

  var archiveLayoutBtns = document.querySelectorAll("[data-archive-layout]");
  var projectStackView = document.getElementById("project-stack");
  var projectTableView = document.getElementById("project-table-view");
  archiveLayoutBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-archive-layout") || "cards";
      archiveLayoutBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      if (projectStackView) projectStackView.hidden = mode === "table";
      if (projectTableView) projectTableView.hidden = mode !== "table";
    });
  });

  var cvFilterBtns = document.querySelectorAll("[data-cv-filter]");
  var cvEntries = document.querySelectorAll("#cv-timeline .timeline-entry");
  cvFilterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var selected = btn.getAttribute("data-cv-filter") || "all";
      cvFilterBtns.forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      cvEntries.forEach(function (entry) {
        var group = entry.getAttribute("data-cv-group") || "";
        entry.classList.toggle("is-hidden", !(selected === "all" || group === selected));
      });
    });
  });

  var progressDot = document.getElementById("reading-progress-dot");
  function updateProgress() {
    updateGlobalProgress();
    if (!progressDot) return;
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressDot.style.transform = "translate(-50%, " + (ratio * 91).toFixed(1) + "px)";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  /* ========================================================================
     4B. HERASYMENKOX.COM GLOBAALSED FUNKTSIOONID:
         Tartu kell, 01||02 vaatelüliti, INDEKS (Ctrl+K), Dokumendi eelvaade,
         ühe klikiga kopeerimine, /opingud/ reaalajas filter ja Dante maatriks
     ======================================================================== */
  var clockEls = document.querySelectorAll("[data-tartu-clock]");
  function tickTartuClock() {
    if (!clockEls.length) return;
    var now = new Date();
    var timeStr = "";
    try {
      timeStr = new Intl.DateTimeFormat("et-EE", {
        timeZone: "Europe/Tallinn",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).format(now);
    } catch (e) {
      timeStr = now.toTimeString().slice(0, 8);
    }
    clockEls.forEach(function (el) {
      el.textContent = "TARTU, EE_" + timeStr;
    });
  }
  tickTartuClock();
  if (clockEls.length) window.setInterval(tickTartuClock, 1000);

  // Avalehe 01 LAVA || 02 ÜLEVAADE lüliti
  document.querySelectorAll("[data-home-view]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-home-view") || "stage";
      setHomeViewMode(mode);
    });
  });
  if (window.location.hash === "#ulevaade") {
    setHomeViewMode("overview");
  }

  // Ühe klikiga e-posti ja telefoni lõikelauale kopeerimine
  document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var val = btn.getAttribute("data-copy-text") || "";
      if (!val) return;
      var orig = btn.getAttribute("data-orig-label") || btn.textContent;
      btn.setAttribute("data-orig-label", orig);

      function showCopied() {
        btn.classList.add("is-copied");
        btn.textContent = "KOPEERITUD ✓";
        window.setTimeout(function () {
          btn.classList.remove("is-copied");
          btn.textContent = orig;
        }, 1600);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(showCopied).catch(function () {
          fallbackCopyText(val);
          showCopied();
        });
      } else {
        fallbackCopyText(val);
        showCopied();
      }
    });
  });

  function fallbackCopyText(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  // Globaalne INDEKS (Ctrl+K / Cmd+K) kiirhüppe ja otsingu modaal
  var cmdModal = document.getElementById("hx-command-modal");
  var cmdInput = document.getElementById("hx-command-input");
  var cmdItems = document.querySelectorAll("[data-cmd-item]");

  function openCommandModal() {
    if (!cmdModal) return;
    if (mobileDrawer && !mobileDrawer.hidden) setDrawerOpen(false);
    cmdModal.hidden = false;
    if (cmdInput) {
      cmdInput.value = "";
      filterCommandItems("");
      window.setTimeout(function () { cmdInput.focus(); }, 30);
    }
  }

  function closeCommandModal() {
    if (cmdModal) cmdModal.hidden = true;
  }

  function filterCommandItems(q) {
    var term = (q || "").trim().toLowerCase();
    cmdItems.forEach(function (item) {
      var hay = (item.getAttribute("data-cmd-item") || "").toLowerCase();
      item.classList.toggle("is-hidden", term !== "" && hay.indexOf(term) === -1);
    });
    document.querySelectorAll("[data-cmd-group]").forEach(function (grp) {
      var visible = grp.querySelectorAll("[data-cmd-item]:not(.is-hidden)").length;
      grp.hidden = visible === 0;
    });
  }

  document.querySelectorAll("[data-open-command]").forEach(function (btn) {
    btn.addEventListener("click", openCommandModal);
  });
  document.querySelectorAll("[data-close-command]").forEach(function (btn) {
    btn.addEventListener("click", closeCommandModal);
  });
  if (cmdInput) {
    cmdInput.addEventListener("input", function () {
      filterCommandItems(cmdInput.value);
    });
  }

  // Dokumendi eelvaate (Google Docs) ja Case Study kiirvaate sulgemine
  document.addEventListener("click", function (e) {
    var docTrigger = e.target.closest ? e.target.closest("[data-doc-preview]") : null;
    if (docTrigger) {
      e.preventDefault();
      var url = docTrigger.getAttribute("data-doc-preview");
      var title = docTrigger.getAttribute("data-doc-title") || "DOKUMENDI EELVAADE";
      closeCommandModal();
      openDocPreview(url, title);
    }
  });
  document.querySelectorAll("[data-close-doc]").forEach(function (btn) {
    btn.addEventListener("click", closeDocPreview);
  });
  document.querySelectorAll("[data-close-case]").forEach(function (btn) {
    btn.addEventListener("click", closeCaseDrawer);
  });

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdModal && !cmdModal.hidden) closeCommandModal();
      else openCommandModal();
      return;
    }
    if (e.key === "Escape") {
      var docM = document.getElementById("hx-doc-modal");
      var caseM = document.getElementById("hx-case-drawer");
      if (docM && !docM.hidden) { closeDocPreview(); return; }
      if (caseM && !caseM.hidden) { closeCaseDrawer(); return; }
      if (cmdModal && !cmdModal.hidden) { closeCommandModal(); return; }
    }
  });

  // /opingud/ reaalajas moodulite ja 23 laboritöö otsingufilter
  var studyFilterInput = document.getElementById("hx-study-filter");
  var studyFilterItems = document.querySelectorAll("[data-study-filter-item]");
  if (studyFilterInput && studyFilterItems.length) {
    studyFilterInput.addEventListener("input", function () {
      var q = studyFilterInput.value.trim().toLowerCase();
      studyFilterItems.forEach(function (el) {
        var hay = (el.getAttribute("data-study-filter-item") || "").toLowerCase();
        el.classList.toggle("is-filtered-out", q !== "" && hay.indexOf(q) === -1);
      });
    });
  }

  // Interaktiivne Dante Controller Live Stage Routing maatriks (/oskused/)
  var danteBtns = document.querySelectorAll("[data-dante-toggle]");
  var danteCountEl = document.getElementById("dante-patch-count");
  function syncDanteCount() {
    if (!danteCountEl) return;
    var active = document.querySelectorAll("[data-dante-toggle].is-patched").length;
    danteCountEl.textContent = active + " AKTIIVSET ÜHENDUST · PRIMARY + SECONDARY OK";
  }
  danteBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = !btn.classList.contains("is-patched");
      btn.classList.toggle("is-patched", next);
      btn.setAttribute("aria-pressed", next ? "true" : "false");
      btn.textContent = next ? "✓" : "·";
      syncDanteCount();
    });
  });

  /* ========================================================================
     5. Iga projekti & õppemooduli teemakohane animeeritud hero-lõuend
     ======================================================================== */
  var projBanner = document.querySelector("[data-project-scene]");
  var projCanvas = document.getElementById("project-scene-canvas");
  var proxmoxSimMode = "normal";

  if (projBanner && projCanvas && projCanvas.getContext) {
    initProjectSceneCanvas(projBanner, projCanvas);
  }

  function initProjectSceneCanvas(banner, canvas) {
    var ctx = canvas.getContext("2d");
    var scene = banner.getAttribute("data-project-scene") || "proxmox-ha";
    var baseRgb = hexToRgb(banner.getAttribute("data-project-color") || "#eb5555");
    var prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var w = 0, h = 0, pts = [];

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var rect = banner.getBoundingClientRect();
      w = Math.max(320, rect.width);
      h = Math.max(260, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      pts = [];
      var count = w < 640 ? 280 : 540;
      for (var i = 0; i < count; i++) {
        pts.push({
          idx: i,
          seed: Math.random(),
          phase: Math.random() * Math.PI * 2,
          r: 0.9 + Math.random() * 1.25,
          a: 0.28 + Math.random() * 0.58
        });
      }
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });

    var t = 0;
    function draw() {
      t += 0.016;
      ctx.clearRect(0, 0, w, h);

      var cx = w * 0.67;
      var cy = h * 0.52;
      var col = baseRgb;
      if (scene === "proxmox-ha") {
        if (proxmoxSimMode === "failover") col = [235, 85, 85];
        else if (proxmoxSimMode === "failback") col = [67, 192, 122];
      }
      var rC = col[0], gC = col[1], bC = col[2];

      if (scene === "proxmox-ha") {
        var rx = Math.min(w * 0.30, 225);
        var ry = Math.min(h * 0.36, 118);
        var n1x = cx - rx * 0.58;
        var n2x = cx + rx * 0.58;
        var nw = 84;
        var nh = 96;

        // 28 VDI tööjaama ülemisel ja alumisel haigla kaarel
        var vdiPts = [];
        for (var v = 0; v < 28; v++) {
          var topV = v < 14;
          var idxV = topV ? v : v - 14;
          var fracV = idxV / 13 - 0.5;
          var vx = cx + fracV * rx * 2.1;
          var vy = topV ? cy - ry * 0.98 : cy + ry * 0.98;
          var hostX = (proxmoxSimMode === "failover" || idxV >= 7) ? n2x : n1x;
          vdiPts.push({ x: vx, y: vy, hostX: hostX });
        }

        // Peened sildid lõuendil
        ctx.save();
        ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = proxmoxSimMode === "failover" ? "rgba(235,85,85,0.65)" : "rgba(227,229,234,0.5)";
        ctx.fillText(proxmoxSimMode === "failover" ? "NODE 1 · DEAD" : "NODE 1 · 14 VDI", n1x, cy + nh / 2 + 15);
        ctx.fillStyle = "rgba(67,192,122,0.7)";
        ctx.fillText(proxmoxSimMode === "failover" ? "NODE 2 · 28 VDI HA" : "NODE 2 · 14 VDI", n2x, cy + nh / 2 + 15);
        ctx.restore();

        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          var x = cx, y = cy, alpha = p.a, rad = p.r, green = false;

          if (i < pts.length * 0.36) {
            var isN1 = i % 2 === 0;
            var nx = isN1 ? n1x : n2x;
            var edge = Math.floor(i / 2) % 6;
            var f = ((i * 19) % 100) / 100 - 0.5;
            if (edge === 0) { x = nx + f * nw; y = cy - nh / 2; }
            else if (edge === 1) { x = nx + f * nw; y = cy + nh / 2; }
            else if (edge === 2) { x = nx - nw / 2; y = cy + f * nh; }
            else if (edge === 3) { x = nx + nw / 2; y = cy + f * nh; }
            else { x = nx + f * nw * 0.8; y = cy + (edge === 4 ? -16 : 16); }
            if (isN1 && proxmoxSimMode === "failover") {
              x += Math.sin(t * 9 + p.phase) * 8;
              y += Math.cos(t * 8 + p.phase) * 8;
              alpha *= 0.25;
            }
          } else if (i < pts.length * 0.64) {
            var vObj = vdiPts[i % 28];
            var va = i * 0.8 + t * 0.5;
            x = vObj.x + Math.cos(va) * 4.5;
            y = vObj.y + Math.sin(va) * 4.5;
            if (i % 28 === Math.floor(t * 7) % 28) { alpha = 0.95; rad *= 1.5; green = true; }
          } else if (i < pts.length * 0.84) {
            var vLink = vdiPts[i % 28];
            var flow = (p.seed + t * (proxmoxSimMode === "failover" ? 0.7 : 0.32)) % 1;
            x = vLink.hostX + (vLink.x - vLink.hostX) * flow;
            y = cy + (vLink.y - cy) * flow;
            alpha = 0.45;
            if (proxmoxSimMode === "failover") { green = true; alpha = 0.72; }
          } else {
            // Haigla EKG südamelöögi joon üle lõuendi
            var u = (i - pts.length * 0.84) / (pts.length * 0.16);
            x = cx - rx * 1.1 + u * rx * 2.2;
            var ampH = ecgWave(u - t * 0.35) * 24;
            y = cy - ry * 0.58 - ampH;
            if (Math.abs(ampH) > 4) { alpha = 0.95; rad *= 1.5; green = true; }
          }

          ctx.fillStyle = green
            ? "rgba(67,192,122," + alpha.toFixed(2) + ")"
            : "rgba(" + rC + "," + gC + "," + bC + "," + alpha.toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (var j = 0; j < pts.length; j++) {
          var pj = pts[j];
          var xj = cx, yj = cy, aj = pj.a, rj = pj.r;
          if (scene === "raid-rack") {
            var leftDisk = j % 2 === 0;
            var ox = cx + (leftDisk ? -86 : 86);
            var rr = 22 + (j % 6) * 12;
            var ra = (j / pts.length) * Math.PI * 12 + t * (leftDisk ? 0.55 : -0.55);
            xj = ox + Math.cos(ra) * rr;
            yj = cy + Math.sin(ra) * rr;
          } else if (scene === "ad-tree") {
            var nodes = [[cx, cy - 72], [cx - 120, cy + 56], [cx, cy + 56], [cx + 120, cy + 56]];
            if (j < pts.length * 0.55) {
              var nd = nodes[j % 4];
              var ta = j * 0.5 + t * 0.4;
              xj = nd[0] + Math.cos(ta) * 24;
              yj = nd[1] + Math.sin(ta) * 24;
            } else {
              var dst = nodes[1 + (j % 3)];
              var step = (pj.seed + t * 0.35) % 1;
              xj = nodes[0][0] + (dst[0] - nodes[0][0]) * step;
              yj = nodes[0][1] + (dst[1] - nodes[0][1]) * step;
              aj = 0.8;
            }
          } else if (scene === "vlan-net") {
            var sws = [cx - 130, cx, cx + 130];
            if (j < pts.length * 0.45) {
              var pos = (pj.seed + t * 0.25) % 1;
              xj = sws[0] + pos * 260;
              yj = cy - 32 + Math.sin(pos * 12) * 3;
              if (Math.abs(pos - ((t * 0.55) % 1)) < 0.06) { aj = 0.95; rj *= 1.6; }
            } else {
              var swx = sws[j % 3];
              var drop = (pj.seed + t * 0.22) % 1;
              xj = swx + Math.sin(pj.phase) * 14;
              yj = cy - 32 + drop * 110;
            }
          } else {
            // linux-terminal hero banner
            var tlB = w * 0.34, ttB = h * 0.14, twB = w * 0.60, thB = h * 0.72;
            if (j < pts.length * 0.42) {
              var eb = j % 5;
              var fb = ((j * 19) % 100) / 100;
              if (eb === 0) { xj = tlB + fb * twB; yj = ttB; }
              else if (eb === 1) { xj = tlB + fb * twB; yj = ttB + thB; }
              else if (eb === 2) { xj = tlB; yj = ttB + fb * thB; }
              else if (eb === 3) { xj = tlB + twB; yj = ttB + fb * thB; }
              else { xj = tlB + fb * twB; yj = ttB + 26; }
            } else {
              var rB = j % 7;
              var fxB = ((j * 23) % 100) / 100;
              xj = tlB + 20 + fxB * (twB - 40) * (rB % 2 === 0 ? 0.55 : 0.82);
              yj = ttB + 50 + rB * ((thB - 70) / 6);
              if (Math.abs(fxB - ((t * 0.5 + rB * 0.15) % 1)) < 0.08) { aj = 0.96; rj *= 1.5; }
            }
          }

          ctx.fillStyle = "rgba(" + rC + "," + gC + "," + bC + "," + aj.toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(xj, yj, rj, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) window.requestAnimationFrame(draw);
    }

    draw();
  }

  /* ========================================================================
     6. Proxmox VE 9.1 HA Failover & Live Failback interaktiivne simulaator
     ======================================================================== */
  var simButtons = document.querySelectorAll("[data-proxmox-sim]");
  var simNode1 = document.getElementById("sim-node-1");
  var simNode1State = document.getElementById("sim-node1-state");
  var simNode1Load = document.getElementById("sim-node1-load");
  var simNode1Vms = document.getElementById("sim-node1-vms");
  var simNode2State = document.getElementById("sim-node2-state");
  var simNode2Load = document.getElementById("sim-node2-load");
  var simNode2Vms = document.getElementById("sim-node2-vms");
  var simQuorum = document.getElementById("sim-quorum-badge");
  var simLog = document.getElementById("sim-log");

  function fillChips(container, list) {
    if (!container) return;
    container.innerHTML = "";
    list.forEach(function (label) {
      var s = document.createElement("span");
      s.className = "mini-chip";
      s.textContent = label;
      container.appendChild(s);
    });
  }

  if (simButtons.length > 0 && simNode1 && simLog) {
    simButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-proxmox-sim") || "normal";
        proxmoxSimMode = mode;
        simButtons.forEach(function (b) { b.classList.toggle("is-active", b === btn); });

        if (mode === "failover") {
          simNode1.classList.add("is-offline");
          if (simNode1State) simNode1State.textContent = "OFFLINE · lrm: dead";
          if (simNode1Load) simNode1Load.textContent = "CPU 0% · RAM 0% · FENCED";
          fillChips(simNode1Vms, ["Sõlm rikkis — teenused ümber tõstetud"]);
          if (simNode2State) simNode2State.textContent = "ACTIVE · FAILOVER MASTER";
          if (simNode2Load) simNode2Load.textContent = "CPU 68% · RAM 84% · 28/28 VDI OK";
          fillChips(simNode2Vms, [
            "Arstid VM 100–107 (HA)",
            "Kirurgid VM 111–116 (HA)",
            "Diagnostika VM 121–124",
            "Õed VM 131–136",
            "Admin VM 141–144"
          ]);
          if (simQuorum) simQuorum.textContent = "FAILOVER ACTIVE · 28/28 VDI ONLINE (~58s)";
          simLog.innerHTML =
            '<div><span class="log-err">[WARN]</span> pve-ha-lrm: node1 heartbeat lost — fencing confirmed</div>' +
            '<div><span class="log-err">[HA]</span> pve-ha-crm: relocating 14 VDI workloads from node1 -&gt; node2 using local-zfs replica</div>' +
            '<div><span class="log-ok">[OK]</span> All 28 VDI workstations online on node2 in 58s (RPO &lt; 15 min)</div>';
        } else if (mode === "failback") {
          simNode1.classList.remove("is-offline");
          if (simNode1State) simNode1State.textContent = "RECOVERED · ZFS RESYNC";
          if (simNode1Load) simNode1Load.textContent = "CPU 36% · RAM 51% · LIVE MIGRATION OK";
          fillChips(simNode1Vms, ["Arstid (VM 100–107)", "Kirurgid (VM 111–116)", "Mallid 901 / 902 / 903"]);
          if (simNode2State) simNode2State.textContent = "online · HA master";
          if (simNode2Load) simNode2Load.textContent = "CPU 30% · RAM 47% · BALANCED";
          fillChips(simNode2Vms, ["Diagnostika (VM 121–124)", "Õed (VM 131–136)", "Admin (VM 141–144)"]);
          if (simQuorum) simQuorum.textContent = "LIVE FAILBACK OK · 2/2 SÕLME BALANSEERITUD";
          simLog.innerHTML =
            '<div><span class="log-ok">[UP]</span> corosync: node1 rejoined cluster tartudiag-cl (quorum: 2/2)</div>' +
            '<div><span class="log-ok">[SYNC]</span> pvesr: ZFS delta sync completed with 0 data loss</div>' +
            '<div><span class="log-ok">[MIGRATE]</span> Live failback finished (0s downtime) — cluster nominal</div>';
        } else {
          simNode1.classList.remove("is-offline");
          if (simNode1State) simNode1State.textContent = "online · primary";
          if (simNode1Load) simNode1Load.textContent = "CPU 34% · RAM 52% · local-zfs SYNC";
          fillChips(simNode1Vms, ["Arstid (VM 100–107)", "Kirurgid (VM 111–116)", "Mallid 901 / 902 / 903"]);
          if (simNode2State) simNode2State.textContent = "online · HA master";
          if (simNode2Load) simNode2Load.textContent = "CPU 29% · RAM 46% · local-zfs OK";
          fillChips(simNode2Vms, ["Diagnostika (VM 121–124)", "Õed (VM 131–136)", "Admin (VM 141–144)"]);
          if (simQuorum) simQuorum.textContent = "QUORUM: OK · 28/28 VDI ONLINE";
          simLog.innerHTML =
            '<div><span class="log-ok">[OK]</span> pve-ha-crm: cluster tartudiag-cl quorum OK (nodes: 2/2)</div>' +
            '<div><span class="log-ok">[SYNC]</span> pvesr: local-zfs 5m snapshot replicated node1 &lt;-&gt; node2 (RPO &lt; 15m)</div>' +
            '<div><span class="log-dim">[MON]</span> zabbix-agent &amp; Dell iDRAC telemetry nominal · 28/28 VDI running</div>';
        }
      });
    });
  }
})();
