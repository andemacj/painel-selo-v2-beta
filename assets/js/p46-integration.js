(function exposeP46NativeRows() {
  "use strict";

  const UI_CONTRACT = "NEW_ACTIVITY_UI_CONTRACT/1.0.0";
  const DEADLINE = "2026-11-30";
  const FALLBACK = Object.freeze({
    "2.3": { public_code: "2.3", title: "Educação infantil antirracista, inclusiva e protetiva", rs: "RS2" },
    "2.5": { public_code: "2.5", title: "Práticas pedagógicas de alfabetização", rs: "RS2" },
    "2.8": { public_code: "2.8", title: "Práticas pedagógicas de recomposição das aprendizagens", rs: "RS2" },
    P46_BLOCO_33: { public_code: "3.3.1", title: "Práticas pedagógicas de prevenção às violências", rs: "RS3" }
  });

  let loadingPromise = null;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function decodeColumnar(product) {
    if (Array.isArray(product)) return product;
    if (!product || !Array.isArray(product.columns) || !Array.isArray(product.rows)) return [];
    return product.rows.map(values => Object.fromEntries(product.columns.map((column, index) => [column, values[index]])));
  }

  function metadataBySource(metadata) {
    const result = {};
    Object.values(metadata?.activities || {}).forEach(activity => {
      const source = String(activity.source_code || activity.public_code || "");
      if (source) result[source] = activity;
    });
    return result;
  }

  function presentationStatus(row) {
    const status = String(row.STATUS_PAINEL_CANDIDATO || row.STATUS_PRE_DEADLINE || "");
    if (status === "META_ATINGIDA_PRAZO_EM_CURSO") {
      return { operational: "Concluída", detail: "Meta atingida", action: "Manter o acompanhamento até o prazo." };
    }
    if (status === "PENDENCIA_QUALIDADE") {
      return { operational: "Enviada com ajuste pendente", detail: "Verificar a qualidade das informações", action: "Revisar as informações registradas." };
    }
    if (status === "META_AINDA_NAO_ATINGIDA_PRAZO_EM_CURSO") {
      return { operational: "Enviada com ajuste pendente", detail: "Meta ainda não atingida", action: "Ampliar a cobertura até a meta de 30%." };
    }
    return { operational: "Não enviada", detail: "Sem evidência até o momento", action: "Registrar evidências até o prazo." };
  }

  function normalizeRow(row, metadataMap) {
    const sourceCode = String(row.ATIVIDADE || "");
    const fallback = FALLBACK[sourceCode] || FALLBACK["2.3"];
    const meta = metadataMap[sourceCode] || {};
    const publicCode = String(meta.public_code || fallback.public_code);
    const title = String(meta.short_title || meta.title || meta.name || fallback.title);
    const rs = String(meta.rs || meta.resultado_sistemico || fallback.rs);
    const status = presentationStatus(row);
    const points = Number(row.PONTOS_P46 || 0);
    const municipality = String(row.NO_MUNICIPIO || "");
    const ibge = String(row.CO_MUNICIPIO || "");

    return {
      ...row,
      __p46_native: true,
      __p46_ui_contract: UI_CONTRACT,
      chave_municipio_atividade: `${ibge} | ${publicCode}`,
      codigo_atividade: publicCode,
      codigo_ibge_6: ibge.slice(0, 6),
      codigo_ibge_7: ibge,
      municipio: municipality,
      uf: String(row.SG_UF || ""),
      territorio: String(row.TERRITORIO || ""),
      resultado_sistemico: rs,
      eixo: "Resultados Sistêmicos",
      titulo_atividade: title,
      prazo_atividade: String(row.PRAZO_LIMITE || meta.deadline || DEADLINE),
      prazo_vigente: String(row.PRAZO_LIMITE || meta.deadline || DEADLINE),
      data_envio_consolidada: "",
      data_primeiro_envio: "",
      data_ultimo_envio: "",
      situacao_operacional: status.operational,
      situacao_prazo: "No prazo",
      acao_recomendada: status.action,
      entrega_registrada: status.operational === "Não enviada" ? "Não" : "Sim",
      flag_concluida: status.operational === "Concluída" ? 1 : 0,
      flag_envio_realizado: status.operational === "Não enviada" ? 0 : 1,
      flag_devolvida_ajuste: status.operational === "Enviada com ajuste pendente" ? 1 : 0,
      flag_nao_enviada: status.operational === "Não enviada" ? 1 : 0,
      fonte_regra: "Camada canônica homologada",
      pontuacao_estimada_prazo: points,
      pontuacao_final_estimativa: points,
      pontuacao_monitoramento: points,
      pontuacao_maxima: Number(meta.max_points || 2),
      tem_pontuacao_oficial: 0,
      p46_status_publico: status.detail,
      atividade_id: String(meta.atividade_id || meta.activity_id || sourceCode),
      source_activity_code: sourceCode
    };
  }

  function isRow(row) {
    return Boolean(row && row.__p46_native === true);
  }

  function formatNumber(value, digits = 0) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "—";
    return number.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function yesNo(value) {
    const normalized = String(value ?? "").toUpperCase();
    if (["SIM", "TRUE", "1"].includes(normalized)) return "Sim";
    if (["NAO", "NÃO", "FALSE", "0"].includes(normalized)) return "Não";
    return "Não informado";
  }

  function detailId(row, prefix = "p46") {
    return `${prefix}-${String(row.codigo_ibge_7 || row.CO_MUNICIPIO || "municipio")}-${String(row.codigo_atividade || row.ATIVIDADE || "atividade").replace(/[^a-z0-9]+/gi, "-")}`;
  }

  function detailToggle(row, prefix = "p46") {
    const id = detailId(row, prefix);
    return `<button class="p46-detail-toggle" type="button" aria-expanded="false" aria-controls="${escapeHtml(id)}"><span>Ver detalhes</span><span aria-hidden="true">⌄</span></button>`;
  }

  function contextRows(row) {
    return [
      ["Terras indígenas", row.BENEFICIOS_TERRA_INDIGENA, row.CONTRIB_COBERTURA_TERRA_INDIGENA_PP],
      ["Comunidades quilombolas", row.BENEFICIOS_QUILOMBOLA, row.CONTRIB_COBERTURA_QUILOMBOLA_PP],
      ["Povos e comunidades tradicionais", row.BENEFICIOS_POVOS_TRADICIONAIS, row.CONTRIB_COBERTURA_POVOS_TRADICIONAIS_PP],
      ["Assentamentos", row.BENEFICIOS_ASSENTAMENTO, row.CONTRIB_COBERTURA_ASSENTAMENTO_PP],
      ["Demais localidades", row.BENEFICIOS_DEMAIS_LOCALIDADES, row.CONTRIB_COBERTURA_DEMAIS_LOCALIDADES_PP]
    ];
  }

  function detailHtml(row, id = detailId(row)) {
    const contexts = contextRows(row)
      .filter(([, beneficiaries, contribution]) => Number(beneficiaries || 0) > 0 || Number(contribution || 0) > 0)
      .map(([label, beneficiaries, contribution]) => `<div class="p46-context-item"><strong>${escapeHtml(label)}</strong>${formatNumber(beneficiaries)} beneficiário(s) · ${formatNumber(contribution, 1)} p.p. da cobertura</div>`)
      .join("") || `<div class="p46-context-item"><strong>Contexto territorial</strong>Não há contribuição diferenciada registrada nesta atualização.</div>`;

    return `<div id="${escapeHtml(id)}" class="p46-detail-panel" hidden>
      <p class="p46-detail-lede">A situação considera a cobertura registrada até o momento. A meta desta atividade é alcançar pelo menos 30% do público elegível até 30/11/2026.</p>
      <div class="p46-detail-grid">
        <section class="p46-detail-block"><h4>Cobertura</h4><dl class="p46-detail-list">
          <div><dt>Beneficiários alcançados</dt><dd>${formatNumber(row.BENEFICIOS_REPORTADOS)}</dd></div>
          <div><dt>Público elegível</dt><dd>${formatNumber(row.DENOMINADOR_MUNICIPAL)}</dd></div>
          <div><dt>Cobertura atual</dt><dd>${formatNumber(row.COBERTURA_PCT, 1)}%</dd></div>
          <div><dt>Meta mínima</dt><dd>30%</dd></div>
        </dl></section>
        <section class="p46-detail-block"><h4>Situação</h4><dl class="p46-detail-list">
          <div><dt>Status atual</dt><dd>${escapeHtml(row.p46_status_publico || presentationStatus(row).detail)}</dd></div>
          <div><dt>Faltam para a meta</dt><dd>${formatNumber(row.FALTAM_BENEFICIOS_PARA_30)}</dd></div>
          <div><dt>Prazo</dt><dd>30/11/2026</dd></div>
          <div><dt>Pontuação</dt><dd>${formatNumber(row.PONTOS_P46)} / 2</dd></div>
        </dl></section>
        <section class="p46-detail-block"><h4>Evidências registradas</h4><dl class="p46-detail-list">
          <div><dt>Escolas</dt><dd>${formatNumber(row.NUM_ESCOLAS_REPORTANDO)}</dd></div>
          <div><dt>Práticas</dt><dd>${formatNumber(row.NUM_PRATICAS_REPORTADAS)}</dd></div>
          <div><dt>Participação indígena</dt><dd>${yesNo(row.PARTICIPACAO_INDIGENA)}</dd></div>
          <div><dt>Participação quilombola</dt><dd>${yesNo(row.PARTICIPACAO_QUILOMBOLA)}</dd></div>
        </dl></section>
      </div>
      <details class="p46-equity-details"><summary>Ver contexto territorial e equidade</summary><div class="p46-context-list">${contexts}</div><p class="p46-equity-note">As informações territoriais contextualizam a cobertura e não alteram a regra nem a pontuação da atividade.</p></details>
    </div>`;
  }

  function profileDetails(row) {
    const id = detailId(row, "perfil-p46");
    return `${detailToggle(row, "perfil-p46")}${detailHtml(row, id)}`;
  }

  function profileToggle(row) {
    return detailToggle(row, "perfil-p46");
  }

  function profilePanel(row) {
    return detailHtml(row, detailId(row, "perfil-p46"));
  }

  function toggleDetails(event) {
    const button = event.target.closest(".p46-detail-toggle");
    if (!button) return false;
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    if (!panel) return false;
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    panel.hidden = expanded;
    return true;
  }

  async function ready() {
    if (loadingPromise) return loadingPromise;
    loadingPromise = Promise.all([
      fetch("data/p46_monitoramento.json").then(response => {
        if (!response.ok) throw new Error(`P46 data HTTP ${response.status}`);
        return response.json();
      }),
      fetch("data/p46_metadata.json").then(response => {
        if (!response.ok) throw new Error(`P46 metadata HTTP ${response.status}`);
        return response.json();
      })
    ]).then(([product, metadata]) => {
      const rawRows = decodeColumnar(product);
      const metaMap = metadataBySource(metadata);
      const rows = rawRows.map(row => normalizeRow(row, metaMap));
      return { rows, rawRows, metadata, contract: UI_CONTRACT };
    });
    return loadingPromise;
  }

  window.P46UI = Object.freeze({
    UI_CONTRACT,
    ready,
    isRow,
    detailToggle,
    detailHtml,
    profileDetails,
    profileToggle,
    profilePanel,
    toggleDetails
  });
}());
