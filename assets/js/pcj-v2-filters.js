/*
 * PCJ faithful filter port.
 * Derived from the progressive-enhancement filter component in dashboard-design.js.
 * The original select elements, IDs, values, options and change events remain authoritative.
 */
(function initPcjV2Filters() {
  "use strict";

  const root = document.documentElement;
  if (!root.classList.contains("pcj-v2-faithful-port")) return;
  if (window.__pcjV2FilterController || window.__pcjV2FilterBooting) return;
  window.__pcjV2FilterBooting = true;

  const SELECTOR = [
    ".filters-section .filter-field select",
    ".perfil-table-controls .filter-field select"
  ].join(",");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const instances = new Map();
  let openInstance = null;
  let shellBound = false;

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR")
      .trim();
  }

  function enabledOptions(instance) {
    return [...instance.listbox.querySelectorAll('[role="option"]')]
      .filter((option) => option.getAttribute("aria-disabled") !== "true");
  }

  function renderOptions(instance) {
    const fragment = document.createDocumentFragment();
    [...instance.select.options].forEach((sourceOption, index) => {
      const option = document.createElement("div");
      const optionText = document.createElement("span");
      option.id = `${instance.select.id}-filter-option-${index}`;
      option.className = "pcj-filter__option";
      option.dataset.optionIndex = String(index);
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(index === instance.select.selectedIndex));
      option.setAttribute("aria-disabled", String(sourceOption.disabled));
      option.tabIndex = -1;
      option.title = sourceOption.textContent.trim();
      optionText.className = "pcj-filter__option-text";
      optionText.textContent = sourceOption.textContent.trim();
      option.append(optionText);
      fragment.append(option);
    });
    instance.listbox.replaceChildren(fragment);
  }

  function sync(instance) {
    if (!instance) return;
    const selected = instance.select.options[instance.select.selectedIndex]
      || instance.select.options[0];
    const label = selected?.textContent?.trim() || "Selecione uma opção";
    instance.value.textContent = label;
    instance.trigger.title = label;
    instance.trigger.disabled = instance.select.disabled || instance.select.options.length === 0;
    instance.trigger.setAttribute("aria-disabled", String(instance.trigger.disabled));
    renderOptions(instance);
    if (instance.isOpen && instance.trigger.disabled) close(instance, { immediate: true });
  }

  function syncAll() {
    instances.forEach(sync);
  }

  function finishClose(instance) {
    window.clearTimeout(instance.closeTimer);
    instance.closeTimer = 0;
    instance.popover.classList.remove("is-opening", "is-closing");
    instance.popover.hidden = true;
    instance.wrapper.dataset.filterOpen = "false";
    instance.wrapper.removeAttribute("data-filter-align");
    instance.wrapper.removeAttribute("data-filter-placement");
  }

  function close(instance, options = {}) {
    if (!instance) return;
    const { returnFocus = false, immediate = false } = options;
    instance.isOpen = false;
    instance.trigger.setAttribute("aria-expanded", "false");
    if (openInstance === instance) openInstance = null;
    if (returnFocus) instance.trigger.focus({ preventScroll: true });

    if (instance.popover.hidden) {
      finishClose(instance);
      return;
    }
    instance.popover.classList.remove("is-opening");
    if (immediate || reducedMotion.matches) {
      finishClose(instance);
      return;
    }
    instance.popover.classList.add("is-closing");
    window.clearTimeout(instance.closeTimer);
    instance.closeTimer = window.setTimeout(() => finishClose(instance), 170);
  }

  function closeOpen(options = {}) {
    if (openInstance) close(openInstance, options);
  }

  function position(instance) {
    if (!instance.isOpen || instance.popover.hidden) return;
    const panel = instance.wrapper.closest(".filters-section, .panel-card");
    const panelRect = panel?.getBoundingClientRect();
    const triggerRect = instance.trigger.getBoundingClientRect();
    instance.wrapper.dataset.filterAlign = "start";
    instance.wrapper.dataset.filterPlacement = "bottom";

    let popoverRect = instance.popover.getBoundingClientRect();
    if (panelRect && popoverRect.right > panelRect.right - 8) {
      instance.wrapper.dataset.filterAlign = "end";
      popoverRect = instance.popover.getBoundingClientRect();
    }
    const roomBelow = window.innerHeight - triggerRect.bottom;
    const roomAbove = triggerRect.top;
    if (popoverRect.height + 18 > roomBelow && roomAbove > roomBelow) {
      instance.wrapper.dataset.filterPlacement = "top";
    }
  }

  function focusOption(instance, edge = "selected") {
    const options = enabledOptions(instance);
    if (!options.length) return;
    let target = options.find((option) => option.getAttribute("aria-selected") === "true");
    if (edge === "first") target = options[0];
    if (edge === "last") target = options[options.length - 1];
    (target || options[0]).focus({ preventScroll: true });
  }

  function open(instance, focusEdge = null) {
    if (!instance || instance.trigger.disabled) return;
    if (openInstance && openInstance !== instance) close(openInstance, { immediate: true });
    window.clearTimeout(instance.closeTimer);
    sync(instance);
    instance.popover.hidden = false;
    instance.popover.classList.remove("is-closing");
    instance.popover.classList.add("is-opening");
    instance.wrapper.dataset.filterOpen = "true";
    instance.trigger.setAttribute("aria-expanded", "true");
    instance.isOpen = true;
    openInstance = instance;
    window.requestAnimationFrame(() => {
      position(instance);
      if (focusEdge) focusOption(instance, focusEdge);
    });
  }

  function selectOption(instance, option) {
    if (!instance || option?.getAttribute("aria-disabled") === "true") return;
    const index = Number(option.dataset.optionIndex);
    if (!Number.isInteger(index) || !instance.select.options[index]) return;
    const changed = instance.select.selectedIndex !== index;
    instance.select.selectedIndex = index;
    sync(instance);
    if (changed) instance.select.dispatchEvent(new Event("change", { bubbles: true }));
    close(instance, { returnFocus: true });
  }

  function typeahead(instance, key) {
    const now = Date.now();
    const normalizedKey = normalizeText(key);
    if (!normalizedKey) return;
    instance.typeaheadBuffer = now - instance.typeaheadAt > 700
      ? normalizedKey
      : `${instance.typeaheadBuffer}${normalizedKey}`;
    instance.typeaheadAt = now;
    const options = enabledOptions(instance);
    const currentIndex = Math.max(0, options.indexOf(document.activeElement));
    const ordered = [...options.slice(currentIndex + 1), ...options.slice(0, currentIndex + 1)];
    const match = ordered.find((option) => normalizeText(option.textContent).startsWith(instance.typeaheadBuffer));
    if (match) match.focus({ preventScroll: true });
  }

  function moveFocus(instance, direction) {
    const options = enabledOptions(instance);
    if (!options.length) return;
    const currentIndex = options.indexOf(document.activeElement);
    const nextIndex = currentIndex < 0
      ? direction > 0 ? 0 : options.length - 1
      : (currentIndex + direction + options.length) % options.length;
    options[nextIndex].focus({ preventScroll: true });
  }

  function onTriggerKeydown(instance, event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      open(instance, event.key === "ArrowDown" ? "first" : "last");
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (instance.isOpen) close(instance, { returnFocus: true });
      else open(instance);
      return;
    }
    if (event.key === "Escape" && instance.isOpen) {
      event.preventDefault();
      close(instance, { returnFocus: true });
      return;
    }
    if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      open(instance);
      window.requestAnimationFrame(() => typeahead(instance, event.key));
    }
  }

  function onListboxKeydown(instance, event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(instance, event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusOption(instance, event.key === "Home" ? "first" : "last");
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      const option = document.activeElement.closest?.('[role="option"]');
      if (option && instance.listbox.contains(option)) {
        event.preventDefault();
        selectOption(instance, option);
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      close(instance, { returnFocus: true });
      return;
    }
    if (event.key === "Tab") {
      close(instance, { immediate: true });
      return;
    }
    if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      typeahead(instance, event.key);
    }
  }

  function create(select) {
    const wrapper = select.closest(".filter-field");
    const label = wrapper?.querySelector(`label[for="${CSS.escape(select.id)}"]`);
    if (!select.id || !wrapper || !label) throw new Error(`Estrutura do filtro ${select.id || "sem-id"} não encontrada.`);

    const original = {
      labelFor: label.getAttribute("for"),
      labelId: label.getAttribute("id"),
      tabIndex: select.getAttribute("tabindex"),
      ariaHidden: select.getAttribute("aria-hidden")
    };
    const labelId = label.id || `${select.id}-filter-label`;
    const triggerId = `${select.id}-filter-trigger`;
    const valueId = `${select.id}-filter-value`;
    const listboxId = `${select.id}-filter-listbox`;
    const trigger = document.createElement("button");
    const value = document.createElement("span");
    const icon = document.createElement("span");
    const popover = document.createElement("div");
    const listbox = document.createElement("div");

    label.id = labelId;
    label.setAttribute("for", triggerId);
    wrapper.classList.add("pcj-filter");
    wrapper.dataset.filterId = select.id;
    if (/atividade|activity/i.test(select.id)) wrapper.dataset.pcjFilterKind = "activity";

    trigger.id = triggerId;
    trigger.className = "pcj-filter__trigger";
    trigger.type = "button";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", listboxId);
    trigger.setAttribute("aria-labelledby", `${labelId} ${valueId}`);
    value.id = valueId;
    value.className = "pcj-filter__value";
    icon.className = "pcj-filter__icon";
    icon.setAttribute("aria-hidden", "true");
    trigger.append(value, icon);

    popover.className = "pcj-filter__popover";
    popover.hidden = true;
    listbox.id = listboxId;
    listbox.className = "pcj-filter__listbox";
    listbox.setAttribute("role", "listbox");
    listbox.setAttribute("aria-labelledby", labelId);
    listbox.setAttribute("data-lenis-prevent", "");
    popover.append(listbox);
    wrapper.insertBefore(trigger, select);
    wrapper.insertBefore(popover, select);
    select.classList.add("pcj-filter__source");
    select.setAttribute("aria-hidden", "true");
    select.tabIndex = -1;

    const instance = {
      wrapper, label, select, trigger, value, popover, listbox, original,
      observer: null, isOpen: false, closeTimer: 0, typeaheadAt: 0, typeaheadBuffer: ""
    };
    instances.set(select.id, instance);
    trigger.addEventListener("click", () => instance.isOpen
      ? close(instance, { returnFocus: true })
      : open(instance));
    trigger.addEventListener("keydown", (event) => onTriggerKeydown(instance, event));
    listbox.addEventListener("keydown", (event) => onListboxKeydown(instance, event));
    listbox.addEventListener("click", (event) => {
      const option = event.target.closest('[role="option"]');
      if (option && listbox.contains(option)) selectOption(instance, option);
    });
    select.addEventListener("change", () => sync(instance));
    instance.observer = new MutationObserver(() => sync(instance));
    instance.observer.observe(select, {
      attributes: true,
      attributeFilter: ["disabled", "selected", "label", "value"],
      childList: true,
      subtree: true,
      characterData: true
    });
    return instance;
  }

  function restore(instance) {
    instance.observer?.disconnect();
    window.clearTimeout(instance.closeTimer);
    instance.trigger.remove();
    instance.popover.remove();
    instance.wrapper.classList.remove("pcj-filter");
    instance.wrapper.removeAttribute("data-filter-id");
    instance.wrapper.removeAttribute("data-pcj-filter-kind");
    instance.select.classList.remove("pcj-filter__source");
    if (instance.original.ariaHidden === null) instance.select.removeAttribute("aria-hidden");
    else instance.select.setAttribute("aria-hidden", instance.original.ariaHidden);
    if (instance.original.tabIndex === null) instance.select.removeAttribute("tabindex");
    else instance.select.setAttribute("tabindex", instance.original.tabIndex);
    instance.label.setAttribute("for", instance.original.labelFor);
    if (instance.original.labelId === null) instance.label.removeAttribute("id");
    else instance.label.id = instance.original.labelId;
    instances.delete(instance.select.id);
  }

  function bindShell() {
    if (shellBound) return;
    shellBound = true;
    document.addEventListener("pointerdown", (event) => {
      if (!openInstance || openInstance.wrapper.contains(event.target)) return;
      closeOpen({ immediate: Boolean(event.target.closest?.(".pcj-filter")) });
    });
    document.addEventListener("reset", () => window.setTimeout(syncAll, 0), { capture: true });
    document.addEventListener("click", () => {
      window.setTimeout(syncAll, 0);
      window.requestAnimationFrame(() => window.requestAnimationFrame(syncAll));
    });
    window.addEventListener("resize", () => closeOpen({ immediate: true }), { passive: true });
    window.addEventListener("scroll", (event) => {
      if (event.target === document || event.target === root) closeOpen({ immediate: true });
    }, { passive: true, capture: true });
    window.addEventListener("popstate", () => {
      closeOpen({ immediate: true });
      window.requestAnimationFrame(syncAll);
    });
    window.addEventListener("pageshow", syncAll);
  }

  function initialize() {
    const selects = [...document.querySelectorAll(SELECTOR)];
    if (!selects.length) {
      delete window.__pcjV2FilterBooting;
      return;
    }
    const created = [];
    try {
      selects.forEach((select) => created.push(create(select)));
      created.forEach(sync);
      bindShell();
      root.classList.add("pcj-v2-filter-ui-enhanced");
      root.dataset.pcjFilterUiCount = String(instances.size);
      window.__pcjV2FilterController = Object.freeze({
        sync: syncAll,
        getCount: () => instances.size
      });
    } catch (error) {
      console.error("Falha ao inicializar os filtros aprimorados; mantendo selects nativos.", error);
      [...created].reverse().forEach(restore);
      root.classList.remove("pcj-v2-filter-ui-enhanced");
      delete root.dataset.pcjFilterUiCount;
    } finally {
      delete window.__pcjV2FilterBooting;
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
