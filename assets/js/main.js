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

    var fill = document.getElementById("hx-preloader-fill");
    var isFast = loader.classList.contains("is-fast");
    var isStage = loader.classList.contains("is-stage");
    var finished = false;
    state.fast = isFast;

    function setP(p) {
      state.p = p;
      if (fill) fill.style.transform = "scaleX(" + p.toFixed(3) + ")";
    }

    function finishLoader() {
      if (finished) return;
      finished = true;
      setP(1);
      state.done = true;
      try { sessionStorage.setItem("voco_preloaded", "1"); } catch (e) {}
      if (isStage) {
        // Avalehel joonistab laadimisriba WebGL osakeste mootor ise ja muundab selle nimeks
        loader.style.display = "none";
        if (!window.vocoStageLoader) window.vocoRevealChrome();
        else setTimeout(window.vocoRevealChrome, 3200);
        return;
      }
      setTimeout(function () {
        loader.classList.add("is-done");
        setTimeout(function () { loader.style.display = "none"; }, 760);
      }, isFast ? 0 : 260);
    }

    if (isFast) {
      finishLoader();
      return;
    }

    var p = 0;
    var tick = setInterval(function () {
      p = Math.min(0.9, p + 0.04 + Math.random() * 0.07);
      setP(p);
    }, 90);

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var pageLoaded = new Promise(function (resolve) {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", resolve, { once: true });
    });
    var minDelay = new Promise(function (resolve) { setTimeout(resolve, isStage ? 1100 : 520); });
    Promise.all([fontsReady, pageLoaded, minDelay]).then(function () {
      clearInterval(tick);
      finishLoader();
    });

    setTimeout(function () {
      clearInterval(tick);
      finishLoader();
    }, 3200);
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
    var catCurtainTimer = null;
    var camRotX = 0;
    var camRotY = 0;
    var morphProgress = 1.0;
    var morphDuration = 1.25;
    var morphDir = 1.0;
    var morphCategoryWarp = 0.0;
    var currentMode = 0.0;
    var hasUISmooth = 0.0;
    var targetHasUI = 0.0;
    var loaderState = window.vocoLoader || null;
    var loaderOn = 0.0;
    var loadDisplay = 0.0;
    var loaderExiting = false;
    var currentObjLift = 0.58;
    var targetObjLift = 0.58;
    var currentUiCenterY = 0.30;
    var targetUiCenterY = 0.30;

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
    var centerCards = document.getElementById("stage-cards");
    var centerActions = document.getElementById("stage-actions");
    var scrollHint = document.getElementById("stage-scroll-hint");
    var scrollLabel = document.getElementById("scroll-label");
    var railHomeBtn = document.getElementById("rail-home-btn");
    var railWorkBtn = document.getElementById("rail-work-btn");
    var railSkillsBtn = document.getElementById("rail-skills-btn");
    var railContactBtn = document.getElementById("rail-contact-btn");
    var railWorkSublist = document.getElementById("rail-work-sublist");
    var railSkillsSublist = document.getElementById("rail-skills-sublist");
    var railSubButtons = document.querySelectorAll("[data-slide-jump]");
    var railTrackFill1 = document.getElementById("rail-track-fill-1");
    var railTrackFill2 = document.getElementById("rail-track-fill-2");
    var railTrackFill3 = document.getElementById("rail-track-fill-3");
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

    if (sideBackBtn) sideBackBtn.addEventListener("click", closeSidePanel);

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
        "uniform float uMorph;" +
        "uniform float uMorphDir;" +
        "uniform float uCategoryWarp;" +
        "uniform float uRotX;" +
        "uniform float uRotY;" +
        "uniform float uMode;" +
        "uniform float uLoader;" +
        "uniform float uLoad;" +
        "uniform float uObjLift;" +
        "uniform float uAspect;" +
        "uniform float uDpr;" +
        "uniform vec2 uMouse;" +
        "uniform float uMouseActive;" +
        "varying float vAlpha;" +
        "varying float vRole;" +
        "varying float vGlint;" +
        "void main() {" +
        "  float delay = aMeta.x * 0.34;" +
        "  float localT = clamp((uMorph - delay) / 0.66, 0.0, 1.0);" +
        "  float e = localT * localT * localT * (localT * (localT * 6.0 - 15.0) + 10.0);" +
        "  vec3 pos = mix(aFrom, aTo, e);" +
        "  float arc = sin(localT * 3.14159265);" +
        "  float swirl = arc * (1.25 + uCategoryWarp * 3.4) * uMorphDir;" +
        "  float cs = cos(swirl), sn = sin(swirl);" +
        "  vec2 sw = mat2(cs, -sn, sn, cs) * pos.xz;" +
        "  pos.xz = mix(pos.xz, sw, arc * (0.48 + uCategoryWarp * 0.52));" +
        "  float radialPush = arc * (0.22 + uCategoryWarp * 0.68) * (0.4 + 0.6 * sin(aMeta.y * 2.0));" +
        "  pos.x += cos(aMeta.y + uTime) * radialPush;" +
        "  pos.y += arc * uMorphDir * (0.28 + uCategoryWarp * 0.45) * (0.35 + aMeta.x * 0.65);" +
        "  pos.z += arc * (0.40 + uCategoryWarp * 1.55) * cos(aMeta.y + uTime * 0.8);" +
        "  float glint = 0.0;" +
        "  float unlit = 0.0;" +
        "  if (uLoader > 0.5) {" +
        "    float frac = (aTo.x + 1.0) * 0.5;" +
        "    unlit = smoothstep(uLoad - 0.015, uLoad + 0.015, frac);" +
        "    pos.y += unlit * sin(aMeta.y * 7.0 + uTime * 1.3) * 0.045;" +
        "    pos.y += (1.0 - unlit) * sin(uTime * 2.2 + aTo.x * 9.0) * 0.004;" +
        "    pos.z += unlit * cos(aMeta.y * 5.0 + uTime) * 0.08;" +
        "    glint = exp(-abs(frac - uLoad) * 48.0) * 0.9;" +
        "  } else if (uMode < 0.5) {" +
        "    float idleW = 1.0 - uMouseActive * 0.45;" +
        "    pos.y += sin(uTime * 1.12 - pos.x * 2.05) * 0.026 + cos(uTime * 0.68 + pos.x * 0.9) * 0.011;" +
        "    pos.z += cos(uTime * 0.92 + pos.x * 1.75 + aMeta.y * 0.25) * 0.042;" +
        "    float rY0 = uRotY * 0.22 + sin(uTime * 0.48) * 0.19 * idleW;" +
        "    float rX0 = uRotX * 0.15 + cos(uTime * 0.36) * 0.105 * idleW;" +
        "    float cy0 = cos(rY0), sy0 = sin(rY0);" +
        "    pos.xz = mat2(cy0, -sy0, sy0, cy0) * pos.xz;" +
        "    float cx0 = cos(rX0), sx0 = sin(rX0);" +
        "    pos.yz = mat2(cx0, -sx0, sx0, cx0) * pos.yz;" +
        "    glint = smoothstep(0.65, 1.0, sin(pos.x * 2.2 - uTime * 1.45)) * 0.26;" +
        "  } else if (uMode < 1.5) {" +
        "    float rY1 = sin(uTime * 0.48) * 0.38 + uRotY * 0.88;" +
        "    float rX1 = cos(uTime * 0.36) * 0.16 + uRotX * 0.65;" +
        "    float cy1 = cos(rY1), sy1 = sin(rY1);" +
        "    pos.xz = mat2(cy1, -sy1, sy1, cy1) * pos.xz;" +
        "    float cx1 = cos(rX1), sx1 = sin(rX1);" +
        "    pos.yz = mat2(cx1, -sx1, sx1, cx1) * pos.yz;" +
        "    pos += vec3(sin(uTime * 0.9 + aMeta.y), cos(uTime * 0.8 + aMeta.y), 0.0) * 0.008;" +
        "    glint = smoothstep(0.18, -0.18, abs(pos.z)) * 0.28;" +
        "  } else if (uMode < 2.5) {" +
        "    float rY2 = uTime * 0.26 + uRotY * 1.15;" +
        "    float rX2 = 0.22 * sin(uTime * 0.38) + uRotX * 0.85;" +
        "    float cy2 = cos(rY2), sy2 = sin(rY2);" +
        "    pos.xz = mat2(cy2, -sy2, sy2, cy2) * pos.xz;" +
        "    float cx2 = cos(rX2), sx2 = sin(rX2);" +
        "    pos.yz = mat2(cx2, -sx2, sx2, cx2) * pos.yz;" +
        "    float breath = 1.0 + sin(uTime * 1.1 + pos.y * 3.0 + aMeta.y * 0.5) * 0.025;" +
        "    pos *= breath;" +
        "  } else {" +
        "    float w1 = sin(pos.x * 4.2 + uTime * 1.65 + pos.z * 2.2) * 0.18;" +
        "    float w2 = cos(pos.x * 2.4 - uTime * 1.15 - pos.z * 3.0) * 0.11;" +
        "    float env = cos(clamp(pos.x, -1.0, 1.0) * 1.45);" +
        "    pos.y += (w1 + w2) * env;" +
        "    float rY3 = sin(uTime * 0.25) * 0.28 + uRotY * 0.75;" +
        "    float rX3 = 0.38 + uRotX * 0.55;" +
        "    float cy3 = cos(rY3), sy3 = sin(rY3);" +
        "    pos.xz = mat2(cy3, -sy3, sy3, cy3) * pos.xz;" +
        "    float cx3 = cos(rX3), sx3 = sin(rX3);" +
        "    pos.yz = mat2(cx3, -sx3, sx3, cx3) * pos.yz;" +
        "  }" +
        "  float camDist = 3.05 - sin(uMorph * 3.14159265) * uCategoryWarp * 0.95;" +
        "  if (uMode < 0.5) {" +
        "    if (uAspect < 1.0) { pos.xy *= clamp(uAspect * 1.18, 0.48, 1.0); pos.y += 0.08; }" +
        "  } else {" +
        "    float pScale = uAspect < 1.0 ? 0.56 * clamp(uAspect * 1.36, 0.54, 1.0) : 0.56;" +
        "    float pLift = uAspect < 1.0 ? 0.72 : uObjLift;" +
        "    pos *= pScale; pos.y += pLift;" +
        "  }" +
        "  float persp = 2.05 / max(0.45, camDist - pos.z);" +
        "  vec2 proj = vec2(pos.x / uAspect, pos.y) * persp;" +
        "  if (uMouseActive > 0.01 && uMode < 0.5) {" +
        "    vec2 md = proj - uMouse;" +
        "    float mlen = length(md);" +
        "    float mRad = 0.44;" +
        "    if (mlen < mRad && mlen > 0.001) {" +
        "      float push = (mRad - mlen) / mRad;" +
        "      proj += (md / mlen) * push * push * 0.022 * uMouseActive;" +
        "    }" +
        "  }" +
        "  gl_Position = vec4(proj, clamp(-pos.z * 0.25, -0.99, 0.99), 1.0);" +
        "  float ptSize = aMeta.z * persp * (3.6 + glint * 1.8 + arc * 1.1) * uDpr;" +
        "  gl_PointSize = clamp(ptSize, 2.0, 12.0);" +
        "  float depthFade = clamp((persp - 0.35) * 1.35, 0.38, 1.0);" +
        "  vAlpha = depthFade * (0.76 + aMeta.w * 0.24 + glint * 0.35) * mix(1.0, 0.16, unlit);" +
        "  vRole = aMeta.w;" +
        "  vGlint = glint;" +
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
        "void main() {" +
        "  vec2 uv = gl_PointCoord - vec2(0.5);" +
        "  float d = length(uv);" +
        "  if (d > 0.5) discard;" +
        "  float core = smoothstep(0.5, 0.07, d);" +
        "  float hot = smoothstep(0.22, 0.0, d) * 0.48;" +
        "  float disc = core + hot;" +
        "  vec2 screen = gl_FragCoord.xy / uResolution;" +
        "  float sideMask = 1.0;" +
        "  if (uHasUI > 0.5 && uResolution.x > 860.0) {" +
        "    sideMask = smoothstep(0.11, 0.22, screen.x);" +
        "  }" +
        "  float uiDim = 1.0;" +
        "  if (uHasUI > 0.5) {" +
        "    vec2 cd = (screen - vec2(0.5, uUiCenterY)) / vec2(0.32, 0.22);" +
        "    float r2 = clamp(dot(cd, cd), 0.0, 1.0);" +
        "    uiDim = mix(0.52, 1.0, r2);" +
        "  }" +
        "  vec3 col = mix(uColorA, uColorB, clamp(vRole * 0.55 + vGlint, 0.0, 1.0));" +
        "  if (uLightMode > 0.5) {" +
        "    col = mix(vec3(0.12, 0.11, 0.10), col * 0.48, vRole * 0.35);" +
        "  }" +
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
          loc.uMorph = gl.getUniformLocation(glProgram, "uMorph");
          loc.uMorphDir = gl.getUniformLocation(glProgram, "uMorphDir");
          loc.uCategoryWarp = gl.getUniformLocation(glProgram, "uCategoryWarp");
          loc.uRotX = gl.getUniformLocation(glProgram, "uRotX");
          loc.uRotY = gl.getUniformLocation(glProgram, "uRotY");
          loc.uMode = gl.getUniformLocation(glProgram, "uMode");
          loc.uObjLift = gl.getUniformLocation(glProgram, "uObjLift");
          loc.uLoader = gl.getUniformLocation(glProgram, "uLoader");
          loc.uLoad = gl.getUniformLocation(glProgram, "uLoad");
          loc.uAspect = gl.getUniformLocation(glProgram, "uAspect");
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

    function sampleExtruded3D(drawFn, count, scaleX, scaleY, thickness, ow, oh, yOffset) {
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
      var edgeCount = Math.floor(count * 0.42);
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
      if (shape === "monogram") return 0.0;
      if (shape === "tree" || shape === "linux-terminal" || shape === "smart-home") return 1.0;
      if (shape === "hobbies-audio") return 3.0;
      return 2.0;
    }

    function buildShape3D(shape) {
      if (shapeCache[shape]) return shapeCache[shape];
      var out = new Float32Array(PARTICLE_COUNT * 3);
      var rng = makeRng(shape.length * 997 + shape.charCodeAt(0) * 37);
      var i, phi, theta, r, x, y, z, u, v, ang;

      if (shape === "loader-bar") {
        // Minimalistlik osakeste laadimisriba (muundub hiljem ANGRO RAJA nimeks)
        var barStars = Math.floor(PARTICLE_COUNT * 0.96);
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < barStars) {
            out[i * 3] = (i / barStars) * 2.0 - 1.0 + (rng() - 0.5) * 0.004;
            out[i * 3 + 1] = 0.02 + (rng() - 0.5) * 0.014;
            out[i * 3 + 2] = (rng() - 0.5) * 0.03;
          } else {
            out[i * 3] = (rng() - 0.5) * 3.4;
            out[i * 3 + 1] = (rng() - 0.5) * 2.1;
            out[i * 3 + 2] = (rng() - 0.5) * 1.4 - 0.3;
          }
        }
        return out;
      }

      if (shape === "monogram") {
        var isCompact = width < 760;
        out = sampleExtruded3D(function (octx, ow, oh) {
          octx.textAlign = "center";
          octx.textBaseline = "middle";
          octx.font = "700 102px 'Space Grotesk', Inter, sans-serif";
          octx.fillText("ANGRO RAJA", ow / 2, oh * 0.52);
        }, PARTICLE_COUNT, isCompact ? 1.32 : 1.72, isCompact ? 0.24 : 0.31, 0.08, 920, 160, 0.12);
        var starStart = Math.floor(PARTICLE_COUNT * 0.96);
        for (i = starStart; i < PARTICLE_COUNT; i++) {
          out[i * 3] = (rng() - 0.5) * 3.4;
          out[i * 3 + 1] = (rng() - 0.5) * 2.1;
          out[i * 3 + 2] = (rng() - 0.5) * 1.4 - 0.3;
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
        var nServer = Math.floor(PARTICLE_COUNT * 0.52);
        var nBridge = Math.floor(PARTICLE_COUNT * 0.12);
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < nServer) {
            var side = i % 2 === 0 ? -0.56 : 0.56;
            var face = i % 6;
            var u1 = rng() - 0.5, u2 = rng() - 0.5;
            var sw = 0.34, sh = 0.72, sd = 0.34;
            if (face === 0) { x = u1 * sw; y = u2 * sh; z = sd * 0.5; }
            else if (face === 1) { x = u1 * sw; y = u2 * sh; z = -sd * 0.5; }
            else if (face === 2) { x = sw * 0.5; y = u2 * sh; z = u1 * sd; }
            else if (face === 3) { x = -sw * 0.5; y = u2 * sh; z = u1 * sd; }
            else {
              var bay = (Math.floor(rng() * 6) - 2.5) * (sh / 6.5);
              x = u1 * sw * 0.96; y = bay; z = (rng() > 0.5 ? 0.5 : -0.5) * sd;
            }
            out[i * 3] = side + x;
            out[i * 3 + 1] = y;
            out[i * 3 + 2] = z;
          } else if (i < nServer + nBridge) {
            u = (rng() - 0.5) * 0.80;
            ang = rng() * Math.PI * 2;
            r = 0.055 + rng() * 0.03;
            out[i * 3] = u;
            out[i * 3 + 1] = Math.cos(ang) * r;
            out[i * 3 + 2] = Math.sin(ang) * r;
          } else {
            var vdi = i % 28;
            ang = (vdi / 28) * Math.PI * 2;
            var clusterR = 0.045 * rng();
            var ca = rng() * Math.PI * 2;
            var orbR = 1.06;
            out[i * 3] = Math.cos(ang) * orbR + Math.cos(ca) * clusterR;
            out[i * 3 + 1] = Math.sin(ang) * orbR * 0.36 + (rng() - 0.5) * 0.05;
            out[i * 3 + 2] = Math.sin(ang) * orbR * 0.88 + Math.sin(ca) * clusterR;
          }
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "raid") {
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < PARTICLE_COUNT * 0.82) {
            var platter = i % 3;
            var py = (platter - 1) * 0.34;
            ang = rng() * Math.PI * 2;
            var track = Math.floor(rng() * 9) / 9;
            r = 0.24 + track * 0.72 + (rng() - 0.5) * 0.025;
            out[i * 3] = Math.cos(ang) * r;
            out[i * 3 + 1] = py + (rng() - 0.5) * 0.028;
            out[i * 3 + 2] = Math.sin(ang) * r;
          } else {
            ang = rng() * Math.PI * 2;
            out[i * 3] = Math.cos(ang) * 0.16;
            out[i * 3 + 1] = (rng() - 0.5) * 0.84;
            out[i * 3 + 2] = Math.sin(ang) * 0.16;
          }
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "tree") {
        out = sampleExtruded3D(function (octx, ow, oh) {
          var cx0 = ow / 2, cy0 = oh / 2, g = 18;
          octx.beginPath();
          octx.moveTo(cx0 - 140, cy0 - 94); octx.lineTo(cx0 - g / 2, cy0 - 114);
          octx.lineTo(cx0 - g / 2, cy0 - g / 2); octx.lineTo(cx0 - 140, cy0 - g / 2);
          octx.closePath(); octx.fill();

          octx.beginPath();
          octx.moveTo(cx0 + g / 2, cy0 - 117); octx.lineTo(cx0 + 152, cy0 - 138);
          octx.lineTo(cx0 + 152, cy0 - g / 2); octx.lineTo(cx0 + g / 2, cy0 - g / 2);
          octx.closePath(); octx.fill();

          octx.beginPath();
          octx.moveTo(cx0 - 140, cy0 + g / 2); octx.lineTo(cx0 - g / 2, cy0 + g / 2);
          octx.lineTo(cx0 - g / 2, cy0 + 114); octx.lineTo(cx0 - 140, cy0 + 94);
          octx.closePath(); octx.fill();

          octx.beginPath();
          octx.moveTo(cx0 + g / 2, cy0 + g / 2); octx.lineTo(cx0 + 152, cy0 + g / 2);
          octx.lineTo(cx0 + 152, cy0 + 138); octx.lineTo(cx0 + g / 2, cy0 + 117);
          octx.closePath(); octx.fill();
        }, PARTICLE_COUNT, 0.94, 0.78, 0.24, 420, 340, 0.0);
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "topology") {
        var nGlobe = Math.floor(PARTICLE_COUNT * 0.55);
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < nGlobe) {
            var merid = i % 12;
            var isLat = i % 2 === 0;
            r = 0.62;
            if (isLat) {
              var lat = ((merid / 12) - 0.5) * Math.PI * 0.86;
              ang = rng() * Math.PI * 2;
              out[i * 3] = Math.cos(lat) * Math.cos(ang) * r;
              out[i * 3 + 1] = Math.sin(lat) * r;
              out[i * 3 + 2] = Math.cos(lat) * Math.sin(ang) * r;
            } else {
              var lon = (merid / 12) * Math.PI;
              ang = rng() * Math.PI * 2;
              out[i * 3] = Math.cos(ang) * Math.cos(lon) * r;
              out[i * 3 + 1] = Math.sin(ang) * r;
              out[i * 3 + 2] = Math.cos(ang) * Math.sin(lon) * r;
            }
          } else {
            var ring = i % 3;
            ang = rng() * Math.PI * 2;
            var rr = 0.94 + ring * 0.08 + (rng() - 0.5) * 0.03;
            var tilt = (ring - 1) * 0.72;
            x = Math.cos(ang) * rr;
            y = Math.sin(ang) * rr * Math.cos(tilt);
            z = Math.sin(ang) * rr * Math.sin(tilt);
            out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
          }
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "linux-terminal") {
        out = sampleExtruded3D(function (octx, ow, oh) {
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
        }, PARTICLE_COUNT, 1.05, 0.76, 0.24, 440, 320, 0.0);
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "ai-agents") {
        var nCore = Math.floor(PARTICLE_COUNT * 0.42);
        var nHelix = Math.floor(PARTICLE_COUNT * 0.36);
        for (i = 0; i < PARTICLE_COUNT; i++) {
          if (i < nCore) {
            phi = Math.acos(1 - (2 * (i + 0.5)) / nCore);
            theta = Math.PI * (1 + Math.sqrt(5)) * i;
            r = 0.46 + (rng() - 0.5) * 0.05;
            out[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            out[i * 3 + 1] = r * Math.cos(phi);
            out[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
          } else if (i < nCore + nHelix) {
            var strand = i % 2 === 0 ? 0 : Math.PI;
            u = ((i - nCore) / nHelix) * Math.PI * 6.0;
            r = 0.82 + (rng() - 0.5) * 0.06;
            out[i * 3] = Math.cos(u + strand) * r;
            out[i * 3 + 1] = (((i - nCore) / nHelix) - 0.5) * 1.45;
            out[i * 3 + 2] = Math.sin(u + strand) * r;
          } else {
            phi = Math.acos(1 - 2 * rng());
            theta = rng() * Math.PI * 2;
            r = 0.98 + (rng() - 0.5) * 0.04;
            out[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            out[i * 3 + 1] = r * Math.cos(phi);
            out[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
          }
        }
        shapeCache[shape] = out;
        return out;
      }

      if (shape === "smart-home") {
        out = sampleExtruded3D(function (octx, ow, oh) {
          octx.lineWidth = 20;
          octx.lineCap = "round";
          octx.lineJoin = "round";
          octx.beginPath();
          octx.moveTo(ow * 0.14, oh * 0.50);
          octx.lineTo(ow * 0.50, oh * 0.14);
          octx.lineTo(ow * 0.86, oh * 0.50);
          octx.lineTo(ow * 0.77, oh * 0.50);
          octx.lineTo(ow * 0.77, oh * 0.86);
          octx.lineTo(ow * 0.23, oh * 0.86);
          octx.lineTo(ow * 0.23, oh * 0.50);
          octx.closePath();
          octx.stroke();
          octx.lineWidth = 14;
          octx.beginPath();
          octx.moveTo(ow * 0.50, oh * 0.84);
          octx.lineTo(ow * 0.50, oh * 0.42);
          octx.moveTo(ow * 0.50, oh * 0.68);
          octx.lineTo(ow * 0.36, oh * 0.54);
          octx.moveTo(ow * 0.50, oh * 0.62);
          octx.lineTo(ow * 0.64, oh * 0.48);
          octx.stroke();
          [[0.50, 0.38], [0.34, 0.52], [0.66, 0.46]].forEach(function (nd) {
            octx.beginPath();
            octx.arc(ow * nd[0], oh * nd[1], 16, 0, Math.PI * 2);
            octx.fill();
          });
        }, PARTICLE_COUNT, 0.92, 0.84, 0.24, 400, 360, 0.0);
        shapeCache[shape] = out;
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
        for (i = 0; i < PARTICLE_COUNT; i++) {
          ang = rng() * Math.PI * 2;
          var tooth = Math.cos(ang * 12.0) > 0.12 ? 0.94 : 0.76;
          var part = i % 10;
          if (part < 5) {
            r = (0.58 + rng() * (tooth - 0.58));
            z = (rng() - 0.5) * 0.26;
          } else if (part < 7) {
            var spoke = Math.floor(rng() * 6) * (Math.PI / 3);
            r = 0.22 + rng() * 0.38;
            ang = spoke + (rng() - 0.5) * 0.14;
            z = (rng() - 0.5) * 0.20;
          } else {
            r = 0.22 + (rng() - 0.5) * 0.05;
            z = (rng() - 0.5) * 0.30;
          }
          out[i * 3] = Math.cos(ang) * r;
          out[i * 3 + 1] = Math.sin(ang) * r;
          out[i * 3 + 2] = z;
        }
        shapeCache[shape] = out;
        return out;
      }

      // Kontakt ("halo"): 3D Luminous Torus Knot (p=2, q=3)
      for (i = 0; i < PARTICLE_COUNT; i++) {
        u = (i / PARTICLE_COUNT) * Math.PI * 2.0 * 3.0;
        v = rng() * Math.PI * 2.0;
        var tubeR = 0.14 * (0.45 + 0.55 * rng());
        var bigR = 0.62 + 0.24 * Math.cos(3.0 * u / 2.0);
        var tx = bigR * Math.cos(u);
        var ty = bigR * Math.sin(u);
        var tz = 0.34 * Math.sin(3.0 * u / 2.0);
        out[i * 3] = tx + Math.cos(v) * Math.cos(u) * tubeR;
        out[i * 3 + 1] = ty + Math.cos(v) * Math.sin(u) * tubeR;
        out[i * 3 + 2] = tz + Math.sin(v) * tubeR;
      }
      shapeCache[shape] = out;
      return out;
    }

    setTimeout(function () {
      ["sphere", "hospital-ha", "raid", "tree", "topology", "linux-terminal", "ai-agents", "smart-home", "hobbies-audio", "design-mechanics", "halo"].forEach(function (sh) {
        buildShape3D(sh);
      });
    }, 320);

    function setWebGLTargets(newShape, instant, isCategorySwitch, goingDown) {
      var nextArr = buildShape3D(newShape);
      if (instant || prefersReduced) {
        arrFrom.set(nextArr);
        arrTo.set(nextArr);
        morphProgress = 1.0;
        morphCategoryWarp = 0.0;
      } else {
        var tCur = Math.max(0, Math.min(1, morphProgress));
        var eCur = tCur * tCur * tCur * (tCur * (tCur * 6 - 15) + 10);
        for (var k = 0; k < arrFrom.length; k++) {
          arrFrom[k] = arrFrom[k] + (arrTo[k] - arrFrom[k]) * eCur;
        }
        arrTo.set(nextArr);
        morphProgress = 0.0;
        morphDuration = isCategorySwitch ? 1.55 : 1.15;
        morphDir = goingDown ? 1.0 : -1.0;
        morphCategoryWarp = isCategorySwitch ? 1.0 : 0.0;
      }
      currentMode = modeForShape(newShape);
      if (gl && glProgram) {
        gl.bindBuffer(gl.ARRAY_BUFFER, bufFrom);
        gl.bufferData(gl.ARRAY_BUFFER, arrFrom, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufTo);
        gl.bufferData(gl.ARRAY_BUFFER, arrTo, gl.DYNAMIC_DRAW);
      }
    }

    function applySlide(index, instant) {
      closeSidePanel();
      var prevIndex = currentIndex;
      currentIndex = Math.max(0, Math.min(slidesData.length - 1, index));
      var slide = slidesData[currentIndex];
      var isWork = slide.section === "work";
      activeShape = slide.shape || "monogram";

      var prevSlide = slidesData[prevIndex];
      var categoryChanged = Boolean(prevSlide && (prevSlide.section !== slide.section || prevSlide.group !== slide.group));
      var goingDown = currentIndex >= prevIndex;

      if (!instant && prevIndex !== currentIndex && categoryChanged) {
        if (catCurtainEl && catLabelEl && slide.catLabel) {
          catLabelEl.textContent = slide.catLabel;
          catCurtainEl.classList.remove("is-active");
          void catCurtainEl.offsetWidth;
          catCurtainEl.classList.add("is-active");
          if (catCurtainTimer) clearTimeout(catCurtainTimer);
          catCurtainTimer = setTimeout(function () {
            catCurtainEl.classList.remove("is-active");
          }, 920);
        }
      }

      var slideAccentHex = slide.color || (currentTheme() === "light" ? "#1c1a17" : "#cee49f");
      stage.style.setProperty("--slide-accent", slideAccentHex);
      if (slide.bg) stage.style.setProperty("--stage-bg", slide.bg);
      if (centerWrap) {
        centerWrap.classList.toggle("is-dir-down", goingDown);
        centerWrap.classList.toggle("is-dir-up", !goingDown);
      }
      if (heroSubEl) heroSubEl.classList.toggle("is-hidden", currentIndex !== 0);

      var isTopLayout = slide.layout === "top";
      setWebGLTargets(activeShape, instant, categoryChanged, goingDown);
      targetHasUI = (slide.title || slide.subtitle) ? 1.0 : 0.0;
      targetObjLift = isTopLayout ? -0.55 : 0.58;
      targetUiCenterY = isTopLayout ? 0.72 : 0.30;
      if (instant) {
        currentObjLift = targetObjLift;
        currentUiCenterY = targetUiCenterY;
      }

      var rgb = slide.color ? hexToRgb(slide.color) : (currentTheme() === "light" ? [28, 26, 23] : [234, 237, 242]);
      targetColorA = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255];
      var rgbB = activeShape === "monogram" ? [250, 251, 255] : [Math.min(255, rgb[0] + 45), Math.min(255, rgb[1] + 45), Math.min(255, rgb[2] + 45)];
      targetColorB = [rgbB[0] / 255, rgbB[1] / 255, rgbB[2] / 255];

      function updateCenterDom() {
        var hasCards = Array.isArray(slide.cards) && slide.cards.length > 0;
        var hasActions = Array.isArray(slide.actions) && slide.actions.length > 0;
        if (centerWrap) {
          centerWrap.style.setProperty("--slide-accent", slideAccentHex);
          centerWrap.classList.toggle("is-empty", !slide.title && !slide.subtitle && !hasCards);
          centerWrap.classList.toggle("is-work", isWork);
          centerWrap.classList.toggle("has-cards", hasCards);
          centerWrap.classList.toggle("is-layout-top", isTopLayout);
        }
        if (centerKicker) {
          centerKicker.hidden = !slide.kicker;
          centerKicker.textContent = slide.kicker || "";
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
        textSwapTimer = setTimeout(updateCenterDom, categoryChanged ? 280 : 170);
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
      stageDots.forEach(function (dot) {
        var dIdx = parseInt(dot.getAttribute("data-slide-jump"), 10);
        dot.classList.toggle("is-active", dIdx === currentIndex);
      });
      if (stageGlow) {
        stageGlow.style.setProperty("--glow-color", slide.color || (currentTheme() === "light" ? "#8c877c" : "#6c7699"));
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
      var dpr = Math.min(window.devicePixelRatio || 1, 2.0);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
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
        var canDown = sideInner.scrollTop + sideInner.clientHeight < sideInner.scrollHeight - 4;
        var canUp = sideInner.scrollTop > 4;
        if ((e.deltaY > 0 && canDown) || (e.deltaY < 0 && canUp)) return;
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
      if (Math.abs(wheelAccum) < 85) return;
      var dir = wheelAccum > 0 ? 1 : -1;
      wheelAccum = 0;
      lastWheelTime = now;
      if (dir > 0 && currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      else if (dir < 0 && currentIndex > 0) applySlide(currentIndex - 1, false);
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
        var sideBox = tgt && tgt.closest ? tgt.closest(".stage-side-inner") : null;
        touchInScrollable = false;
        if (sideBox && sideBox.scrollHeight > sideBox.clientHeight + 4) {
          touchInScrollable = "side";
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
      if (nowT - lastTouchNavTime < 650) return;
      lastTouchNavTime = nowT;
      if (dy > 0 && currentIndex < slidesData.length - 1) applySlide(currentIndex + 1, false);
      else if (dy < 0 && currentIndex > 0) applySlide(currentIndex - 1, false);
    }, { passive: true });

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
        var slide = slidesData[currentIndex];
        if (!slide.color) {
          var rgbT = currentTheme() === "light" ? [28, 26, 23] : [227, 229, 234];
          targetColorA = [rgbT[0] / 255, rgbT[1] / 255, rgbT[2] / 255];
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
      if (loaderOn > 0.5) {
        var lpTarget = loaderState ? loaderState.p : 1;
        loadDisplay += (lpTarget - loadDisplay) * Math.min(1, dt * 5.0);
        if (loaderState && loaderState.done && loadDisplay > 0.985 && !loaderExiting) {
          loaderExiting = true;
          loadDisplay = 1.0;
          setTimeout(function () {
            delete shapeCache.monogram; // fondid on nüüd kindlasti laetud
            loaderOn = 0.0;
            setWebGLTargets("monogram", false, false, true);
            morphDuration = 1.75;
            setTimeout(function () { if (window.vocoRevealChrome) window.vocoRevealChrome(); }, 900);
          }, 220);
        }
      }
      hasUISmooth += (targetHasUI - hasUISmooth) * 0.07;
      currentObjLift += (targetObjLift - currentObjLift) * 0.055;
      currentUiCenterY += (targetUiCenterY - currentUiCenterY) * 0.06;

      for (var cIdx = 0; cIdx < 3; cIdx++) {
        currentColorA[cIdx] += (targetColorA[cIdx] - currentColorA[cIdx]) * 0.06;
        currentColorB[cIdx] += (targetColorB[cIdx] - currentColorB[cIdx]) * 0.06;
      }

      if (gl && glProgram) {
        var isLight = currentTheme() === "light";
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (isLight) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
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
        gl.uniform1f(loc.uMorph, morphProgress);
        gl.uniform1f(loc.uMorphDir, morphDir);
        gl.uniform1f(loc.uCategoryWarp, morphCategoryWarp);
        gl.uniform1f(loc.uRotX, camRotX);
        gl.uniform1f(loc.uRotY, camRotY);
        gl.uniform1f(loc.uMode, currentMode);
        gl.uniform1f(loc.uObjLift, currentObjLift);
        gl.uniform1f(loc.uLoader, loaderOn);
        gl.uniform1f(loc.uLoad, loadDisplay);
        gl.uniform1f(loc.uAspect, (width || 1) / (height || 1));
        gl.uniform1f(loc.uDpr, dpr);
        gl.uniform2f(loc.uMouse, mouseSmooth.x, mouseSmooth.y);
        gl.uniform1f(loc.uMouseActive, mouseSmooth.active);
        gl.uniform3f(loc.uColorA, currentColorA[0], currentColorA[1], currentColorA[2]);
        gl.uniform3f(loc.uColorB, currentColorB[0], currentColorB[1], currentColorB[2]);
        gl.uniform2f(loc.uResolution, canvas.width, canvas.height);
        gl.uniform1f(loc.uHasUI, hasUISmooth);
        gl.uniform1f(loc.uUiCenterY, currentUiCenterY);
        gl.uniform1f(loc.uLightMode, isLight ? 1.0 : 0.0);

        gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);
      }

      if (!prefersReduced) window.requestAnimationFrame(render);
    }

    if (window.location.hash === "#projektid") applySlide(workOffset, true);
    else applySlide(0, true);

    if (gl && glProgram && document.documentElement.classList.contains("is-loading") && loaderState && !loaderState.fast) {
      window.vocoStageLoader = true;
      var barArr = buildShape3D("loader-bar");
      arrFrom.set(barArr);
      arrTo.set(barArr);
      morphProgress = 1.0;
      morphCategoryWarp = 0.0;
      gl.bindBuffer(gl.ARRAY_BUFFER, bufFrom);
      gl.bufferData(gl.ARRAY_BUFFER, arrFrom, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufTo);
      gl.bufferData(gl.ARRAY_BUFFER, arrTo, gl.DYNAMIC_DRAW);
      loaderOn = 1.0;
      loadDisplay = loaderState.p || 0;
    } else if (window.vocoRevealChrome) {
      window.vocoRevealChrome();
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
