/*
 * PCJ exclusive landing controller.
 * Home and Monitoramento are mutually exclusive views of index.html.
 * View changes are driven only by explicit navigation or browser history.
 */
(function initPcjV2ExclusiveLanding() {
  "use strict";

  const root = document.documentElement;
  if (!root.classList.contains("pcj-v2-faithful-port")) return;
  if (window.__pcjV2HeroController || window.__pcjV2HeroBooting) return;
  window.__pcjV2HeroBooting = true;

  const MODES = Object.freeze({
    HOME: "home",
    MONITORING: "monitoramento",
    TO_MONITORING: "transitioning-to-monitoramento",
    TO_HOME: "transitioning-to-home"
  });

  const MOTION = Object.freeze({
    lenisLerp: .07,
    wheelMultiplier: 1,
    touchMultiplier: 1,
    exitDuration: .24,
    enterDuration: .34,
    headerDuration: .42,
    easeOut: "power2.in",
    easeIn: "power3.out",
    headerEase: "power3.inOut"
  });

  const NATIVE_SCROLL_REGION_SELECTOR = [
    ".pcj-filter__listbox",
    ".table-wrapper",
    ".perfil-activity-table-wrapper",
    ".heatmap-wrapper",
    ".table-scroll",
    ".table-responsive",
    ".comparison-focus-scrollbar",
    ".comparison-focus-content"
  ].join(",");

  const HOME_HEADER = Object.freeze({
    top: () => getComputedStyle(root).getPropertyValue("--pcj-v2-shell-gap").trim() || "13px",
    "--pcj-v2-header-bg": "rgba(246,241,231,0)",
    "--pcj-v2-header-text": "#ffffff",
    "--pcj-v2-header-border": "rgba(255,255,255,.18)",
    "--pcj-v2-header-edge": "rgba(8,47,73,0)",
    "--pcj-v2-header-shadow": "0 0 0 rgba(0,0,0,0)",
    "--pcj-v2-header-backdrop": "blur(0px)",
    "--pcj-v2-brand-small": "rgba(255,255,255,.76)"
  });

  const MONITORING_HEADER = Object.freeze({
    top: "0px",
    "--pcj-v2-header-bg": "rgba(246,241,231,.98)",
    "--pcj-v2-header-text": "#082f49",
    "--pcj-v2-header-border": "rgba(8,47,73,.15)",
    "--pcj-v2-header-edge": "rgba(8,47,73,.08)",
    "--pcj-v2-header-shadow": "0 0 0 rgba(8,47,73,0)",
    "--pcj-v2-header-backdrop": "blur(14px)",
    "--pcj-v2-brand-small": "#075985"
  });

  const HEADER_INLINE_PROPERTIES = [
    "top",
    "--pcj-v2-header-bg",
    "--pcj-v2-header-text",
    "--pcj-v2-header-border",
    "--pcj-v2-header-edge",
    "--pcj-v2-header-shadow",
    "--pcj-v2-header-backdrop",
    "--pcj-v2-brand-small"
  ];

  const story = document.querySelector(".pcj-v2-intro-story");
  const homeView = document.querySelector('[data-pcj-view-panel="home"]');
  const monitoringView = document.querySelector('[data-pcj-view-panel="monitoramento"]');
  const header = document.querySelector(".pcj-v2-integrated-header");
  const main = document.querySelector("#conteudo-principal");
  const heroTitle = document.querySelector("#hero-title");
  const skipLink = document.querySelector("[data-pcj-skip-link]");
  const brandLink = document.querySelector('[data-pcj-route="home"]');
  const monitoringLinks = [...document.querySelectorAll('.pcj-v2-nav-link[data-pcj-route="monitoramento"]')];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let lenis = null;
  let lenisTicker = null;
  let activeTimeline = null;
  let transitionToken = 0;
  let visibleMode = modeFromLocation();
  let routeSyncFrame = 0;
  let originalScrollRestoration = null;

  const pageMode = {
    current: visibleMode,
    target: null,
    transitioning: false
  };

  function modeFromLocation() {
    const hash = window.location.hash.toLowerCase();
    return hash === "#monitoramento-geral" || hash === "#filtros-monitoramento"
      ? MODES.MONITORING
      : MODES.HOME;
  }

  function modeUrl(mode) {
    const base = `${window.location.pathname}${window.location.search}`;
    return mode === MODES.MONITORING ? `${base}#monitoramento-geral` : base;
  }

  function relocateCanonicalBanner() {
    const banner = document.querySelector(".canonical-staging-banner");
    if (banner && main && banner.parentElement !== main) main.insertBefore(banner, main.firstChild);
  }

  function updateReleaseLabel() {
    const target = document.querySelector("#hero-update");
    if (!target) return;
    const bridge = window.SeloReleaseData;
    if (!bridge || typeof bridge.current !== "function") {
      target.textContent = "Base local do monitoramento";
      return;
    }
    bridge.current().then((pointer) => {
      target.textContent = pointer?.release_id
        ? `Base local · ${pointer.release_id}`
        : "Base local do monitoramento";
    }).catch(() => { target.textContent = "Base local do monitoramento"; });
  }

  function syncHeaderHeight() {
    if (!header) return;
    const measured = Math.ceil(header.getBoundingClientRect().height);
    if (measured) root.style.setProperty("--pcj-v2-header-live-height", `${measured}px`);
  }

  function setupLenis() {
    if (reducedMotion.matches || !window.Lenis || !window.gsap || lenis || window.__pcjV2Lenis) return;
    root.style.scrollBehavior = "auto";
    lenis = new window.Lenis({
      lerp: MOTION.lenisLerp,
      smoothWheel: true,
      wheelMultiplier: MOTION.wheelMultiplier,
      touchMultiplier: MOTION.touchMultiplier,
      syncTouch: false,
      prevent: (node) => node instanceof Element
        && node.matches(NATIVE_SCROLL_REGION_SELECTOR)
    });
    window.__pcjV2Lenis = lenis;
    lenisTicker = (time) => lenis?.raf(time * 1000);
    window.gsap.ticker.add(lenisTicker);
    window.gsap.ticker.lagSmoothing(0);
    root.classList.add("pcj-v2-smooth-scroll-active");
    root.dataset.pcjMotionInstanceCount = "1";
  }

  function teardownLenis() {
    if (lenisTicker) window.gsap?.ticker.remove(lenisTicker);
    lenisTicker = null;
    const active = lenis;
    active?.destroy?.();
    lenis = null;
    if (window.__pcjV2Lenis === active) delete window.__pcjV2Lenis;
    root.classList.remove("pcj-v2-smooth-scroll-active");
    root.dataset.pcjMotionInstanceCount = "0";
    root.style.removeProperty("scroll-behavior");
  }

  function setPanelActive(panel, active) {
    if (!panel) return;
    if (active) {
      panel.hidden = false;
      panel.inert = false;
      panel.removeAttribute("inert");
      panel.removeAttribute("aria-hidden");
      return;
    }
    panel.inert = true;
    panel.setAttribute("inert", "");
    panel.setAttribute("aria-hidden", "true");
    panel.hidden = true;
  }

  function panelForMode(mode) {
    return mode === MODES.MONITORING ? monitoringView : homeView;
  }

  function focusForMode(mode) {
    return mode === MODES.MONITORING ? main : heroTitle;
  }

  function clearHeaderInlineStyles() {
    if (!header) return;
    HEADER_INLINE_PROPERTIES.forEach((property) => header.style.removeProperty(property));
  }

  function setHeaderMode(mode) {
    if (!header) return;
    const monitoring = mode === MODES.MONITORING;
    header.dataset.transitionState = monitoring ? "analysis-docked" : "in-hero";
    header.dataset.headerPhase = monitoring ? "analysis" : "hero";
    document.body.dataset.pagePhase = monitoring ? "analysis" : "hero";
  }

  function setCurrentNavigation(mode) {
    if (mode === MODES.HOME) brandLink?.setAttribute("aria-current", "page");
    else brandLink?.removeAttribute("aria-current");
    monitoringLinks.forEach((link) => {
      if (mode === MODES.MONITORING) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function updateSkipLink(mode) {
    if (!skipLink) return;
    if (mode === MODES.MONITORING) {
      skipLink.href = "#conteudo-principal";
      skipLink.textContent = "Pular para o conteúdo principal";
      return;
    }
    skipLink.href = "#hero-title";
    skipLink.textContent = "Pular para a apresentação";
  }

  function scrollToViewTop() {
    lenis?.scrollTo?.(0, { immediate: true, force: true });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }

  function resizeCharts() {
    if (visibleMode !== MODES.MONITORING || !window.echarts?.getInstanceByDom) return;
    ["grafico-situacao", "grafico-percentual"].forEach((id) => {
      const element = document.getElementById(id);
      if (element) window.echarts.getInstanceByDom(element)?.resize?.();
    });
  }

  function onViewportResize() {
    syncHeaderHeight();
    lenis?.resize?.();
    resizeCharts();
  }

  function resizeVisibleProducts() {
    onViewportResize();
    window.dispatchEvent(new Event("resize"));
  }

  function focusVisibleView(mode) {
    window.requestAnimationFrame(() => focusForMode(mode)?.focus?.({ preventScroll: true }));
  }

  function applyModeImmediate(mode, options = {}) {
    const focus = Boolean(options.focus);
    activeTimeline?.kill?.();
    activeTimeline = null;
    transitionToken += 1;
    visibleMode = mode;
    pageMode.current = mode;
    pageMode.target = null;
    pageMode.transitioning = false;
    root.dataset.pcjView = mode;
    document.body.removeAttribute("aria-busy");
    setPanelActive(homeView, mode === MODES.HOME);
    setPanelActive(monitoringView, mode === MODES.MONITORING);
    clearHeaderInlineStyles();
    setHeaderMode(mode);
    setCurrentNavigation(mode);
    updateSkipLink(mode);
    window.gsap?.set?.([homeView, monitoringView].filter(Boolean), { clearProps: "opacity,visibility,transform" });
    scrollToViewTop();
    window.requestAnimationFrame(resizeVisibleProducts);
    if (focus) focusVisibleView(mode);
  }

  function writeHistory(mode, method) {
    if (method === "none") return;
    const nextUrl = modeUrl(mode);
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const state = { ...(window.history.state || {}), pcjView: mode };
    if (method === "replace" || nextUrl === currentUrl) {
      window.history.replaceState(state, "", nextUrl);
      return;
    }
    window.history.pushState(state, "", nextUrl);
  }

  function completeTransition(token, targetMode, shouldFocus) {
    if (token !== transitionToken) return;
    root.dataset.pcjView = targetMode;
    visibleMode = targetMode;
    pageMode.current = targetMode;
    pageMode.target = null;
    pageMode.transitioning = false;
    document.body.removeAttribute("aria-busy");
    setPanelActive(homeView, targetMode === MODES.HOME);
    setPanelActive(monitoringView, targetMode === MODES.MONITORING);
    window.gsap?.set?.([homeView, monitoringView].filter(Boolean), { clearProps: "opacity,visibility,transform" });
    clearHeaderInlineStyles();
    setHeaderMode(targetMode);
    setCurrentNavigation(targetMode);
    updateSkipLink(targetMode);
    activeTimeline = null;
    scrollToViewTop();
    window.requestAnimationFrame(resizeVisibleProducts);
    if (shouldFocus) focusVisibleView(targetMode);
  }

  function cancelActiveTransition() {
    if (!pageMode.transitioning) return;
    activeTimeline?.kill?.();
    activeTimeline = null;
    applyModeImmediate(visibleMode, { focus: false });
  }

  function transitionTo(targetMode, options = {}) {
    const historyMethod = options.historyMethod || "push";
    const shouldFocus = options.focus !== false;
    const immediate = Boolean(options.immediate) || reducedMotion.matches || !window.gsap;

    if (pageMode.transitioning) cancelActiveTransition();
    writeHistory(targetMode, historyMethod);

    if (targetMode === visibleMode || immediate) {
      applyModeImmediate(targetMode, { focus: shouldFocus });
      return;
    }

    const sourceMode = visibleMode;
    const sourcePanel = panelForMode(sourceMode);
    const targetPanel = panelForMode(targetMode);
    if (!sourcePanel || !targetPanel) return;

    const token = transitionToken + 1;
    transitionToken = token;
    pageMode.current = targetMode === MODES.MONITORING ? MODES.TO_MONITORING : MODES.TO_HOME;
    pageMode.target = targetMode;
    pageMode.transitioning = true;
    root.dataset.pcjView = pageMode.current;
    document.body.setAttribute("aria-busy", "true");
    sourcePanel.inert = true;
    sourcePanel.setAttribute("inert", "");
    setPanelActive(targetPanel, false);
    scrollToViewTop();

    const leavingY = targetMode === MODES.MONITORING ? -10 : 10;
    const enteringY = targetMode === MODES.MONITORING ? 12 : -12;
    const headerTarget = targetMode === MODES.MONITORING ? MONITORING_HEADER : HOME_HEADER;

    activeTimeline = window.gsap.timeline({
      onComplete: () => completeTransition(token, targetMode, shouldFocus)
    });
    activeTimeline
      .to(sourcePanel, {
        autoAlpha: 0,
        y: leavingY,
        duration: MOTION.exitDuration,
        ease: MOTION.easeOut
      }, 0)
      .to(header, {
        ...headerTarget,
        duration: MOTION.headerDuration,
        ease: MOTION.headerEase
      }, 0)
      .add(() => {
        if (token !== transitionToken) return;
        setPanelActive(sourcePanel, false);
        setPanelActive(targetPanel, true);
        visibleMode = targetMode;
        scrollToViewTop();
        window.gsap.set(targetPanel, { autoAlpha: 0, y: enteringY });
        resizeVisibleProducts();
      }, MOTION.exitDuration)
      .to(targetPanel, {
        autoAlpha: 1,
        y: 0,
        duration: MOTION.enterDuration,
        ease: MOTION.easeIn
      }, MOTION.exitDuration);
  }

  function bindNavigation() {
    document.querySelectorAll("[data-pcj-route]").forEach((link) => {
      link.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const targetMode = link.dataset.pcjRoute === "monitoramento" ? MODES.MONITORING : MODES.HOME;
        event.preventDefault();
        transitionTo(targetMode, { historyMethod: "push", focus: true });
      });
    });
  }

  function synchronizeRouteFromHistory() {
    if (routeSyncFrame) return;
    routeSyncFrame = window.requestAnimationFrame(() => {
      routeSyncFrame = 0;
      const targetMode = modeFromLocation();
      if (pageMode.transitioning && pageMode.target === targetMode) return;
      if (!pageMode.transitioning && visibleMode === targetMode) {
        scrollToViewTop();
        return;
      }
      transitionTo(targetMode, { historyMethod: "none", focus: true });
    });
  }

  function onMotionPreferenceChange() {
    if (pageMode.transitioning) applyModeImmediate(pageMode.target || visibleMode, { focus: true });
    if (reducedMotion.matches) teardownLenis();
    else setupLenis();
  }

  function teardown() {
    activeTimeline?.kill?.();
    activeTimeline = null;
    if (routeSyncFrame) window.cancelAnimationFrame(routeSyncFrame);
    routeSyncFrame = 0;
    teardownLenis();
    reducedMotion.removeEventListener?.("change", onMotionPreferenceChange);
    window.removeEventListener("popstate", synchronizeRouteFromHistory);
    window.removeEventListener("hashchange", synchronizeRouteFromHistory);
    window.removeEventListener("resize", onViewportResize);
    if (originalScrollRestoration !== null) window.history.scrollRestoration = originalScrollRestoration;
  }

  function initialize() {
    relocateCanonicalBanner();
    updateReleaseLabel();

    if (!story || !homeView || !monitoringView || !header) {
      delete window.__pcjV2HeroBooting;
      return;
    }

    root.classList.add("pcj-v2-exclusive-routing");
    originalScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    window.history.replaceState({ ...(window.history.state || {}), pcjView: visibleMode }, "");
    bindNavigation();
    setupLenis();
    applyModeImmediate(visibleMode, { focus: false });

    window.__pcjV2HeroController = Object.freeze({
      modes: MODES,
      motion: MOTION,
      navigate: (direction) => transitionTo(
        direction === "monitoring" || direction === "monitoramento" ? MODES.MONITORING : MODES.HOME,
        { historyMethod: "push", focus: true }
      ),
      showHome: () => transitionTo(MODES.HOME, { historyMethod: "push", focus: true }),
      showMonitoring: () => transitionTo(MODES.MONITORING, { historyMethod: "push", focus: true }),
      refresh: resizeVisibleProducts,
      getPageMode: () => ({ ...pageMode, visible: visibleMode }),
      getNavigationState: () => ({ active: pageMode.transitioning, direction: pageMode.target, destination: 0 }),
      getInstanceCount: () => Number(Boolean(window.__pcjV2Lenis))
    });

    root.dataset.pcjMotionArchitecture = "exclusive-landing-state-machine";
    root.dataset.pcjMotionContract = `${MOTION.lenisLerp}|${MOTION.wheelMultiplier}|${MOTION.touchMultiplier}|${MOTION.exitDuration}+${MOTION.enterDuration}|${MOTION.headerDuration}`;
    delete window.__pcjV2HeroBooting;

    reducedMotion.addEventListener?.("change", onMotionPreferenceChange);
    window.addEventListener("popstate", synchronizeRouteFromHistory);
    window.addEventListener("hashchange", synchronizeRouteFromHistory);
    window.addEventListener("resize", onViewportResize, { passive: true });
    window.addEventListener("load", () => {
      scrollToViewTop();
      resizeVisibleProducts();
    }, { once: true });
    window.addEventListener("pagehide", (event) => {
      if (!event.persisted) teardown();
    }, { once: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
