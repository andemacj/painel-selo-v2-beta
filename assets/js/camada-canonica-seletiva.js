(function () {
  "use strict";

  const replacements = new Map([
    ["Pontuação obtida", "Pontuação estimada pelo prazo"],
    ["Pontos obtidos", "Pontos estimados pelo prazo"],
    ["Pontos estimados", "Pontuação estimada pelo prazo"],
    ["Enviada com ajuste pendente", "Entregue com ajuste solicitado"],
    ["Concluída", "Entregue e aguardando análise"],
    ["Não enviada", "Ainda não enviada"]
  ]);

  function replaceLabels(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!node.parentElement || node.parentElement.closest("script, style, .canonical-staging-banner")) return;
      let value = node.nodeValue;
      replacements.forEach((replacement, original) => {
        value = value.replaceAll(original, replacement);
      });
      node.nodeValue = value;
    });
  }

  function renderBanner() {
    const banner = document.createElement("section");
    banner.className = "canonical-staging-banner";
    banner.setAttribute("aria-label", "Governança da camada canônica seletiva homologada");
    const substituted = "18.216";
    const preserved = "2.277";
    banner.innerHTML = `
      <div class="canonical-staging-banner__head">
        <strong>Camada canônica seletiva homologada</strong>
        <span>${substituted} registros atualizados · ${preserved} preservados</span>
      </div>
      <div class="canonical-staging-banner__grid">
        <div class="canonical-staging-card"><span>Pontuação exibida</span><strong>Pontuação estimada pelo prazo</strong></div>
        <div class="canonical-staging-card"><span>Validação do parceiro</span><strong>Pendente até decisão formal</strong></div>
        <div class="canonical-staging-card"><span>Pontuação final</span><strong>Vazia quando não homologada</strong></div>
      </div>
      <div class="canonical-staging-banner__legend">
        <span class="canonical-staging-pill">RETURNED: Entregue com ajuste solicitado</span>
        <span class="canonical-staging-pill">TURNED_IN: Entregue e aguardando análise</span>
        <span class="canonical-staging-pill">NEW/CREATED: Ainda não enviada</span>
        <span class="canonical-staging-pill">RECLAIMED sem novo envio: Retirada</span>
        <span class="canonical-staging-pill canonical-estimate-unavailable">Sem data auditável: Estimativa indisponível</span>
      </div>`;
    const header = document.querySelector("header");
    if (header) header.insertAdjacentElement("afterend", banner);
    else document.body.prepend(banner);
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderBanner();
    replaceLabels(document.body);
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) replaceLabels(node);
      }));
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
