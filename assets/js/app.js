let baseCompleta = [];
let dadosTabelaAtual = [];
let graficoSituacao = null;
let graficoPercentual = null;

let campoAtividade = null;
let campoSituacao = null;
let campoMunicipio = null;
let campoIbge = null;
let campoUF = null;
let campoResultado = null;
let campoNumeroAtividade = null;
let campoPrazo = null;
let campoDataEnvio = null;
let campoSituacaoPrazo = null;
let campoTemAnexo = null;

let resultadoSelecionado = "";
let ufSelecionadaGeral = "";
let territorioSelecionadoGeral = "";

const EIXO1_CODIGO = "EIXO1";
const EIXO1_TITULO = "Escolas saudáveis e seguras para crianças e adolescentes";
const EIXO1_ALTERNATIVAS = ["4.2", "4.3", "4.4", "4.5"];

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
  AC: "TAM",
  AM: "TAM",
  AP: "TAM",
  MA: "TAM",
  MT: "TAM",
  PA: "TAM",
  RO: "TAM",
  RR: "TAM",
  TO: "TAM",
  AL: "SAB",
  BA: "SAB",
  CE: "SAB",
  MG: "SAB",
  PB: "SAB",
  PE: "SAB",
  PI: "SAB",
  RN: "SAB",
  SE: "SAB"
};

const CORES_SITUACAO = {
  "Concluída": "#188076",
  "Enviada com ajuste pendente": "#D3A809",
  "Não enviada": "#DA5247",
  "Retirada": "#948C80"
};

async function carregarDados() {
  try {
    const [resposta, respostaComparativo, respostaDetalhesEixo1, p46, p48] = await Promise.all([
      fetch("data/fato_municipio_atividade_pontuada.json"),
      fetch("data/comparativo_municipio_atividade.json"),
      fetch("data/perfil_municipio_eixo1_detalhes.json"),
      window.P46UI?.ready(),
      window.P48UI?.ready()
    ]);
    const basePrincipal = await resposta.json();
    const baseComparativo = await respostaComparativo.json();
    const produtoDetalhesEixo1 = await respostaDetalhesEixo1.json();
    if (!Array.isArray(basePrincipal)) {
      atualizarMensagemFiltro("A base principal não está em formato de lista.");
      return;
    }
    const baseComEixo1 = hidratarEixo1NoMonitoramento(basePrincipal, baseComparativo, produtoDetalhesEixo1);
    const baseComP48 = window.P48UI?.hydrate(baseComEixo1, p48) || baseComEixo1;
    baseCompleta = [...baseComP48, ...(p46?.rows || [])];

    atualizarResumoDinamico(baseCompleta);
    detectarCampos(baseCompleta);
    inicializarGraficos();
    configurarBotoes();
    configurarFiltroTerritorioGeral();
    popularFiltroUFGeral();
    popularFiltroResultado();
    popularFiltroAtividade();

    const parametrosURL = aplicarParametrosDaURL();

    if (parametrosURL.temAtividade) {
      atualizarPainelComFiltros();

      if (parametrosURL.prazo) {
        const filtroPrazo = document.getElementById("filtro-prazo-tabela");

        if (filtroPrazo) {
          filtroPrazo.value = parametrosURL.prazo;
          aplicarFiltrosTabela();
        }
      }

      return;
    }

    limparCards();
    limparTabela();
    limparGrafico();
    mostrarMensagemAtividade(true);

  } catch (erro) {
    console.error("Erro ao carregar os dados:", erro);
    atualizarMensagemFiltro("Erro ao carregar os arquivos JSON. Confira a pasta data/ e o servidor local.");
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

  campoDataEnvio = encontrarCampo(campos, [
    "data_envio_consolidada",
    "data_envio_real",
    "data_envio",
    "data_de_envio",
    "data_entrega",
    "data_submissao_real",
    "data_envio_submissao",
    "data_atualizacao_submissao"
  ], "envio");

  campoSituacaoPrazo = encontrarCampo(campos, [
    "situacao_prazo",
    "situação_prazo",
    "status_prazo",
    "prazo_status",
    "entrega_atrasada"
  ], "situacao_prazo");

  campoTemAnexo = encontrarCampo(campos, [
    "numero_anexos",
    "nomes_arquivos",
    "arquivos_anexados",
    "anexos",
    "tem_anexo",
    "flag_tem_anexo",
    "qtd_anexos",
    "quantidade_anexos"
  ], "anexo");

  console.log("Campos detectados no Monitoramento Geral:", {
    campoAtividade,
    campoNumeroAtividade,
    campoResultado,
    campoSituacao,
    campoMunicipio,
    campoIbge,
    campoUF,
    campoPrazo,
    campoDataEnvio,
    campoSituacaoPrazo,
    campoTemAnexo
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

function configurarBotoes() {
  const botaoLimpar = document.getElementById("botao-limpar-filtros");
  if (botaoLimpar) botaoLimpar.onclick = limparFiltros;

  const botaoExportar = document.getElementById("botao-exportar-csv");
  if (botaoExportar) botaoExportar.onclick = exportarCSV;

  const campoBusca = document.getElementById("busca-tabela");
  if (campoBusca) campoBusca.oninput = aplicarFiltrosTabela;

  const filtroPrazo = document.getElementById("filtro-prazo-tabela");
  if (filtroPrazo) filtroPrazo.onchange = aplicarFiltrosTabela;
}

function inicializarGraficos() {
  if (typeof echarts === "undefined") return;

  const elSituacao = document.getElementById("grafico-situacao");
  const elPercentual = document.getElementById("grafico-percentual");

  if (elSituacao) {
    graficoSituacao = echarts.init(elSituacao);
    window.addEventListener("resize", () => graficoSituacao.resize());
  }

  if (elPercentual) {
    graficoPercentual = echarts.init(elPercentual);
    window.addEventListener("resize", () => graficoPercentual.resize());
  }
}

function hidratarEixo1NoMonitoramento(basePrincipal, baseComparativo, produtoDetalhes) {
  const derivados = Array.isArray(baseComparativo)
    ? baseComparativo.filter(item => String(item.codigo_atividade || "").trim() === EIXO1_CODIGO)
    : [];
  const porIbge = new Map(derivados.map(item => [String(item.codigo_ibge_7 || item.codigo_ibge || ""), item]));
  const detalhes = Array.isArray(produtoDetalhes?.dados) ? produtoDetalhes.dados : [];
  const resumos = Array.isArray(produtoDetalhes?.resumos_eixo1) ? produtoDetalhes.resumos_eixo1 : [];
  const detalhesPorIbge = new Map(detalhes.map(item => [String(item.codigo_ibge), item]));
  const resumosPorIbge = new Map(resumos.map(item => [String(item.codigo_ibge), item]));

  return basePrincipal.map(item => {
    if (String(item.codigo_atividade || "").trim() !== "4.2.2") return item;

    const ibge = String(item.codigo_ibge_7 || item.codigo_ibge || "");
    const derivado = porIbge.get(ibge);
    if (!derivado) return item;

    return {
      ...item,
      ...derivado,
      codigo_atividade: EIXO1_CODIGO,
      titulo_atividade: EIXO1_TITULO,
      eixo1_codigo_legado: "4.2.2",
      eixo1_detalhes: detalhesPorIbge.get(ibge) || null,
      eixo1_resumo: resumosPorIbge.get(ibge) || null
    };
  });
}

function atualizarResumoDinamico(dados) {
  const atividades = new Set(
    dados
      .map(item => String(item.codigo_atividade || "").trim())
      .filter(Boolean)
  );
  const totalAtividades = document.getElementById("hero-total-activities");
  const totalRegistros = document.getElementById("hero-total-records");
  if (totalAtividades) totalAtividades.textContent = atividades.size.toLocaleString("pt-BR");
  if (totalRegistros) totalRegistros.textContent = dados.length.toLocaleString("pt-BR");
}

function configurarFiltroTerritorioGeral() {
  const seletor = document.getElementById("filtro-territorio-geral");
  if (!seletor) return;

  seletor.onchange = () => {
    territorioSelecionadoGeral = seletor.value;

    if (territorioSelecionadoGeral && ufSelecionadaGeral && obterTerritorioUF(ufSelecionadaGeral) !== territorioSelecionadoGeral) {
      ufSelecionadaGeral = "";
    }

    popularFiltroUFGeral();
    popularFiltroResultado();
    popularFiltroAtividade();
    atualizarPainelComFiltros();
  };
}

function popularFiltroUFGeral() {
  const seletor = document.getElementById("filtro-uf-geral");
  if (!seletor) return;

  const valorAtual = ufSelecionadaGeral || seletor.value;
  const dados = filtrarPorTerritorio(baseCompleta);
  const ufs = [...new Set(dados.map(item => obterUF(item)).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "pt-BR"));

  seletor.innerHTML = '<option value="">Todas as UFs</option>';

  ufs.forEach(uf => {
    const option = document.createElement("option");
    option.value = uf;
    option.textContent = uf;
    seletor.appendChild(option);
  });

  if (valorAtual && ufs.includes(valorAtual)) {
    seletor.value = valorAtual;
    ufSelecionadaGeral = valorAtual;
  } else {
    seletor.value = "";
    ufSelecionadaGeral = "";
  }

  seletor.onchange = () => {
    ufSelecionadaGeral = seletor.value;
    popularFiltroResultado();
    popularFiltroAtividade();
    atualizarPainelComFiltros();
  };
}

function popularFiltroResultado() {
  const seletor = document.getElementById("filtro-resultado");
  if (!seletor || !campoResultado) return;

  const valorAtual = resultadoSelecionado || seletor.value;
  const dadosBase = obterBaseRecortadaPorTerritorioEUF();
  const resultados = [...new Set(
    dadosBase
      .map(item => item[campoResultado])
      .filter(valor => valor !== undefined && valor !== null && valor !== "")
  )].sort(ordenarResultados);

  seletor.innerHTML = '<option value="">Todos os RS</option>';

  resultados.forEach(resultado => {
    const option = document.createElement("option");
    option.value = resultado;
    option.textContent = limparRotuloResultado(resultado);
    seletor.appendChild(option);
  });

  if (valorAtual && resultados.map(String).includes(String(valorAtual))) {
    seletor.value = valorAtual;
    resultadoSelecionado = seletor.value;
  } else {
    seletor.value = "";
    resultadoSelecionado = "";
  }

  seletor.onchange = () => {
    resultadoSelecionado = seletor.value;
    popularFiltroAtividade();
    atualizarPainelComFiltros();
  };
}

function popularFiltroAtividade() {
  const seletor = document.getElementById("filtro-atividade");
  if (!seletor || !campoAtividade) return;

  const valorAtual = seletor.value;
  const dadosBase = obterBaseRecortadaPorTerritorioEUF();
  const dados = resultadoSelecionado && campoResultado
    ? dadosBase.filter(item => String(item[campoResultado]) === String(resultadoSelecionado))
    : dadosBase;

  const mapa = new Map();

  dados.forEach(item => {
    const nome = item[campoAtividade];
    if (!nome) return;

    const codigo = obterCodigoAtividade(item);
    const chave = `${codigo || ""}__${nome}`;

    if (!mapa.has(chave)) {
      mapa.set(chave, { nome, codigo });
    }
  });

  const atividades = Array.from(mapa.values()).sort((a, b) => {
    const codA = String(a.codigo || "");
    const codB = String(b.codigo || "");

    if (codA && codB) {
      return codA.localeCompare(codB, "pt-BR", { numeric: true });
    }

    return String(a.nome).localeCompare(String(b.nome), "pt-BR");
  });

  seletor.innerHTML = '<option value="">Selecione uma atividade</option>';

  atividades.forEach(item => {
    const option = document.createElement("option");
    option.value = item.nome;
    option.textContent = montarRotuloAtividade(item.codigo, item.nome);
    seletor.appendChild(option);
  });

  if (valorAtual && atividades.some(item => String(item.nome) === String(valorAtual))) {
    seletor.value = valorAtual;
  }

  seletor.onchange = atualizarPainelComFiltros;
}

function aplicarParametrosDaURL() {
  const params = new URLSearchParams(window.location.search);

  const ufParam = params.get("uf");
  const rsParam = params.get("rs");
  const atividadeParam = params.get("atividade");
  const atividadeCodigoParam = params.get("atividade_codigo");
  const prazoParam = params.get("prazo");

  const filtroUF = document.getElementById("filtro-uf-geral");
  const filtroResultado = document.getElementById("filtro-resultado");
  const filtroAtividade = document.getElementById("filtro-atividade");

  let temAtividade = false;

  if (ufParam && filtroUF) {
    selecionarOpcaoPorValorOuTexto(filtroUF, ufParam.toUpperCase());
    ufSelecionadaGeral = filtroUF.value;
  }

  if (rsParam && filtroResultado) {
    selecionarOpcaoPorValorOuTexto(filtroResultado, rsParam);
    resultadoSelecionado = filtroResultado.value;
    popularFiltroAtividade();
  }

  if (atividadeCodigoParam && filtroAtividade) {
    temAtividade = selecionarAtividadePorCodigo(filtroAtividade, atividadeCodigoParam);
  }

  if (!temAtividade && atividadeParam && filtroAtividade) {
    temAtividade = selecionarOpcaoPorValorOuTexto(filtroAtividade, atividadeParam);
  }

  return {
    uf: ufParam || "",
    rs: rsParam || "",
    atividade: atividadeParam || "",
    atividadeCodigo: atividadeCodigoParam || "",
    prazo: prazoParam || "",
    temAtividade
  };
}

function selecionarAtividadePorCodigo(select, codigoProcurado) {
  if (!select || !codigoProcurado) return false;

  const codigoNormalizado = normalizarTexto(codigoProcurado);

  const opcoes = Array.from(select.options);

  const opcao = opcoes.find(option => {
    const texto = normalizarTexto(option.textContent);
    const valor = normalizarTexto(option.value);

    return texto.startsWith(codigoNormalizado) ||
      texto.includes(`${codigoNormalizado} —`) ||
      valor.includes(codigoNormalizado);
  });

  if (opcao) {
    select.value = opcao.value;
    return true;
  }

  return false;
}

function selecionarOpcaoPorValorOuTexto(select, valorProcurado) {
  if (!select || !valorProcurado) return false;

  const valorNormalizado = normalizarTexto(valorProcurado);
  const opcoes = Array.from(select.options);

  const opcaoExata = opcoes.find(option => {
    return String(option.value) === String(valorProcurado);
  });

  if (opcaoExata) {
    select.value = opcaoExata.value;
    return true;
  }

  const opcaoNormalizada = opcoes.find(option => {
    return normalizarTexto(option.value) === valorNormalizado;
  });

  if (opcaoNormalizada) {
    select.value = opcaoNormalizada.value;
    return true;
  }

  const opcaoPorTexto = opcoes.find(option => {
    const texto = normalizarTexto(option.textContent);

    return texto.includes(valorNormalizado) ||
      valorNormalizado.includes(texto);
  });

  if (opcaoPorTexto) {
    select.value = opcaoPorTexto.value;
    return true;
  }

  return false;
}

function selecionarOpcaoPorValorOuTexto(select, valorProcurado) {
  if (!select || !valorProcurado) return false;

  const valorNormalizado = normalizarTexto(valorProcurado);

  const opcoes = Array.from(select.options);

  const opcaoExata = opcoes.find(option => {
    return String(option.value) === String(valorProcurado);
  });

  if (opcaoExata) {
    select.value = opcaoExata.value;
    return true;
  }

  const opcaoNormalizada = opcoes.find(option => {
    return normalizarTexto(option.value) === valorNormalizado;
  });

  if (opcaoNormalizada) {
    select.value = opcaoNormalizada.value;
    return true;
  }

  const opcaoPorTexto = opcoes.find(option => {
    return normalizarTexto(option.textContent).includes(valorNormalizado) ||
      valorNormalizado.includes(normalizarTexto(option.textContent));
  });

  if (opcaoPorTexto) {
    select.value = opcaoPorTexto.value;
    return true;
  }

  return false;
}

function atualizarPainelComFiltros() {
  aplicarTemaParticipacaoGestao();
  const seletorAtividade = document.getElementById("filtro-atividade");
  const atividadeSelecionada = seletorAtividade ? seletorAtividade.value : "";

  if (!atividadeSelecionada) {
    limparCards();
    limparTabela();
    limparGrafico();
    mostrarMensagemAtividade(true);
    return;
  }

  let dados = filtrarPorTerritorio(baseCompleta)
    .filter(item => String(item[campoAtividade]) === String(atividadeSelecionada));

  if (resultadoSelecionado && campoResultado) {
    dados = dados.filter(item => String(item[campoResultado]) === String(resultadoSelecionado));
  }

  if (ufSelecionadaGeral) {
    dados = dados.filter(item => obterUF(item) === ufSelecionadaGeral);
  }

  const registrosUnicos = obterRegistrosMunicipaisUnicos(dados);
  const resumo = calcularResumoEnvio(registrosUnicos);

  mostrarMensagemAtividade(false, resumo.total);
  atualizarCards(resumo);
  atualizarGraficoSituacao(resumo);
  atualizarGraficoPercentual(resumo);
  atualizarTabelaMunicipios(registrosUnicos);
}

function obterRegistrosMunicipaisUnicos(dados) {
  const mapa = new Map();

  dados.forEach(item => {
    const id = obterIdMunicipio(item);
    if (!id) return;
    mapa.set(id, item);
  });

  return Array.from(mapa.values()).sort((a, b) => {
    const ufA = obterUF(a);
    const ufB = obterUF(b);
    const munA = obterMunicipio(a);
    const munB = obterMunicipio(b);

    return String(ufA).localeCompare(String(ufB), "pt-BR") ||
      String(munA).localeCompare(String(munB), "pt-BR");
  });
}

function calcularResumoEnvio(dados) {
  const total = dados.length;

  let concluidos = 0;
  let ajuste = 0;
  let naoEnviados = 0;
  let retiradas = 0;

  dados.forEach(item => {
    const situacao = inferirSituacaoOperacional(item);

    if (situacao === "Concluída") concluidos += 1;
    else if (situacao === "Enviada com ajuste pendente") ajuste += 1;
    else if (situacao === "Não enviada") naoEnviados += 1;
    else if (situacao === "Retirada") retiradas += 1;
  });

  const enviados = concluidos + ajuste;

  return {
    total,
    enviados,
    concluidos,
    ajuste,
    naoEnviados,
    retiradas,
    pctEnviados: total ? (enviados / total) * 100 : 0,
    pctConcluidos: total ? (concluidos / total) * 100 : 0,
    pctAjuste: total ? (ajuste / total) * 100 : 0,
    pctNaoEnviados: total ? (naoEnviados / total) * 100 : 0,
    pctRetiradas: total ? (retiradas / total) * 100 : 0
  };
}

function atualizarCards(resumo) {
  escreverTexto("card-enviados", resumo.enviados.toLocaleString("pt-BR"));
  escreverTexto("card-concluidos", resumo.concluidos.toLocaleString("pt-BR"));
  escreverTexto("card-ajuste-pendente", resumo.ajuste.toLocaleString("pt-BR"));
  escreverTexto("card-nao-enviados", resumo.naoEnviados.toLocaleString("pt-BR"));

  escreverTexto("card-enviados-pct", formatarPercentualNumero(resumo.pctEnviados));
  escreverTexto("card-concluidos-pct", formatarPercentualNumero(resumo.pctConcluidos));
  escreverTexto("card-ajuste-pendente-pct", formatarPercentualNumero(resumo.pctAjuste));
  escreverTexto("card-nao-enviados-pct", formatarPercentualNumero(resumo.pctNaoEnviados));

  escreverTexto(
    "card-enviados-base",
    `Entregas concluídas + entregas que precisam de correção. Base: ${resumo.total.toLocaleString("pt-BR")} município(s).`
  );
}

function atualizarGraficoSituacao(resumo) {
  if (!graficoSituacao) return;

  const dadosOrdenados = ordenarSituacoesGrafico(resumo);

  graficoSituacao.setOption({
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      valueFormatter: valor => `${Number(valor).toLocaleString("pt-BR")} município(s)`
    },
    grid: {
      left: 18,
      right: 45,
      top: 18,
      bottom: 22,
      containLabel: true
    },
    xAxis: {
      type: "value",
      minInterval: 1,
      axisLabel: {
        color: "#607089",
        fontSize: 11
      },
      splitLine: {
        lineStyle: { color: "#EEF2F5" }
      }
    },
    yAxis: {
      type: "category",
      inverse: false,
      data: dadosOrdenados.map(item => rotuloSituacaoPainel(item.situacao)),
      axisLabel: {
        color: "#1F2937",
        fontSize: 11,
        width: 130,
        overflow: "break"
      },
      axisTick: { show: false },
      axisLine: { show: false }
    },
    series: [{
      name: "Municípios",
      type: "bar",
      barWidth: 32,
      data: dadosOrdenados.map(item => ({
        value: item.valor,
        itemStyle: {
          color: CORES_SITUACAO[item.situacao],
          borderRadius: [0, 6, 6, 0]
        }
      })),
      label: {
        show: true,
        position: "right",
        color: "#1F2937",
        fontSize: 11,
        formatter: params => params.value.toLocaleString("pt-BR")
      }
    }]
  }, true);
}

function ordenarSituacoesGrafico(resumo) {
  const ordemSemantica = [
    { situacao: "Concluída", valor: resumo.concluidos },
    { situacao: "Enviada com ajuste pendente", valor: resumo.ajuste },
    { situacao: "Não enviada", valor: resumo.naoEnviados },
    { situacao: "Retirada", valor: resumo.retiradas }
  ];

  // No eixo categórico horizontal do ECharts, o primeiro item é desenhado
  // embaixo. A ordenação decrescente do array produz a leitura visual
  // crescente de cima para baixo, mantendo a maior barra na base.
  return ordemSemantica
    .map((item, ordem) => ({ ...item, ordem }))
    .sort((a, b) => b.valor - a.valor || a.ordem - b.ordem);
}

function atualizarGraficoPercentual(resumo) {
  if (!graficoPercentual) return;

  const dados = [
    { name: "Concluída", value: resumo.concluidos, color: CORES_SITUACAO["Concluída"] },
    { name: "Precisa de correção", value: resumo.ajuste, color: CORES_SITUACAO["Enviada com ajuste pendente"] },
    { name: "Ainda não enviada", value: resumo.naoEnviados, color: CORES_SITUACAO["Não enviada"] },
    { name: "Retirada", value: resumo.retiradas, color: CORES_SITUACAO["Retirada"] }
  ].filter(item => item.value > 0);

  graficoPercentual.setOption({
    tooltip: {
      trigger: "item",
      formatter: params => {
        const pct = Number(params.percent).toLocaleString("pt-BR", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1
        });

        return `${params.name}<br>${params.value.toLocaleString("pt-BR")} município(s) (${pct}%)`;
      }
    },
    legend: {
      bottom: 0,
      left: "center",
      orient: "vertical",
      itemWidth: 10,
      itemHeight: 10,
      textStyle: {
        color: "#5E6B7A",
        fontSize: 11
      }
    },
    series: [{
      name: "Distribuição",
      type: "pie",
      radius: "54%",
      center: ["50%", "38%"],
      minAngle: 7,
      data: dados.map(item => ({
        name: item.name,
        value: item.value,
        itemStyle: { color: item.color }
      })),
      label: {
        show: true,
        formatter: params => {
          return `${Number(params.percent).toLocaleString("pt-BR", {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1
          })}%`;
        },
        color: "#1F2937",
        fontSize: 11
      }
    }]
  }, true);
}

function atualizarTabelaMunicipios(dados) {
  dadosTabelaAtual = [...dados];

  const campoBusca = document.getElementById("busca-tabela");
  const filtroPrazo = document.getElementById("filtro-prazo-tabela");

  if (campoBusca) campoBusca.value = "";
  if (filtroPrazo) filtroPrazo.value = "";

  renderizarTabela(dadosTabelaAtual);
}

function aplicarFiltrosTabela() {
  const campoBusca = document.getElementById("busca-tabela");
  const filtroPrazo = document.getElementById("filtro-prazo-tabela");

  const busca = normalizarTexto(campoBusca ? campoBusca.value : "");
  const prazoSelecionado = filtroPrazo ? filtroPrazo.value : "";

  const filtrados = dadosTabelaAtual.filter(item => {
    const municipio = obterMunicipio(item);
    const prazo = obterSituacaoPrazo(item);

    const passaBusca = !busca || normalizarTexto(municipio).includes(busca);
    const passaPrazo = !prazoSelecionado || prazo === prazoSelecionado;

    return passaBusca && passaPrazo;
  });

  renderizarTabela(filtrados);
}

function renderizarTabela(dados) {
  const tbody = document.querySelector("#tabela-municipios tbody");
  if (!tbody) return;

  if (!dados.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="table-empty">
          Nenhum município encontrado para os filtros selecionados.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = dados.map(item => {
    const uf = obterUF(item) || "--";
    const municipio = obterMunicipio(item) || "--";
    const situacao = inferirSituacaoOperacional(item);
    const acao = obterAcaoRecomendada(item);
    const dataEnvio = formatarDataBR(obterDataEnvio(item));
    const prazo = formatarDataBR(obterPrazo(item));
    const situacaoPrazo = obterSituacaoPrazo(item);
    const eixo1 = obterCodigoAtividade(item) === EIXO1_CODIGO;
    const detailUI = window.P48UI?.isRow(item)
      ? window.P48UI
      : (window.P46UI?.isRow(item) ? window.P46UI : null);
    const detailPrefix = window.P48UI?.isRow(item) ? "monitor-p48" : "monitor-p46";
    const detalheId = detailUI
      ? `${detailPrefix}-${String(obterIdMunicipio(item)).replace(/[^a-z0-9]+/gi, "-")}-${String(obterCodigoAtividade(item)).replace(/[^a-z0-9]+/gi, "-")}`
      : (eixo1 ? `monitor-eixo1-${String(obterIdMunicipio(item)).replace(/[^a-z0-9]+/gi, "-")}` : "");
    const acaoComDetalhe = eixo1
      ? `<span>${escaparHtml(acao)}</span>${renderizarToggleEixo1Monitoramento(detalheId)}`
      : detailUI
      ? `<span>${escaparHtml(acao)}</span>${detailUI.detailToggle(item, detailPrefix)}`
      : escaparHtml(acao);
    const linhaDetalhe = eixo1
      ? `<tr class="p46-detail-row"><td colspan="7">${renderizarDetalheEixo1Monitoramento(item, detalheId)}</td></tr>`
      : detailUI
      ? `<tr class="p46-detail-row"><td colspan="7">${detailUI.detailHtml(item, detalheId)}</td></tr>`
      : "";

    return `
      <tr>
        <td class="monitoring-cell-uf">${escaparHtml(uf)}</td>
        <td class="monitoring-cell-municipio"><span class="municipio-table-cell" title="${escaparHtml(municipio)}">${escaparHtml(municipio)}</span></td>
        <td class="monitoring-cell-date">${escaparHtml(prazo || "Sem prazo")}</td>
        <td class="monitoring-cell-date">${escaparHtml(dataEnvio || "--")}</td>
        <td class="monitoring-cell-status">${criarBadgeSituacao(situacao)}</td>
        <td class="monitoring-cell-action">${acaoComDetalhe}</td>
        <td class="monitoring-cell-deadline-status">${criarBadgePrazo(situacaoPrazo)}</td>
      </tr>
      ${linhaDetalhe}
    `;
  }).join("");

  tbody.onclick = evento => {
    if (alternarDetalheEixo1Monitoramento(evento)) return;
    if (window.P48UI?.toggleDetails(evento)) return;
    window.P46UI?.toggleDetails(evento);
  };
}

function renderizarToggleEixo1Monitoramento(detalheId) {
  return `<button class="p46-detail-toggle eixo1-detail-toggle" type="button" aria-expanded="false" aria-controls="${escaparHtml(detalheId)}"><span>Ver detalhes do Eixo 1</span><span aria-hidden="true">⌄</span></button>`;
}

function renderizarDetalheEixo1Monitoramento(item, detalheId) {
  const atividades = Array.isArray(item.eixo1_detalhes?.atividades) ? item.eixo1_detalhes.atividades : [];
  const resumo = item.eixo1_resumo || {};
  const pontuacao = resumo.pontuacao_provisoria_eixo ?? item.pontuacao_monitoramento ?? 0;
  const determinantes = Array.isArray(resumo.opcoes_determinantes) && resumo.opcoes_determinantes.length
    ? resumo.opcoes_determinantes.join(", ")
    : "Nenhuma alternativa pontuou nesta atualização";
  const lista = atividades.length
    ? atividades.map(atividade => `
        <div><dt>${escaparHtml(atividade.codigo || "Alternativa")}</dt><dd>${escaparHtml(atividade.titulo || "Atividade identificada")}${atividade.determinante ? " — determinante" : ""}</dd></div>
      `).join("")
    : `<div><dt>Atividades identificadas</dt><dd>Nenhuma nesta atualização</dd></div>`;

  return `<section id="${escaparHtml(detalheId)}" class="p46-detail-panel" hidden>
    <p class="p46-detail-lede"><strong>Eixo 1 — ${escaparHtml(EIXO1_TITULO)}</strong><br>Resultado consolidado já materializado pela regra MAX municipal.</p>
    <div class="p46-detail-grid">
      <article class="p46-detail-block"><h4>Resultado do eixo</h4><dl class="p46-detail-list">
        <div><dt>Pontuação</dt><dd>${escaparHtml(pontuacao)} / 2</dd></div>
        <div><dt>Alternativa determinante</dt><dd>${escaparHtml(determinantes)}</dd></div>
        <div><dt>Alternativas consideradas</dt><dd>${EIXO1_ALTERNATIVAS.join(", ")}</dd></div>
      </dl></article>
      <article class="p46-detail-block"><h4>Atividades identificadas</h4><dl class="p46-detail-list">${lista}</dl></article>
    </div>
  </section>`;
}

function alternarDetalheEixo1Monitoramento(evento) {
  const botao = evento.target.closest(".eixo1-detail-toggle");
  if (!botao) return false;
  const painel = document.getElementById(botao.getAttribute("aria-controls"));
  if (!painel) return false;
  const aberto = botao.getAttribute("aria-expanded") === "true";
  botao.setAttribute("aria-expanded", String(!aberto));
  painel.hidden = aberto;
  return true;
}

function aplicarTemaParticipacaoGestao() {
  const pagina = document.querySelector(".page-main") || document.body;
  pagina.classList.toggle(
    "theme-participacao-gestao",
    normalizarTexto(resultadoSelecionado).includes("gestao")
  );
}

function exportarCSV() {
  if (!dadosTabelaAtual.length) {
    alert("Não há dados para exportar.");
    return;
  }

  const linhas = [
    [
      "UF",
      "Município",
      "Código IBGE",
      "Situação da entrega",
      "Ação recomendada",
      "Data envio",
      "Prazo limite",
      "Situação do prazo"
    ]
  ];

  dadosTabelaAtual.forEach(item => {
    linhas.push([
      obterUF(item),
      obterMunicipio(item),
      obterIdMunicipio(item),
      rotuloSituacaoPainel(inferirSituacaoOperacional(item)),
      obterAcaoRecomendada(item),
      formatarDataBR(obterDataEnvio(item)),
      formatarDataBR(obterPrazo(item)),
      rotuloPrazo(obterSituacaoPrazo(item))
    ]);
  });

  baixarCSV(linhas, "monitoramento_municipios_pcj.csv");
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

function limparFiltros() {
  const filtroTerritorio = document.getElementById("filtro-territorio-geral");
  const filtroUF = document.getElementById("filtro-uf-geral");
  const filtroResultado = document.getElementById("filtro-resultado");
  const filtroAtividade = document.getElementById("filtro-atividade");
  const busca = document.getElementById("busca-tabela");
  const prazo = document.getElementById("filtro-prazo-tabela");

  if (filtroTerritorio) filtroTerritorio.value = "";
  if (filtroUF) filtroUF.value = "";
  if (filtroResultado) filtroResultado.value = "";
  if (busca) busca.value = "";
  if (prazo) prazo.value = "";

  territorioSelecionadoGeral = "";
  ufSelecionadaGeral = "";
  resultadoSelecionado = "";

  popularFiltroUFGeral();
  popularFiltroResultado();
  popularFiltroAtividade();

  if (filtroAtividade) filtroAtividade.value = "";

  limparCards();
  limparTabela();
  limparGrafico();
  mostrarMensagemAtividade(true);
}

function limparCards() {
  [
    "card-enviados",
    "card-concluidos",
    "card-ajuste-pendente",
    "card-nao-enviados",
    "card-enviados-pct",
    "card-concluidos-pct",
    "card-ajuste-pendente-pct",
    "card-nao-enviados-pct"
  ].forEach(id => escreverTexto(id, "--"));

  escreverTexto("card-enviados-base", "Entregas concluídas + entregas que precisam de correção.");
}

function limparTabela() {
  dadosTabelaAtual = [];

  const tbody = document.querySelector("#tabela-municipios tbody");

  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="7" class="table-empty">
        Selecione uma atividade para visualizar os municípios.
      </td>
    </tr>
  `;
}

function limparGrafico() {
  if (graficoSituacao) {
    graficoSituacao.setOption({
      title: {
        show: true,
        text: "Selecione uma atividade para visualizar o gráfico",
        left: "center",
        top: "middle",
        textStyle: {
          color: "#94A0B3",
          fontSize: 14,
          fontWeight: "normal"
        }
      },
      xAxis: { show: false },
      yAxis: { show: false },
      series: []
    }, true);
  }

  if (graficoPercentual) {
    graficoPercentual.setOption({
      title: {
        show: true,
        text: "Selecione uma atividade",
        left: "center",
        top: "middle",
        textStyle: {
          color: "#94A0B3",
          fontSize: 14,
          fontWeight: "normal"
        }
      },
      series: []
    }, true);
  }
}

function mostrarMensagemAtividade(semAtividade, total = 0) {
  if (semAtividade) {
    atualizarMensagemFiltro("Selecione uma atividade para visualizar a situação dos municípios.");
    return;
  }

  atualizarMensagemFiltro(`Mostrando ${total.toLocaleString("pt-BR")} município(s) na atividade selecionada.`);
}

function atualizarMensagemFiltro(texto) {
  escreverTexto("mensagem-atividade", texto);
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

  if (
    situacaoPrazoNorm === "sem prazo" ||
    situacaoPrazoNorm.includes("sem data")
  ) {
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

function obterAcaoRecomendada(item) {
  const acaoExistente = obterValorCampo(item, [
    "acao_recomendada",
    "acaoRecomendada",
    "ação_recomendada"
  ]);

  if (acaoExistente) {
    const normalizada = normalizarTexto(acaoExistente);
    if (normalizada === "sem acao") return "Sem ação";
    return acaoExistente;
  }

  const situacao = inferirSituacaoOperacional(item);
  const prazo = obterSituacaoPrazo(item);

  if (situacao === "Concluída") return "Sem ação";
  if (situacao === "Enviada com ajuste pendente") return "Corrigir e reenviar";
  if (situacao === "Não enviada" && prazo === "Fora do prazo") return "Enviar com urgência";
  if (situacao === "Não enviada") return "Realizar envio";
  if (situacao === "Retirada") return "Verificar retirada";

  return "Conferir na plataforma";
}

function criarBadgeSituacao(situacao) {
  let classe = "badge-neutro";

  if (situacao === "Concluída") classe = "badge-ok";
  else if (situacao === "Enviada com ajuste pendente") classe = "badge-verificar";
  else if (situacao === "Não enviada") classe = "badge-alerta";

  return `<span class="badge ${classe}">${escaparHtml(rotuloSituacaoPainel(situacao))}</span>`;
}

function criarBadgePrazo(situacaoPrazo) {
  let classe = "badge-prazo-sem";

  if (situacaoPrazo === "No prazo") classe = "badge-prazo-ok";
  else if (situacaoPrazo === "Fora do prazo") classe = "badge-prazo-atrasado";

  return `<span class="badge ${classe}">${escaparHtml(rotuloPrazo(situacaoPrazo))}</span>`;
}

function criarCelulaAnexo(item) {
  const texto = textoAnexoCSV(item);

  if (!texto || texto === "Nenhum anexo") {
    return `<span class="anexo-none">Nenhum</span>`;
  }

  return `<span class="anexo-chip" title="${escaparHtml(texto)}">▧ ${escaparHtml(texto)}</span>`;
}

function textoAnexoCSV(item) {
  const numero = obterNumeroAnexos(item);

  if (numero === 0) return "Nenhum anexo";

  const nomes = obterValorCampo(item, [
    "nomes_arquivos",
    "arquivos_anexados",
    "arquivosAnexados",
    "anexos"
  ]);

  if (nomes && nomes !== "None") return String(nomes);

  if (numero === 1) return "1 anexo";
  return `${numero} anexos`;
}

function obterNumeroAnexos(item) {
  if (item["numero_anexos"] !== undefined && item["numero_anexos"] !== null) {
    return Number(item["numero_anexos"]) || 0;
  }

  if (item["flag_tem_anexo"] !== undefined) {
    return Number(item["flag_tem_anexo"]) === 1 ? 1 : 0;
  }

  if (campoTemAnexo && item[campoTemAnexo] !== undefined && item[campoTemAnexo] !== null) {
    const valor = item[campoTemAnexo];

    if (typeof valor === "number") return valor;
    if (Array.isArray(valor)) return valor.length;

    const texto = normalizarTexto(valor);

    if (!texto || texto === "none" || texto === "null" || texto === "0" || texto === "false" || texto === "nao") {
      return 0;
    }

    return 1;
  }

  return 0;
}

function obterUF(item) {
  if (campoUF && item[campoUF]) return String(item[campoUF]).trim();
  return obterValorCampo(item, ["uf", "UF", "sigla_uf", "estado"]);
}

function obterTerritorioUF(uf) {
  return TERRITORIOS_UF[String(uf || "").trim().toUpperCase()] || "";
}

function filtrarPorTerritorio(dados, territorio = territorioSelecionadoGeral) {
  if (!territorio) return dados;
  return dados.filter(item => obterTerritorioUF(obterUF(item)) === territorio);
}

function obterBaseRecortadaPorTerritorioEUF() {
  let dados = filtrarPorTerritorio(baseCompleta);

  if (ufSelecionadaGeral) {
    dados = dados.filter(item => obterUF(item) === ufSelecionadaGeral);
  }

  return dados;
}

function obterMunicipio(item) {
  if (campoMunicipio && item[campoMunicipio]) return String(item[campoMunicipio]).trim();
  return obterValorCampo(item, ["municipio", "nome_municipio", "municipio_nome", "nm_municipio"]);
}

function obterIdMunicipio(item) {
  if (campoIbge && item[campoIbge]) return String(item[campoIbge]).trim();

  const uf = obterUF(item);
  const municipio = obterMunicipio(item);

  if (uf && municipio) return `${uf}-${municipio}`;

  return municipio || "";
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

function obterPrazo(item) {
  if (campoPrazo && item[campoPrazo]) return item[campoPrazo];
  return obterValorCampo(item, ["prazo_atividade", "prazo", "data_prazo", "data_limite", "deadline"]);
}

function obterDataEnvio(item) {
  const situacao = inferirSituacaoOperacional(item);

  if (situacao === "Não enviada" || situacao === "Retirada") return "";

  if (campoDataEnvio && item[campoDataEnvio]) return item[campoDataEnvio];

  return "";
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

function formatarDataBR(valor) {
  if (!valor) return "";

  const data = converterParaData(valor);

  if (!data) return String(valor);

  return data.toLocaleDateString("pt-BR");
}

function montarRotuloAtividade(codigo, nome) {
  const nomeLimpo = limparNomeAtividade(nome);
  const codigoLimpo = codigo || extrairNumeroAtividade(nomeLimpo);

  if (codigoLimpo === EIXO1_CODIGO) {
    return `Eixo 1 — ${EIXO1_TITULO}`;
  }

  if (codigoLimpo) {
    return `${codigoLimpo} — ${removerNumeroDoComeco(nomeLimpo, codigoLimpo)}`;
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

function rotuloSituacaoPainel(situacao) {
  if (situacao === "Enviada com ajuste pendente") return "Precisa de correção";
  if (situacao === "Não enviada") return "Ainda não enviada";
  return situacao || "Verificar";
}

function rotuloPrazo(prazo) {
  if (prazo === "Fora do prazo") return "Prazo vencido";
  return prazo || "Sem prazo";
}

function formatarPercentualNumero(valor) {
  return `${Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })}%`;
}

function normalizarTexto(valor) {
  if (!valor) return "";

  return String(valor)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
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

carregarDados();
