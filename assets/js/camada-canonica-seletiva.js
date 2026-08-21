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
      if (!node.parentElement || node.parentElement.closest("script, style")) return;
      let value = node.nodeValue;
      replacements.forEach((replacement, original) => {
        value = value.replaceAll(original, replacement);
      });
      node.nodeValue = value;
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    replaceLabels(document.body);
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) replaceLabels(node);
      }));
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
