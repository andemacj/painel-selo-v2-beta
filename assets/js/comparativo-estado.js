let baseComparativo = [];
let dadosComparativoAtual = [];
let dadosHeatmapAtual = [];
let dadosHeatmapBrasilAtual = [];
let graficoRankingUF = null;
let graficoComposicaoUF = null;
let ufSelecionadaDetalhe = "";
let heatmapEmDestaque = false;
let heatmapDestaqueOverlay = null;
let heatmapDestaquePlaceholder = null;
let heatmapDestaqueFocoAnterior = null;
let heatmapDestaqueScrollY = 0;
let heatmapDestaqueScrollLeft = 0;
let heatmapDestaqueInertState = [];
let heatmapDestaqueScrollSync = null;

const COMPARATIVO_EIXO1_CODIGO = "EIXO1";
const COMPARATIVO_EIXO1_ROTULO = "Eixo 1";
const COMPARATIVO_EIXO1_TITULO = "Escolas saudáveis e seguras para crianças e adolescentes";

let campoAtividade = null;
let campoSituacao = null;
let campoMunicipio = null;
let campoIbge = null;
let campoUF = null;
let campoResultado = null;
let campoNumeroAtividade = null;
let campoPrazo = null;
let campoSituacaoPrazo = null;

let tooltipHeatmapTimer = null;
let tooltipHeatmapCelulaAtual = null;
let tooltipHeatmapUltimoEvento = null;

const UF_NOMES = {
  AC: "Acre",
  AL: "Alagoas",
  AP: "Amapá",
  AM: "Amazonas",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MT: "Mato Grosso",
  MS: "Mato Grosso do Sul",
  MG: "Minas Gerais",
  PA: "Pará",
  PB: "Paraíba",
  PR: "Paraná",
  PE: "Pernambuco",
  PI: "Piauí",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul",
  RO: "Rondônia",
  RR: "Roraima",
  SC: "Santa Catarina",
  SP: "São Paulo",
  SE: "Sergipe",
  TO: "Tocantins"
};

const RS_NOMES = {
  1: "Saúde e Nutrição",
  2: "Educação",
  3: "Proteção contra as Violências",
  4: "Água, Saneamento, Higiene e Resiliência Climática",
  5: "Proteção Social",
  6: "Equidade Étnico-Racial"
};

const TERRITORIOS_UF = {
  AL: "SAB",
  BA: "SAB",
  CE: "SAB",
  MG: "SAB",
  PB: "SAB",
  PE: "SAB",
  PI: "SAB",
  RN: "SAB",
  SE: "SAB",

  AC: "TAM",
  AP: "TAM",
  AM: "TAM",
  RO: "TAM",
  RR: "TAM",
  TO: "TAM",
  PA: "TAM",
  MT: "TAM",
  MA: "TAM"
};

const ORDEM_UF_HEATMAP = {
  SAB: ["AL", "BA", "CE", "MG", "PB", "PE", "PI", "RN", "SE"],
  TAM: ["AC", "AP", "AM", "RO", "RR", "TO", "PA", "MT", "MA"]
};

const CORES_SITUACAO = {
  "Concluída": "#188076",
  "Enviada com ajuste pendente": "#D3A809",
  "Não enviada": "#DA5247",
  "Retirada": "#948C80"
};

async function carregarComparativo() {
  try {
    const [resposta, p46, p48] = await Promise.all([
      fetch("data/comparativo_municipio_atividade.json"),
      window.P46UI?.ready(),
      window.P48UI?.ready()
    ]);
    const basePrincipal = await resposta.json();

    if (!Array.isArray(basePrincipal)) {
      escreverTexto("comparativo-mensagem", "A base principal não está em formato de lista.");
      return;
    }
    const baseComP48 = window.P48UI?.hydrate(basePrincipal, p48) || basePrincipal;
    baseComparativo = [...baseComP48, ...(p46?.rows || [])];

    detectarCampos(baseComparativo);
    inicializarGraficosComparativo();
    configurarFiltrosComparativo();
    configurarBotoesComparativo();
    configurarHeatmapDestaque();
    configurarTooltipHeatmap();

    atualizarComparativo();

  } catch (erro) {
    console.error("Erro ao carregar comparativo:", erro);
    escreverTexto("comparativo-mensagem", "Erro ao carregar a base de dados. Confira a pasta data/ e o servidor local.");
  }
}

function detectarCampos(dados) {
  if (!dados.length) return;

  const campos = Object.keys(dados[0]);

  campoAtividade = encontrarCampo(campos, [
    "titulo_atividade",
    "atividade_nome",
    "nome_atividade",
    "atividade",
    "atividade_titulo",
    "descricao_atividade"
  ], "atividade");

  campoNumeroAtividade = encontrarCampo(campos, [
    "codigo_atividade",
    "atividade_numero",
    "numero_atividade",
    "num_atividade",
    "cod_atividade",
    "id_atividade"
  ], "codigo_atividade");

  campoResultado = encontrarCampo(campos, [
    "resultado_sistemico",
    "resultado_sistêmico",
    "rs",
    "codigo_rs",
    "nome_resultado_sistemico",
    "resultado",
    "resultado_nome"
  ], "resultado");

  campoSituacao = encontrarCampo(campos, [
    "situacao_operacional",
    "status_operacional",
    "situacao",
    "status",
    "classificacao_operacional",
    "situacao_entrega"
  ], "situacao");

  campoMunicipio = encontrarCampo(campos, [
    "municipio",
    "nome_municipio",
    "municipio_nome",
    "nm_municipio",
    "nome_do_municipio"
  ], "municip");

  campoIbge = encontrarCampo(campos, [
    "codigo_ibge_7",
    "codigo_ibge_6",
    "codigo_ibge",
    "cod_ibge",
    "ibge",
    "co_municipio",
    "codigo_municipio",
    "id_municipio"
  ], "ibge");

  campoUF = encontrarCampo(campos, ["uf", "UF", "sigla_uf", "estado"], "uf");

  campoPrazo = encontrarCampo(campos, [
    "prazo_atividade",
    "prazo",
    "data_prazo",
    "data_limite",
    "deadline"
  ], "prazo");

  campoSituacaoPrazo = encontrarCampo(campos, [
    "situacao_prazo",
    "situação_prazo",
    "status_prazo",
    "prazo_status",
    "entrega_atrasada"
  ], "situacao_prazo");

  console.log("Campos detectados no comparativo:", {
    campoAtividade,
    campoNumeroAtividade,
    campoResultado,
    campoSituacao,
    campoMunicipio,
    campoIbge,
    campoUF,
    campoPrazo,
    campoSituacaoPrazo
  });
}

function encontrarCampo(campos, preferidos, termoBusca) {
  for (const nome of preferidos) {
    if (campos.includes(nome)) return nome;
  }

  return campos.find(campo =>
    normalizarTexto(campo).includes(normalizarTexto(termoBusca))
  ) || null;
}

function inicializarGraficosComparativo() {
  if (typeof echarts === "undefined") return;

  const ranking = document.getElementById("grafico-ranking-uf");
  const composicao = document.getElementById("grafico-composicao-uf");

  if (ranking) {
    graficoRankingUF = echarts.init(ranking);
    window.addEventListener("resize", () => graficoRankingUF.resize());
  }

  if (composicao) {
    graficoComposicaoUF = echarts.init(composicao);
    window.addEventListener("resize", () => graficoComposicaoUF.resize());
  }
}

function configurarFiltrosComparativo() {
  popularFiltroRS();
  popularFiltroAtividade();

  [
    "comparativo-territorio",
    "comparativo-rs",
    "comparativo-atividade",
    "comparativo-prazo"
  ].forEach(id => {
    const seletor = document.getElementById(id);
    if (seletor) seletor.onchange = atualizarComparativo;
  });

  const seletorRS = document.getElementById("comparativo-rs");

  if (seletorRS) {
    seletorRS.onchange = () => {
      popularFiltroAtividade();
      atualizarComparativo();
    };
  }
}

function configurarBotoesComparativo() {
  const botaoLimpar = document.getElementById("comparativo-limpar");
  if (botaoLimpar) botaoLimpar.onclick = limparFiltrosComparativo;

  const botaoExportar = document.getElementById("comparativo-exportar-csv");
  if (botaoExportar) botaoExportar.onclick = exportarComparativoCSV;

  const botaoHeatmap = document.getElementById("botao-exportar-heatmap");
  if (botaoHeatmap) botaoHeatmap.onclick = exportarHeatmapCSV;

  const botaoFechar = document.getElementById("drilldown-fechar");
  if (botaoFechar) botaoFechar.onclick = fecharDetalhamentoUF;
}

function configurarHeatmapDestaque() {
  const botao = document.getElementById("botao-destaque-heatmap");
  const painel = document.getElementById("painel-heatmap");

  if (!botao || !painel) return;

  heatmapDestaqueOverlay = criarModalHeatmapDestaque();
  botao.onclick = () => alternarHeatmapDestaque();
  botao.setAttribute("aria-expanded", "false");

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && heatmapEmDestaque) {
      event.preventDefault();
      alternarHeatmapDestaque(false);
      return;
    }

    if (event.key === "Tab" && heatmapEmDestaque) {
      manterFocoNoModalHeatmap(event);
    }
  });
}

function criarModalHeatmapDestaque() {
  const existente = document.getElementById("comparison-focus-overlay");
  if (existente) return existente;

  const overlay = document.createElement("div");
  overlay.id = "comparison-focus-overlay";
  overlay.className = "comparison-focus-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <section id="comparison-focus-dialog" class="comparison-focus-modal" role="dialog"
      aria-modal="true" aria-labelledby="comparison-focus-title">
      <header class="comparison-focus-header">
        <div>
          <p class="comparison-focus-kicker">Quadro comparativo por atividade</p>
          <h2 id="comparison-focus-title">Visualização ampliada por atividade e UF</h2>
        </div>
        <button type="button" class="comparison-focus-close" aria-label="Fechar visualização em destaque">
          <span aria-hidden="true">×</span>
          <span>Fechar</span>
        </button>
      </header>
      <div class="comparison-focus-content"></div>
    </section>`;

  overlay.querySelector(".comparison-focus-close").addEventListener("click", () => {
    alternarHeatmapDestaque(false);
  });
  overlay.addEventListener("mousedown", event => {
    if (event.target === overlay) alternarHeatmapDestaque(false);
  });
  document.body.appendChild(overlay);
  return overlay;
}

function manterFocoNoModalHeatmap(event) {
  if (!heatmapDestaqueOverlay) return;

  const focaveis = Array.from(heatmapDestaqueOverlay.querySelectorAll(
    'button:not([disabled]), a[href], select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )).filter(elemento => !elemento.hidden && elemento.getClientRects().length > 0);

  if (!focaveis.length) {
    event.preventDefault();
    return;
  }

  const primeiro = focaveis[0];
  const ultimo = focaveis[focaveis.length - 1];
  if (event.shiftKey && document.activeElement === primeiro) {
    event.preventDefault();
    ultimo.focus();
  } else if (!event.shiftKey && document.activeElement === ultimo) {
    event.preventDefault();
    primeiro.focus();
  }
}

function destruirScrollbarSuperiorHeatmap() {
  if (!heatmapDestaqueScrollSync) return;

  const {
    barra,
    wrapper,
    aoRolarBarra,
    aoRolarTabela,
    atualizar,
    resizeObserver,
    mutationObserver
  } = heatmapDestaqueScrollSync;

  barra.removeEventListener("scroll", aoRolarBarra);
  wrapper.removeEventListener("scroll", aoRolarTabela);
  window.removeEventListener("resize", atualizar);
  resizeObserver?.disconnect();
  mutationObserver?.disconnect();
  barra.remove();
  heatmapDestaqueScrollSync = null;
}

function configurarScrollbarSuperiorHeatmap(painel) {
  destruirScrollbarSuperiorHeatmap();

  const wrapper = painel.querySelector(".heatmap-wrapper");
  if (!wrapper?.parentNode) return;

  const barra = document.createElement("div");
  barra.className = "comparison-focus-scrollbar";
  barra.setAttribute("role", "region");
  barra.setAttribute("aria-label", "Barra de rolagem horizontal superior do quadro comparativo");
  barra.setAttribute("aria-controls", wrapper.id || "heatmap-comparativo");
  barra.setAttribute("tabindex", "0");
  barra.hidden = true;

  const espacador = document.createElement("div");
  espacador.className = "comparison-focus-scrollbar__spacer";
  espacador.setAttribute("aria-hidden", "true");
  barra.appendChild(espacador);
  wrapper.parentNode.insertBefore(barra, wrapper);

  let sincronizando = false;
  let tabelaObservada = null;

  const sincronizar = (origem, destino) => {
    if (sincronizando || Math.abs(destino.scrollLeft - origem.scrollLeft) < 0.5) return;
    sincronizando = true;
    destino.scrollLeft = origem.scrollLeft;
    sincronizando = false;
  };

  const aoRolarBarra = () => sincronizar(barra, wrapper);
  const aoRolarTabela = () => sincronizar(wrapper, barra);

  const resizeObserver = typeof ResizeObserver === "function"
    ? new ResizeObserver(() => atualizar())
    : null;
  const mutationObserver = typeof MutationObserver === "function"
    ? new MutationObserver(() => atualizar())
    : null;

  function atualizar() {
    if (!heatmapDestaqueScrollSync) return;

    const tabela = wrapper.querySelector("table");
    if (resizeObserver && tabela && tabela !== tabelaObservada) {
      if (tabelaObservada) resizeObserver.unobserve(tabelaObservada);
      tabelaObservada = tabela;
      resizeObserver.observe(tabela);
    }

    const posicaoAtual = wrapper.scrollLeft;
    sincronizando = true;
    wrapper.scrollLeft = wrapper.scrollWidth;
    const alcanceHorizontal = wrapper.scrollLeft;
    wrapper.scrollLeft = posicaoAtual;
    sincronizando = false;
    const precisaBarra = alcanceHorizontal > 1;
    barra.hidden = !precisaBarra;
    barra.tabIndex = precisaBarra ? 0 : -1;
    if (precisaBarra) {
      espacador.style.width = `${barra.clientWidth + alcanceHorizontal}px`;
      barra.scrollLeft = posicaoAtual;
    } else {
      espacador.style.width = "0";
    }
  }

  barra.addEventListener("scroll", aoRolarBarra, { passive: true });
  wrapper.addEventListener("scroll", aoRolarTabela, { passive: true });
  window.addEventListener("resize", atualizar, { passive: true });
  resizeObserver?.observe(wrapper);
  mutationObserver?.observe(wrapper, { childList: true, subtree: true });

  heatmapDestaqueScrollSync = {
    barra,
    wrapper,
    aoRolarBarra,
    aoRolarTabela,
    atualizar,
    resizeObserver,
    mutationObserver
  };
  atualizar();
}

function abrirHeatmapDestaque(painel, botao) {
  const conteudo = heatmapDestaqueOverlay?.querySelector(".comparison-focus-content");
  const fechar = heatmapDestaqueOverlay?.querySelector(".comparison-focus-close");
  if (!conteudo || !fechar || !painel.parentNode) return;

  heatmapDestaqueFocoAnterior = document.activeElement;
  heatmapDestaqueScrollY = window.scrollY;
  heatmapDestaqueScrollLeft = painel.querySelector(".heatmap-wrapper")?.scrollLeft || 0;
  heatmapDestaquePlaceholder = document.createComment("heatmap-focus-placeholder");
  painel.parentNode.insertBefore(heatmapDestaquePlaceholder, painel);
  conteudo.appendChild(painel);

  heatmapDestaqueInertState = Array.from(document.body.children)
    .filter(elemento => elemento !== heatmapDestaqueOverlay)
    .map(elemento => ({ elemento, inert: elemento.inert }));
  heatmapDestaqueInertState.forEach(({ elemento }) => { elemento.inert = true; });

  document.body.classList.add("heatmap-focus-active");
  painel.classList.add("heatmap-focus-mode");
  heatmapDestaqueOverlay.hidden = false;
  botao.textContent = "Fechar destaque";
  botao.setAttribute("aria-pressed", "true");
  botao.setAttribute("aria-expanded", "true");
  configurarScrollbarSuperiorHeatmap(painel);
  fechar.focus({ preventScroll: true });
}

function fecharHeatmapDestaque(painel, botao) {
  destruirScrollbarSuperiorHeatmap();
  painel.classList.remove("heatmap-focus-mode");
  if (heatmapDestaquePlaceholder?.parentNode) {
    heatmapDestaquePlaceholder.parentNode.insertBefore(painel, heatmapDestaquePlaceholder);
    heatmapDestaquePlaceholder.remove();
  }

  heatmapDestaqueInertState.forEach(({ elemento, inert }) => { elemento.inert = inert; });
  heatmapDestaqueInertState = [];
  heatmapDestaquePlaceholder = null;
  document.body.classList.remove("heatmap-focus-active");
  if (heatmapDestaqueOverlay) heatmapDestaqueOverlay.hidden = true;

  botao.textContent = "Ver em destaque";
  botao.setAttribute("aria-pressed", "false");
  botao.setAttribute("aria-expanded", "false");
  const wrapper = painel.querySelector(".heatmap-wrapper");
  if (wrapper) wrapper.scrollLeft = heatmapDestaqueScrollLeft;
  window.scrollTo(0, heatmapDestaqueScrollY);
  (heatmapDestaqueFocoAnterior || botao).focus({ preventScroll: true });
  heatmapDestaqueFocoAnterior = null;
}

function alternarHeatmapDestaque(forcarEstado = null) {
  const botao = document.getElementById("botao-destaque-heatmap");
  const painel = document.getElementById("painel-heatmap");

  if (!botao || !painel || !heatmapDestaqueOverlay) return;

  heatmapEmDestaque = forcarEstado === null ? !heatmapEmDestaque : Boolean(forcarEstado);
  if (heatmapEmDestaque) abrirHeatmapDestaque(painel, botao);
  else fecharHeatmapDestaque(painel, botao);
}

function configurarTooltipHeatmap() {
  criarEstiloTooltipHeatmap();

  let tooltip = document.getElementById("heatmap-tooltip");

  if (!tooltip) {
    tooltip = document.createElement("div");
    tooltip.id = "heatmap-tooltip";
    tooltip.className = "heatmap-tooltip";
    document.body.appendChild(tooltip);
  }

  document.addEventListener("mousemove", event => {
    const celula = event.target.closest(".heatmap-cell");
    tooltipHeatmapUltimoEvento = event;

    if (!celula || !celula.dataset.tooltipHtml) {
      esconderTooltipHeatmap();
      tooltipHeatmapCelulaAtual = null;
      return;
    }

    if (tooltipHeatmapCelulaAtual !== celula) {
      esconderTooltipHeatmap(false);
      tooltipHeatmapCelulaAtual = celula;

      tooltipHeatmapTimer = window.setTimeout(() => {
        if (tooltipHeatmapCelulaAtual === celula && tooltipHeatmapUltimoEvento) {
          mostrarTooltipHeatmap(celula, tooltipHeatmapUltimoEvento);
        }
      }, 1000);

      return;
    }

    if (tooltip.classList.contains("is-visible")) {
      posicionarTooltipHeatmap(tooltip, event);
    }
  });

  document.addEventListener("mouseleave", () => {
    esconderTooltipHeatmap();
    tooltipHeatmapCelulaAtual = null;
  });

  document.addEventListener("scroll", () => {
    esconderTooltipHeatmap();
    tooltipHeatmapCelulaAtual = null;
  }, true);
}

function mostrarTooltipHeatmap(celula, event) {
  const tooltip = document.getElementById("heatmap-tooltip");
  if (!tooltip || !celula.dataset.tooltipHtml) return;

  tooltip.innerHTML = celula.dataset.tooltipHtml;
  tooltip.classList.toggle("is-benchmark", celula.dataset.benchmark === "brasil");
  tooltip.classList.add("is-visible");
  posicionarTooltipHeatmap(tooltip, event);
}

function posicionarTooltipHeatmap(tooltip, event) {
  const deslocamento = 14;
  const larguraTooltip = tooltip.offsetWidth || 310;
  const alturaTooltip = tooltip.offsetHeight || 210;

  let esquerda = event.clientX + deslocamento;
  let topo = event.clientY + deslocamento;

  if (esquerda + larguraTooltip > window.innerWidth - 12) {
    esquerda = event.clientX - larguraTooltip - deslocamento;
  }

  if (topo + alturaTooltip > window.innerHeight - 12) {
    topo = event.clientY - alturaTooltip - deslocamento;
  }

  const limiteEsquerda = Math.max(12, window.innerWidth - larguraTooltip - 12);
  const limiteTopo = Math.max(12, window.innerHeight - alturaTooltip - 12);

  tooltip.style.left = `${Math.min(Math.max(12, esquerda), limiteEsquerda)}px`;
  tooltip.style.top = `${Math.min(Math.max(12, topo), limiteTopo)}px`;
}

function esconderTooltipHeatmap(limparTimer = true) {
  const tooltip = document.getElementById("heatmap-tooltip");

  if (limparTimer && tooltipHeatmapTimer) {
    window.clearTimeout(tooltipHeatmapTimer);
    tooltipHeatmapTimer = null;
  }

  if (tooltip) tooltip.classList.remove("is-visible");
}

function criarEstiloTooltipHeatmap() {
  if (document.getElementById("heatmap-tooltip-style")) return;

  const style = document.createElement("style");
  style.id = "heatmap-tooltip-style";

  style.textContent = `
    .heatmap-tooltip {
      position: fixed;
      z-index: 12000;
      width: 310px;
      max-width: calc(100vw - 28px);
      padding: 14px 15px 12px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.98);
      color: #1F2937;
      border: 1px solid #DDE7EF;
      box-shadow: 0 14px 34px rgba(31, 41, 55, 0.16);
      pointer-events: none;
      opacity: 0;
      transform: translateY(4px);
      transition: opacity 0.14s ease, transform 0.14s ease;
      font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    }

    .heatmap-tooltip.is-visible {
      opacity: 1;
      transform: translateY(0);
    }

    .heatmap-tooltip.is-benchmark {
      width: 260px;
      padding: 10px 11px 9px;
      font-size: 11px;
    }

    .heatmap-tooltip.is-benchmark .heatmap-tooltip-header {
      margin-bottom: 8px;
      padding-bottom: 7px;
    }

    .heatmap-tooltip.is-benchmark .heatmap-tooltip-uf,
    .heatmap-tooltip.is-benchmark .heatmap-tooltip-activity,
    .heatmap-tooltip.is-benchmark .heatmap-tooltip-description,
    .heatmap-tooltip.is-benchmark .heatmap-tooltip-row {
      font-size: 11px;
    }

    .heatmap-tooltip-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 9px;
      margin-bottom: 10px;
      border-bottom: 1px solid #EEF2F5;
    }

    .heatmap-tooltip-uf {
      margin: 0;
      color: #008FC5;
      font-size: 12px;
      line-height: 1.2;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      font-weight: 800;
    }

    .heatmap-tooltip-percent {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 54px;
      min-height: 26px;
      padding: 4px 8px;
      border-radius: 999px;
      background: rgba(28, 171, 226, 0.12);
      color: #008FC5;
      font-size: 13px;
      font-weight: 800;
      white-space: nowrap;
    }

    .heatmap-tooltip-activity {
      margin: 0 0 5px;
      color: #1F2937;
      font-size: 12.5px;
      line-height: 1.35;
      font-weight: 800;
    }

    .heatmap-tooltip-description {
      margin: 0 0 11px;
      color: #5E6B7A;
      font-size: 11.5px;
      line-height: 1.4;
      font-weight: 500;
    }

    .heatmap-tooltip-box {
      background: #F8FAFC;
      border: 1px solid #EEF2F5;
      border-radius: 10px;
      padding: 10px 11px;
    }

    .heatmap-tooltip-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      font-size: 11.5px;
      line-height: 1.55;
    }

    .heatmap-tooltip-label {
      color: #5E6B7A;
      font-weight: 500;
    }

    .heatmap-tooltip-value {
      color: #1F2937;
      font-weight: 800;
      text-align: right;
      white-space: nowrap;
    }

    .heatmap-tooltip-ok { color: #188076; font-weight: 800; }
    .heatmap-tooltip-warn { color: #A87900; font-weight: 800; }
    .heatmap-tooltip-danger { color: #DA5247; font-weight: 800; }
    .heatmap-tooltip-neutral { color: #6B7280; font-weight: 800; }

    .heatmap-tooltip-formula {
      margin: 9px 0 0;
      color: #8995A5;
      font-size: 10px;
      line-height: 1.4;
      text-align: center;
      font-weight: 600;
    }
  `;

  document.head.appendChild(style);
}

function popularFiltroRS() {
  const seletor = document.getElementById("comparativo-rs");
  if (!seletor || !campoResultado) return;

  const valores = [...new Set(
    baseComparativo
      .map(item => item[campoResultado])
      .filter(valor => valor !== undefined && valor !== null && valor !== "")
  )].sort(ordenarResultados);

  seletor.innerHTML = '<option value="">Todos os RS</option>';

  valores.forEach(valor => {
    const option = document.createElement("option");
    option.value = valor;
    option.textContent = limparRotuloResultado(valor);
    seletor.appendChild(option);
  });
}

function popularFiltroAtividade() {
  const seletor = document.getElementById("comparativo-atividade");
  const seletorRS = document.getElementById("comparativo-rs");

  if (!seletor || !campoAtividade) return;

  const rsSelecionado = seletorRS ? seletorRS.value : "";

  const dados = rsSelecionado && campoResultado
    ? baseComparativo.filter(item => String(item[campoResultado]) === String(rsSelecionado))
    : baseComparativo;

  const atividades = new Map();

  dados.forEach(item => {
    const nome = item[campoAtividade];
    if (!nome) return;

    const numero = obterCodigoAtividade(item);
    const chave = `${numero || ""}__${nome}`;

    if (!atividades.has(chave)) {
      atividades.set(chave, { nome, numero });
    }
  });

  const lista = Array.from(atividades.values()).sort((a, b) => {
    const numA = String(a.numero || "");
    const numB = String(b.numero || "");

    if (numA && numB) {
      return numA.localeCompare(numB, "pt-BR", { numeric: true });
    }

    return String(a.nome).localeCompare(String(b.nome), "pt-BR");
  });

  seletor.innerHTML = '<option value="">Todas as atividades</option>';

  lista.forEach(item => {
    const option = document.createElement("option");
    option.value = item.nome;
    option.textContent = montarRotuloAtividade(item.numero, item.nome);
    seletor.appendChild(option);
  });
}

function atualizarComparativo() {
  const dadosFiltrados = aplicarFiltrosBase();
  const dadosFiltradosHeatmap = aplicarFiltrosBaseParaHeatmap();
  const dadosNacionaisHeatmap = aplicarFiltrosBaseParaHeatmap({ ignorarTerritorio: true });

  const atividadeSelecionada = obterValorSelect("comparativo-atividade");
  const modoTodasAtividades = !atividadeSelecionada;

  const agregados = agregarPorUF(dadosFiltrados, modoTodasAtividades);

  dadosComparativoAtual = agregados;
  dadosHeatmapAtual = dadosFiltradosHeatmap;
  dadosHeatmapBrasilAtual = dadosNacionaisHeatmap;

  atualizarLabelTotalTabela(modoTodasAtividades);
  atualizarMensagemComparativo(agregados, modoTodasAtividades);
  atualizarCardsComparativo(agregados);
  atualizarGraficoRanking(agregados);
  atualizarGraficoComposicao(agregados);
  renderizarHeatmapComparativo(dadosFiltradosHeatmap, dadosNacionaisHeatmap);
  renderizarTabelaComparativo(agregados);
  fecharDetalhamentoUF(false);
}

function aplicarFiltrosBaseParaHeatmap({ ignorarTerritorio = false } = {}) {
  const territorioSelecionado = obterValorSelect("comparativo-territorio");
  const rsSelecionado = obterValorSelect("comparativo-rs");
  const prazoSelecionado = obterValorSelect("comparativo-prazo");

  return baseComparativo.filter(item => {
    const uf = obterUF(item);
    const territorio = obterTerritorioUF(uf);

    const passaTerritorio = ignorarTerritorio || territorioPertenceAoRecorte(territorio, territorioSelecionado);
    const passaRS = !rsSelecionado || !campoResultado || String(item[campoResultado]) === String(rsSelecionado);
    const passaPrazo = !prazoSelecionado || obterSituacaoPrazo(item) === prazoSelecionado;

    return passaTerritorio && passaRS && passaPrazo;
  });
}

function aplicarFiltrosBase() {
  const territorioSelecionado = obterValorSelect("comparativo-territorio");
  const rsSelecionado = obterValorSelect("comparativo-rs");
  const atividadeSelecionada = obterValorSelect("comparativo-atividade");
  const prazoSelecionado = obterValorSelect("comparativo-prazo");

  return baseComparativo.filter(item => {
    const uf = obterUF(item);
    const territorio = obterTerritorioUF(uf);

    const passaTerritorio = territorioPertenceAoRecorte(territorio, territorioSelecionado);
    const passaRS = !rsSelecionado || !campoResultado || String(item[campoResultado]) === String(rsSelecionado);
    const passaAtividade = !atividadeSelecionada || !campoAtividade || String(item[campoAtividade]) === String(atividadeSelecionada);
    const passaPrazo = !prazoSelecionado || obterSituacaoPrazo(item) === prazoSelecionado;

    return passaTerritorio && passaRS && passaAtividade && passaPrazo;
  });
}

function agregarPorUF(dados, modoTodasAtividades = false) {
  const mapaUF = new Map();

  dados.forEach(item => {
    const uf = obterUF(item);
    if (!uf) return;

    if (!mapaUF.has(uf)) mapaUF.set(uf, []);

    mapaUF.get(uf).push(item);
  });

  return Array.from(mapaUF.entries()).map(([uf, itens]) => {
    const resumo = calcularResumoEnvio(itens, modoTodasAtividades);

    return {
      uf,
      estado: UF_NOMES[uf] || uf,
      territorio: obterTerritorioUF(uf) || "Não definido",
      ...resumo
    };
  }).sort((a, b) => {
    if (b.pctEnviados !== a.pctEnviados) return b.pctEnviados - a.pctEnviados;
    return a.uf.localeCompare(b.uf, "pt-BR");
  });
}

function calcularResumoEnvio(dados, modoTodasAtividades = false) {
  const mapaUnidades = new Map();

  dados.forEach(item => {
    const id = obterIdUnidadeAnalise(item, modoTodasAtividades);
    if (!id) return;

    mapaUnidades.set(id, inferirSituacaoOperacional(item));
  });

  const total = mapaUnidades.size;

  let concluidos = 0;
  let ajuste = 0;
  let naoEnviados = 0;
  let retirados = 0;

  mapaUnidades.forEach(situacao => {
    if (situacao === "Concluída") concluidos += 1;
    else if (situacao === "Enviada com ajuste pendente") ajuste += 1;
    else if (situacao === "Não enviada") naoEnviados += 1;
    else if (situacao === "Retirada") retirados += 1;
  });

  const enviados = concluidos + ajuste;
  const pendencias = ajuste + naoEnviados + retirados;

  return {
    total,
    enviados,
    concluidos,
    ajuste,
    naoEnviados,
    retirados,
    pendencias,
    pctEnviados: total ? (enviados / total) * 100 : 0,
    pctConcluidos: total ? (concluidos / total) * 100 : 0,
    pctAjuste: total ? (ajuste / total) * 100 : 0,
    pctNaoEnviados: total ? (naoEnviados / total) * 100 : 0,
    pctRetirados: total ? (retirados / total) * 100 : 0,
    pctPendencia: total ? (pendencias / total) * 100 : 0
  };
}

function obterIdUnidadeAnalise(item, modoTodasAtividades = false) {
  const idMunicipio = obterIdMunicipio(item);
  if (!idMunicipio) return null;

  if (!modoTodasAtividades) return idMunicipio;

  const codigoAtividade = obterCodigoAtividade(item);
  const nomeAtividade = campoAtividade && item[campoAtividade]
    ? String(item[campoAtividade]).trim()
    : "";

  return `${idMunicipio}__${codigoAtividade || nomeAtividade || "atividade_sem_codigo"}`;
}

function atualizarLabelTotalTabela(modoTodasAtividades) {
  const label = document.getElementById("comparativo-label-total");
  if (!label) return;

  label.textContent = modoTodasAtividades
    ? "Atividades municipais"
    : "Municípios participantes";
}

function atualizarMensagemComparativo(agregados, modoTodasAtividades) {
  const totalUFs = agregados.length;
  const totalUnidades = agregados.reduce((soma, item) => soma + item.total, 0);

  const texto = modoTodasAtividades
    ? `${totalUnidades.toLocaleString("pt-BR")} atividades municipais`
    : `${totalUnidades.toLocaleString("pt-BR")} município(s)`;

  escreverTexto(
    "comparativo-mensagem",
    `Mostrando ${totalUFs.toLocaleString("pt-BR")} estado(s) e ${texto} no recorte selecionado.`
  );
}

function atualizarCardsComparativo(agregados) {
  if (!agregados.length) {
    escreverTexto("card-melhor-uf", "--");
    escreverTexto("card-melhor-texto", "Nenhum estado encontrado no recorte.");
    escreverTexto("card-prioritario-uf", "--");
    escreverTexto("card-prioritario-texto", "Nenhum estado encontrado no recorte.");
    escreverTexto("card-gargalo-uf", "--");
    escreverTexto("card-gargalo-texto", "Nenhum estado encontrado no recorte.");
    escreverTexto("card-media-envio", "--");
    escreverTexto("card-acao-necessaria", "--");
    return;
  }

  const melhor = [...agregados].sort((a, b) => b.pctEnviados - a.pctEnviados)[0];
  const prioritario = [...agregados].sort((a, b) => a.pctEnviados - b.pctEnviados)[0];
  const gargalo = [...agregados].sort((a, b) => b.ajuste - a.ajuste)[0];

  const total = agregados.reduce((soma, item) => soma + item.total, 0);
  const enviados = agregados.reduce((soma, item) => soma + item.enviados, 0);
  const acao = agregados.reduce((soma, item) => soma + item.pendencias, 0);
  const media = total ? (enviados / total) * 100 : 0;

  escreverTexto("card-melhor-uf", melhor.uf);
  escreverTexto("card-melhor-texto", `${melhor.estado}: ${formatarPercentualNumero(melhor.pctEnviados)} com envio registrado.`);

  escreverTexto("card-prioritario-uf", prioritario.uf);
  escreverTexto("card-prioritario-texto", `${prioritario.estado}: ${formatarPercentualNumero(prioritario.pctEnviados)} com envio registrado.`);

  escreverTexto("card-gargalo-uf", gargalo.uf);
  escreverTexto("card-gargalo-texto", `${gargalo.estado}: ${gargalo.ajuste.toLocaleString("pt-BR")} atividade(s) precisam de correção.`);

  escreverTexto("card-media-envio", formatarPercentualNumero(media));
  escreverTexto("card-acao-necessaria", acao.toLocaleString("pt-BR"));
}

function posicionarTooltipGraficoConfinado(point, params, dom, rect, size) {
  const margem = 8;
  const alturaDisponivel = Number(size?.viewSize?.[1] || 0);
  const alturaTooltip = Number(size?.contentSize?.[1] || dom?.offsetHeight || 0);
  const limiteY = Math.max(margem, alturaDisponivel - alturaTooltip - margem);
  const y = Math.min(Math.max(margem, Number(point?.[1] || 0) - (alturaTooltip / 2)), limiteY);

  return [margem, Math.round(y)];
}

function obterTooltipGraficoComparativo() {
  return {
    confine: true,
    appendToBody: false,
    enterable: false,
    showDelay: 35,
    hideDelay: 70,
    transitionDuration: 0.08,
    position: posicionarTooltipGraficoConfinado,
    className: "pcj-comparativo-chart-tooltip",
    backgroundColor: "rgba(8, 47, 73, .96)",
    borderColor: "rgba(255, 255, 255, .2)",
    borderWidth: 1,
    padding: [7, 9],
    textStyle: {
      color: "#FFFFFF",
      fontFamily: "Inter, Arial, sans-serif",
      fontSize: 11,
      lineHeight: 16
    },
    extraCssText: "max-width:240px;white-space:normal;overflow-wrap:anywhere;border-radius:8px;box-shadow:0 8px 24px rgba(3,24,38,.24);pointer-events:none;z-index:60;"
  };
}

function atualizarGraficoRanking(agregados) {
  if (!graficoRankingUF) return;

  const dados = [...agregados].sort((a, b) => b.pctEnviados - a.pctEnviados);

  graficoRankingUF.setOption({
    tooltip: {
      ...obterTooltipGraficoComparativo(),
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: params => {
        const item = params[0];
        const uf = dados[item.dataIndex];

        return `
          <strong>${uf.uf} — ${uf.estado}</strong><br>
          Com envio registrado: ${formatarPercentualNumero(uf.pctEnviados)}<br>
          ${uf.enviados.toLocaleString("pt-BR")} de ${uf.total.toLocaleString("pt-BR")}
        `;
      }
    },
    grid: {
      left: 16,
      right: 60,
      top: 12,
      bottom: 28,
      containLabel: true
    },
    xAxis: {
      type: "value",
      min: 0,
      max: 100,
      axisLabel: {
        formatter: "{value}%",
        color: "#7B8794",
        fontSize: 11
      },
      splitLine: {
        lineStyle: { color: "#EEF2F5" }
      }
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: dados.map(item => item.uf),
      axisLabel: {
        color: "#1F2937",
        fontSize: 12,
        fontWeight: 500
      },
      axisTick: { show: false },
      axisLine: { show: false }
    },
    series: [{
      name: "Com envio registrado",
      type: "bar",
      data: dados.map(item => ({
        value: Number(item.pctEnviados.toFixed(1)),
        itemStyle: {
          color: obterCorPorTaxaEnvio(item.pctEnviados),
          borderRadius: [0, 6, 6, 0]
        }
      })),
      barWidth: 16,
      label: {
        show: true,
        position: "right",
        formatter: params => `${Number(params.value).toLocaleString("pt-BR", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1
        })}%`,
        color: "#4B5563",
        fontSize: 11,
        fontWeight: 500
      }
    }]
  }, true);
}

function atualizarGraficoComposicao(agregados) {
  if (!graficoComposicaoUF) return;

  const dados = [...agregados].sort((a, b) => a.uf.localeCompare(b.uf, "pt-BR"));

  graficoComposicaoUF.setOption({
    tooltip: {
      ...obterTooltipGraficoComparativo(),
      trigger: "axis",
      axisPointer: { type: "shadow" },
      valueFormatter: valor => `${Number(valor).toLocaleString("pt-BR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      })}%`
    },
    legend: {
      bottom: 0,
      left: "center",
      itemWidth: 10,
      itemHeight: 10,
      textStyle: {
        color: "#5E6B7A",
        fontSize: 11
      }
    },
    grid: {
      left: 8,
      right: 18,
      top: 18,
      bottom: 58,
      containLabel: true
    },
    xAxis: {
      type: "category",
      data: dados.map(item => item.uf),
      axisLabel: {
        color: "#5E6B7A",
        fontSize: 11
      },
      axisTick: { show: false }
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      axisLabel: {
        formatter: "{value}%",
        color: "#5E6B7A",
        fontSize: 11
      },
      splitLine: {
        lineStyle: { color: "#EEF2F5" }
      }
    },
    series: [
      {
        name: "Concluída",
        type: "bar",
        stack: "total",
        data: dados.map(item => Number(item.pctConcluidos.toFixed(1))),
        itemStyle: { color: CORES_SITUACAO["Concluída"] },
        barMaxWidth: 22
      },
      {
        name: "Precisa de correção",
        type: "bar",
        stack: "total",
        data: dados.map(item => Number(item.pctAjuste.toFixed(1))),
        itemStyle: { color: CORES_SITUACAO["Enviada com ajuste pendente"] },
        barMaxWidth: 22
      },
      {
        name: "Ainda não enviada",
        type: "bar",
        stack: "total",
        data: dados.map(item => Number(item.pctNaoEnviados.toFixed(1))),
        itemStyle: { color: CORES_SITUACAO["Não enviada"] },
        barMaxWidth: 22
      },
      {
        name: "Retirada",
        type: "bar",
        stack: "total",
        data: dados.map(item => Number(item.pctRetirados.toFixed(1))),
        itemStyle: { color: CORES_SITUACAO["Retirada"] },
        barMaxWidth: 22
      }
    ]
  }, true);
}

function renderizarHeatmapComparativo(dados, dadosBrasil = dados) {
  const container = document.getElementById("heatmap-comparativo");
  if (!container) return;

  const territorioSelecionado = obterValorSelect("comparativo-territorio");
  atualizarRotuloRecorteHeatmap(territorioSelecionado);

  if (!dados || !dados.length || !dadosBrasil || !dadosBrasil.length) {
    container.innerHTML = `<div class="heatmap-empty">Nenhum dado disponível para gerar o quadro comparativo.</div>`;
    return;
  }

  const atividades = obterAtividadesParaHeatmap(dadosBrasil);
  const ufs = obterUFsHeatmap(dados, territorioSelecionado);

  if (!atividades.length || !ufs.length) {
    container.innerHTML = `<div class="heatmap-empty">Não foi possível montar o quadro comparativo com o recorte atual.</div>`;
    return;
  }

  const territoriosVisiveis = territorioSelecionado && territorioSelecionado !== "AMBOS"
    ? [territorioSelecionado]
    : ["SAB", "TAM"];

  const gruposCabecalho = territoriosVisiveis
    .map(sigla => {
      const ufsDoGrupo = ufs.filter(uf => obterTerritorioUF(uf) === sigla);

      return {
        sigla,
        nome: formatarTerritorio(sigla),
        quantidade: ufsDoGrupo.length
      };
    })
    .filter(grupo => grupo.quantidade > 0);

  const classeTerritorioSelecionado = territorioSelecionado && territorioSelecionado !== "AMBOS"
    ? `heatmap-single-territory heatmap-single-${territorioSelecionado.toLowerCase()}`
    : "heatmap-two-territories";

  const html = `
    <table class="heatmap-table ${classeTerritorioSelecionado}" style="--heatmap-uf-count:${ufs.length};">
      <colgroup>
        <col class="heatmap-col-atividade">
        <col class="heatmap-col-brasil">
        ${ufs.map(() => `<col class="heatmap-col-uf">`).join("")}
      </colgroup>

      <thead>
        <tr>
          <th class="heatmap-sticky-head" rowspan="2">Atividade</th>
          <th class="heatmap-brasil-head" rowspan="2">Brasil</th>
          ${gruposCabecalho.map(grupo => `
            <th class="heatmap-group-head heatmap-group-${grupo.sigla.toLowerCase()}" colspan="${grupo.quantidade}">
              ${escaparHtml(grupo.nome)}
            </th>
          `).join("")}
        </tr>

        <tr>
          ${ufs.map(uf => `<th class="heatmap-uf-head">${escaparHtml(uf)}</th>`).join("")}
        </tr>
      </thead>

      <tbody>
        ${atividades.map(atividade => {
          const linhasBrasil = dadosBrasil.filter(item => {
            return obterCodigoAtividade(item) === atividade.codigo;
          });
          const resumoBrasil = calcularResumoEnvio(linhasBrasil, false);
          const percentualBrasil = resumoBrasil.pctEnviados;
          const percentualBrasilFormatado = percentualBrasil.toLocaleString("pt-BR", {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1
          });
          const tooltipBrasil = montarTooltipBrasilHeatmap({
            atividade,
            resumo: resumoBrasil,
            percentualFormatado: percentualBrasilFormatado
          });

          const celulaBrasil = `
            <td
              class="heatmap-cell heatmap-brasil-cell ${obterClasseHeatmap(percentualBrasil)}"
              data-benchmark="brasil"
              data-activity-code="${escaparHtml(atividade.codigo)}"
              data-numerator="${resumoBrasil.enviados}"
              data-denominator="${resumoBrasil.total}"
              data-percent="${percentualBrasil.toFixed(6)}"
              data-tooltip-html="${escaparHtml(tooltipBrasil)}"
            >
              <span class="heatmap-cell-value">${percentualBrasilFormatado}%</span>
              <span class="heatmap-cell-base">${resumoBrasil.enviados}/${resumoBrasil.total || 0}</span>
            </td>
          `;

          const linhaUFs = ufs.map(uf => {
            const linhas = dados.filter(item => {
              return obterUF(item) === uf && obterCodigoAtividade(item) === atividade.codigo;
            });

            const resumo = calcularResumoEnvio(linhas, false);
            const percentual = resumo.pctEnviados;

            const percentualFormatado = percentual.toLocaleString("pt-BR", {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0
            });

            const tooltip = montarTooltipHeatmap({
              uf,
              atividade,
              resumo,
              percentualFormatado,
              linhas
            });

            return `
              <td
                class="heatmap-cell ${obterClasseHeatmap(percentual)}"
                data-tooltip-html="${escaparHtml(tooltip)}"
              >
                <span class="heatmap-cell-value">${percentualFormatado}%</span>
                <span class="heatmap-cell-base">${resumo.enviados}/${resumo.total || 0}</span>
              </td>
            `;
          }).join("");

          return `
            <tr>
              <td class="heatmap-activity-cell">
                <div class="heatmap-activity-main">
                  <span class="heatmap-rs-badge heatmap-rs-${classeVisualResultado(atividade.rs)}">
                    ${escaparHtml(limparRotuloResultado(atividade.rs))}
                  </span>
                  <strong>${atividade.codigo === COMPARATIVO_EIXO1_CODIGO ? COMPARATIVO_EIXO1_ROTULO : `Ativ. ${escaparHtml(atividade.codigo)}`}</strong>
                </div>
                <p title="${escaparHtml(atividade.nomeLimpo)}">${escaparHtml(atividade.nomeLimpo)}</p>
              </td>
              ${celulaBrasil}
              ${linhaUFs}
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;

  container.innerHTML = html;
  heatmapDestaqueScrollSync?.atualizar();
}

function montarTooltipHeatmap({ uf, atividade, resumo, percentualFormatado, linhas = [] }) {
  const estado = UF_NOMES[uf] || uf;
  const total = resumo.total || 0;
  const linhasP46 = linhas.filter(item => window.P46UI?.isRow(item));
  const coberturaP46 = linhasP46.length
    ? `<div class="heatmap-tooltip-row"><span class="heatmap-tooltip-label">Municípios que atingiram 30%:</span><span class="heatmap-tooltip-value">${linhasP46.filter(item => Number(item.PONTOS_P46 || 0) === 2).length.toLocaleString("pt-BR")} / ${linhasP46.length.toLocaleString("pt-BR")}</span></div>`
    : "";

  return `
    <div class="heatmap-tooltip-header">
      <div>
        <p class="heatmap-tooltip-uf">${escaparHtml(estado)} (${escaparHtml(uf)})</p>
      </div>
      <span class="heatmap-tooltip-percent">${escaparHtml(percentualFormatado)}%</span>
    </div>

    <p class="heatmap-tooltip-activity">${atividade.codigo === COMPARATIVO_EIXO1_CODIGO ? COMPARATIVO_EIXO1_ROTULO : `Atividade ${escaparHtml(atividade.codigo)}`}</p>
    <p class="heatmap-tooltip-description">${escaparHtml(atividade.nomeLimpo)}</p>

    <div class="heatmap-tooltip-box">
      <div class="heatmap-tooltip-row">
        <span class="heatmap-tooltip-label">Total da base:</span>
        <span class="heatmap-tooltip-value">${total.toLocaleString("pt-BR")}</span>
      </div>

      <div class="heatmap-tooltip-row">
        <span class="heatmap-tooltip-ok">Concluídas:</span>
        <span class="heatmap-tooltip-value">${resumo.concluidos.toLocaleString("pt-BR")}</span>
      </div>

      <div class="heatmap-tooltip-row">
        <span class="heatmap-tooltip-warn">Precisam de correção:</span>
        <span class="heatmap-tooltip-value">${resumo.ajuste.toLocaleString("pt-BR")}</span>
      </div>

      <div class="heatmap-tooltip-row">
        <span class="heatmap-tooltip-danger">Ainda não enviadas:</span>
        <span class="heatmap-tooltip-value">${resumo.naoEnviados.toLocaleString("pt-BR")}</span>
      </div>

      <div class="heatmap-tooltip-row">
        <span class="heatmap-tooltip-neutral">Retiradas:</span>
        <span class="heatmap-tooltip-value">${resumo.retirados.toLocaleString("pt-BR")}</span>
      </div>

      <div class="heatmap-tooltip-row">
        <span class="heatmap-tooltip-label">Com envio registrado:</span>
        <span class="heatmap-tooltip-value">${resumo.enviados.toLocaleString("pt-BR")} / ${total.toLocaleString("pt-BR")}</span>
      </div>
      ${coberturaP46}
    </div>

    <p class="heatmap-tooltip-formula">
      Fórmula: concluídas + precisam de correção / total
    </p>
  `;
}

function montarTooltipBrasilHeatmap({ atividade, resumo, percentualFormatado }) {
  const rotuloMetrica = atividade.codigo === COMPARATIVO_EIXO1_CODIGO
    ? "Resultado"
    : "Envio registrado";
  const rotuloAtividade = atividade.codigo === COMPARATIVO_EIXO1_CODIGO
    ? COMPARATIVO_EIXO1_ROTULO
    : `Atividade ${atividade.codigo}`;

  return `
    <div class="heatmap-tooltip-header">
      <p class="heatmap-tooltip-uf">Brasil</p>
      <span class="heatmap-tooltip-percent">${escaparHtml(percentualFormatado)}%</span>
    </div>
    <p class="heatmap-tooltip-activity">${escaparHtml(rotuloAtividade)}</p>
    <p class="heatmap-tooltip-description">${escaparHtml(atividade.nomeLimpo)}</p>
    <div class="heatmap-tooltip-box">
      <div class="heatmap-tooltip-row">
        <span class="heatmap-tooltip-label">${rotuloMetrica}:</span>
        <span class="heatmap-tooltip-value">${escaparHtml(percentualFormatado)}%</span>
      </div>
      <div class="heatmap-tooltip-row">
        <span class="heatmap-tooltip-label">Municípios:</span>
        <span class="heatmap-tooltip-value">${resumo.enviados.toLocaleString("pt-BR")} / ${resumo.total.toLocaleString("pt-BR")}</span>
      </div>
    </div>
  `;
}

function atualizarRotuloRecorteHeatmap(territorioSelecionado) {
  const elemento = document.getElementById("heatmap-recorte-label");
  if (!elemento) return;

  if (territorioSelecionado === "SAB") {
    elemento.textContent = "Recorte exibido: SAB — Território Semiárido";
    return;
  }

  if (territorioSelecionado === "TAM") {
    elemento.textContent = "Recorte exibido: TAM — Território Amazônico";
    return;
  }

  if (territorioSelecionado === "AMBOS") {
    elemento.textContent = "Recorte exibido: ambos os territórios — SAB e TAM";
    return;
  }

  elemento.textContent = "Recorte exibido: todos os territórios — SAB e TAM";
}

function renderizarTabelaComparativo(agregados) {
  const tbody = document.querySelector("#tabela-comparativo-estados tbody");
  if (!tbody) return;

  if (!agregados.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="12" class="table-empty">
          Nenhum estado encontrado para os filtros selecionados.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = agregados.map(item => {
    const selectedClass = ufSelecionadaDetalhe === item.uf ? "selected" : "";

    return `
      <tr class="${selectedClass}" data-uf="${escaparHtml(item.uf)}">
        <td class="territorio-cell">${escaparHtml(formatarTerritorio(item.territorio))}</td>
        <td>
          <div class="estado-cell">
            <strong>${escaparHtml(item.estado)} / ${escaparHtml(item.uf)}</strong>
          </div>
        </td>
        <td class="number-cell">${item.total.toLocaleString("pt-BR")}</td>
        <td class="number-cell">${item.enviados.toLocaleString("pt-BR")}</td>
        <td class="number-cell">${item.concluidos.toLocaleString("pt-BR")}</td>
        <td class="number-cell">${item.ajuste.toLocaleString("pt-BR")}</td>
        <td class="number-cell">${item.naoEnviados.toLocaleString("pt-BR")}</td>
        <td class="number-cell">${item.retirados.toLocaleString("pt-BR")}</td>
        <td class="percent-cell envio">${formatarPercentualNumero(item.pctEnviados)}</td>
        <td class="percent-cell conclusao">${formatarPercentualNumero(item.pctConcluidos)}</td>
        <td class="percent-cell pendencia">${formatarPercentualNumero(item.pctPendencia)}</td>
        <td>
          <button class="uf-action-button" type="button" data-uf="${escaparHtml(item.uf)}">
            Ver detalhes
          </button>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll("tr[data-uf]").forEach(linha => {
    linha.addEventListener("click", () => {
      const uf = linha.getAttribute("data-uf");
      abrirDetalhamentoUF(uf);
    });
  });

  tbody.querySelectorAll(".uf-action-button").forEach(botao => {
    botao.addEventListener("click", event => {
      event.stopPropagation();
      const uf = botao.getAttribute("data-uf");
      abrirDetalhamentoUF(uf);
    });
  });
}

function abrirDetalhamentoUF(uf) {
  const item = dadosComparativoAtual.find(linha => linha.uf === uf);
  if (!item) return;

  ufSelecionadaDetalhe = uf;

  const painel = document.getElementById("drilldown-estado");
  const titulo = document.getElementById("drilldown-titulo");
  const texto = document.getElementById("drilldown-texto");
  const linkMonitoramento = document.getElementById("drilldown-monitoramento");
  const linkPerfil = document.getElementById("drilldown-perfil");

  if (titulo) {
    titulo.textContent = `Detalhamento da UF: ${item.estado} / ${item.uf}`;
  }

  if (texto) {
    texto.textContent =
      `${item.estado} possui ${formatarPercentualNumero(item.pctEnviados)} com envio registrado, ` +
      `${item.concluidos.toLocaleString("pt-BR")} concluída(s), ` +
      `${item.ajuste.toLocaleString("pt-BR")} precisam de correção, ` +
      `${item.naoEnviados.toLocaleString("pt-BR")} ainda não enviadas e ` +
      `${item.retirados.toLocaleString("pt-BR")} retirada(s) no recorte atual.`;
  }

  if (linkMonitoramento) {
    linkMonitoramento.href = montarURLComFiltrosComparativo("index.html", item.uf);
  }

  if (linkPerfil) {
    linkPerfil.href = montarURLComFiltrosComparativo("perfil-municipio.html", item.uf);
  }

  if (painel) {
    painel.classList.remove("is-hidden");
    painel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  renderizarTabelaComparativo(dadosComparativoAtual);
}

function fecharDetalhamentoUF(limparSelecao = true) {
  if (limparSelecao) ufSelecionadaDetalhe = "";

  const painel = document.getElementById("drilldown-estado");
  if (painel) painel.classList.add("is-hidden");
}

function obterAtividadesParaHeatmap(dados) {
  const mapa = new Map();

  dados.forEach(item => {
    const codigo = obterCodigoAtividade(item);
    const nome = campoAtividade ? String(item[campoAtividade] || "").trim() : "";
    const rsBruto = campoResultado ? String(item[campoResultado] || "").trim() : "";
    const rsNumero = extrairNumeroResultado(rsBruto);

    let rsRotulo = "Participação Cidadã & Gestão";
    if (rsNumero) rsRotulo = `RS${rsNumero}`;
    else if (rsBruto) rsRotulo = rsBruto;

    if (!codigo) return;

    const chave = `${rsRotulo}|||${codigo}`;

    if (!mapa.has(chave)) {
      const nomeLimpo = codigo === COMPARATIVO_EIXO1_CODIGO
        ? COMPARATIVO_EIXO1_TITULO
        : removerNumeroDoComeco(limparNomeAtividade(nome), codigo);

      mapa.set(chave, {
        rs: rsRotulo,
        codigo,
        nome,
        nomeLimpo
      });
    }
  });

  return Array.from(mapa.values()).sort((a, b) => {
    const ordemA = a.rs === "Participação Cidadã & Gestão" ? 0 : Number((a.rs.match(/\d+/) || [999])[0]);
    const ordemB = b.rs === "Participação Cidadã & Gestão" ? 0 : Number((b.rs.match(/\d+/) || [999])[0]);

    if (ordemA !== ordemB) return ordemA - ordemB;

    return a.codigo.localeCompare(b.codigo, "pt-BR", { numeric: true });
  });
}

function obterUFsHeatmap(dados, territorioSelecionado = "") {
  const ufsDisponiveis = [...new Set(dados.map(item => obterUF(item)).filter(Boolean))];

  const territorios = territorioSelecionado && territorioSelecionado !== "AMBOS"
    ? [territorioSelecionado]
    : ["SAB", "TAM"];
  const resultado = [];

  territorios.forEach(territorio => {
    const listaBase = ORDEM_UF_HEATMAP[territorio] || [];

    listaBase.forEach(uf => {
      if (ufsDisponiveis.includes(uf)) {
        resultado.push(uf);
      }
    });
  });

  return resultado;
}

function territorioPertenceAoRecorte(territorio, territorioSelecionado = "") {
  return !territorioSelecionado || territorioSelecionado === "AMBOS" || territorio === territorioSelecionado;
}

function limparFiltrosComparativo() {
  [
    "comparativo-territorio",
    "comparativo-rs",
    "comparativo-atividade",
    "comparativo-prazo"
  ].forEach(id => {
    const campo = document.getElementById(id);
    if (campo) campo.value = "";
  });

  popularFiltroAtividade();
  atualizarComparativo();
}

function exportarComparativoCSV() {
  if (!dadosComparativoAtual.length) {
    alert("Não há dados para exportar.");
    return;
  }

  const linhas = [
    [
      "Território",
      "UF",
      "Estado",
      "Total",
      "Com envio registrado",
      "Concluídas",
      "Precisam de correção",
      "Ainda não enviadas",
      "Retiradas",
      "% com envio",
      "% concluídas",
      "% com ação necessária"
    ]
  ];

  dadosComparativoAtual.forEach(item => {
    linhas.push([
      formatarTerritorio(item.territorio),
      item.uf,
      item.estado,
      item.total,
      item.enviados,
      item.concluidos,
      item.ajuste,
      item.naoEnviados,
      item.retirados,
      formatarPercentualNumero(item.pctEnviados),
      formatarPercentualNumero(item.pctConcluidos),
      formatarPercentualNumero(item.pctPendencia)
    ]);
  });

  baixarCSV(linhas, "comparativo_estadual_pcj.csv");
}

function exportarHeatmapCSV() {
  if (!dadosHeatmapAtual.length) {
    alert("Não há dados para exportar.");
    return;
  }

  const territorioSelecionado = obterValorSelect("comparativo-territorio");
  const atividades = obterAtividadesParaHeatmap(dadosHeatmapAtual);
  const ufs = obterUFsHeatmap(dadosHeatmapAtual, territorioSelecionado);

  if (!atividades.length || !ufs.length) {
    alert("Não há dados suficientes para exportar o quadro comparativo.");
    return;
  }

  const linhas = [
    ["Atividade", "Resultado Sistêmico", "Descrição", "Brasil", ...ufs]
  ];

  atividades.forEach(atividade => {
    const linhasBrasil = dadosHeatmapBrasilAtual.filter(item => {
      return obterCodigoAtividade(item) === atividade.codigo;
    });
    const resumoBrasil = calcularResumoEnvio(linhasBrasil, false);
    const valores = ufs.map(uf => {
      const linhasUF = dadosHeatmapAtual.filter(item => {
        return obterUF(item) === uf && obterCodigoAtividade(item) === atividade.codigo;
      });

      const resumo = calcularResumoEnvio(linhasUF, false);

      return formatarPercentualNumero(resumo.pctEnviados);
    });

    linhas.push([
      atividade.codigo === COMPARATIVO_EIXO1_CODIGO ? COMPARATIVO_EIXO1_ROTULO : atividade.codigo,
      atividade.rs,
      atividade.nomeLimpo,
      formatarPercentualNumero(resumoBrasil.pctEnviados),
      ...valores
    ]);
  });

  baixarCSV(linhas, "quadro_comparativo_envio_por_atividade_uf.csv");
}

function baixarCSV(linhas, nomeArquivo) {
  const csv = linhas
    .map(linha => linha.map(campo => {
      const texto = String(campo ?? "").replaceAll('"', '""');
      return `"${texto}"`;
    }).join(";"))
    .join("\n");

  const blob = new Blob(["\ufeff" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = nomeArquivo;
  link.click();

  URL.revokeObjectURL(url);
}

function inferirSituacaoOperacional(item) {
  const situacaoOriginal = campoSituacao ? item[campoSituacao] : item["situacao_operacional"];
  const situacaoNormalizada = normalizarTexto(situacaoOriginal);

  // Na camada canônica homologada, a situação consolidada prevalece sobre
  // flags legados que podem conservar o último TURNED_IN antes de um RETURNED.
  if (item["fonte_regra"] === "Camada canônica homologada" && String(item["codigo_atividade"]) !== "4.2.2") {
    if (situacaoNormalizada === "entregue com ajuste solicitado") return "Enviada com ajuste pendente";
    if (situacaoNormalizada === "entregue e aguardando analise") return "Concluída";
    if (situacaoNormalizada === "ainda nao enviada") return "Não enviada";
    if (situacaoNormalizada === "retirada") return "Retirada";
  }

  const estadoSubmissao = normalizarTexto(item["estado_submissao"]);
  const flagConcluida = Number(item["flag_concluida"] || 0);
  const flagEnvioRealizado = Number(item["flag_envio_realizado"] || 0);
  const flagDevolvidaAjuste = Number(item["flag_devolvida_ajuste"] || 0);
  const flagNaoEnviada = Number(item["flag_nao_enviada"] || 0);

  if (
    situacaoNormalizada.includes("concluid") ||
    flagConcluida === 1 ||
    estadoSubmissao === "turned_in"
  ) {
    return "Concluída";
  }

  if (
    situacaoNormalizada.includes("ajuste pendente") ||
    situacaoNormalizada.includes("devolvida") ||
    situacaoNormalizada.includes("reenvio") ||
    flagDevolvidaAjuste === 1 ||
    estadoSubmissao === "returned"
  ) {
    return "Enviada com ajuste pendente";
  }

  if (
    situacaoNormalizada.includes("retirada") ||
    estadoSubmissao === "reclaimed_by_student"
  ) {
    return "Retirada";
  }

  if (
    situacaoNormalizada.includes("nao enviada") ||
    situacaoNormalizada.includes("nao enviado") ||
    situacaoNormalizada.includes("pendente") ||
    situacaoNormalizada.includes("atribuida") ||
    estadoSubmissao === "created" ||
    estadoSubmissao === "new" ||
    flagNaoEnviada === 1 ||
    flagEnvioRealizado === 0
  ) {
    return "Não enviada";
  }

  return "Não enviada";
}

function obterSituacaoPrazo(item) {
  const situacaoPrazoExistente = campoSituacaoPrazo ? item[campoSituacaoPrazo] : "";
  const situacaoPrazoNorm = normalizarTexto(situacaoPrazoExistente);

  if (
    situacaoPrazoNorm === "no prazo" ||
    situacaoPrazoNorm === "dentro do prazo" ||
    situacaoPrazoNorm.includes("envio no prazo")
  ) {
    return "No prazo";
  }

  if (
    situacaoPrazoNorm === "fora do prazo" ||
    situacaoPrazoNorm === "prazo vencido" ||
    situacaoPrazoNorm === "atrasada" ||
    situacaoPrazoNorm === "atrasado" ||
    situacaoPrazoNorm.includes("fora do prazo") ||
    situacaoPrazoNorm.includes("prazo vencido")
  ) {
    return "Fora do prazo";
  }

  if (situacaoPrazoNorm === "sem prazo" || situacaoPrazoNorm.includes("sem data")) {
    return "Sem prazo";
  }

  const prazo = converterParaData(obterPrazo(item));
  const situacao = inferirSituacaoOperacional(item);

  if (!prazo) return "Sem prazo";

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  if (situacao === "Não enviada") {
    return prazo < hoje ? "Fora do prazo" : "No prazo";
  }

  return "No prazo";
}

function obterCodigoAtividade(item) {
  if (campoNumeroAtividade && item[campoNumeroAtividade]) {
    return String(item[campoNumeroAtividade]).trim();
  }

  if (campoAtividade && item[campoAtividade]) {
    return extrairNumeroAtividade(item[campoAtividade]);
  }

  return "";
}

function obterIdMunicipio(item) {
  if (campoIbge && item[campoIbge]) return String(item[campoIbge]).trim();

  const uf = obterUF(item);
  const municipio = campoMunicipio && item[campoMunicipio]
    ? String(item[campoMunicipio]).trim()
    : "";

  if (uf && municipio) return `${uf}-${municipio}`;

  return municipio || null;
}

function obterUF(item) {
  if (campoUF && item[campoUF]) return String(item[campoUF]).trim();

  return obterValorCampo(item, ["uf", "UF", "sigla_uf", "estado"]);
}

function obterTerritorioUF(uf) {
  return TERRITORIOS_UF[uf] || "";
}

function obterPrazo(item) {
  if (campoPrazo && item[campoPrazo]) return item[campoPrazo];

  return obterValorCampo(item, ["prazo_atividade", "prazo", "data_prazo", "data_limite", "deadline"]);
}

function obterValorCampo(item, nomesPossiveis) {
  for (const nome of nomesPossiveis) {
    if (
      item[nome] !== undefined &&
      item[nome] !== null &&
      item[nome] !== "" &&
      item[nome] !== "None"
    ) {
      return item[nome];
    }
  }

  return "";
}

function converterParaData(valor) {
  if (!valor) return null;

  const texto = String(valor).trim();

  if (!texto || texto === "--" || texto === "None") return null;

  const matchISO = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (matchISO) {
    const data = new Date(Number(matchISO[1]), Number(matchISO[2]) - 1, Number(matchISO[3]));
    data.setHours(0, 0, 0, 0);
    return data;
  }

  const matchBR = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (matchBR) {
    const data = new Date(Number(matchBR[3]), Number(matchBR[2]) - 1, Number(matchBR[1]));
    data.setHours(0, 0, 0, 0);
    return data;
  }

  const data = new Date(texto);

  if (isNaN(data.getTime())) return null;

  data.setHours(0, 0, 0, 0);
  return data;
}

function montarRotuloAtividade(numero, nome) {
  const nomeLimpo = limparNomeAtividade(nome);
  const numeroLimpo = numero ? String(numero).trim() : extrairNumeroAtividade(nomeLimpo);

  if (numeroLimpo === COMPARATIVO_EIXO1_CODIGO) {
    return `${COMPARATIVO_EIXO1_ROTULO} — ${COMPARATIVO_EIXO1_TITULO}`;
  }

  if (numeroLimpo) {
    const nomeSemNumero = removerNumeroDoComeco(nomeLimpo, numeroLimpo);
    return `${numeroLimpo} — ${nomeSemNumero}`;
  }

  return nomeLimpo;
}

function limparNomeAtividade(nome) {
  if (!nome) return "";

  let texto = String(nome).trim();

  texto = texto.replace(/^RS\s*\d+\s*[:·\-–—]?\s*/i, "");
  texto = texto.replace(/^Resultado\s*Sist[eê]mico\s*\d+\s*[:·\-–—]?\s*/i, "");
  texto = texto.replace(/^Gest[aã]o\s*[:·\-–—]?\s*/i, "");
  texto = texto.replace(/^Atividade\s+/i, "");

  return texto.trim();
}

function extrairNumeroAtividade(texto) {
  if (!texto) return "";

  const match = String(texto).match(/\b([A-Z]?\d+(?:\.\d+){0,3})\b/i);

  return match ? match[1] : "";
}

function removerNumeroDoComeco(texto, numero) {
  if (!texto || !numero) return texto || "";

  const numeroEscapado = String(numero).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const padrao = new RegExp(`^${numeroEscapado}\\s*[:·\\-–—]?\\s*`, "i");

  return String(texto).trim().replace(padrao, "").trim();
}

function limparRotuloResultado(valor) {
  if (!valor && valor !== 0) return "Resultado Sistêmico";

  const texto = String(valor).trim();
  const numero = extrairNumeroResultado(texto);

  if (numero && RS_NOMES[numero]) {
    return `RS ${numero} — ${RS_NOMES[numero]}`;
  }

  if (normalizarTexto(texto).includes("gestao")) return "Participação Cidadã & Gestão";

  return texto;
}

function extrairNumeroResultado(valor) {
  if (!valor && valor !== 0) return null;

  const texto = String(valor).trim();

  const matchRS = texto.match(/RS\s*0?([1-6])/i);
  if (matchRS) return Number(matchRS[1]);

  const matchResultado = texto.match(/Resultado\s*Sist[eê]mico\s*0?([1-6])/i);
  if (matchResultado) return Number(matchResultado[1]);

  const matchNumeroSolto = texto.match(/\b0?([1-6])\b/);
  if (matchNumeroSolto) return Number(matchNumeroSolto[1]);

  return null;
}

function ordenarResultados(a, b) {
  const numA = extrairNumeroResultado(a) || (normalizarTexto(a).includes("gestao") ? 0 : 999);
  const numB = extrairNumeroResultado(b) || (normalizarTexto(b).includes("gestao") ? 0 : 999);

  if (numA !== numB) return numA - numB;

  return String(a).localeCompare(String(b), "pt-BR");
}

function formatarPercentualNumero(valor) {
  return `${Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })}%`;
}

function formatarTerritorio(territorio) {
  if (territorio === "SAB") return "SAB — Território Semiárido";
  if (territorio === "TAM") return "TAM — Território Amazônico";
  return territorio || "Não definido";
}

function obterCorPorTaxaEnvio(valor) {
  if (valor >= 70) return "#188076";
  if (valor >= 40) return "#D3A809";
  return "#DA5247";
}

function obterClasseHeatmap(percentual) {
  if (percentual === 0) return "heatmap-n0";
  if (percentual < 25) return "heatmap-n1";
  if (percentual < 50) return "heatmap-n2";
  if (percentual < 70) return "heatmap-n3";
  if (percentual < 90) return "heatmap-n4";
  return "heatmap-n5";
}

function obterValorSelect(id) {
  const campo = document.getElementById(id);
  return campo ? campo.value : "";
}

function normalizarTexto(valor) {
  if (!valor) return "";

  return String(valor)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function classeVisualResultado(valor) {
  const texto = normalizarTexto(valor);
  if (texto.includes("gestao") || texto.includes("participacao cidada")) return "gestao";
  return texto.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function escaparHtml(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escreverTexto(id, texto) {
  const elemento = document.getElementById(id);
  if (elemento) elemento.textContent = texto;
}

function montarURLComFiltrosComparativo(destino, uf) {
  const params = new URLSearchParams();

  if (uf) {
    params.set("uf", uf);
  }

  const rsSelecionado = obterValorSelect("comparativo-rs");
  const atividadeSelecionada = obterValorSelect("comparativo-atividade");
  const prazoSelecionado = obterValorSelect("comparativo-prazo");

  if (rsSelecionado) {
    params.set("rs", rsSelecionado);
  }

  if (atividadeSelecionada) {
    params.set("atividade", atividadeSelecionada);

    const itemAtividade = baseComparativo.find(item => {
      return campoAtividade && String(item[campoAtividade]) === String(atividadeSelecionada);
    });

    if (itemAtividade) {
      const codigo = obterCodigoAtividade(itemAtividade);

      if (codigo) {
        params.set("atividade_codigo", codigo);
      }
    }
  }

  if (prazoSelecionado) {
    params.set("prazo", prazoSelecionado);
  }

  const queryString = params.toString();

  return queryString ? `${destino}?${queryString}` : destino;
}

carregarComparativo();
