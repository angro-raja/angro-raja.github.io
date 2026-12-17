(function () {
  "use strict";

  /* ========================================================================
     0. Sleek Pre-Cache Loader (fondid + lõuend + eellaadimine)
     ======================================================================== */
  (function initPreloader() {
    var loader = document.getElementById("hx-preloader");
    if (!loader) return;
    var fill = document.getElementById("hx-preloader-fill");
    var pctEl = document.getElementById("hx-preloader-pct");
    var statusEl = document.getElementById("hx-preloader-status");
    var isFast = loader.classList.contains("is-fast");
    var finished = false;

    function finishLoader() {
      if (finished) return;
      finished = true;
      if (fill) fill.style.width = "100%";
      if (pctEl) pctEl.textContent = "100%";
      if (statusEl) statusEl.textContent = "VALMIS";
      try { sessionStorage.setItem("voco_preloaded", "1"); } catch (e) {}
      setTimeout(function () {
        loader.classList.add("is-done");
        setTimeout(function () {
          loader.style.display = "none";
        }, 420);
      }, isFast ? 60 : 180);
    }

    if (isFast) {
      finishLoader();
      return;
    }

    var p = 0;
    var tick = setInterval(function () {
      p = Math.min(92, p + Math.floor(10 + Math.random() * 14));
      if (fill) fill.style.width = p + "%";
      if (pctEl) pctEl.textContent = (p < 10 ? "00" : p < 100 ? "0" : "") + p + "%";
    }, 65);

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var minDelay = new Promise(function (resolve) { setTimeout(resolve, 460); });
    Promise.all([fontsReady, minDelay]).then(function () {
      clearInterval(tick);
      finishLoader();
    });

    setTimeout(function () {
      clearInterval(tick);
      finishLoader();
    }, 1500);
  })();

  /* ========================================================================
     1. Teema lüliti (Mode — tume #0a0a0d vaikimisi / hele #e4e2df)
     ======================================================================== */
  var themeButtons = document.querySelectorAll("[data-theme-toggle]");

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function syncThemeState() {
    var isLight = currentTheme() === "light";
    themeButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", isLight ? "true" : "false");
      btn.classList.toggle("is-light", isLight);
    });
  }

  syncThemeState();

  themeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = currentTheme() === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("voco-ennisz-theme", next);
      } catch (e) {}
      syncThemeState();
    });
  });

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
    var ctx = canvas.getContext("2d");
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

    var workOffset = parseInt(stage.getAttribute("data-work-offset"), 10) || 2;
    var workCount = parseInt(stage.getAttribute("data-work-count"), 10) || 5;
    var PARTICLE_COUNT = window.innerWidth < 768 ? 720 : 1450;
    var width = window.innerWidth;
    var height = window.innerHeight;
    var currentIndex = 0;
    var activeShape = "monogram";
    var lastWheelTime = 0;
    var touchStartY = 0;
    var pointer = { x: width / 2, y: height / 2, active: false };
    var targetColor = [227, 229, 234];
    var currentColor = [227, 229, 234];
    var textSwapTimer = null;

    var centerWrap = document.getElementById("stage-center");
    var centerKicker = document.getElementById("stage-kicker");
    var centerTitle = document.getElementById("stage-title");
    var centerTitleLink = document.getElementById("stage-title-link");
    var centerTitleText = document.getElementById("stage-title-text");
    var centerSubtitle = document.getElementById("stage-subtitle");
    var centerCards = document.getElementById("stage-cards");
    var centerActions = document.getElementById("stage-actions");
    var heroSubEl = document.getElementById("stage-hero-sub");
    var shockwaveEl = document.getElementById("stage-shockwave");
    var shockTimer = null;
    var scrollHint = document.getElementById("stage-scroll-hint");
    var scrollLabel = document.getElementById("scroll-label");
    var stageGlow = document.getElementById("stage-glow");
    var stageCounter = document.getElementById("stage-counter");
    var stageDots = document.querySelectorAll(".stage-dot[data-slide-jump]");

    var hudTlTitle = document.getElementById("hud-tl-title");
    var hudTlSub1 = document.getElementById("hud-tl-sub1");
    var hudTlSub2 = document.getElementById("hud-tl-sub2");
    var hudTrTitle = document.getElementById("hud-tr-title");
    var hudTrSub1 = document.getElementById("hud-tr-sub1");
    var hudTrSub2 = document.getElementById("hud-tr-sub2");

    var railHomeBtn = document.getElementById("rail-home-btn");
    var railAiBtn = document.getElementById("rail-ai-btn");
    var railWorkBtn = document.getElementById("rail-work-btn");
    var railSkillsBtn = document.getElementById("rail-skills-btn");
    var railHobbiesBtn = document.getElementById("rail-hobbies-btn");
    var railContactBtn = document.getElementById("rail-contact-btn");
    var railWorkSublist = document.getElementById("rail-work-sublist");
    var catCurtainEl = document.getElementById("stage-cat-curtain");
    var catLabelEl = document.getElementById("stage-cat-label");
    var catCurtainTimer = null;

    var centerExtra = document.getElementById("stage-extra-strip");
    var sidePanel = document.getElementById("stage-side-panel");
    var sideBody = document.getElementById("stage-side-body");
    var sideBackBtn = document.getElementById("stage-side-back");
    var sideInner = sidePanel ? sidePanel.querySelector(".stage-side-inner") : null;
    var isSideOpen = false;

    function escHtml(str) {
      return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function closeSidePanel() {
      if (!isSideOpen) return;
      isSideOpen = false;
      stage.classList.remove("is-side-open");
      if (sidePanel) sidePanel.setAttribute("aria-hidden", "true");
    }

    function openSidePanel(slide) {
      if (!sidePanel || !sideBody || !slide || !slide.caseData) return;
      var c = slide.caseData;
      var html =
        '<div class="side-detail-head">' +
          '<span class="side-detail-kicker mono">' + escHtml(slide.kicker || c.module || "") + '</span>' +
          '<h2>' + escHtml(c.title || slide.short || "") + '</h2>' +
          (c.excerpt ? '<p class="side-detail-lead">' + escHtml(c.excerpt) + '</p>' : '') +
        '</div>' +
        '<div class="side-spec-row">' +
          '<div class="side-spec-item"><span class="mono">A // KATEGOORIA</span><strong>' + escHtml(c.module || "VOCO IS26") + '</strong></div>' +
          '<div class="side-spec-item"><span class="mono">B // ROLL &amp; PERIOOD</span><strong>' + escHtml((c.role || "VOCO IS26") + (c.year ? " · " + c.year : "")) + '</strong></div>' +
          '<div class="side-spec-item"><span class="mono">C // TULEMUS</span><strong>' + escHtml(c.outcome || "Valmis") + '</strong></div>' +
          '<div class="side-spec-item"><span class="mono">D // TEHNOLOOGIAD</span><strong>' + escHtml(c.techs || "—") + '</strong></div>' +
        '</div>';

      if (c.learned || c.reflection) {
        html += '<div class="side-notes-grid">';
        if (c.learned) {
          html += '<div class="side-note-box"><span class="mono">MIDA ÕPPISIN &amp; TEGIN</span><p>' + escHtml(c.learned) + '</p></div>';
        }
        if (c.reflection) {
          html += '<div class="side-note-box"><span class="mono">REFLEKSIOON &amp; JÄRELDUS</span><p>' + escHtml(c.reflection) + '</p></div>';
        }
        html += '</div>';
      }

      if (Array.isArray(c.labs) && c.labs.length > 0) {
        html += '<div class="side-labs-wrap"><div class="side-labs-title mono">SEOTUD LABORID &amp; DOKUMENDID (' + c.labs.length + ')</div><div class="side-labs-list">';
        c.labs.forEach(function (lb) {
          var docLink = lb.doc_url || lb.url || "";
          html +=
            '<div class="side-lab-row">' +
              '<span class="side-lab-code mono">' + escHtml(lb.code || "LAB") + '</span>' +
              '<div class="side-lab-main"><strong>' + escHtml(lb.title || "") + '</strong>' +
              (lb.summary ? '<span>' + escHtml(lb.summary) + '</span>' : '') + '</div>' +
              (docLink ? '<button type="button" class="hx-doc-btn mono" data-doc-preview="' + escHtml(docLink) + '" data-doc-title="' + escHtml(lb.title || "Dokument") + '">EELVAADE ⊞</button>' : '') +
            '</div>';
        });
        html += '</div></div>';
      }

      if (c.url) {
        html += '<div class="side-detail-foot"><a class="hx-stage-link mono is-primary" href="' + escHtml(c.url) + '">Ava täisleht →</a></div>';
      }

      sideBody.innerHTML = html;
      if (sideInner) sideInner.scrollTop = 0;
      isSideOpen = true;
      stage.classList.add("is-side-open");
      sidePanel.setAttribute("aria-hidden", "false");
    }

    if (sideBackBtn) {
      sideBackBtn.addEventListener("click", closeSidePanel);
    }

    var railSubButtons = document.querySelectorAll("[data-slide-jump]");
    var railSkillsSublist = document.getElementById("rail-skills-sublist");
    var railTrackFill1 = document.getElementById("rail-track-fill-1");
    var railTrackFill2 = document.getElementById("rail-track-fill-2");
    var railTrackFill3 = document.getElementById("rail-track-fill-3");

    var CARD_ICONS = {
      chat: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M3.5 5.5A2.5 2.5 0 0 1 6 3h8a2.5 2.5 0 0 1 2.5 2.5v5.5A2.5 2.5 0 0 1 14 13.5H8.5L4.5 16.5v-3H6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      bolt: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M11 2.5L4.5 11h5l-1 6.5L15.5 9h-5l.5-6.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
      wrench: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M12.8 4.2a3.8 3.8 0 0 0-4.9 4.9L4 13l3 3 3.9-3.9a3.8 3.8 0 0 0 4.9-4.9l-2.2 2.2-2.2-.8-.8-2.2 2.2-2.2z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
      spark: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M10 2.5l1.9 5.6L17.5 10l-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9L10 2.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
      cpu: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><rect x="5.5" y="5.5" width="9" height="9" rx="1.8" stroke="currentColor" stroke-width="1.4"/><path d="M8 2.5v3M12 2.5v3M8 14.5v3M12 14.5v3M2.5 8h3M2.5 12h3M14.5 8h3M14.5 12h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
      terminal: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5" stroke="currentColor" stroke-width="1.4"/><path d="M6 8l2.5 2L6 12M10.5 12H14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      server: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><rect x="3" y="3.5" width="14" height="5" rx="1.5" stroke="currentColor" stroke-width="1.4"/><rect x="3" y="11.5" width="14" height="5" rx="1.5" stroke="currentColor" stroke-width="1.4"/><circle cx="6.2" cy="6" r="0.9" fill="currentColor"/><circle cx="6.2" cy="14" r="0.9" fill="currentColor"/></svg>',
      layers: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M10 3L2.5 7 10 11l7.5-4L10 3z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M2.5 10.5L10 14.5l7.5-4M2.5 14L10 18l7.5-4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      network: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="4.5" r="2" stroke="currentColor" stroke-width="1.4"/><circle cx="4.5" cy="15" r="2" stroke="currentColor" stroke-width="1.4"/><circle cx="15.5" cy="15" r="2" stroke="currentColor" stroke-width="1.4"/><path d="M10 6.5V10m0 0l-4.2 3.2M10 10l4.2 3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
      shield: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M10 2.5l6 2.5v4.5c0 4-2.6 6.8-6 8-3.4-1.2-6-4-6-8V5l6-2.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
      wave: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M2.5 10h2l1.8-4.5 2.4 9 2.4-7 1.9 4.5 1.5-2h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    var defaultHud = {
      tlTitle: hudTlTitle ? hudTlTitle.innerHTML : "",
      tlSub1: hudTlSub1 ? hudTlSub1.innerHTML : "",
      tlSub2: hudTlSub2 ? hudTlSub2.innerHTML : "",
      trTitle: hudTrTitle ? hudTrTitle.textContent : "",
      trSub1: hudTrSub1 ? hudTrSub1.innerHTML : "",
      trSub2: hudTrSub2 ? hudTrSub2.textContent : ""
    };

    var bgStars = [];
    for (var sIdx = 0; sIdx < 24; sIdx++) {
      bgStars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.45 + Math.random() * 0.75,
        a: 0.05 + Math.random() * 0.09,
        depth: 5 + Math.random() * 12
      });
    }

    var particles = [];
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      var a0 = Math.random() * Math.PI * 2;
      var sp0 = 240 + Math.random() * Math.max(width, height) * 0.65;
      particles.push({
        x: width / 2 + Math.cos(a0) * sp0,
        y: height / 2 + Math.sin(a0) * sp0,
        tx: width / 2,
        ty: height / 2,
        vx: 0,
        vy: 0,
        bx: 0,
        by: 0,
        bz: 0,
        lane: 0,
        angle: 0,
        radius: 0,
        r: 0.9 + Math.random() * 1.15,
        alpha: 0.34 + Math.random() * 0.66,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.9,
        spring: 0.044 + Math.random() * 0.026
      });
    }

    // 28 VDI tööjaama koordinaadid 2 Proxmoxi sõlme ümber (lai ja vaba haigla IT topoloogia)
    function computeHospitalLayout() {
      var cx = width / 2;
      var cy = height / 2;
      var spanX = Math.min(width * 0.37, 455);
      var spanY = Math.min(height * 0.33, 248);
      var node1X = cx - spanX * 0.86;
      var node2X = cx + spanX * 0.86;
      var nodeW = Math.min(width * 0.11, 128);
      var nodeH = Math.min(height * 0.28, 200);
      var vdis = [];
      for (var v = 0; v < 28; v++) {
        var topHalf = v < 14;
        var idxInRow = topHalf ? v : v - 14;
        var frac = idxInRow / 13 - 0.5;
        var arcX = cx + frac * spanX * 2.02;
        var arcCurve = Math.cos(frac * Math.PI * 0.85) * 32;
        var arcY = topHalf ? cy - spanY * 0.96 - arcCurve : cy + spanY * 0.94 + arcCurve;
        vdis.push({
          x: arcX,
          y: arcY,
          hostX: idxInRow < 7 ? node1X : node2X,
          hostY: cy,
          side: idxInRow < 7 ? 1 : 2
        });
      }
      return { cx: cx, cy: cy, spanX: spanX, spanY: spanY, node1X: node1X, node2X: node2X, nodeW: nodeW, nodeH: nodeH, vdis: vdis };
    }

    function sampleWordmarkPoints(count) {
      var off = document.createElement("canvas");
      var isCompact = width < 760;
      var ow = isCompact ? 560 : 1080;
      var oh = isCompact ? 340 : 260;
      off.width = ow;
      off.height = oh;
      var octx = off.getContext("2d");
      octx.clearRect(0, 0, ow, oh);
      octx.fillStyle = "#ffffff";
      octx.textAlign = "center";
      octx.textBaseline = "middle";

      if (isCompact) {
        octx.font = '700 118px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
        octx.fillText("ANGRO", ow / 2, oh * 0.34);
        octx.fillText("RAJA", ow / 2, oh * 0.70);
      } else {
        octx.font = '700 132px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
        octx.fillText("ANGRO RAJA", ow / 2, oh / 2 + 6);
      }

      var data = octx.getImageData(0, 0, ow, oh).data;
      var valid = [];
      for (var y = 0; y < oh; y += 3) {
        for (var x = 0; x < ow; x += 3) {
          if (data[(y * ow + x) * 4 + 3] > 125) valid.push([x - ow / 2, y - oh / 2]);
        }
      }

      var targetWidth = isCompact ? Math.min(width * 0.84, 420) : Math.min(width - 360, 820);
      var scale = targetWidth / (isCompact ? 470 : 940);
      var baseY = height / 2 - (isCompact ? 34 : 28);
      var pts = [];

      for (var i = 0; i < count; i++) {
        var pick = valid[Math.floor((i * 7919) % valid.length)] || [0, 0];
        var jitter = i % 13 === 0 ? 3.2 : 1.0;
        pts.push({
          tx: width / 2 + (pick[0] + (Math.random() - 0.5) * jitter) * scale,
          ty: baseY + (pick[1] + (Math.random() - 0.5) * jitter) * scale,
          bx: pick[0] / (ow / 2),
          by: pick[1] / (oh / 2),
          lane: 0
        });
      }
      return pts;
    }

    function buildShape(shape, count) {
      var cx = width / 2;
      var cy = height / 2;
      var s = Math.min(width, height);
      var pts = [];
      var i, t, ang, rad, x, y;

      if (shape === "monogram") {
        return sampleWordmarkPoints(count);
      }

      if (shape === "halo") {
        for (i = 0; i < count; i++) {
          ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
          var layer = i % 3;
          rad = s * (0.28 + layer * 0.055 + Math.random() * 0.06);
          if (i % 9 === 0) rad *= 1.3;
          pts.push({ tx: cx + Math.cos(ang) * rad * 1.24, ty: cy + Math.sin(ang) * rad * 0.82, angle: ang, radius: rad, lane: layer });
        }
        return pts;
      }

      if (shape === "sphere") {
        // Lai avatud rõngas-kera 3 tugevuse kaardi ümber
        var rSph = s * 0.39;
        for (i = 0; i < count; i++) {
          var phi = Math.acos(1 - (2 * (i + 0.5)) / count);
          var theta = Math.PI * (1 + Math.sqrt(5)) * i;
          var sx = Math.sin(phi) * Math.cos(theta) * rSph * 1.25;
          var sy = Math.cos(phi) * rSph * 0.88;
          var sz = Math.sin(phi) * Math.sin(theta) * rSph;
          var p0 = 640 / (640 + sz);
          pts.push({ tx: cx + sx * p0, ty: cy + sy * p0, bx: sx, by: sy, bz: sz, lane: 0 });
        }
        return pts;
      }

      if (shape === "wide-servers") {
        // Väga lai: 4 kõrget serverikappi vasakul/paremal + üle ekraani jooksvad käsurea/protsessijooned
        var rackW = Math.min(width * 0.13, 140);
        var rackH = Math.min(height * 0.54, 410);
        var rackXs = [cx - width * 0.34, cx - width * 0.21, cx + width * 0.21, cx + width * 0.34];
        for (i = 0; i < count; i++) {
          if (i < count * 0.72) {
            var rIdx = i % 4;
            var rx = rackXs[rIdx];
            var sub = Math.floor(i / 4) % 9;
            if (sub < 4) {
              var frac = ((i * 17) % 100) / 100 - 0.5;
              if (sub === 0) { x = rx + frac * rackW; y = cy - rackH / 2; }
              else if (sub === 1) { x = rx + frac * rackW; y = cy + rackH / 2; }
              else if (sub === 2) { x = rx - rackW / 2; y = cy + frac * rackH; }
              else { x = rx + rackW / 2; y = cy + frac * rackH; }
              pts.push({ tx: x, ty: y, lane: 1 });
            } else {
              // Serveri blade-riiulid sees
              var shelf = (sub - 4) / 4 - 0.5;
              var sf = ((i * 23) % 100) / 100 - 0.5;
              pts.push({ tx: rx + sf * (rackW * 0.84), ty: cy + shelf * (rackH * 0.78), lane: 2, bx: rIdx });
            }
          } else {
            // Horisontaalsed süsteemi- ja terminalivood ülal/all
            var topLine = i % 2 === 0;
            var norm = ((i * 31) % 1000) / 1000 - 0.5;
            pts.push({
              tx: cx + norm * Math.min(width * 0.78, 960),
              ty: cy + (topLine ? -rackH * 0.56 : rackH * 0.56),
              bx: norm + 0.5,
              lane: 3
            });
          }
        }
        return pts;
      }

      if (shape === "wide-network") {
        // Väga lai võrgutopoloogia: 6 sõlme üle kogu ekraani + pakettide magistraalid
        var netW = Math.min(width * 0.39, 470);
        var netH = Math.min(height * 0.28, 210);
        var hubs = [
          [cx - netW, cy - netH * 0.65],
          [cx, cy - netH],
          [cx + netW, cy - netH * 0.65],
          [cx - netW, cy + netH * 0.65],
          [cx, cy + netH],
          [cx + netW, cy + netH * 0.65]
        ];
        var edges = [[0,1],[1,2],[3,4],[4,5],[0,3],[2,5],[0,4],[1,3],[1,5],[2,4]];
        for (i = 0; i < count; i++) {
          if (i < count * 0.42) {
            var h = hubs[i % 6];
            ang = i * 0.38;
            rad = 26 + (i % 3) * 11;
            pts.push({ tx: h[0] + Math.cos(ang) * rad, ty: h[1] + Math.sin(ang) * rad, bx: h[0], by: h[1], angle: ang, radius: rad, lane: 1 });
          } else {
            var e = edges[i % edges.length];
            t = ((i * 29) % 100) / 100;
            var aH = hubs[e[0]], bH = hubs[e[1]];
            pts.push({ tx: aH[0] + (bH[0] - aH[0]) * t, ty: aH[1] + (bH[1] - aH[1]) * t, bx: t, lane: 2 });
          }
        }
        return pts;
      }

      if (shape === "wide-virt") {
        // Väga lai virtualiseerimine: vasak/parem ZFS salvestusrõngad + 3-kihiline VM hüperviisori virn
        var vw = Math.min(width * 0.37, 450);
        var vh = Math.min(height * 0.28, 210);
        for (i = 0; i < count; i++) {
          if (i < count * 0.48) {
            var isLeft = i % 2 === 0;
            var ox = cx + (isLeft ? -vw * 0.82 : vw * 0.82);
            var rr = s * (0.09 + ((i % 5) / 5) * 0.14);
            ang = (i / count) * Math.PI * 16;
            pts.push({ tx: ox + Math.cos(ang) * rr, ty: cy + Math.sin(ang) * rr, bx: ox, angle: ang, radius: rr, lane: isLeft ? 1 : -1 });
          } else {
            // 3 laia isomeetrilist hüperviisori/VM kihti ülal ja all
            var layerIdx = i % 3;
            var ly = cy + (layerIdx === 0 ? -vh * 0.92 : layerIdx === 1 ? vh * 0.72 : vh * 1.02);
            var lw = vw * (1.2 - layerIdx * 0.12);
            var lf = ((i * 19) % 100) / 100 - 0.5;
            pts.push({ tx: cx + lf * lw * 1.35, ty: ly + Math.sin(lf * Math.PI) * 14, bx: lf, lane: 3 });
          }
        }
        return pts;
      }

      if (shape === "hospital-ha") {
        // Minimalistlik haigla Proxmox HA: 2 puhast välimist klastrirõngast + 28 peent VDI punkti ülemisel/alumisel väliskaarel
        var hx = Math.min(width * 0.31, 370);
        var hy = Math.min(height * 0.34, 248);
        var ringNodeR = s * 0.145;
        for (i = 0; i < count; i++) {
          if (i < count * 0.62) {
            var isN1 = i % 2 === 0;
            var nx = cx + (isN1 ? -hx * 0.84 : hx * 0.84);
            var rN = ringNodeR * (0.65 + ((i % 3) / 3) * 0.38);
            ang = (i / count) * Math.PI * 16;
            pts.push({ tx: nx + Math.cos(ang) * rN, ty: cy + Math.sin(ang) * rN, bx: nx, angle: ang, radius: rN, lane: isN1 ? 1 : -1 });
          } else {
            // 28 vaikset VDI tööjaama ülemisel ja alumisel avatud väliskaarel (ei sega keskmist UI-d)
            var vIdx = i % 28;
            var topArc = vIdx < 14;
            var idxRow = topArc ? vIdx : vIdx - 14;
            var fracV = idxRow / 13 - 0.5;
            var vx = cx + fracV * Math.min(width * 0.66, 790);
            var vy = cy + (topArc ? -hy * 0.96 - Math.cos(fracV * Math.PI * 0.8) * 18 : hy * 0.96 + Math.cos(fracV * Math.PI * 0.8) * 18);
            ang = i * 1.1;
            pts.push({ tx: vx + Math.cos(ang) * 3.5, ty: vy + Math.sin(ang) * 3.5, bx: fracV + 0.5, lane: 3 });
          }
        }
        return pts;
      }

      if (shape === "raid") {
        // Teemakohane: 2U/4U serverikapi kettasahtlid vasakul & paremal serval + RAID-1 peegeldussiini ülemine/alumine kanal
        var rackX = Math.min(width * 0.40, 485);
        var rackH = Math.min(height * 0.50, 340);
        var bayCount = 6;
        var busW = Math.min(width * 0.68, 820);
        var busY = Math.min(height * 0.35, 255);
        for (i = 0; i < count; i++) {
          if (i < count * 0.56) {
            var isLeft = i % 2 === 0;
            var bayIdx = Math.floor(i / 2) % bayCount;
            var bxBase = cx + (isLeft ? -rackX : rackX);
            var byBase = cy - rackH / 2 + (bayIdx + 0.5) * (rackH / bayCount);
            var uBay = ((i * 23) % 100) / 100 - 0.5;
            pts.push({
              tx: bxBase + uBay * 66,
              ty: byBase + ((i % 3) - 1) * 4.5,
              bx: uBay + 0.5,
              by: bayIdx,
              lane: isLeft ? 1 : -1
            });
          } else {
            var isTopBus = i % 2 === 0;
            var tBus = ((i * 31) % 100) / 100;
            pts.push({
              tx: cx + (tBus - 0.5) * busW,
              ty: cy + (isTopBus ? -busY : busY) + (Math.random() - 0.5) * 2.5,
              bx: tBus,
              lane: isTopBus ? 2 : 3
            });
          }
        }
        return pts;
      }

      if (shape === "tree") {
        // Teemakohane: Windows 4-ruuduline arhitektuurne võrestik äärtes + Active Directory OU harud üleval/all
        var paneX = Math.min(width * 0.41, 495);
        var paneSize = Math.min(width * 0.08, 84);
        var adTopY = cy - Math.min(height * 0.34, 245);
        var adBotY = cy + Math.min(height * 0.34, 245);
        var adSpan = Math.min(width * 0.64, 780);
        for (i = 0; i < count; i++) {
          if (i < count * 0.54) {
            var wing = i % 2 === 0 ? -1 : 1;
            var paneIdx = Math.floor(i / 2) % 4;
            var colP = paneIdx % 2;
            var rowP = Math.floor(paneIdx / 2);
            var pcx = cx + wing * paneX + (colP - 0.5) * (paneSize + 10);
            var pcy = cy + (rowP - 0.5) * (paneSize + 10);
            var sideP = i % 4;
            var fP = ((i * 17) % 100) / 100 - 0.5;
            var halfP = paneSize * 0.46;
            if (sideP === 0) { x = pcx + fP * paneSize * 0.92; y = pcy - halfP; }
            else if (sideP === 1) { x = pcx + fP * paneSize * 0.92; y = pcy + halfP; }
            else if (sideP === 2) { x = pcx - halfP; y = pcy + fP * paneSize * 0.92; }
            else { x = pcx + halfP; y = pcy + fP * paneSize * 0.92; }
            pts.push({ tx: x, ty: y, bx: fP + 0.5, lane: 1 });
          } else {
            var isTopAd = i % 2 === 0;
            var tAd = ((i * 29) % 100) / 100;
            pts.push({
              tx: cx + (tAd - 0.5) * adSpan,
              ty: isTopAd ? adTopY : adBotY,
              bx: tAd,
              lane: isTopAd ? 2 : 3
            });
          }
        }
        return pts;
      }

      if (shape === "topology") {
        // Teemakohane: 3 kommutaatoriga VLAN 66/77 trunk-magistraal ülal + fiiber-uplinkid äärtes + ligipääsupordid all
        var netW = Math.min(width * 0.70, 860);
        var netTop = cy - Math.min(height * 0.34, 248);
        var netBot = cy + Math.min(height * 0.34, 248);
        for (i = 0; i < count; i++) {
          if (i < count * 0.44) {
            var tTrunk = i / (count * 0.44);
            pts.push({
              tx: cx + (tTrunk - 0.5) * netW,
              ty: netTop + (i % 2 === 0 ? -6 : 6),
              bx: tTrunk,
              lane: 1
            });
          } else if (i < count * 0.72) {
            var isLeftFib = i % 2 === 0;
            var tFib = ((i * 19) % 100) / 100;
            pts.push({
              tx: cx + (isLeftFib ? -netW * 0.5 : netW * 0.5),
              ty: netTop + tFib * (netBot - netTop),
              bx: tFib,
              lane: 2
            });
          } else {
            var tBot = ((i * 23) % 100) / 100;
            pts.push({
              tx: cx + (tBot - 0.5) * netW,
              ty: netBot + (Math.random() - 0.5) * 3,
              bx: tBot,
              lane: 3
            });
          }
        }
        return pts;
      }

      if (shape === "ai-agents") {
        // Teemakohane: Multi-agent närvivõrgu tähelepanukaared üleval & all + token-voo sambad vasakul/paremal
        var aiSpanX = Math.min(width * 0.41, 495);
        var aiArcY = Math.min(height * 0.33, 240);
        for (i = 0; i < count; i++) {
          if (i < count * 0.62) {
            var isUpper = i % 2 === 0;
            var arcBand = Math.floor(i / 2) % 3;
            var uArc = ((i * 17) % 100) / 100;
            var xArc = cx + (uArc - 0.5) * aiSpanX * 2;
            var lift = Math.sin(uArc * Math.PI) * (58 + arcBand * 22);
            var yArc = cy + (isUpper ? -aiArcY * 0.76 - lift : aiArcY * 0.76 + lift);
            pts.push({ tx: xArc, ty: yArc, bx: uArc, by: arcBand, lane: isUpper ? 1 : 2 });
          } else {
            var isInCol = i % 2 === 0;
            var rowTok = (i % 7) - 3;
            var tTok = ((i * 29) % 100) / 100;
            pts.push({
              tx: cx + (isInCol ? -aiSpanX : aiSpanX) + (tTok - 0.5) * 28,
              ty: cy + rowTok * 38,
              bx: tTok,
              lane: 3
            });
          }
        }
        return pts;
      }

      if (shape === "linux-terminal") {
        // Teemakohane: Linux CLI käsuribad ülemises/alumises avatud tsoonis + Docker konteineriplokid äärtes
        var tw = Math.min(width * 0.72, 880);
        var th = Math.min(height * 0.66, 510);
        var tl = cx - tw / 2;
        var tt = cy - th / 2;
        for (i = 0; i < count; i++) {
          if (i < count * 0.42) {
            // Ülemine ja alumine terminali logi/käsuvoog (vaba tsoon tekstist eemal)
            var isTopCli = i % 2 === 0;
            var lineIdx = Math.floor(i / 2) % 2;
            var uCli = ((i * 19) % 100) / 100;
            pts.push({
              tx: tl + 28 + uCli * (tw - 56),
              ty: isTopCli ? (tt + 18 + lineIdx * 14) : (tt + th - 16 - lineIdx * 14),
              bx: uCli,
              lane: 1
            });
          } else if (i < count * 0.88) {
            // Vasaku ja parema serva Docker konteinerite virnad (4 konteinerit kummalgi küljel)
            var isLeftDock = i % 2 === 0;
            var boxIdx = Math.floor(i / 2) % 4;
            var bxD = isLeftDock ? (tl + 22) : (tl + tw - 22);
            var byD = cy - 114 + boxIdx * 76;
            var edgeD = i % 4;
            var fD = ((i * 23) % 100) / 100 - 0.5;
            if (edgeD === 0) { x = bxD + fD * 34; y = byD - 20; }
            else if (edgeD === 1) { x = bxD + fD * 34; y = byD + 20; }
            else if (edgeD === 2) { x = bxD - 17; y = byD + fD * 40; }
            else { x = bxD + 17; y = byD + fD * 40; }
            pts.push({ tx: x, ty: y, bx: fD + 0.5, lane: 2 });
          } else {
            // Üks vilkuv bash kursor üleval vasakul
            var curX = tl + 26 + ((i * 5) % 8);
            var curY = tt + 12 + ((i * 7) % 14);
            pts.push({ tx: curX, ty: curY, lane: 4 });
          }
        }
        return pts;
      }

      if (shape === "skills-orbit") {
        // Kaks puhast kaldus välimist orbiiti (raamib kaardid ilma segamata)
        var skRx = Math.min(width * 0.41, 490);
        var skRy = Math.min(height * 0.34, 265);
        for (i = 0; i < count; i++) {
          var orbitIdx = i % 2;
          ang = (i / count) * Math.PI * 16;
          var tilt = orbitIdx === 0 ? -0.18 : 0.18;
          var rxS = skRx * (0.92 + orbitIdx * 0.08);
          var ryS = skRy * (0.88 + orbitIdx * 0.10);
          var oxS = Math.cos(ang) * rxS;
          var oyS = Math.sin(ang) * ryS;
          pts.push({
            tx: cx + oxS * Math.cos(tilt) - oyS * Math.sin(tilt),
            ty: cy + oxS * Math.sin(tilt) + oyS * Math.cos(tilt),
            angle: ang,
            bx: rxS,
            by: ryS,
            bz: tilt,
            lane: orbitIdx + 1
          });
        }
        return pts;
      }

      if (shape === "smart-home") {
        // Teemakohane: Home Assistant koduautomaatika korruseplaan äärtes + MQTT/Zigbee andurite siinid üleval & all
        var hmX = Math.min(width * 0.41, 495);
        var hmH = Math.min(height * 0.48, 320);
        var hmBusW = Math.min(width * 0.68, 820);
        var hmBusY = Math.min(height * 0.34, 248);
        for (i = 0; i < count; i++) {
          if (i < count * 0.56) {
            var hmSide = i % 2 === 0 ? -1 : 1;
            var roomIdx = Math.floor(i / 2) % 3;
            var rcx = cx + hmSide * hmX;
            var rcy = cy - hmH * 0.32 + roomIdx * (hmH * 0.32);
            var sideE = i % 4;
            var fH = ((i * 19) % 100) / 100 - 0.5;
            if (sideE === 0) { x = rcx + fH * 78; y = rcy - 36; }
            else if (sideE === 1) { x = rcx + fH * 78; y = rcy + 36; }
            else if (sideE === 2) { x = rcx - 39; y = rcy + fH * 72; }
            else { x = rcx + 39; y = rcy + fH * 72; }
            pts.push({ tx: x, ty: y, bx: fH + 0.5, by: roomIdx, lane: 1 });
          } else {
            var isTopBusH = i % 2 === 0;
            var uBusH = ((i * 23) % 100) / 100;
            pts.push({
              tx: cx + (uBusH - 0.5) * hmBusW,
              ty: cy + (isTopBusH ? -hmBusY : hmBusY) + (Math.random() - 0.5) * 2.5,
              bx: uBusH,
              lane: isTopBusH ? 2 : 3
            });
          }
        }
        return pts;
      }

      if (shape === "design-mechanics") {
        // Teemakohane: Vasakul kuldlõike disainivõrestik & Bézier-kaar, paremal OBD-II tahhomeetri diagnostikakaar
        var dmX = Math.min(width * 0.41, 490);
        var dmR = Math.min(height * 0.24, 155);
        var dmSpan = Math.min(width * 0.66, 800);
        var dmY = Math.min(height * 0.35, 250);
        for (i = 0; i < count; i++) {
          if (i < count * 0.34) {
            var fG = ((i * 17) % 100) / 100 - 0.5;
            var segG = i % 4;
            if (segG === 0) { x = cx - dmX + fG * 96; y = cy - 96; }
            else if (segG === 1) { x = cx - dmX + fG * 96; y = cy + 96; }
            else if (segG === 2) { x = cx - dmX - 48; y = cy + fG * 192; }
            else { x = cx - dmX + 48; y = cy + fG * 192; }
            pts.push({ tx: x, ty: y, bx: fG + 0.5, lane: 1 });
          } else if (i < count * 0.70) {
            var tDial = (i - count * 0.34) / (count * 0.36);
            var dialAng = -Math.PI * 0.78 + tDial * Math.PI * 1.56;
            var dialR = dmR * (0.76 + (i % 2) * 0.14);
            pts.push({
              tx: cx + dmX + Math.cos(dialAng) * dialR * 0.62,
              ty: cy + Math.sin(dialAng) * dialR * 0.85,
              bx: tDial,
              angle: dialAng,
              lane: 2
            });
          } else {
            var isTopDm = i % 2 === 0;
            var uDm = ((i * 29) % 100) / 100;
            pts.push({
              tx: cx + (uDm - 0.5) * dmSpan,
              ty: cy + (isTopDm ? -dmY : dmY),
              bx: uDm,
              lane: 3
            });
          }
        }
        return pts;
      }

      if (shape === "hobbies-audio") {
        // Kaks puhast kuldset helilainet ülemises ja alumises avatud servas (ei sega kaarte!)
        var audW = Math.min(width * 0.72, 880);
        var audOffsetY = Math.min(height * 0.32, 236);
        for (i = 0; i < count; i++) {
          var waveRow = i % 2;
          var normA = (i / count) - 0.5;
          var baseRowY = cy + (waveRow === 0 ? -audOffsetY : audOffsetY);
          pts.push({
            tx: cx + normA * audW,
            ty: baseRowY,
            bx: normA,
            by: waveRow,
            bz: baseRowY,
            lane: 1
          });
        }
        return pts;
      }

      var spanW = Math.min(width * 0.76, 860);
      for (i = 0; i < count; i++) {
        var row = i % 6;
        var normW = i / count - 0.5;
        pts.push({ tx: cx + normW * spanW, ty: cy + (row - 2.5) * 30, bx: normW, by: row, lane: row });
      }
      return pts;
    }

    function triggerBurst(strength) {
      if (prefersReduced) return;
      var cx = width / 2;
      var cy = height / 2;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var dx = p.x - cx;
        var dy = p.y - cy;
        var dist = Math.sqrt(dx * dx + dy * dy) || 1;
        var kick = strength * (0.45 + Math.random() * 0.85);
        p.vx += (dx / dist) * kick + (Math.random() - 0.5) * strength * 0.7;
        p.vy += (dy / dist) * kick + (Math.random() - 0.5) * strength * 0.7;
      }
    }

    function triggerVortexBurst(strength, colorHex) {
      if (prefersReduced) return;
      var cx = width / 2;
      var cy = height / 2;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var dx = p.x - cx;
        var dy = p.y - cy;
        var dist = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = dx / dist;
        var ny = dy / dist;
        var kick = strength * (0.55 + Math.random() * 0.85);
        // Radiaalne plahvatus + võimas pööris-spiraal uude alakategooriasse
        p.vx += nx * kick - ny * kick * 0.92;
        p.vy += ny * kick + nx * kick * 0.92;
      }
      if (shockwaveEl) {
        shockwaveEl.style.setProperty("--shock-color", colorHex || "#43c07a");
        shockwaveEl.classList.remove("is-firing");
        void shockwaveEl.offsetWidth;
        shockwaveEl.classList.add("is-firing");
        if (shockTimer) clearTimeout(shockTimer);
        shockTimer = setTimeout(function () {
          shockwaveEl.classList.remove("is-firing");
        }, 1350);
      }
    }

    function applySlide(index, instant) {
      closeSidePanel();
      var prevIndex = currentIndex;
      currentIndex = Math.max(0, Math.min(slidesData.length - 1, index));
      var slide = slidesData[currentIndex];
      var isWork = slide.section === "work";
      var isDramatic = Boolean(slide.dramaticTransition);
      activeShape = slide.shape;

      var prevSlide = slidesData[prevIndex];
      var categoryChanged = prevSlide && (prevSlide.section !== slide.section || prevSlide.group !== slide.group);
      var goingDown = currentIndex >= prevIndex;
      if (!instant && prevIndex !== currentIndex) {
        if (categoryChanged) {
          triggerVortexBurst(13.5, slide.color || "#cee49f");
          if (catCurtainEl && catLabelEl && slide.catLabel) {
            catLabelEl.textContent = slide.catLabel;
            catCurtainEl.classList.remove("is-active");
            void catCurtainEl.offsetWidth;
            catCurtainEl.classList.add("is-active");
            if (catCurtainTimer) clearTimeout(catCurtainTimer);
            catCurtainTimer = setTimeout(function () {
              catCurtainEl.classList.remove("is-active");
            }, 860);
          }
        } else {
          triggerBurst(4.6);
        }
      }

      var slideAccentHex = slide.color || (currentTheme() === "light" ? "#1c1a17" : "#cee49f");
      stage.style.setProperty("--slide-accent", slideAccentHex);
      if (slide.bg) {
        stage.style.setProperty("--stage-bg", slide.bg);
      }
      if (centerWrap) {
        centerWrap.classList.toggle("is-dir-down", goingDown);
        centerWrap.classList.toggle("is-dir-up", !goingDown);
      }

      if (heroSubEl) {
        heroSubEl.classList.toggle("is-hidden", currentIndex !== 0);
      }

      var targets = buildShape(slide.shape, particles.length);
      for (var i = 0; i < particles.length; i++) {
        var t = targets[i];
        particles[i].tx = t.tx;
        particles[i].ty = t.ty;
        particles[i].bx = t.bx || 0;
        particles[i].by = t.by || 0;
        particles[i].bz = t.bz || 0;
        particles[i].angle = t.angle || 0;
        particles[i].radius = t.radius || 0;
        particles[i].lane = t.lane || 0;
        if (instant || prefersReduced) {
          particles[i].x = t.tx;
          particles[i].y = t.ty;
        }
      }

      if (slide.color) targetColor = hexToRgb(slide.color);
      else targetColor = currentTheme() === "light" ? [28, 26, 23] : [227, 229, 234];

      function updateCenterDom() {
        var hasCards = Array.isArray(slide.cards) && slide.cards.length > 0;
        var hasActions = Array.isArray(slide.actions) && slide.actions.length > 0;
        var accentHex = slide.color || (currentTheme() === "light" ? "#1c1a17" : "#a78bfa");
        if (centerWrap) {
          centerWrap.style.setProperty("--slide-accent", accentHex);
          centerWrap.classList.toggle("is-empty", !slide.title && !slide.subtitle && !hasCards);
          centerWrap.classList.toggle("is-work", isWork);
          centerWrap.classList.toggle("has-cards", hasCards);
          centerWrap.classList.remove("is-category-entry");
          if (isDramatic && !instant && !prefersReduced) {
            void centerWrap.offsetWidth;
            centerWrap.classList.add("is-category-entry");
          }
        }
        if (centerKicker) {
          centerKicker.hidden = !slide.kicker;
          centerKicker.textContent = slide.kicker || "";
          centerKicker.classList.toggle("is-dramatic-kicker", isDramatic);
        }
        if (slide.url && centerTitleLink && centerTitleText && centerTitle) {
          centerTitle.hidden = true;
          centerTitleLink.hidden = false;
          centerTitleLink.setAttribute("href", slide.url);
          centerTitleText.innerHTML = slide.title || "";
        } else if (centerTitle && centerTitleLink) {
          centerTitleLink.hidden = true;
          centerTitle.hidden = !slide.title;
          centerTitle.innerHTML = slide.title || "";
        }
        if (centerSubtitle) {
          centerSubtitle.hidden = !slide.subtitle;
          centerSubtitle.textContent = slide.subtitle || "";
        }
        if (centerCards) {
          if (hasCards) {
            centerCards.hidden = false;
            centerCards.innerHTML = "";
            var letters = ["A", "B", "C", "D"];
            slide.cards.forEach(function (cardData, cIdx) {
              var el = document.createElement(cardData.href ? "a" : "div");
              el.className = "hx-ledger-cell" + (cardData.href ? " is-clickable" : "");
              if (cardData.href) el.setAttribute("href", cardData.href);
              var idxLetter = letters[cIdx] || ("0" + (cIdx + 1));
              el.innerHTML =
                '<div class="hx-ledger-head mono">' +
                  '<span class="hx-ledger-letter">' + idxLetter + '</span>' +
                  '<span class="hx-ledger-sep" aria-hidden="true">//</span>' +
                  '<span class="hx-ledger-tag">' + (cardData.tag || ("0" + (cIdx + 1))) + '</span>' +
                '</div>' +
                '<h3>' + cardData.title + '</h3>' +
                '<p>' + cardData.desc + '</p>';
              centerCards.appendChild(el);
            });
          } else {
            centerCards.hidden = true;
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
        if (centerActions) {
          if (hasActions) {
            centerActions.hidden = false;
            centerActions.innerHTML = "";
            slide.actions.forEach(function (act, aIdx) {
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
                btn.addEventListener("click", function () { applySlide(act.jump, false); });
              } else if (act.sideOpen && slide.caseData) {
                btn = document.createElement("button");
                btn.type = "button";
                btn.addEventListener("click", function () { openSidePanel(slide); });
              } else if (act.viewSwitch) {
                btn = document.createElement("button");
                btn.type = "button";
                btn.addEventListener("click", function () { setHomeViewMode(act.viewSwitch); });
              } else if (act.caseOpen && slide.caseData) {
                btn = document.createElement("button");
                btn.type = "button";
                btn.addEventListener("click", function () { openCaseDrawer(slide.caseData); });
              } else {
                btn = document.createElement("a");
                btn.setAttribute("href", act.url || "#");
              }
              btn.className = "hx-stage-link mono" + (act.primary ? " is-primary" : "");
              var suffix = act.primary && (act.label || "").indexOf("→") === -1 && (act.label || "").indexOf("↑") === -1 ? " →" : "";
              btn.textContent = (act.label || "") + suffix;
              centerActions.appendChild(btn);
            });
          } else {
            centerActions.hidden = true;
            centerActions.innerHTML = "";
          }
        }
        if (centerWrap) centerWrap.classList.remove("is-transitioning");
      }

      if (textSwapTimer) clearTimeout(textSwapTimer);
      if (instant || prefersReduced || !centerWrap) {
        updateCenterDom();
      } else {
        centerWrap.classList.add("is-transitioning");
        textSwapTimer = setTimeout(updateCenterDom, 140);
      }

      if (scrollHint) scrollHint.classList.toggle("is-hidden", currentIndex === slidesData.length - 1);
      if (scrollLabel) {
        if (currentIndex === 0) scrollLabel.textContent = "Keri alla jätkamiseks";
        else if (isWork) scrollLabel.textContent = "Järgmine töö";
        else scrollLabel.textContent = "Keri edasi";
      }
      if (stageCounter) {
        var curStr = (currentIndex + 1 < 10 ? "0" : "") + (currentIndex + 1);
        var totStr = (slidesData.length < 10 ? "0" : "") + slidesData.length;
        stageCounter.textContent = curStr + " / " + totStr;
      }
      var rulerNum = document.getElementById("hx-ruler-num");
      if (rulerNum) {
        var rNum = currentIndex + 1;
        rulerNum.textContent = rNum < 10 ? "00" + rNum : "0" + rNum;
      }
      document.querySelectorAll(".hx-tick[data-tick-idx]").forEach(function (tk) {
        var tIdx = parseInt(tk.getAttribute("data-tick-idx"), 10);
        tk.classList.toggle("is-current", tIdx === currentIndex);
      });
      var ctxMeta = document.getElementById("hx-context-meta");
      if (ctxMeta) {
        ctxMeta.textContent = slide.hudMeta || "VOCO IS26 · TARTU";
      }
      function syncStageProgressCode() {
        var pCode = document.getElementById("hx-progress-code");
        if (pCode && !document.body.classList.contains("is-overview-mode")) {
          var pctS = slidesData.length > 1 ? Math.round((currentIndex / (slidesData.length - 1)) * 100) : 0;
          pCode.textContent = "P " + (pctS < 10 ? "00" + pctS : pctS < 100 ? "0" + pctS : String(pctS));
        }
      }
      window.__vocoSyncStageProgress = syncStageProgressCode;
      syncStageProgressCode();

      stageDots.forEach(function (dot) {
        var dIdx = parseInt(dot.getAttribute("data-slide-jump"), 10);
        dot.classList.toggle("is-active", dIdx === currentIndex);
      });
      if (stageGlow) {
        var glowHex = slide.color || (currentTheme() === "light" ? "#8c877c" : "#6c7699");
        stageGlow.style.setProperty("--glow-color", glowHex);
      }

      if (isWork) {
        if (hudTlTitle) hudTlTitle.innerHTML = '<span>' + (slide.hudLeftTitle || slide.title) + '</span><span class="hud-sep">·</span><span class="hud-muted">' + (slide.hudRightTitle || "2026") + '</span>';
        if (hudTlSub1) hudTlSub1.innerHTML = '<span>' + (slide.hudLeftSub || "") + '</span>' + (slide.url ? '<span aria-hidden="true"> · </span><a class="hud-link-strong" href="' + slide.url + '">Vaata projekti →</a>' : "");
        if (hudTlSub2) hudTlSub2.innerHTML = "";
        if (hudTrTitle) hudTrTitle.textContent = "";
        if (hudTrSub1) hudTrSub1.innerHTML = "";
        if (hudTrSub2) hudTrSub2.textContent = "";
      } else {
        if (hudTlTitle) hudTlTitle.innerHTML = defaultHud.tlTitle;
        if (hudTlSub1) hudTlSub1.innerHTML = defaultHud.tlSub1;
        if (hudTlSub2) hudTlSub2.innerHTML = defaultHud.tlSub2;
        if (hudTrTitle) hudTrTitle.textContent = defaultHud.trTitle;
        if (hudTrSub1) hudTrSub1.innerHTML = defaultHud.trSub1;
        if (hudTrSub2) hudTrSub2.textContent = defaultHud.trSub2;
      }

      var isSkills = slide.section === "skills";
      var isContact = slide.section === "contact";
      if (railHomeBtn) railHomeBtn.classList.toggle("is-active", !isWork && !isSkills && !isContact);
      if (railWorkBtn) railWorkBtn.classList.toggle("is-active", isWork);
      if (railSkillsBtn) railSkillsBtn.classList.toggle("is-active", isSkills);
      if (railContactBtn) railContactBtn.classList.toggle("is-active", isContact);
      if (railWorkSublist) railWorkSublist.classList.toggle("is-open", isWork);
      if (railSkillsSublist) railSkillsSublist.classList.toggle("is-open", isSkills);

      railSubButtons.forEach(function (btn) {
        var idx = parseInt(btn.getAttribute("data-slide-jump"), 10);
        btn.classList.toggle("is-active", idx === currentIndex);
      });

      if (railTrackFill1 && railTrackFill2) {
        var workIndex = currentIndex - workOffset;
        if (workIndex === 0) {
          railTrackFill1.style.opacity = "1";
          railTrackFill1.style.transform = "translateY(0px)";
          railTrackFill2.style.opacity = "0";
        } else if (workIndex >= 1 && workIndex < workCount) {
          railTrackFill1.style.opacity = "0";
          railTrackFill2.style.opacity = "1";
          railTrackFill2.style.transform = "translateY(" + (workIndex - 1) * 27 + "px)";
        } else {
          railTrackFill1.style.opacity = "0";
          railTrackFill2.style.opacity = "0";
        }
      }
      if (railTrackFill3) {
        var skillsOffset = workOffset + workCount;
        var skillsSubIdx = currentIndex - skillsOffset;
        if (isSkills && skillsSubIdx >= 0 && skillsSubIdx <= 3) {
          railTrackFill3.style.opacity = "1";
          railTrackFill3.style.transform = "translateY(" + (skillsSubIdx * 27) + "px)";
        } else {
          railTrackFill3.style.opacity = "0";
        }
      }
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      applySlide(currentIndex, true);
    }

    var dpr0 = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(width * dpr0);
    canvas.height = Math.floor(height * dpr0);
    ctx.setTransform(dpr0, 0, 0, dpr0, 0, 0);
    window.addEventListener("resize", resize, { passive: true });

    window.addEventListener("mousemove", function (e) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });
    window.addEventListener("mouseleave", function () { pointer.active = false; });

    window.addEventListener("wheel", function (e) {
      if (isAnyOverlayOpen()) return;
      if (isSideOpen && sideInner) {
        var canDown = sideInner.scrollTop + sideInner.clientHeight < sideInner.scrollHeight - 4;
        var canUp = sideInner.scrollTop > 4;
        if ((e.deltaY > 0 && canDown) || (e.deltaY < 0 && canUp)) {
          return;
        }
      }
      var now = Date.now();
      if (now - lastWheelTime < 500) return;
      if (Math.abs(e.deltaY) < 16) return;
      lastWheelTime = now;
      if (e.deltaY > 0 && currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      else if (e.deltaY < 0 && currentIndex > 0) applySlide(currentIndex - 1, false);
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (isAnyOverlayOpen()) return;
      if (e.key === "Escape" && isSideOpen) {
        e.preventDefault();
        closeSidePanel();
      } else if (e.key === "ArrowLeft" && isSideOpen) {
        e.preventDefault();
        closeSidePanel();
      } else if (e.key === "ArrowRight" && !isSideOpen && slidesData[currentIndex] && slidesData[currentIndex].caseData) {
        e.preventDefault();
        openSidePanel(slidesData[currentIndex]);
      } else if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        if (currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        if (currentIndex > 0) applySlide(currentIndex - 1, false);
      }
    });

    window.addEventListener("touchstart", function (e) {
      if (isAnyOverlayOpen()) return;
      if (e.touches && e.touches.length) touchStartY = e.touches[0].clientY;
    }, { passive: true });
    window.addEventListener("touchend", function (e) {
      if (isAnyOverlayOpen()) return;
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dy = touchStartY - e.changedTouches[0].clientY;
      if (Math.abs(dy) < 40) return;
      if (dy > 0 && currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      else if (dy < 0 && currentIndex > 0) applySlide(currentIndex - 1, false);
    }, { passive: true });

    document.querySelectorAll(".hx-tick[data-tick-idx]").forEach(function (tk) {
      tk.addEventListener("click", function () {
        var idxT = parseInt(tk.getAttribute("data-tick-idx"), 10);
        if (!isNaN(idxT)) applySlide(idxT, false);
      });
    });

    if (railHomeBtn) railHomeBtn.addEventListener("click", function () { applySlide(0, false); });
    if (railWorkBtn) railWorkBtn.addEventListener("click", function () { applySlide(workOffset, false); });
    railSubButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-slide-jump"), 10);
        if (!isNaN(idx)) applySlide(idx, false);
      });
    });
    if (scrollHint) {
      scrollHint.addEventListener("click", function () {
        if (currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      });
    }

    themeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        triggerBurst(5.2);
        var slide = slidesData[currentIndex];
        if (!slide.color) targetColor = currentTheme() === "light" ? [28, 26, 23] : [227, 229, 234];
        if (stageGlow) stageGlow.style.setProperty("--glow-color", slide.color || (currentTheme() === "light" ? "#8c877c" : "#6c7699"));
      });
    });

    var tNow = 0;
    function render() {
      tNow += 0.016;
      ctx.clearRect(0, 0, width, height);

      for (var c = 0; c < 3; c++) {
        currentColor[c] += (targetColor[c] - currentColor[c]) * 0.08;
      }
      var rCol = Math.round(currentColor[0]);
      var gCol = Math.round(currentColor[1]);
      var bCol = Math.round(currentColor[2]);

      var cx = width / 2;
      var cy = height / 2;
      var activeSlide = slidesData[currentIndex];
      var hasCenterText = activeSlide && (activeSlide.title || activeSlide.subtitle);

      // Sügavusparallaksiga tähekiht
      var pxNorm = pointer.x / (width || 1) - 0.5;
      var pyNorm = pointer.y / (height || 1) - 0.5;
      var starRgb = currentTheme() === "light" ? "65,62,56" : "190,196,214";
      for (var st = 0; st < bgStars.length; st++) {
        var bs = bgStars[st];
        ctx.fillStyle = "rgba(" + starRgb + "," + bs.a.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(bs.x * width - pxNorm * bs.depth, bs.y * height - pyNorm * bs.depth, bs.r, 0, Math.PI * 2);
        ctx.fill();
      }

      var rotY = tNow * 0.28;
      var cosY = Math.cos(rotY);
      var sinY = Math.sin(rotY);
      var rotX = 0.22 * Math.sin(tNow * 0.4);
      var cosX = Math.cos(rotX);
      var sinX = Math.sin(rotX);

      // Minimalistlikud herasymenkox.com arhitektuursed taustajooned — ühendavad osakeste skulptuurid ja UI-võrgustiku üheks tervikuks
      function drawSceneVectors(isLight) {
        var cxV = width / 2;
        var cyV = height / 2;
        var sV = Math.min(width, height);
        ctx.save();
        var colStr = rCol + "," + gCol + "," + bCol;
        var accentRgb = isLight ? "28,26,23" : "206,228,159";
        var alphaMul = isLight ? 0.45 : 1.0;

        // Ühtne arhitektuurne raam (peened + ristmärgid neljas nurgas, aktiivse kategooria toonis)
        var frameW = Math.min(width * 0.74, 940);
        var frameH = Math.min(height * 0.66, 530);
        var fl = cxV - frameW / 2;
        var fr = cxV + frameW / 2;
        var ft = cyV - frameH / 2;
        var fb = cyV + frameH / 2;
        var cross = 6;
        ctx.strokeStyle = "rgba(" + (activeShape === "monogram" ? accentRgb : colStr) + "," + (0.24 * alphaMul).toFixed(3) + ")";
        ctx.lineWidth = 1;
        [[fl, ft], [fr, ft], [fl, fb], [fr, fb]].forEach(function (pt) {
          ctx.beginPath();
          ctx.moveTo(pt[0] - cross, pt[1]);
          ctx.lineTo(pt[0] + cross, pt[1]);
          ctx.moveTo(pt[0], pt[1] - cross);
          ctx.lineTo(pt[0], pt[1] + cross);
          ctx.stroke();
        });

        if (activeShape === "monogram") {
          // Ülipuhas minimalistlik avaleht: ei lõika ANGRO RAJA nime, vaid õrn silmapiirijoon allpool
          ctx.strokeStyle = "rgba(" + accentRgb + "," + (0.08 * alphaMul).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(fl + 40, cyV + 148);
          ctx.lineTo(fr - 40, cyV + 148);
          ctx.stroke();
        } else if (activeShape === "sphere") {
          var rS = sV * 0.40;
          ctx.strokeStyle = "rgba(" + colStr + "," + (0.10 * alphaMul).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cxV, cyV, rS * 1.24, rS * 0.86, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (activeShape === "ai-agents") {
          // Multi-agent tähelepanukaared (ülemine ja alumine vaba ruum) + token-veerud äärtes
          var aiSpanV = Math.min(width * 0.41, 495);
          var aiArcYV = Math.min(height * 0.33, 240);
          ctx.lineWidth = 1;
          [-1, 1].forEach(function (dirY) {
            for (var band = 0; band < 3; band++) {
              ctx.strokeStyle = "rgba(" + colStr + "," + ((0.13 - band * 0.025) * alphaMul).toFixed(3) + ")";
              ctx.beginPath();
              var liftV = 58 + band * 22;
              ctx.moveTo(cxV - aiSpanV, cyV + dirY * aiArcYV * 0.76);
              ctx.quadraticCurveTo(cxV, cyV + dirY * (aiArcYV * 0.76 + liftV * 1.7), cxV + aiSpanV, cyV + dirY * aiArcYV * 0.76);
              ctx.stroke();
            }
          });
        } else if (activeShape === "hospital-ha") {
          // Puhas haigla EKG südamelöök üleval avatud ruumis (pistaatsia-roheline elumärk)
          var ecgSpan = Math.min(width * 0.62, 740);
          var ecgStart = cxV - ecgSpan / 2;
          var ecgBaseY = cyV - Math.min(height * 0.34, 245);
          ctx.lineWidth = 1.15;
          ctx.strokeStyle = "rgba(" + accentRgb + "," + (0.36 * alphaMul).toFixed(3) + ")";
          ctx.beginPath();
          var stepsE = 110;
          for (var es = 0; es <= stepsE; es++) {
            var uE = es / stepsE;
            var xE = ecgStart + uE * ecgSpan;
            var yE = ecgBaseY - ecgWave(uE - tNow * 0.22) * 24;
            if (es === 0) ctx.moveTo(xE, yE);
            else ctx.lineTo(xE, yE);
          }
          ctx.stroke();
        } else if (activeShape === "raid") {
          // Serverikapi 2U/4U kettasahtlite raamid vasakul/paremal + RAID-1 peegeldussiini jooned üleval/all
          var rXV = Math.min(width * 0.40, 485);
          var rHV = Math.min(height * 0.50, 340);
          var bWV = Math.min(width * 0.68, 820);
          var bYV = Math.min(height * 0.35, 255);
          ctx.strokeStyle = "rgba(" + colStr + "," + (0.14 * alphaMul).toFixed(3) + ")";
          ctx.lineWidth = 1;
          [-1, 1].forEach(function (sideR) {
            var rx0 = cxV + sideR * rXV - 38;
            ctx.strokeRect(rx0, cyV - rHV / 2, 76, rHV);
            for (var bi = 1; bi < 6; bi++) {
              var ly = cyV - rHV / 2 + bi * (rHV / 6);
              ctx.beginPath();
              ctx.moveTo(rx0, ly);
              ctx.lineTo(rx0 + 76, ly);
              ctx.stroke();
            }
          });
          [-1, 1].forEach(function (sideB) {
            ctx.beginPath();
            ctx.moveTo(cxV - bWV / 2, cyV + sideB * bYV);
            ctx.lineTo(cxV + bWV / 2, cyV + sideB * bYV);
            ctx.stroke();
          });
        } else if (activeShape === "tree") {
          // Windows 4-ruudulised aknaraamid äärtes + Active Directory OU horisontaalmagistraalid üleval/all
          var pXV = Math.min(width * 0.41, 495);
          var pSz = Math.min(width * 0.08, 84);
          var adSp = Math.min(width * 0.64, 780);
          var adY = Math.min(height * 0.34, 245);
          ctx.strokeStyle = "rgba(" + colStr + "," + (0.14 * alphaMul).toFixed(3) + ")";
          ctx.lineWidth = 1;
          [-1, 1].forEach(function (wingV) {
            for (var pIdx = 0; pIdx < 4; pIdx++) {
              var px0 = cxV + wingV * pXV + ((pIdx % 2) - 0.5) * (pSz + 10) - pSz * 0.46;
              var py0 = cyV + (Math.floor(pIdx / 2) - 0.5) * (pSz + 10) - pSz * 0.46;
              ctx.strokeRect(px0, py0, pSz * 0.92, pSz * 0.92);
            }
          });
          [-1, 1].forEach(function (dirAd) {
            var yLine = cyV + dirAd * adY;
            ctx.beginPath();
            ctx.moveTo(cxV - adSp / 2, yLine);
            ctx.lineTo(cxV + adSp / 2, yLine);
            ctx.stroke();
            [-0.5, 0, 0.5].forEach(function (fracN) {
              ctx.beginPath();
              ctx.arc(cxV + fracN * adSp, yLine, 3.5, 0, Math.PI * 2);
              ctx.stroke();
            });
          });
        } else if (activeShape === "topology") {
          // VLAN 66/77 3 kommutaatori šassii ülal + fiiber-uplinkid külgedel + access-pordid all
          var nWV = Math.min(width * 0.70, 860);
          var nTopV = cyV - Math.min(height * 0.34, 248);
          var nBotV = cyV + Math.min(height * 0.34, 248);
          ctx.strokeStyle = "rgba(" + colStr + "," + (0.16 * alphaMul).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cxV - nWV / 2, nTopV);
          ctx.lineTo(cxV + nWV / 2, nTopV);
          ctx.moveTo(cxV - nWV / 2, nTopV);
          ctx.lineTo(cxV - nWV / 2, nBotV);
          ctx.moveTo(cxV + nWV / 2, nTopV);
          ctx.lineTo(cxV + nWV / 2, nBotV);
          ctx.moveTo(cxV - nWV / 2, nBotV);
          ctx.lineTo(cxV + nWV / 2, nBotV);
          ctx.stroke();
          [-0.32, 0, 0.32].forEach(function (swFrac) {
            ctx.strokeRect(cxV + swFrac * nWV - 30, nTopV - 10, 60, 20);
          });
        } else if (activeShape === "linux-terminal") {
          var twT = Math.min(width * 0.72, 880);
          var thT = Math.min(height * 0.66, 510);
          var tlT = cxV - twT / 2;
          var ttT = cyV - thT / 2;
          ctx.strokeStyle = "rgba(" + colStr + "," + (0.14 * alphaMul).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.strokeRect(tlT, ttT, twT, thT);
          ctx.beginPath();
          ctx.moveTo(tlT, ttT + 38);
          ctx.lineTo(tlT + twT, ttT + 38);
          ctx.moveTo(tlT, ttT + thT - 34);
          ctx.lineTo(tlT + twT, ttT + thT - 34);
          ctx.stroke();
          for (var wd = 0; wd < 3; wd++) {
            ctx.fillStyle = "rgba(" + colStr + "," + ((0.42 - wd * 0.1) * alphaMul).toFixed(2) + ")";
            ctx.beginPath();
            ctx.arc(tlT + 18 + wd * 12, ttT + 19, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (activeShape === "smart-home") {
          var hmXV = Math.min(width * 0.41, 495);
          var hmHV = Math.min(height * 0.48, 320);
          var hmBW = Math.min(width * 0.68, 820);
          var hmBY = Math.min(height * 0.34, 248);
          ctx.strokeStyle = "rgba(" + colStr + "," + (0.15 * alphaMul).toFixed(3) + ")";
          ctx.lineWidth = 1;
          [-1, 1].forEach(function (sideHm) {
            for (var rm = 0; rm < 3; rm++) {
              var rxH = cxV + sideHm * hmXV - 39;
              var ryH = cyV - hmHV * 0.32 + rm * (hmHV * 0.32) - 36;
              ctx.strokeRect(rxH, ryH, 78, 72);
              ctx.beginPath();
              ctx.arc(rxH + 12, ryH + 12, 2.5, 0, Math.PI * 2);
              ctx.stroke();
            }
          });
          [-1, 1].forEach(function (dirH) {
            ctx.beginPath();
            ctx.moveTo(cxV - hmBW / 2, cyV + dirH * hmBY);
            ctx.lineTo(cxV + hmBW / 2, cyV + dirH * hmBY);
            ctx.stroke();
          });
        } else if (activeShape === "design-mechanics") {
          var dmXV = Math.min(width * 0.41, 490);
          var dmRV = Math.min(height * 0.24, 155);
          ctx.strokeStyle = "rgba(" + colStr + "," + (0.15 * alphaMul).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.strokeRect(cxV - dmXV - 48, cyV - 96, 96, 192);
          ctx.beginPath();
          ctx.moveTo(cxV - dmXV - 48, cyV - 96);
          ctx.lineTo(cxV - dmXV + 48, cyV + 96);
          ctx.moveTo(cxV - dmXV - 48, cyV + 22);
          ctx.lineTo(cxV - dmXV + 48, cyV + 22);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(cxV + dmXV, cyV, dmRV * 0.62, dmRV * 0.85, 0, -Math.PI * 0.78, Math.PI * 0.78);
          ctx.stroke();
        } else if (activeShape === "hobbies-audio") {
          // Dante 48kHz kahekanaliline helilaine + ekvalaiseri mõõteskaala ülemises ja alumises servas
          var audWV = Math.min(width * 0.72, 880);
          var audOff = Math.min(height * 0.33, 240);
          [-1, 1].forEach(function (sideW, wIdx) {
            ctx.lineWidth = 1.1;
            ctx.strokeStyle = "rgba(" + colStr + "," + (0.24 * alphaMul).toFixed(3) + ")";
            ctx.beginPath();
            var baseY = cyV + sideW * audOff;
            for (var sx = 0; sx <= 90; sx++) {
              var uA = sx / 90 - 0.5;
              var xA = cxV + uA * audWV;
              var env = Math.cos(uA * Math.PI);
              var yA = baseY + Math.sin(uA * (8 + wIdx * 2) + tNow * 1.45 + wIdx) * 15 * env;
              if (sx === 0) ctx.moveTo(xA, yA);
              else ctx.lineTo(xA, yA);
            }
            ctx.stroke();
          });
        } else if (activeShape === "halo") {
          ctx.lineWidth = 1;
          ctx.strokeStyle = "rgba(" + accentRgb + "," + (0.12 * alphaMul).toFixed(3) + ")";
          ctx.beginPath();
          ctx.ellipse(cxV, cyV, sV * 0.35 * 1.24, sV * 0.35 * 0.82, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Rahulik, väärikas esitiitli hingamine ja pehme hõbedane läige (ANGRO RAJA)
      var heroSweepX = ((tNow * 0.28) % 3.4) - 1.7;
      var heroTiltX = Math.sin(tNow * 0.45) * 4 + (pointer.active ? -pxNorm * 8 : 0);
      var heroTiltY = Math.cos(tNow * 0.55) * 2.5 + (pointer.active ? -pyNorm * 5 : 0);
      var heroBaseY = height / 2 - (width < 760 ? 34 : 28);

      var isLightTheme = currentTheme() === "light";
      drawSceneVectors(isLightTheme);

      ctx.save();

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var tx = p.tx;
        var ty = p.ty;
        var boost = 1;
        var sizeBoost = 1;
        var useGreen = false;

        if (!prefersReduced) {
          if (activeShape === "monogram") {
            // Õrn, rahulik 2.4px hingamine ja pehme hõbedane valgushelk (ilma ülevõlli efektideta)
            var waveY = Math.sin(tNow * 1.15 - p.bx * 2.6) * 2.4;
            tx = p.tx + heroTiltX + Math.cos(tNow * p.speed * 0.6 + p.phase) * 0.55;
            ty = p.ty + heroTiltY + waveY + Math.sin(tNow * p.speed * 0.6 + p.phase) * 0.55;
            var dSweep = Math.abs(p.bx - heroSweepX);
            if (dSweep < 0.22) {
              var glint = 1 - dSweep / 0.22;
              boost = 1 + glint * 0.42;
              sizeBoost = 1 + glint * 0.18;
              useGreen = true;
            }
          } else if (activeShape === "halo") {
            var ha = p.angle + tNow * (0.09 + p.lane * 0.025);
            tx = cx + Math.cos(ha) * p.radius * 1.24;
            ty = cy + Math.sin(ha) * p.radius * 0.82;
          } else if (activeShape === "sphere") {
            var x1 = p.bx * cosY - p.bz * sinY;
            var z1 = p.bx * sinY + p.bz * cosY;
            var y1 = p.by * cosX - z1 * sinX;
            var z2 = p.by * sinX + z1 * cosX;
            var persp = 640 / (640 + z2);
            tx = cx + x1 * persp;
            ty = cy + y1 * persp;
            boost = Math.max(0.25, Math.min(0.95, persp));
          } else if (activeShape === "hospital-ha") {
            if (p.lane === 1 || p.lane === -1) {
              var haNode = p.angle + tNow * 0.22 * p.lane;
              tx = p.bx + Math.cos(haNode) * p.radius;
              ty = cy + Math.sin(haNode) * p.radius;
            } else if (p.lane === 3) {
              tx += Math.cos(tNow * 0.9 + p.phase) * 1.1;
              ty += Math.sin(tNow * 0.9 + p.phase) * 1.1;
              var pulseVdi = Math.floor(tNow * 3.5) % 28;
              if (i % 28 === pulseVdi) { boost = 1.6; sizeBoost = 1.25; useGreen = true; }
            }
          } else if (activeShape === "ai-agents") {
            if (p.lane === 1 || p.lane === 2) {
              var tokA = (tNow * 0.28 + (p.lane === 2 ? 0.5 : 0)) % 1;
              if (Math.abs(p.bx - tokA) < 0.045) { boost = 1.65; sizeBoost = 1.25; }
            } else {
              tx += Math.cos(tNow * 0.9 + p.phase) * 1.2;
            }
          } else if (activeShape === "linux-terminal") {
            if (p.lane === 4) {
              boost = Math.sin(tNow * 4.2) > 0 ? 1.7 : 0.15;
              sizeBoost = 1.2;
            } else if (p.lane === 1) {
              var logPos = (tNow * 0.26) % 1;
              if (Math.abs(p.bx - logPos) < 0.04) { boost = 1.55; sizeBoost = 1.2; }
            }
          } else if (activeShape === "raid") {
            if (p.lane === 2 || p.lane === 3) {
              var syncPos = (tNow * 0.30 + (p.lane === 3 ? 0.5 : 0)) % 1;
              if (Math.abs(p.bx - syncPos) < 0.05) { boost = 1.7; sizeBoost = 1.28; }
            } else {
              var ledWave = Math.floor(tNow * 2.2) % 6;
              if (p.by === ledWave) { boost = 1.45; }
            }
          } else if (activeShape === "tree") {
            if (p.lane === 2 || p.lane === 3) {
              var gpoPos = (tNow * 0.24 + (p.lane === 3 ? 0.5 : 0)) % 1;
              if (Math.abs(p.bx - gpoPos) < 0.05) { boost = 1.6; sizeBoost = 1.25; }
            }
          } else if (activeShape === "smart-home") {
            if (p.lane === 2 || p.lane === 3) {
              var mqPos = (tNow * 0.28 + (p.lane === 3 ? 0.5 : 0)) % 1;
              if (Math.abs(p.bx - mqPos) < 0.045) { boost = 1.65; sizeBoost = 1.25; }
            } else {
              var activeRoom = Math.floor(tNow * 1.4) % 3;
              if (p.by === activeRoom) { boost = 1.4; }
            }
          } else if (activeShape === "design-mechanics") {
            if (p.lane === 2) {
              var rpm = (Math.sin(tNow * 0.9) * 0.5 + 0.5) * 0.85 + 0.1;
              if (Math.abs(p.bx - rpm) < 0.06) { boost = 1.7; sizeBoost = 1.28; }
            } else if (p.lane === 3) {
              var obd = (tNow * 0.25) % 1;
              if (Math.abs(p.bx - obd) < 0.04) { boost = 1.5; }
            }
          } else if (activeShape === "hobbies-audio") {
            var envA = Math.cos(p.bx * Math.PI);
            ty = p.bz + Math.sin(p.bx * (8 + p.by * 2) + tNow * 1.45 + p.by) * 15 * envA;
          } else if (activeShape === "topology") {
            var pktT = (tNow * 0.32) % 1;
            if (Math.abs(p.bx - pktT) < 0.045) { boost = 1.65; sizeBoost = 1.25; }
          } else {
            tx += Math.cos(tNow * p.speed * 0.6 + p.phase) * 0.9;
            ty += Math.sin(tNow * p.speed * 0.6 + p.phase) * 0.9;
          }

          p.vx += (tx - p.x) * p.spring;
          p.vy += (ty - p.y) * p.spring;

          if (pointer.active) {
            var dx = p.x - pointer.x;
            var dy = p.y - pointer.y;
            var d2 = dx * dx + dy * dy;
            if (d2 < 12100 && d2 > 1) {
              var dist = Math.sqrt(d2);
              var push = (110 - dist) / 110;
              p.vx += (dx / dist) * push * 0.72;
              p.vy += (dy / dist) * push * 0.72;
            }
          }

          p.vx *= 0.8;
          p.vy *= 0.8;
          p.x += p.vx;
          p.y += p.vy;
        }

        // Rahulik, silmasõbralik läbipaistvus ja pehme UI kaitsetsoon keskmes (ei sega teksti ega kaarte!)
        var baseMul = activeShape === "monogram" ? 0.96 : 0.62;
        var drawAlpha = Math.min(0.96, p.alpha * boost * baseMul);
        if (hasCenterText) {
          var rxZone = activeSlide.cards ? 430 : 300;
          var ryZone = activeSlide.cards ? 185 : 95;
          var dxZ = (p.x - cx) / rxZone;
          var dyZ = (p.y - (cy + 10)) / ryZone;
          var dZ = Math.min(1, dxZ * dxZ + dyZ * dyZ);
          drawAlpha *= 0.22 + 0.78 * dZ;
        }

        if (useGreen) {
          ctx.fillStyle = (isLightTheme ? "rgba(28,26,23," : "rgba(206,228,159,") + drawAlpha.toFixed(2) + ")";
        } else {
          ctx.fillStyle = "rgba(" + rCol + "," + gCol + "," + bCol + "," + drawAlpha.toFixed(2) + ")";
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * sizeBoost, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (!prefersReduced) window.requestAnimationFrame(render);
    }

    if (window.location.hash === "#projektid") applySlide(workOffset, false);
    else applySlide(0, false);
    render();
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
