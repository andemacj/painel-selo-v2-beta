(function exposeP48NativeRows() {
  "use strict";

  const UI_CONTRACT = "NEW_ACTIVITY_UI_CONTRACT/1.0.0";
  const ACTIVITY = "2.4.1";
  const DEADLINE = "2027-05-31";
  let loadingPromise = null;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function decodeColumnar(payload) {
    if (payload?.format !== "pcj-columnar-v1" || !Array.isArray(payload.columns) || !Array.isArray(payload.rows)) {
      throw new Error("Produto P48 inválido.");
    }
    return payload.rows.map(values => Object.fromEntries(
      payload.columns.map((column, index) => [column, values[index]])
    ));
  }

  function formatNumber(value, digits = 0) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "—";
    return number.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function formatPercent(value) {
    return Number.isFinite(Number(value)) ? `${formatNumber(value, 1)}%` : "—";
  }

  function formatDate(value) {
    const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : "31/05/2027";
  }

  function presentationStatus(row) {
    if (row.REQUIREMENT_MET === true) {
      return { operational: "Concluída", detail: "Meta de 30% alcançada", action: "Manter o registro e preservar as evidências." };
    }
    if (Number(row.NUM_SCHOOLS_WITH_RESPONSE || 0) > 0) {
      return { operational: "Enviada com ajuste pendente", detail: "Meta de 30% ainda não alcançada", action: "Ampliar a autoavaliação até alcançar a meta." };
    }
    return { operational: "Não enviada", detail: "Sem escola com resposta registrada", action: "Registrar autoavaliações concluídas até o prazo." };
  }

  function hydrate(rows, loaded) {
    const rawRows = Array.isArray(loaded?.rawRows) ? loaded.rawRows : [];
    const byMunicipality = new Map(rawRows.map(row => [String(row.CO_MUNICIPIO || ""), row]));
    const metadata = loaded?.metadata?.activities?.[0] || {};
    return (Array.isArray(rows) ? rows : []).map(row => {
      if (String(row.codigo_atividade || row.ATIVIDADE || "") !== ACTIVITY) return row;
      const ibge = String(row.codigo_ibge_7 || row.CO_MUNICIPIO || "");
      const detail = byMunicipality.get(ibge) || {};
      const status = presentationStatus(detail);
      return {
        ...row,
        ...detail,
        __p48_native: true,
        __p48_ui_contract: UI_CONTRACT,
        codigo_atividade: ACTIVITY,
        codigo_ibge_7: ibge,
        codigo_ibge_6: ibge.slice(0, 6),
        municipio: String(row.municipio || detail.NO_MUNICIPIO || ""),
        uf: String(row.uf || detail.SG_UF || ""),
        territorio: String(row.territorio || detail.TERRITORIO || ""),
        resultado_sistemico: "RS2",
        eixo: "Resultados Sistêmicos",
        titulo_atividade: String(metadata.title || row.titulo_atividade || "Autoavaliação do INDIQUE na Educação Infantil"),
        prazo_atividade: DEADLINE,
        prazo_vigente: DEADLINE,
        situacao_operacional: status.operational,
        situacao_prazo: "No prazo",
        acao_recomendada: status.action,
        pontuacao_estimada_prazo: Number(detail.PONTOS_P48 ?? row.pontuacao_estimada_prazo ?? 0),
        pontuacao_final_estimativa: Number(detail.PONTOS_P48 ?? row.pontuacao_final_estimativa ?? 0),
        pontuacao_monitoramento: Number(detail.PONTOS_P48 ?? row.pontuacao_monitoramento ?? 0),
        pontuacao_maxima: 2,
        p48_status_publico: status.detail,
        atividade_id: "P48_2_4_1",
        source_activity_code: ACTIVITY
      };
    });
  }

  function isRow(row) {
    return Boolean(row && row.__p48_native === true);
  }

  function detailId(row, prefix = "p48") {
    const ibge = String(row.codigo_ibge_7 || row.CO_MUNICIPIO || "municipio");
    return `${prefix}-${ibge}-${ACTIVITY.replace(/[^a-z0-9]+/gi, "-")}`;
  }

  function detailToggle(row, prefix = "p48") {
    const id = detailId(row, prefix);
    return `<button class="p46-detail-toggle p48-detail-toggle" type="button" aria-expanded="false" aria-controls="${escapeHtml(id)}"><span>Ver detalhes</span><span aria-hidden="true">⌄</span></button>`;
  }

  function contextLine(row, suffix, label) {
    const denominator = Number(row[`ESCOLAS_${suffix}`] || 0);
    const numerator = Number(row[`COMPLETED_${suffix}`] || 0);
    const coverage = row[`COBERTURA_${suffix}_PCT`];
    if (!denominator && !numerator) return "";
    return `<div class="p46-context-item"><strong>${escapeHtml(label)}</strong>${formatNumber(numerator)} de ${formatNumber(denominator)} escola(s) · ${formatPercent(coverage)}</div>`;
  }

  function detailHtml(row, id = detailId(row)) {
    const status = row.p48_status_publico || presentationStatus(row).detail;
    const contexts = [
      contextLine(row, "TERRA_INDIGENA", "Terra indígena"),
      contextLine(row, "COMUNIDADE_QUILOMBOLA", "Comunidade quilombola"),
      contextLine(row, "ASSENTAMENTO", "Assentamento"),
      contextLine(row, "POVOS_COMUNIDADES_TRADICIONAIS", "Povos e comunidades tradicionais"),
      contextLine(row, "DEMAIS_LOCALIDADES", "Demais localidades")
    ].filter(Boolean).join("") || `<div class="p46-context-item"><strong>Contexto territorial</strong>Sem escola elegível neste recorte.</div>`;
    const location = [
      contextLine(row, "URBANA", "Urbana"),
      contextLine(row, "RURAL", "Rural")
    ].filter(Boolean).join("");
    const offers = [
      contextLine(row, "SOMENTE_CRECHE", "Somente creche"),
      contextLine(row, "SOMENTE_PRE_ESCOLA", "Somente pré-escola"),
      contextLine(row, "CRECHE_E_PRE_ESCOLA", "Creche e pré-escola")
    ].filter(Boolean).join("");

    return `<div id="${escapeHtml(id)}" class="p46-detail-panel p48-detail-panel" hidden>
      <p class="p46-detail-lede">A situação considera escolas municipais ativas que ofertam creche e/ou pré-escola. A meta é registrar autoavaliação concluída em pelo menos 30% das unidades elegíveis até 31/05/2027.</p>
      <div class="p46-detail-grid">
        <section class="p46-detail-block"><h4>Cobertura</h4><dl class="p46-detail-list">
          <div><dt>Escolas com autoavaliação concluída</dt><dd>${formatNumber(row.NUMERADOR_ESCOLAS_COM_AUTOAVALIACAO)}</dd></div>
          <div><dt>Escolas EI elegíveis</dt><dd>${formatNumber(row.DENOMINADOR_ESCOLAS_EI)}</dd></div>
          <div><dt>Cobertura atual</dt><dd>${formatPercent(row.COVERAGE_PCT)}</dd></div>
          <div><dt>Meta mínima</dt><dd>30%</dd></div>
        </dl></section>
        <section class="p46-detail-block"><h4>Situação</h4><dl class="p46-detail-list">
          <div><dt>Status atual</dt><dd>${escapeHtml(status)}</dd></div>
          <div><dt>Faltam para a meta</dt><dd>${formatNumber(row.FALTAM_ESCOLAS_PARA_30)}</dd></div>
          <div><dt>Prazo</dt><dd>${formatDate(row.PRAZO_LIMITE)}</dd></div>
          <div><dt>Pontuação</dt><dd>${formatNumber(row.PONTOS_P48)} / 2</dd></div>
        </dl></section>
        <section class="p46-detail-block"><h4>Evidências registradas</h4><dl class="p46-detail-list">
          <div><dt>Escolas com P48</dt><dd>${formatNumber(row.NUM_SCHOOLS_WITH_RESPONSE)}</dd></div>
          <div><dt>Respostas concluídas</dt><dd>${formatNumber(row.NUM_COMPLETED_RESPONSES)}</dd></div>
          <div><dt>Escolas concluídas elegíveis</dt><dd>${formatNumber(row.NUM_COMPLETED_SCHOOLS)}</dd></div>
          <div><dt>Escolas com múltiplas respostas</dt><dd>${formatNumber(row.NUM_MULTIPLE_RESPONSE_SCHOOLS)}</dd></div>
        </dl></section>
      </div>
      <details class="p46-equity-details"><summary>Ver contexto territorial e equidade</summary>
        <div class="p46-context-list">${contexts}${location}${offers}</div>
        <p class="p46-equity-note">A localização descreve o contexto territorial da escola; não identifica pessoas e não altera a regra nem a pontuação.</p>
      </details>
    </div>`;
  }

  function profileToggle(row) {
    return detailToggle(row, "perfil-p48");
  }

  function profilePanel(row) {
    return detailHtml(row, detailId(row, "perfil-p48"));
  }

  function toggleDetails(event) {
    const button = event.target.closest(".p48-detail-toggle");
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
    loadingPromise = Promise.resolve(window.SeloReleaseData?.current?.()).then(pointer => {
      const files = pointer?.files || {};
      if (!files["data/p48_monitoramento.json"] || !files["data/p48_metadata.json"]) {
        return { rawRows: [], metadata: { activities: [] }, contract: UI_CONTRACT, available: false };
      }
      return Promise.all([
      fetch("data/p48_monitoramento.json").then(response => {
        if (!response.ok) throw new Error(`P48 data HTTP ${response.status}`);
        return response.json();
      }),
      fetch("data/p48_metadata.json").then(response => {
        if (!response.ok) throw new Error(`P48 metadata HTTP ${response.status}`);
        return response.json();
      })
      ]).then(([product, metadata]) => ({
        rawRows: decodeColumnar(product),
        metadata,
        contract: UI_CONTRACT,
        available: true
      }));
    });
    return loadingPromise;
  }

  window.P48UI = Object.freeze({
    UI_CONTRACT,
    ready,
    hydrate,
    isRow,
    detailToggle,
    detailHtml,
    profileToggle,
    profilePanel,
    toggleDetails
  });
}());
