(function initializeScoreBackbone() {
  "use strict";

  const CONTRACT_URL = "data/contrato_atividades_pontuacao.json";
  const TRUE_VALUES = new Set(["1", "true", "sim", "yes"]);
  let contractPromise = null;
  let activeContract = null;

  function normalize(value) {
    return String(value ?? "").trim();
  }

  function normalizeBoolean(value) {
    if (value === true) return true;
    if (value === false || value === null || value === undefined) return false;
    return TRUE_VALUES.has(normalize(value).toLowerCase());
  }

  function numberOrNull(value) {
    if (value === null || value === undefined || value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function dateKey(value) {
    if (!value) return null;
    const key = normalize(value).slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : null;
  }

  function todayKey() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  }

  function validateContract(contract) {
    if (contract?.schema_version !== "1.0" || !Array.isArray(contract.activities)) {
      throw new Error("Contrato de pontuação inválido.");
    }

    const ids = new Set();
    contract.activities.forEach(activity => {
      const required = ["atividade_id", "score_group_id", "score_rule", "max_points", "source_system"];
      if (required.some(field => activity[field] === null || activity[field] === undefined || activity[field] === "")) {
        throw new Error(`Atividade incompleta no contrato: ${activity.atividade_id || "sem id"}.`);
      }
      if (ids.has(activity.atividade_id)) throw new Error(`atividade_id duplicado: ${activity.atividade_id}.`);
      if (!new Set(["SUM", "MAX"]).has(activity.score_rule)) {
        throw new Error(`score_rule não suportada: ${activity.score_rule}.`);
      }
      if (!(Number(activity.max_points) >= 0)) throw new Error(`max_points inválido: ${activity.atividade_id}.`);
      ids.add(activity.atividade_id);
    });
    return contract;
  }

  async function loadContract() {
    if (!contractPromise) {
      contractPromise = fetch(CONTRACT_URL, { cache: "no-store" })
        .then(response => {
          if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.url}`);
          return response.json();
        })
        .then(validateContract)
        .then(contract => {
          activeContract = contract;
          const activeMax = getActiveMaxScore(contract);
          document.documentElement.dataset.activeMaxScore = String(activeMax);
          window.dispatchEvent(new CustomEvent("score:contract-ready", {
            detail: { activeMaxScore: activeMax, version: contract.contract_version }
          }));
          return contract;
        });
    }
    return contractPromise;
  }

  function isEffective(activity, asOf) {
    const effectiveFrom = dateKey(activity.effective_from);
    const effectiveTo = dateKey(activity.effective_to);
    return (!effectiveFrom || effectiveFrom <= asOf) && (!effectiveTo || asOf <= effectiveTo);
  }

  function scoringActivities(contract = activeContract, options = {}) {
    if (!contract) throw new Error("Contrato de pontuação ainda não carregado.");
    const asOf = dateKey(options.asOf) || todayKey();
    return contract.activities.filter(activity => (
      activity.active_for_scoring === true && isEffective(activity, asOf)
    ));
  }

  function groupContracts(contract = activeContract, options = {}) {
    const groups = new Map();
    scoringActivities(contract, options).forEach(activity => {
      if (!groups.has(activity.score_group_id)) {
        groups.set(activity.score_group_id, {
          score_group_id: activity.score_group_id,
          score_rule: activity.score_rule,
          activities: []
        });
      }
      const group = groups.get(activity.score_group_id);
      if (group.score_rule !== activity.score_rule) {
        throw new Error(`Regras divergentes no grupo ${activity.score_group_id}.`);
      }
      group.activities.push(activity);
    });

    groups.forEach(group => {
      const maxima = group.activities.map(activity => Number(activity.max_points));
      group.max_points = group.score_rule === "MAX"
        ? Math.max(0, ...maxima)
        : maxima.reduce((total, value) => total + value, 0);
    });
    return groups;
  }

  function getActiveMaxScore(contract = activeContract, options = {}) {
    return Array.from(groupContracts(contract, options).values())
      .reduce((total, group) => total + group.max_points, 0);
  }

  function activityAliases(activity) {
    return new Set([
      activity.atividade_id,
      activity.source_activity_code,
      ...(Array.isArray(activity.aliases) ? activity.aliases : [])
    ].map(normalize).filter(Boolean));
  }

  function rowActivityKeys(row) {
    return [
      row?.atividade_id,
      row?.codigo_atividade,
      row?.ATIVIDADE,
      row?.activity_id,
      row?.source_activity_code
    ].map(normalize).filter(Boolean);
  }

  function resolveActivity(row, contract = activeContract, options = {}) {
    const keys = rowActivityKeys(row);
    if (!keys.length) return null;
    return scoringActivities(contract, options).find(activity => {
      const aliases = activityAliases(activity);
      return keys.some(key => aliases.has(key));
    }) || null;
  }

  function isP46(activity) {
    return normalize(activity?.source_system).toUpperCase() === "PESQUISA_46";
  }

  function rowHit(row) {
    return normalizeBoolean(
      row?.ATINGIU_30 ?? row?.atingiu_30 ?? row?.meta_atingida ?? row?.META_ATINGIDA
    );
  }

  function preservedDeadlineHit(row) {
    if (normalizeBoolean(
      row?.CHECKPOINT_ATINGIU_30
      ?? row?.checkpoint_atingiu_30
      ?? row?.ATINGIU_30_NO_PRAZO
      ?? row?.atingiu_30_no_prazo
    )) return true;

    return [
      row?.PONTOS_CHECKPOINT,
      row?.pontos_checkpoint,
      row?.PONTOS_PRESERVADOS,
      row?.pontos_preservados,
      row?.previous_points
    ].some(value => numberOrNull(value) === 2);
  }

  function p46Points(row, activity, options = {}) {
    const asOf = dateKey(options.asOf) || todayKey();
    const deadline = dateKey(activity.deadline || activity.prazo);
    const maximum = Number(activity.max_points);
    const pipelinePoints = numberOrNull(row?.PONTOS_P46 ?? row?.pontos_p46);

    // B4L materializa a regra temporal no backend. O backbone apenas aplica o
    // limite contratual e mantém o cálculo legado como fallback de compatibilidade.
    if (pipelinePoints !== null) {
      return {
        available: true,
        points: Math.max(0, Math.min(pipelinePoints, maximum)),
        maximum,
        phase: "PIPELINE_CONTRACT_VALUE"
      };
    }

    if (!deadline || asOf <= deadline) {
      return { available: true, points: rowHit(row) ? maximum : 0, maximum, phase: "PRE_DEADLINE" };
    }
    if (preservedDeadlineHit(row)) {
      return { available: true, points: maximum, maximum, phase: "POST_DEADLINE_PRESERVED" };
    }
    return {
      available: true,
      points: rowHit(row) ? Math.min(1, maximum) : 0,
      maximum,
      phase: rowHit(row) ? "POST_DEADLINE_LATE_HIT" : "POST_DEADLINE_NOT_HIT"
    };
  }

  function genericPoints(row, activity) {
    const candidates = [
      row?.pontuacao_estimada_prazo,
      row?.pontuacao_final_estimativa,
      row?.pontuacao_monitoramento,
      row?.pontuacao_oficial_pcj,
      row?.PONTOS_OFICIAIS,
      row?.points
    ];
    const points = candidates.map(numberOrNull).find(value => value !== null);
    const maximum = Number(activity.max_points);
    return {
      available: points !== undefined,
      points: points === undefined ? 0 : Math.max(0, Math.min(points, maximum)),
      maximum,
      phase: "CONTRACT_VALUE"
    };
  }

  function getActivityScore(row, contract = activeContract, options = {}) {
    const activity = options.activity || resolveActivity(row, contract, options);
    if (!activity) return { available: false, points: 0, maximum: 0, activity: null, phase: "NOT_CONTRACTED" };
    const score = isP46(activity) ? p46Points(row, activity, options) : genericPoints(row, activity);
    return { ...score, activity };
  }

  function getMunicipalityScore(rows, contract = activeContract, options = {}) {
    const groups = groupContracts(contract, options);
    const values = new Map();

    (Array.isArray(rows) ? rows : []).forEach(row => {
      const score = getActivityScore(row, contract, options);
      if (!score.activity || !groups.has(score.activity.score_group_id)) return;
      const groupId = score.activity.score_group_id;
      if (!values.has(groupId)) values.set(groupId, new Map());
      const activityValues = values.get(groupId);
      const prior = activityValues.get(score.activity.atividade_id);
      if (!prior || (score.available && (!prior.available || score.points > prior.points))) {
        activityValues.set(score.activity.atividade_id, score);
      }
    });

    let obtained = 0;
    let unavailableGroups = 0;
    const groupResults = [];
    groups.forEach(group => {
      const scores = Array.from(values.get(group.score_group_id)?.values() || []);
      const available = scores.filter(score => score.available);
      const groupPoints = group.score_rule === "MAX"
        ? Math.max(0, ...available.map(score => score.points))
        : available.reduce((total, score) => total + score.points, 0);
      const points = Math.min(group.max_points, groupPoints);
      if (!available.length) unavailableGroups += 1;
      obtained += points;
      groupResults.push({
        score_group_id: group.score_group_id,
        score_rule: group.score_rule,
        points,
        max_points: group.max_points,
        available: available.length > 0
      });
    });

    const maximum = getActiveMaxScore(contract, options);
    return {
      points: obtained,
      maximum,
      percentage: maximum > 0 ? obtained / maximum * 100 : 0,
      scoreGroups: groups.size,
      unavailableGroups,
      groups: groupResults
    };
  }

  const api = Object.freeze({
    contractUrl: CONTRACT_URL,
    ready: loadContract,
    getContract: () => activeContract,
    getActiveMaxScore,
    getMunicipalityScore,
    getActivityScore,
    resolveActivity,
    groupContracts
  });

  window.ScoreBackbone = api;
  loadContract().catch(error => {
    console.error("Falha ao carregar o contrato dinâmico de pontuação:", error);
    window.dispatchEvent(new CustomEvent("score:contract-error", { detail: { message: error.message } }));
  });
})();
