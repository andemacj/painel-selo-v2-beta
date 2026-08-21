let basePerfil = [];
let basePerfilP46 = [];
let dadosMunicipioAtual = [];
let detalhesEixo1PorIbge = new Map();
let resumosEixo1PorIbge = new Map();
let detalhesEixo1Disponiveis = false;

let campoAtividade = null;
let campoSituacao = null;
let campoMunicipio = null;
let campoIbge = null;
let campoUF = null;
let campoResultado = null;
let campoNumeroAtividade = null;
let campoPrazo = null;
let campoSituacaoPrazo = null;
let campoDataEnvio = null;
let campoAnexo = null;
let campoLinksArquivos = null;
let campoLinkSubmissao = null;
let campoPontuacaoMaxima = null;
let campoPontuacaoMonitoramento = null;
let campoPontuacaoFinal = null;
let campoPontuacaoOficial = null;
let campoTemPontuacaoOficial = null;
let campoTipoPontuacao = null;
let campoOrigemPontuacao = null;
let atividadePendenteURL = "";
let atividadeCodigoPendenteURL = "";

const PERFIL_EIXO1_CODIGO = "EIXO1";
const PERFIL_EIXO1_TITULO = "Escolas saudáveis e seguras para crianças e adolescentes";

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

const RS_CORES = {
  1: "#DA5247",
  2: "#624444",
  3: "#778746",
  4: "#F1B51F",
  5: "#DA6D48",
  6: "#955CCC"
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

async function carregarPerfilMunicipio() {
  try {
    const [resposta, p46, p48, contrato] = await Promise.all([
      fetch("data/fato_municipio_atividade_pontuada.json"),
      window.P46UI?.ready(),
      window.P48UI?.ready(),
      window.ScoreBackbone?.ready()
    ]);
    const basePrincipal = await resposta.json();

    if (!Array.isArray(basePrincipal)) {
      escreverTexto("perfil-mensagem", "A base principal não está em formato de lista.");
      return;
    }
    if (!Array.isArray(p46?.rows) || !Array.isArray(p48?.rawRows) || !contrato) {
      escreverTexto("perfil-mensagem", "O contrato dinâmico ou os dados das pesquisas não foram carregados.");
      return;
    }
    basePerfilP46 = p46.rawRows;
    const baseComP48 = window.P48UI?.hydrate(basePrincipal, p48) || basePrincipal;
    basePerfil = [...baseComP48, ...p46.rows];

    await carregarDetalhesEixo1();
    detectarCampos(basePerfil);
    configurarFiltrosPrincipais();
    configurarFiltrosTabela();
    configurarBotoesPerfil();
    popularFiltroRSInterno();
    popularFiltroAtividadeInterno();
    aplicarParametrosURL();
    atualizarPerfil();

  } catch (erro) {
    console.error("Erro ao carregar perfil municipal:", erro);
    escreverTexto("perfil-mensagem", "Erro ao carregar a base de dados. Confira a pasta data/ e o servidor local.");
  }
}

function detectarCampos(dados) {
  if (!dados.length) return;

  const campos = Object.keys(dados[0]);

  campoAtividade = encontrarCampo(campos, ["titulo_atividade", "atividade_nome", "nome_atividade", "atividade", "atividade_titulo", "descricao_atividade"], "atividade");
  campoNumeroAtividade = encontrarCampo(campos, ["codigo_atividade", "atividade_numero", "numero_atividade", "num_atividade", "cod_atividade", "id_atividade"], "codigo_atividade");
  campoResultado = encontrarCampo(campos, ["resultado_sistemico", "resultado_sistêmico", "rs", "codigo_rs", "nome_resultado_sistemico", "resultado", "resultado_nome"], "resultado");
  campoSituacao = encontrarCampo(campos, ["situacao_operacional", "status_operacional", "situacao", "status", "classificacao_operacional", "situacao_entrega"], "situacao");
  campoMunicipio = encontrarCampo(campos, ["municipio", "nome_municipio", "municipio_nome", "nm_municipio", "nome_do_municipio"], "municip");
  campoIbge = encontrarCampo(campos, ["codigo_ibge_7", "codigo_ibge_6", "codigo_ibge", "cod_ibge", "ibge", "co_municipio", "codigo_municipio", "id_municipio"], "ibge");
  campoUF = encontrarCampo(campos, ["uf", "UF", "sigla_uf", "estado"], "uf");
  campoPrazo = encontrarCampo(campos, ["prazo_atividade", "prazo", "data_prazo", "data_limite", "deadline"], "prazo");
  campoSituacaoPrazo = encontrarCampo(campos, ["situacao_prazo", "situação_prazo", "status_prazo", "prazo_status", "entrega_atrasada"], "situacao_prazo");
  campoDataEnvio = encontrarCampo(campos, ["data_envio_consolidada", "data_envio_real", "data_envio", "data_entrega", "data_submissao_real", "data_envio_submissao", "data_atualizacao_submissao"], "data_envio");
  campoAnexo = encontrarCampo(campos, ["numero_anexos", "arquivos_anexados", "anexos", "anexo", "nomes_arquivos", "qtd_anexos", "quantidade_anexos", "tem_anexo", "flag_tem_anexo"], "anexo");
  campoLinksArquivos = encontrarCampo(campos, ["links_arquivos", "links_anexos", "url_anexos", "link_arquivos", "link_anexo"], "links");
  campoLinkSubmissao = encontrarCampo(campos, ["alternate_link_submissao", "link_submissao", "url_submissao", "alternate_link"], "submissao");

  campoPontuacaoMaxima = encontrarCampo(campos, ["pontuacao_maxima", "pontuacao_maxima_pcj", "pontos_possiveis", "pontuacao_total"], "pontuacao_maxima");
  campoPontuacaoMonitoramento = encontrarCampo(campos, ["pontuacao_monitoramento", "pontuacao_estimada_monitoramento", "pontos_monitoramento"], "pontuacao_monitoramento");
  campoPontuacaoFinal = encontrarCampo(campos, ["pontuacao_final_estimativa", "pontuacao_estimativa", "pontuacao_obtida"], "pontuacao_final");
  campoPontuacaoOficial = encontrarCampo(campos, ["pontuacao_oficial_pcj", "pontuacao_oficial", "pontos_oficiais"], "pontuacao_oficial");
  campoTemPontuacaoOficial = encontrarCampo(campos, ["tem_pontuacao_oficial", "flag_pontuacao_oficial"], "tem_pontuacao");
  campoTipoPontuacao = encontrarCampo(campos, ["tipo_pontuacao_monitoramento", "criterio_pontuacao", "regra_pontuacao"], "tipo_pontuacao");
  campoOrigemPontuacao = encontrarCampo(campos, ["origem_pontuacao_final", "origem_pontuacao", "fonte_pontuacao"], "origem_pontuacao");
}

function encontrarCampo(campos, preferidos, termoBusca) {
  for (const nome of preferidos) {
    if (campos.includes(nome)) return nome;
  }

  return campos.find(campo => normalizarTexto(campo).includes(normalizarTexto(termoBusca))) || null;
}

function configurarFiltrosPrincipais() {
  popularFiltroUF();

  const filtroUF = document.getElementById("perfil-uf");
  const filtroMunicipio = document.getElementById("perfil-municipio");

  if (filtroUF) {
    filtroUF.onchange = () => {
      popularFiltroMunicipio();

      if (filtroMunicipio && filtroMunicipio.options.length > 0) {
        filtroMunicipio.selectedIndex = 0;
      }

      atualizarPerfil();
    };
  }

  if (filtroMunicipio) {
    filtroMunicipio.onchange = atualizarPerfil;
  }

  popularFiltroMunicipio();
}

function configurarFiltrosTabela() {
  ["perfil-filtro-rs", "perfil-filtro-atividade", "perfil-filtro-status", "perfil-filtro-prazo"].forEach(id => {
    const campo = document.getElementById(id);
    if (campo) {
      campo.onchange = () => {
        if (id === "perfil-filtro-rs") {
          popularFiltroAtividadeInterno();
        }

        atualizarTabelaPerfil();
      };
    }
  });
}

async function carregarDetalhesEixo1() {
  try {
    const resposta = await fetch("data/perfil_municipio_eixo1_detalhes.json");
    if (!resposta.ok) return;
    const produto = await resposta.json();
    const detalhes = Array.isArray(produto?.dados) ? produto.dados : [];
    const resumos = Array.isArray(produto?.resumos_eixo1) ? produto.resumos_eixo1 : [];
    detalhesEixo1PorIbge = new Map(detalhes.map(item => [String(item.codigo_ibge), item]));
    resumosEixo1PorIbge = new Map(resumos.map(item => [String(item.codigo_ibge), item]));
    detalhesEixo1Disponiveis = true;
  } catch (_) {
    // O produto é opcional na release ativa e obrigatório apenas na candidata do Eixo 1.
    detalhesEixo1PorIbge = new Map();
    resumosEixo1PorIbge = new Map();
    detalhesEixo1Disponiveis = false;
  }
}

function decodificarProdutoColunar(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload?.format !== "pcj-columnar-v1" || !Array.isArray(payload.columns) || !Array.isArray(payload.rows)) {
    throw new Error("Produto P46 inválido.");
  }
  return payload.rows.map(values => Object.fromEntries(
    payload.columns.map((column, index) => [column, values[index]])
  ));
}

function configurarBotoesPerfil() {
  const botaoExportar = document.getElementById("perfil-exportar-csv");
  if (botaoExportar) botaoExportar.onclick = exportarPerfilCSV;

  const botaoLimpar = document.getElementById("perfil-limpar");

  if (botaoLimpar) {
    botaoLimpar.onclick = () => {
      const uf = document.getElementById("perfil-uf");
      const municipio = document.getElementById("perfil-municipio");
      const rs = document.getElementById("perfil-filtro-rs");
      const atividade = document.getElementById("perfil-filtro-atividade");
      const status = document.getElementById("perfil-filtro-status");
      const prazo = document.getElementById("perfil-filtro-prazo");

      if (uf) uf.value = "";
      if (rs) rs.value = "";
      if (atividade) atividade.value = "";
      if (status) status.value = "";
      if (prazo) prazo.value = "";

      popularFiltroMunicipio();
      popularFiltroAtividadeInterno();

      if (municipio && municipio.options.length > 0) {
        municipio.selectedIndex = 0;
      }

      atualizarPerfil();
    };
  }
}

function popularFiltroUF() {
  const seletor = document.getElementById("perfil-uf");
  if (!seletor) return;

  const ufs = [...new Set(basePerfil.map(item => obterUF(item)).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "pt-BR"));

  seletor.innerHTML = '<option value="">Todas as UFs</option>';

  ufs.forEach(uf => {
    const option = document.createElement("option");
    option.value = uf;
    option.textContent = uf;
    seletor.appendChild(option);
  });
}

function popularFiltroMunicipio() {
  const seletor = document.getElementById("perfil-municipio");
  const ufSelecionada = obterValorSelect("perfil-uf");
  const territorioSelecionado = obterValorSelect("ux-perfil-territorio");

  if (!seletor) return;

  const mapa = new Map();

  basePerfil.forEach(item => {
    const uf = obterUF(item);
    const municipio = obterMunicipio(item);
    const ibge = obterIdMunicipio(item);
    const territorioItem = String(item.territorio || obterTerritorioUF(uf)).toUpperCase();

    if (!uf || !municipio || !ibge) return;
    if (territorioSelecionado && !territorioItem.startsWith(territorioSelecionado)) return;
    if (ufSelecionada && uf !== ufSelecionada) return;

    const chave = `${uf}__${ibge}__${municipio}`;

    if (!mapa.has(chave)) {
      mapa.set(chave, { uf, municipio, ibge });
    }
  });

  const municipios = Array.from(mapa.values()).sort((a, b) => {
    if (a.uf !== b.uf) return a.uf.localeCompare(b.uf, "pt-BR");
    return a.municipio.localeCompare(b.municipio, "pt-BR");
  });

  seletor.innerHTML = '<option value="">Selecione um município</option>';

  if (!municipios.length) {
    seletor.innerHTML = '<option value="">Nenhum município encontrado</option>';
    return;
  }

  municipios.forEach(item => {
    const option = document.createElement("option");
    option.value = item.ibge;
    option.textContent = `${item.municipio} / ${item.uf}`;
    option.dataset.uf = item.uf;
    seletor.appendChild(option);
  });
}

function popularFiltroRSInterno() {
  const seletor = document.getElementById("perfil-filtro-rs");
  if (!seletor || !campoResultado) return;

  const valores = [...new Set(
    basePerfil
      .map(item => item[campoResultado])
      .filter(valor => valor !== undefined && valor !== null && valor !== "")
  )].sort(ordenarResultados);

  seletor.innerHTML = '<option value="">Todos os RS</option>';

  valores.forEach(valor => {
    const numero = extrairNumeroResultado(valor);
    const option = document.createElement("option");

    option.value = numero ? String(numero) : String(valor);
    option.textContent = limparRotuloResultado(valor);

    seletor.appendChild(option);
  });
}

function popularFiltroAtividadeInterno() {
  const seletor = document.getElementById("perfil-filtro-atividade");
  if (!seletor || !campoAtividade) return;

  const valorAtual = seletor.value;
  const rsSelecionado = obterValorSelect("perfil-filtro-rs");
  const mapa = new Map();

  basePerfil.forEach(item => {
    const resultadoBruto = campoResultado ? String(item[campoResultado] || "") : "";
    const rsNumero = extrairNumeroResultado(resultadoBruto);

    const passaRS =
      !rsSelecionado ||
      String(rsNumero) === String(rsSelecionado) ||
      String(resultadoBruto) === String(rsSelecionado);

    if (!passaRS) return;

    const codigo = obterCodigoAtividadeApresentacao(item);
    const nome = codigo === PERFIL_EIXO1_CODIGO
      ? PERFIL_EIXO1_TITULO
      : (campoAtividade ? String(item[campoAtividade] || "").trim() : "");

    if (!codigo && !nome) return;

    const chave = `${codigo || ""}__${nome}`;

    if (!mapa.has(chave)) {
      mapa.set(chave, { codigo, nome });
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

  seletor.innerHTML = '<option value="">Todas as atividades</option>';

  atividades.forEach(item => {
    const option = document.createElement("option");
    option.value = item.codigo || item.nome;
    option.textContent = montarRotuloAtividade(item.codigo, item.nome);
    option.dataset.codigo = item.codigo || "";
    option.dataset.nome = item.nome || "";
    seletor.appendChild(option);
  });

  if (valorAtual && selecionarOpcaoPorValorOuTextoPerfil(seletor, valorAtual)) {
    return;
  }

  if (atividadeCodigoPendenteURL && selecionarAtividadePerfilPorCodigo(seletor, atividadeCodigoPendenteURL)) {
    atividadeCodigoPendenteURL = "";
    atividadePendenteURL = "";
    return;
  }

  if (atividadePendenteURL && selecionarAtividadePerfilPorValorOuTexto(seletor, atividadePendenteURL)) {
    atividadeCodigoPendenteURL = "";
    atividadePendenteURL = "";
  }
}

function aplicarParametrosURL() {
  const params = new URLSearchParams(window.location.search);

  const ufParam = params.get("uf");
  const ibgeParam = params.get("ibge") || params.get("municipio");
  const rsParam = params.get("rs");
  const atividadeParam = params.get("atividade");
  const atividadeCodigoParam = params.get("atividade_codigo");
  const prazoParam = params.get("prazo");

  const seletorUF = document.getElementById("perfil-uf");
  const seletorMunicipio = document.getElementById("perfil-municipio");
  const seletorRS = document.getElementById("perfil-filtro-rs");
  const seletorAtividade = document.getElementById("perfil-filtro-atividade");
  const seletorPrazo = document.getElementById("perfil-filtro-prazo");

  if (ufParam && seletorUF) {
    selecionarOpcaoPorValorOuTextoPerfil(seletorUF, ufParam.toUpperCase());
    popularFiltroMunicipio();

    if (seletorMunicipio && seletorMunicipio.options.length > 0) {
      seletorMunicipio.selectedIndex = 0;
    }
  }

  if (ibgeParam && seletorMunicipio) {
    const existe = Array.from(seletorMunicipio.options).some(option => String(option.value) === String(ibgeParam));

    if (existe) {
      seletorMunicipio.value = ibgeParam;
    }
  }

  if (rsParam && seletorRS) {
    selecionarOpcaoPorValorOuTextoPerfil(seletorRS, rsParam);
    popularFiltroAtividadeInterno();
  }

  atividadePendenteURL = atividadeParam || "";
  atividadeCodigoPendenteURL = atividadeCodigoParam || "";

  if (atividadeCodigoParam && seletorAtividade) {
    const atividadeSelecionadaPorCodigo = selecionarAtividadePerfilPorCodigo(seletorAtividade, atividadeCodigoParam);

    if (atividadeSelecionadaPorCodigo) {
      atividadeCodigoPendenteURL = "";
      atividadePendenteURL = "";
    }
  }

  if (atividadeParam && seletorAtividade && !seletorAtividade.value) {
    const atividadeSelecionadaPorTexto = selecionarAtividadePerfilPorValorOuTexto(seletorAtividade, atividadeParam);

    if (atividadeSelecionadaPorTexto) {
      atividadeCodigoPendenteURL = "";
      atividadePendenteURL = "";
    }
  }

  if (prazoParam && seletorPrazo) {
    selecionarOpcaoPorValorOuTextoPerfil(seletorPrazo, prazoParam);
  }
}

function selecionarOpcaoPorValorOuTextoPerfil(select, valorProcurado) {
  if (!select || !valorProcurado) return false;

  const valorNormalizado = normalizarTexto(valorProcurado);
  const opcoes = Array.from(select.options);

  const opcaoExata = opcoes.find(option => String(option.value) === String(valorProcurado));

  if (opcaoExata) {
    select.value = opcaoExata.value;
    return true;
  }

  const opcaoNormalizada = opcoes.find(option => normalizarTexto(option.value) === valorNormalizado);

  if (opcaoNormalizada) {
    select.value = opcaoNormalizada.value;
    return true;
  }

  const opcaoPorTexto = opcoes.find(option => {
    const texto = normalizarTexto(option.textContent);
    return texto.includes(valorNormalizado) || valorNormalizado.includes(texto);
  });

  if (opcaoPorTexto) {
    select.value = opcaoPorTexto.value;
    return true;
  }

  return false;
}

function selecionarAtividadePerfilPorCodigo(select, codigoProcurado) {
  if (!select || !codigoProcurado) return false;

  const codigoNormalizado = normalizarTexto(codigoProcurado);
  const opcoes = Array.from(select.options);

  const opcao = opcoes.find(option => {
    const valor = normalizarTexto(option.value);
    const codigo = normalizarTexto(option.dataset.codigo || "");
    const texto = normalizarTexto(option.textContent);

    return valor === codigoNormalizado ||
      codigo === codigoNormalizado ||
      texto.startsWith(codigoNormalizado) ||
      texto.includes(`${codigoNormalizado} —`);
  });

  if (opcao) {
    select.value = opcao.value;
    return true;
  }

  return false;
}

function selecionarAtividadePerfilPorValorOuTexto(select, valorProcurado) {
  if (!select || !valorProcurado) return false;

  const valorNormalizado = normalizarTexto(valorProcurado);
  const opcoes = Array.from(select.options);

  const opcao = opcoes.find(option => {
    const valor = normalizarTexto(option.value);
    const nome = normalizarTexto(option.dataset.nome || "");
    const texto = normalizarTexto(option.textContent);

    return valor === valorNormalizado ||
      (nome && nome === valorNormalizado) ||
      texto === valorNormalizado ||
      texto.includes(valorNormalizado) ||
      (nome && valorNormalizado.includes(nome));
  });

  if (opcao) {
    select.value = opcao.value;
    return true;
  }

  return false;
}

function atualizarPerfil() {
  const ibgeSelecionado = obterValorSelect("perfil-municipio");

  if (!ibgeSelecionado) {
    dadosMunicipioAtual = [];
    renderizarPerfilVazio();
    return;
  }

  dadosMunicipioAtual = basePerfil.filter(item => obterIdMunicipio(item) === ibgeSelecionado);

  if (!dadosMunicipioAtual.length) {
    renderizarPerfilVazio();
    return;
  }

  const primeiro = dadosMunicipioAtual[0];
  const uf = obterUF(primeiro);
  const municipio = obterMunicipio(primeiro);
  const territorio = obterTerritorioUF(uf);

  const resumo = calcularResumoMunicipio(dadosMunicipioAtual);

  escreverTexto("perfil-territorio", formatarTerritorio(territorio));
  escreverTexto("perfil-nome", municipio || "Município");
  escreverTexto("perfil-uf-label", uf ? `/ ${uf}` : "");
  escreverTexto("perfil-subtitulo", `Acompanhamento das atividades disponíveis na PCJ para ${municipio} no Selo UNICEF 2025–2028.`);

  escreverTexto("perfil-indice-entrega", formatarPercentualInteiro(resumo.pctEnvio));
  escreverTexto(
    "perfil-indice-entrega-texto",
    `${resumo.enviadas.toLocaleString("pt-BR")} de ${resumo.total.toLocaleString("pt-BR")} atividades com envio registrado.`
  );

  escreverTexto("perfil-pontuacao-estimada", `${formatarNumeroCurto(resumo.pontuacaoObtida)} / ${formatarNumeroCurto(resumo.pontuacaoMaxima)}`);
  escreverTexto(
    "perfil-pontuacao-texto",
    `${formatarPercentualInteiro(resumo.pctPontuacao)} dos pontos possíveis no recorte atual.`
  );

  escreverTexto("perfil-card-disponiveis", resumo.total.toLocaleString("pt-BR"));
  escreverTexto("perfil-card-envios", resumo.enviadas.toLocaleString("pt-BR"));
  escreverTexto("perfil-card-concluidas", resumo.concluidas.toLocaleString("pt-BR"));
  escreverTexto("perfil-card-ajustes", resumo.ajustes.toLocaleString("pt-BR"));
  escreverTexto("perfil-card-nao-enviadas", resumo.naoEnviadas.toLocaleString("pt-BR"));
  escreverTexto("perfil-card-pontuacao", `${formatarNumeroCurto(resumo.pontuacaoObtida)} / ${formatarNumeroCurto(resumo.pontuacaoMaxima)}`);
  escreverTexto("perfil-card-pontuacao-texto", `${formatarPercentualInteiro(resumo.pctPontuacao)} dos pontos possíveis.`);

  escreverTexto(
    "perfil-mensagem",
    `Perfil carregado para ${municipio} / ${uf}, com ${resumo.total.toLocaleString("pt-BR")} atividade(s) disponíveis no recorte municipal.`
  );

  atualizarBarraResumoMunicipio(resumo);
  atualizarTabelaPerfil();
  atualizarAcaoRecomendada(resumo, municipio);
}

function renderizarPerfilVazio() {
  escreverTexto("perfil-territorio", "Território");
  escreverTexto("perfil-nome", "Município");
  escreverTexto("perfil-uf-label", "--");
  escreverTexto("perfil-subtitulo", "Selecione uma UF e um município para visualizar o perfil.");
  escreverTexto("perfil-indice-entrega", "--");
  escreverTexto("perfil-indice-entrega-texto", "Atividades com envio registrado.");
  escreverTexto("perfil-pontuacao-estimada", "--");
  escreverTexto("perfil-pontuacao-texto", "Pontos obtidos sobre pontos possíveis.");

  [
    "perfil-card-disponiveis",
    "perfil-card-envios",
    "perfil-card-concluidas",
    "perfil-card-ajustes",
    "perfil-card-nao-enviadas",
    "perfil-card-pontuacao"
  ].forEach(id => escreverTexto(id, "--"));

  escreverTexto("perfil-card-pontuacao-texto", "Pontos obtidos no recorte atual.");
  escreverTexto("perfil-barra-concluidas", "--");
  escreverTexto("perfil-barra-ajustes", "--");
  escreverTexto("perfil-barra-nao", "--");
  escreverTexto("perfil-barra-retiradas", "--");

  const barra = document.getElementById("perfil-stacked-bar");
  const legenda = document.querySelector(".perfil-stacked-legend");

  if (barra) {
    barra.innerHTML = `<span class="perfil-bar-empty">Selecione um município para visualizar a distribuição.</span>`;
  }

  if (legenda) {
    legenda.innerHTML = `
      <span><i class="legend-dot concluida"></i> Concluídas</span>
      <span><i class="legend-dot ajuste"></i> Precisam de correção</span>
      <span><i class="legend-dot nao"></i> Ainda não enviadas</span>
      <span><i class="legend-dot retirada"></i> Retiradas</span>
    `;
  }

  const tbody = document.getElementById("perfil-tabela-body");

  if (tbody) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="table-empty">
          Nenhum município selecionado.
        </td>
      </tr>
    `;
  }

  atualizarAcaoRecomendada(null, "");
}

function calcularResumoMunicipio(dados) {
  const unidadesMonitoradas = consolidarUnidadesMonitoradas(dados);
  const total = unidadesMonitoradas.length;

  let concluidas = 0;
  let ajustes = 0;
  let naoEnviadas = 0;
  let retiradas = 0;
  let foraPrazo = 0;

  unidadesMonitoradas.forEach(item => {
    const situacao = inferirSituacaoOperacional(item);
    const situacaoNorm = normalizarTexto(situacao);
    const situacaoPrazo = obterSituacaoPrazo(item);

    if (situacao === "Concluída" || situacaoNorm.includes("meta alcancada")) concluidas += 1;
    else if (situacao === "Enviada com ajuste pendente" || situacaoNorm === "em andamento") ajustes += 1;
    else if (situacao === "Não enviada" || situacaoNorm === "nao iniciada") naoEnviadas += 1;
    else if (situacao === "Retirada") retiradas += 1;

    if (situacaoPrazo === "Fora do prazo") foraPrazo += 1;
  });

  const enviadas = concluidas + ajustes;
  const contratoPontuacao = calcularContratoPontuacao(unidadesMonitoradas);

  return {
    total,
    enviadas,
    concluidas,
    ajustes,
    naoEnviadas,
    retiradas,
    foraPrazo,
    pontuacaoObtida: contratoPontuacao.pontuacaoObtida,
    pontuacaoMaxima: contratoPontuacao.pontuacaoMaxima,
    unidadesPontuaveis: contratoPontuacao.unidadesPontuaveis,
    estimativasIndisponiveis: contratoPontuacao.estimativasIndisponiveis,
    pctEnvio: total ? (enviadas / total) * 100 : 0,
    pctConclusao: total ? (concluidas / total) * 100 : 0,
    pctPontuacao: contratoPontuacao.pontuacaoMaxima
      ? (contratoPontuacao.pontuacaoObtida / contratoPontuacao.pontuacaoMaxima) * 100
      : 0
  };
}

function consolidarUnidadesMonitoradas(dados) {
  const unidades = new Map();

  dados.forEach((item, index) => {
    const codigo = obterCodigoAtividade(item);
    const nome = campoAtividade ? String(item[campoAtividade] || "").trim() : "";
    const chave = codigo
      ? `codigo:${codigo}`
      : nome
        ? `nome:${normalizarTexto(nome)}`
        : `linha:${index}`;

    if (!unidades.has(chave)) unidades.set(chave, item);
  });

  return Array.from(unidades.values());
}

function calcularContratoPontuacao(unidadesMonitoradas) {
  if (!window.ScoreBackbone?.getContract()) {
    throw new Error("Contrato dinâmico de pontuação indisponível.");
  }
  const resultado = window.ScoreBackbone.getMunicipalityScore(
    unidadesMonitoradas,
    window.ScoreBackbone.getContract()
  );
  return {
    pontuacaoObtida: resultado.points,
    pontuacaoMaxima: resultado.maximum,
    unidadesPontuaveis: resultado.scoreGroups,
    estimativasIndisponiveis: resultado.unavailableGroups
  };
}

function atualizarBarraResumoMunicipio(resumo) {
  const barra = document.getElementById("perfil-stacked-bar");
  if (!barra || !resumo) return;

  const total = resumo.total || 0;

  const pctConcluidas = total ? (resumo.concluidas / total) * 100 : 0;
  const pctAjustes = total ? (resumo.ajustes / total) * 100 : 0;
  const pctNao = total ? (resumo.naoEnviadas / total) * 100 : 0;
  const pctRetiradas = total ? (resumo.retiradas / total) * 100 : 0;

  const segmentos = [
    { classe: "concluida", rotulo: "Concluídas", valor: resumo.concluidas, pct: pctConcluidas },
    { classe: "ajuste", rotulo: "Precisam de correção", valor: resumo.ajustes, pct: pctAjustes },
    { classe: "nao", rotulo: "Ainda não enviadas", valor: resumo.naoEnviadas, pct: pctNao },
    { classe: "retirada", rotulo: "Retiradas", valor: resumo.retiradas, pct: pctRetiradas }
  ].filter(item => item.valor > 0);

  if (!total || !segmentos.length) {
    barra.innerHTML = `<span class="perfil-bar-empty">Sem atividades disponíveis para este recorte.</span>`;
    atualizarLegendaBarraResumo([]);
    return;
  }

  atualizarLegendaBarraResumo(segmentos);

  barra.innerHTML = segmentos.map(item => {
    const largura = Math.max(item.pct, 2.5);

    return `
      <div
        class="perfil-bar-segment ${item.classe}"
        style="width:${largura}%"
        title="${escaparHtml(item.rotulo)}: ${item.valor.toLocaleString("pt-BR")} (${formatarPercentualInteiro(item.pct)})"
      >
        <span>${formatarPercentualInteiro(item.pct)} (${item.valor.toLocaleString("pt-BR")})</span>
      </div>
    `;
  }).join("");
}

function atualizarLegendaBarraResumo(segmentos) {
  const legenda = document.querySelector(".perfil-stacked-legend");
  if (!legenda) return;

  if (!segmentos.length) {
    legenda.innerHTML = `<span class="perfil-legend-empty">Sem atividades disponíveis para este recorte.</span>`;
    return;
  }

  legenda.innerHTML = segmentos.map(item => `
    <span>
      <i class="legend-dot ${item.classe}"></i>
      ${escaparHtml(item.rotulo)}
    </span>
  `).join("");
}

function atualizarTabelaPerfil() {
  const tbody = document.getElementById("perfil-tabela-body");
  if (!tbody) return;

  const rsSelecionado = obterValorSelect("perfil-filtro-rs");
  const atividadeSelecionada = obterValorSelect("perfil-filtro-atividade");
  const statusSelecionado = obterValorSelect("perfil-filtro-status");
  const prazoSelecionado = obterValorSelect("perfil-filtro-prazo");

  const dadosFiltrados = dadosMunicipioAtual.filter(item => {
    const rs = extrairNumeroResultado(campoResultado ? item[campoResultado] : "");
    const resultadoBruto = campoResultado ? String(item[campoResultado] || "") : "";
    const codigoAtividade = obterCodigoAtividadeApresentacao(item);
    const nomeAtividade = codigoAtividade === PERFIL_EIXO1_CODIGO
      ? PERFIL_EIXO1_TITULO
      : (campoAtividade ? String(item[campoAtividade] || "") : "");
    const status = inferirSituacaoOperacional(item);
    const prazo = obterSituacaoPrazo(item);

    const passaRS =
      !rsSelecionado ||
      String(rs) === String(rsSelecionado) ||
      String(resultadoBruto) === String(rsSelecionado);

    const passaAtividade =
      !atividadeSelecionada ||
      String(codigoAtividade) === String(atividadeSelecionada) ||
      String(nomeAtividade) === String(atividadeSelecionada);

    const passaStatus = !statusSelecionado || status === statusSelecionado;
    const passaPrazo = !prazoSelecionado || prazo === prazoSelecionado;

    return passaRS && passaAtividade && passaStatus && passaPrazo;
  });

  if (!dadosFiltrados.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="table-empty">
          Nenhuma atividade encontrada para os filtros selecionados.
        </td>
      </tr>
    `;
    return;
  }

  const ordenados = [...dadosFiltrados].sort((a, b) => {
    const codA = obterCodigoAtividade(a);
    const codB = obterCodigoAtividade(b);

    return codA.localeCompare(codB, "pt-BR", { numeric: true });
  });

  tbody.innerHTML = ordenados.map(item => {
    const rsNumero = extrairNumeroResultado(campoResultado ? item[campoResultado] : "");
    const resultadoBruto = campoResultado ? String(item[campoResultado] || "") : "";
    const codigoFonte = obterCodigoAtividade(item);
    const codigo = obterCodigoAtividadeApresentacao(item);
    const eixo1 = codigo === PERFIL_EIXO1_CODIGO;
    const nomeAtividade = eixo1
      ? PERFIL_EIXO1_TITULO
      : obterNomeAtividadeLimpo(item, codigo);
    const prazo = formatarDataTexto(obterPrazo(item));
    const resumoEixo1 = eixo1 ? resumosEixo1PorIbge.get(String(obterIdMunicipio(item))) : null;
    const dataEnvio = eixo1 && resumoEixo1?.data_determinante
      ? formatarDataTexto(resumoEixo1.data_determinante)
      : obterDataEnvioSegura(item);
    const situacao = eixo1 && resumoEixo1?.situacao_operacional
      ? resumoEixo1.situacao_operacional
      : inferirSituacaoOperacional(item);
    const situacaoPrazo = eixo1 && resumoEixo1?.situacao_prazo
      ? resumoEixo1.situacao_prazo
      : obterSituacaoPrazo(item);
    const pontuacao = eixo1 && resumoEixo1?.pontuacao_provisoria_eixo !== undefined
      ? { disponivel: resumoEixo1.pontuacao_provisoria_eixo !== null, obtida: resumoEixo1.pontuacao_provisoria_eixo, maxima: 2 }
      : obterPontuacaoAtividade(item);
    const anexo = obterResumoAnexo(item);
    const detalhesRS4 = String(codigoFonte) === "4.2.2" ? renderizarDetalhamentoRS4(item) : "";
    const detalhesP44 = String(codigo) === "3.1.1" ? renderizarDetalhamentoP44(item) : { toggle: "", panel: "" };
    const detalhesP46 = window.P46UI?.isRow(item)
      ? { toggle: window.P46UI.profileToggle(item), panel: window.P46UI.profilePanel(item) }
      : { toggle: "", panel: "" };
    const detalhesP48 = window.P48UI?.isRow(item)
      ? { toggle: window.P48UI.profileToggle(item), panel: window.P48UI.profilePanel(item) }
      : { toggle: "", panel: "" };
    const badgeRS = rsNumero
      ? `<span class="perfil-rs-badge" style="background:${obterCorRS(rsNumero, resultadoBruto)}" aria-label="Resultado Sistêmico ${rsNumero}">RS${rsNumero}</span>`
      : `<span class="perfil-rs-badge perfil-rs-badge--participacao" style="background:${obterCorRS(rsNumero, resultadoBruto)}" aria-label="Participação Cidadã &amp; Gestão"><span>Participação Cidadã</span><span>&amp; Gestão</span></span>`;

    return `
      <tr>
        <td>
          ${badgeRS}
        </td>

        <td>
          <span class="perfil-atividade-title">${escaparHtml(eixo1 ? "Eixo 1" : (codigo ? `Ativ. ${codigo}` : "Atividade"))}</span>
          <span class="perfil-atividade-desc" title="${escaparHtml(nomeAtividade)}">${escaparHtml(nomeAtividade)}</span>
          ${detalhesRS4}
           ${detalhesP44.toggle}
           ${detalhesP46.toggle}
           ${detalhesP48.toggle}
        </td>

        <td>
          <span class="perfil-prazo">${escaparHtml(prazo || "Sem prazo")}</span>
        </td>

        <td>
          <span class="perfil-data-entrega">
            ${escaparHtml(dataEnvio || "—")}
          </span>
        </td>

        <td>
          <span class="perfil-status-pill ${classeSituacao(situacao)}">
            ${escaparHtml(rotuloSituacao(situacao))}
          </span>
        </td>

        <td>
          <span class="perfil-prazo">${escaparHtml(situacaoPrazo || "—")}</span>
        </td>

        <td>
          <span class="perfil-pontuacao-cell">
            ${pontuacao.disponivel
              ? `${formatarNumeroCurto(pontuacao.obtida)} / ${formatarNumeroCurto(pontuacao.maxima)}`
              : "Estimativa indisponível"}
          </span>
        </td>

        <td>${anexo}</td>
      </tr>
      ${detalhesP44.panel ? `<tr class="new-activity-detail-row"><td colspan="8">${detalhesP44.panel}</td></tr>` : ""}
      ${detalhesP46.panel ? `<tr class="new-activity-detail-row p46-detail-row"><td colspan="8">${detalhesP46.panel}</td></tr>` : ""}
      ${detalhesP48.panel ? `<tr class="new-activity-detail-row p46-detail-row"><td colspan="8">${detalhesP48.panel}</td></tr>` : ""}
    `;
  }).join("");

  configurarDetalhamentoRS4(tbody);
}

function obterAtividadesRS4(item) {
  const produto = detalhesEixo1PorIbge.get(String(obterIdMunicipio(item)));
  if (produto && Array.isArray(produto.atividades)) {
    return produto.atividades.filter(atividade => atividade.atividade_identificada !== false);
  }
  if (detalhesEixo1Disponiveis) return [];

  const opcoes = [
    { codigo: "4.2", titulo: "Diagnóstico situacional da cobertura dos serviços de abastecimento de água e esgotamento sanitário nas escolas", fonte: "Pesquisa 45 — Autoavaliação de WASH nas Escolas", campo: "opcao_4_2_diagnostico", pesquisa45: true },
    { codigo: "4.3", titulo: "Programa de Dignidade Menstrual nas escolas", fonte: "PCJ", campo: "opcao_4_3_dignidade_menstrual" },
    { codigo: "4.4", titulo: "Conselho Municipal de Saneamento Básico", fonte: "PCJ", campo: "opcao_4_4_conselho_saneamento" },
    { codigo: "4.5", titulo: "Programa de Defesa Civil nas Escolas", fonte: "PCJ", campo: "opcao_4_5_defesa_civil_escolas" }
  ];
  const situacao = String(item.situacao_operacional || "");
  const p45Identificada = Boolean(obterDataEnvioSegura(item)) && !normalizarTexto(situacao).includes("nenhuma autoavaliacao");

  return opcoes.filter(opcao => {
    if (opcao.pesquisa45) return p45Identificada;
    const valor = normalizarTexto(item[opcao.campo]);
    return Boolean(valor) && !["0", "0.0", "nao", "false", "null", "undefined"].includes(valor);
  });
}

function renderizarDetalhamentoRS4(item) {
  const codigoIbge = escaparHtml(obterIdMunicipio(item) || "municipio");
  const atividades = obterAtividadesRS4(item);
  const rotulo = atividades.length === 1 ? "1 atividade identificada" : `${atividades.length} atividades identificadas`;
  const conteudo = atividades.length
    ? atividades.map(atividade => renderizarAtividadeRS4(item, atividade)).join("")
    : `<p class="perfil-rs4-empty">Nenhuma atividade deste eixo foi identificada para o município nesta atualização.</p>`;

  return `
    <button class="perfil-rs4-toggle" type="button" aria-expanded="false" aria-controls="perfil-rs4-${codigoIbge}">
      <span>${rotulo}</span><span aria-hidden="true">⌄</span>
    </button>
    <div id="perfil-rs4-${codigoIbge}" class="perfil-rs4-details" hidden>
      <p class="perfil-rs4-intro">As atividades abaixo foram identificadas para o município. O resultado consolidado do eixo segue as regras vigentes do monitoramento.</p>
      <h4>Atividades escolhidas pelo município</h4>
      <div class="perfil-rs4-list">${conteudo}</div>
    </div>`;
}

function renderizarAtividadeRS4Legado(item, atividade) {
  const p45 = Boolean(atividade.pesquisa45);
  const pontuacao = obterPontuacaoAtividade(item);
  const data = p45 ? (obterDataEnvioSegura(item) || "—") : "—";
  const situacao = p45 ? rotuloSituacao(inferirSituacaoOperacional(item)) : "Identificada";
  const prazo = formatarDataTexto(obterPrazo(item)) || "—";
  const situacaoPrazo = p45 ? obterSituacaoPrazo(item) : "—";
  const anexos = p45 ? "—" : "—";
  const nota = p45
    ? "Não se aplica a esta fonte de dados."
    : "Os detalhes de submissão não estão disponíveis por opção nesta atualização.";

  return `<article class="perfil-rs4-card">
    <div><strong>${escaparHtml(atividade.codigo)}</strong><span>${escaparHtml(atividade.titulo)}</span></div>
    <dl>
      <div><dt>Fonte</dt><dd>${escaparHtml(atividade.fonte)}</dd></div>
      <div><dt>Prazo</dt><dd>${escaparHtml(prazo)}</dd></div>
      <div><dt>Situação</dt><dd>${escaparHtml(situacao)}</dd></div>
      <div><dt>Situação do prazo</dt><dd>${escaparHtml(situacaoPrazo)}</dd></div>
      <div><dt>Data de referência</dt><dd>${escaparHtml(data)}</dd></div>
      <div><dt>Anexos</dt><dd title="${escaparHtml(nota)}">${anexos}</dd></div>
    </dl>
  </article>`;
}

function renderizarAtividadeRS4(item, atividade) {
  const p45 = Boolean(atividade.pesquisa45 || normalizarTexto(atividade.fonte).includes("pesquisa 45"));
  const data = atividade.data_conclusao || (p45 ? obterDataEnvioSegura(item) : "") || "—";
  const situacao = atividade.situacao_opcao || (p45 ? rotuloSituacao(inferirSituacaoOperacional(item)) : "Identificada");
  const prazo = atividade.prazo || formatarDataTexto(obterPrazo(item)) || "—";
  const situacaoPrazo = atividade.situacao_prazo || (p45 ? obterSituacaoPrazo(item) : "—");
  const anexos = atividade.quantidade_anexos ?? "—";
  const nota = atividade.observacao_publica || (p45
    ? "Não se aplica a esta fonte de dados."
    : "A fonte disponível registra a identificação da opção, sem detalhe individual de submissão.");
  const marcador = atividade.determinante
    ? '<span class="perfil-rs4-determinante">Considerada no resultado do eixo</span>'
    : "";
  const rotuloData = p45 ? "Data de referência" : "Data de entrega";

  return `<article class="perfil-rs4-card">
    <div><strong>${escaparHtml(atividade.codigo)}</strong><span>${escaparHtml(atividade.titulo)}</span>${marcador}</div>
    <dl>
      <div><dt>Fonte</dt><dd>${escaparHtml(atividade.fonte)}</dd></div>
      <div><dt>Prazo</dt><dd>${escaparHtml(formatarDataTexto(prazo) || prazo)}</dd></div>
      <div><dt>Situação</dt><dd>${escaparHtml(situacao)}</dd></div>
      <div><dt>Situação do prazo</dt><dd>${escaparHtml(situacaoPrazo)}</dd></div>
      <div><dt>${escaparHtml(rotuloData)}</dt><dd>${escaparHtml(formatarDataTexto(data) || data)}</dd></div>
      <div><dt>Anexos</dt><dd title="${escaparHtml(nota)}">${escaparHtml(anexos)}</dd></div>
    </dl>
  </article>`;
}

function configurarDetalhamentoRS4(tbody) {
  tbody.onclick = evento => {
    if (window.P48UI?.toggleDetails(evento)) return;
    if (window.P46UI?.toggleDetails(evento)) return;
    const botao = evento.target.closest(".perfil-rs4-toggle, .perfil-p44-toggle");
    if (!botao) return;
    const painel = document.getElementById(botao.getAttribute("aria-controls"));
    if (!painel) return;
    const aberto = botao.getAttribute("aria-expanded") === "true";
    botao.setAttribute("aria-expanded", String(!aberto));
    painel.hidden = aberto;
  };
}

function renderizarDetalhamentoP44(item) {
  if (String(item.p44_status_contrato || "") !== "P44_311_SCORING_READY") return { toggle: "", panel: "" };

  const codigoIbge = escaparHtml(String(obterIdMunicipio(item) || "municipio"));
  const regressao = String(item.p44_regression_detected || "NAO").toUpperCase() === "SIM";
  const numeroRegressoes = Number(item.p44_num_regressions || 0);
  const detalhe = String(item.p44_detalhe_contextual || "").trim();
  const acao = String(item.p44_acao_recomendada || "").trim();
  const primeiraData = formatarDataTexto(item.p44_first_valid_response_date) || "—";
  const possuiRespostaValida = primeiraData !== "—";
  const possuiResposta = Number(item.flag_envio_realizado || 0) === 1 || normalizarTexto(item.entrega_registrada) === "sim";
  const cabecalho = possuiRespostaValida
    ? ["Resposta válida preservada", "Histórico considerado"]
    : possuiResposta
      ? ["Resposta registrada", "Critérios obrigatórios pendentes"]
      : ["Envio pendente", "Nenhuma resposta válida registrada"];

  const valorDescritivo = valor => {
    const normalizado = String(valor || "NAO_INFORMADO").toUpperCase();
    if (normalizado === "SIM") return "Sim";
    if (normalizado === "NAO") return "Não";
    return "Não informado";
  };

  const toggle = `
    <button class="perfil-rs4-toggle perfil-p44-toggle" type="button" aria-expanded="false" aria-controls="perfil-p44-${codigoIbge}">
      <span>Ver detalhes</span><span aria-hidden="true">⌄</span>
    </button>`;
  const panel = `
    <div id="perfil-p44-${codigoIbge}" class="perfil-rs4-details perfil-p44-details" hidden>
      <p class="perfil-rs4-intro">${escaparHtml(regressao ? "Pontuação preservada com base em resposta válida anterior. Há resposta posterior incompleta registrada no histórico." : (detalhe || "A pontuação considera a primeira resposta plenamente válida registrada."))}</p>
      <h4>Informações da atividade 3.1.1</h4>
      <article class="perfil-rs4-card">
        <div><strong>${cabecalho[0]}</strong><span>${cabecalho[1]}</span></div>
        <dl>
          <div><dt>Prazo</dt><dd>30/04/2026</dd></div>
          <div><dt>Data da primeira resposta válida</dt><dd>${escaparHtml(primeiraData)}</dd></div>
          <div><dt>Pontuação</dt><dd>${formatarNumeroCurto(Number(item.pontuacao_estimada_prazo || 0))} / 2</dd></div>
          <div><dt>Regressão de evidência</dt><dd>${regressao ? `Sim — ${numeroRegressoes} registro(s) posterior(es)` : "Não"}</dd></div>
          <div><dt>Populações tradicionais/originárias</dt><dd>${valorDescritivo(item.p44_participacao_populacoes_tradicionais_originarias)}</dd></div>
          <div><dt>Sistema de Justiça</dt><dd>${valorDescritivo(item.p44_participacao_sistema_justica)}</dd></div>
          <div><dt>Segurança Pública</dt><dd>${valorDescritivo(item.p44_participacao_seguranca_publica)}</dd></div>
          <div><dt>Ação recomendada</dt><dd>${escaparHtml(acao || "Manter o acompanhamento técnico regular.")}</dd></div>
        </dl>
      </article>
    </div>`;
  return { toggle, panel };
}

function atualizarAcaoRecomendada(resumo, municipio) {
  const box = document.getElementById("perfil-acao-recomendada");
  if (!box) return;

  if (!resumo) {
    box.innerHTML = `
      <strong>Ação geral recomendada</strong>
      <p>Selecione um município para gerar a recomendação técnica.</p>
    `;
    return;
  }

  let titulo = `Ação geral recomendada para ${municipio}`;
  let texto = "Manter o acompanhamento técnico regular e monitorar novas atualizações da base.";

  if (resumo.naoEnviadas > 0 && resumo.foraPrazo > 0) {
    texto = "Priorizar as atividades ainda não enviadas com prazo vencido. O município deve ser orientado sobre o envio das evidências pendentes e o registro correto dos anexos.";
  } else if (resumo.ajustes > 0) {
    texto = "Acompanhar as atividades que precisam de correção. O município deve revisar os anexos, corrigir inconsistências e reenviar as evidências conforme orientação técnica.";
  } else if (resumo.naoEnviadas > 0) {
    texto = "Mobilizar o município para enviar as atividades ainda não apresentadas, com atenção aos prazos regulamentares.";
  } else if (resumo.retiradas > 0) {
    texto = "Verificar as atividades retiradas e confirmar com a equipe técnica se haverá regularização, substituição ou registro metodológico específico.";
  } else if (resumo.total > 0 && resumo.concluidas === resumo.total) {
    texto = "Município com todas as atividades disponíveis concluídas no recorte atual. Recomenda-se manter o monitoramento para eventuais novas validações ou atualizações.";
  }

  if (resumo.pontuacaoMaxima > 0) {
    texto += ` Pontuação estimada atual: ${formatarNumeroCurto(resumo.pontuacaoObtida)} de ${formatarNumeroCurto(resumo.pontuacaoMaxima)} pontos possíveis.`;
  }

  box.innerHTML = `
    <strong>${escaparHtml(titulo)}</strong>
    <p>${escaparHtml(texto)}</p>
  `;
}

function exportarPerfilCSV() {
  if (!dadosMunicipioAtual.length) {
    alert("Não há dados municipais para exportar.");
    return;
  }

  const primeiro = dadosMunicipioAtual[0];
  const municipio = obterMunicipio(primeiro);
  const uf = obterUF(primeiro);
  const resumo = calcularResumoMunicipio(dadosMunicipioAtual);

  const linhas = [
    [`Relatório de acompanhamento municipal — ${municipio} / ${uf}`],
    [`Com envio registrado`, formatarPercentualNumero(resumo.pctEnvio)],
    [`Pontuação estimada`, `${formatarNumeroCurto(resumo.pontuacaoObtida)} de ${formatarNumeroCurto(resumo.pontuacaoMaxima)}`],
    [`Percentual de pontuação`, formatarPercentualNumero(resumo.pctPontuacao)],
    [],
    [
      "UF",
      "Município",
      "Código IBGE",
      "Território",
      "Resultado Sistêmico",
      "Código da Atividade",
      "Atividade",
      "Prazo",
      "Data de entrega",
      "Situação da entrega",
      "Situação do prazo",
      "Pontuação obtida",
      "Pontuação máxima",
      "Anexo"
    ]
  ];

  dadosMunicipioAtual.forEach(item => {
    const ufLinha = obterUF(item);
    const codigoFonte = obterCodigoAtividade(item);
    const codigo = obterCodigoAtividadeApresentacao(item);
    const rsNumero = extrairNumeroResultado(campoResultado ? item[campoResultado] : "");
    const eixo1 = codigo === PERFIL_EIXO1_CODIGO;
    const resumoEixo1 = eixo1 ? resumosEixo1PorIbge.get(String(obterIdMunicipio(item))) : null;
    const pontuacao = eixo1 && resumoEixo1?.pontuacao_provisoria_eixo !== undefined
      ? { obtida: resumoEixo1.pontuacao_provisoria_eixo, maxima: 2 }
      : obterPontuacaoAtividade(item);

    linhas.push([
      ufLinha,
      obterMunicipio(item),
      obterIdMunicipio(item),
      formatarTerritorio(obterTerritorioUF(ufLinha)),
      rsNumero ? `RS ${rsNumero} — ${RS_NOMES[rsNumero] || ""}` : "Participação Cidadã & Gestão",
      eixo1 ? PERFIL_EIXO1_CODIGO : codigo,
      eixo1 ? PERFIL_EIXO1_TITULO : obterNomeAtividadeLimpo(item, codigoFonte),
      formatarDataTexto(obterPrazo(item)),
      resumoEixo1?.data_determinante ? formatarDataTexto(resumoEixo1.data_determinante) : (obterDataEnvioSegura(item) || ""),
      resumoEixo1?.situacao_operacional || inferirSituacaoOperacional(item),
      resumoEixo1?.situacao_prazo || obterSituacaoPrazo(item),
      pontuacao.obtida,
      pontuacao.maxima,
      textoAnexoCSV(item)
    ]);
  });

  baixarCSV(linhas, `perfil_municipio_${normalizarArquivo(municipio)}_${uf}.csv`);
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
  const codigoAtividade = obterCodigoAtividade(item);

  // Na camada canônica homologada, a situação consolidada prevalece sobre
  // flags legados que podem conservar o último TURNED_IN antes de um RETURNED.
  if (item["fonte_regra"] === "Camada canônica homologada" && codigoAtividade !== "4.2.2") {
    if (situacaoNormalizada === "entregue com ajuste solicitado") return "Enviada com ajuste pendente";
    if (situacaoNormalizada === "entregue e aguardando analise") return "Concluída";
    if (situacaoNormalizada === "ainda nao enviada") return "Não enviada";
    if (situacaoNormalizada === "retirada") return "Retirada";
  }

  // A Pesquisa 45 possui situações próprias de cobertura. Na camada canônica
  // homologada elas devem ser exibidas sem conversão para os estados da PCJ.
  if (
    codigoAtividade === "4.2.2" &&
    item["fonte_regra"] === "Camada canônica homologada" &&
    situacaoOriginal
  ) {
    return String(situacaoOriginal);
  }

  const estadoSubmissao = normalizarTexto(item["estado_submissao"]);
  const flagConcluida = Number(item["flag_concluida"] || 0);
  const flagEnvioRealizado = Number(item["flag_envio_realizado"] || 0);
  const flagDevolvidaAjuste = Number(item["flag_devolvida_ajuste"] || 0);
  const flagNaoEnviada = Number(item["flag_nao_enviada"] || 0);

  if (
    situacaoNormalizada === "concluida" ||
    situacaoNormalizada === "concluido" ||
    situacaoNormalizada.includes("concluid") ||
    flagConcluida === 1 ||
    estadoSubmissao === "turned_in"
  ) {
    return "Concluída";
  }

  if (
    situacaoNormalizada === "enviada com ajuste pendente" ||
    situacaoNormalizada === "envio com ajuste pendente" ||
    situacaoNormalizada === "ajuste pendente" ||
    situacaoNormalizada.includes("ajuste pendente") ||
    situacaoNormalizada.includes("devolvida") ||
    situacaoNormalizada.includes("reenvio") ||
    flagDevolvidaAjuste === 1 ||
    estadoSubmissao === "returned"
  ) {
    return "Enviada com ajuste pendente";
  }

  if (
    situacaoNormalizada === "retirada" ||
    situacaoNormalizada.includes("retirada") ||
    estadoSubmissao === "reclaimed_by_student"
  ) {
    return "Retirada";
  }

  if (
    situacaoNormalizada === "nao enviada" ||
    situacaoNormalizada === "nao enviado" ||
    situacaoNormalizada.includes("nao enviada") ||
    situacaoNormalizada.includes("nao enviado") ||
    situacaoNormalizada.includes("pendente") ||
    situacaoNormalizada.includes("atribuida") ||
    situacaoNormalizada.includes("atribuido") ||
    situacaoNormalizada.includes("nao iniciada") ||
    situacaoNormalizada.includes("nao iniciado") ||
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

  const prazo = obterPrazo(item);
  const dataPrazo = converterParaData(prazo);
  const situacaoEntrega = inferirSituacaoOperacional(item);

  if (!dataPrazo) return "Sem prazo";

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  if (situacaoEntrega === "Não enviada") {
    return dataPrazo < hoje ? "Fora do prazo" : "No prazo";
  }

  return "No prazo";
}

function obterPontuacaoAtividade(item) {
  const maxima = obterNumeroSeguro(
    campoPontuacaoMaxima && item[campoPontuacaoMaxima] !== undefined
      ? item[campoPontuacaoMaxima]
      : item["pontuacao_maxima"]
  );

  const temOficial = normalizarTexto(
    campoTemPontuacaoOficial ? item[campoTemPontuacaoOficial] : item["tem_pontuacao_oficial"]
  );

  const pontuacaoOficial = obterNumeroSeguro(
    campoPontuacaoOficial && item[campoPontuacaoOficial] !== undefined
      ? item[campoPontuacaoOficial]
      : item["pontuacao_oficial_pcj"]
  );

  const pontuacaoFinal = obterNumeroSeguro(
    campoPontuacaoFinal && item[campoPontuacaoFinal] !== undefined
      ? item[campoPontuacaoFinal]
      : item["pontuacao_final_estimativa"]
  );

  const pontuacaoMonitoramento = obterNumeroSeguro(
    campoPontuacaoMonitoramento && item[campoPontuacaoMonitoramento] !== undefined
      ? item[campoPontuacaoMonitoramento]
      : item["pontuacao_monitoramento"]
  );

  const situacao = inferirSituacaoOperacional(item);
  const situacaoPrazoBruta = normalizarTexto(campoSituacaoPrazo ? item[campoSituacaoPrazo] : item["situacao_prazo"]);
  const usaRegraCanonica = item["fonte_regra"] === "Camada canônica homologada";
  const usaRegraP44Homologada = String(item["p44_status_contrato"] || "") === "P44_311_SCORING_READY";
  const pontuacaoCanonica = obterNumeroSeguro(item["pontuacao_estimada_prazo"]);

  let obtida = NaN;
  let origem = "Pontuação estimada de monitoramento";

  if (usaRegraCanonica) {
    obtida = pontuacaoCanonica;
    origem = !isNaN(pontuacaoCanonica)
      ? (usaRegraP44Homologada
        ? "Pontuação homologada da Pesquisa 44 — primeira resposta plenamente válida"
        : "Pontuação estimada pelo prazo — validação do parceiro pendente")
      : "Estimativa indisponível";
  } else if (temOficial === "sim" && !isNaN(pontuacaoOficial)) {
    obtida = pontuacaoOficial;
    origem = "Pontuação oficial da PCJ";
  } else if (
    situacao === "Enviada com ajuste pendente" &&
    situacaoPrazoBruta.includes("envio no prazo") &&
    maxima > 0
  ) {
    obtida = maxima;
    origem = "provisoria_envio_no_prazo_com_correcao";
  } else if (
    situacao === "Enviada com ajuste pendente" &&
    (
      situacaoPrazoBruta.includes("fora do prazo") ||
      situacaoPrazoBruta.includes("prazo vencido") ||
      situacaoPrazoBruta.includes("atrasad")
    ) &&
    maxima > 0
  ) {
    obtida = !isNaN(pontuacaoFinal)
      ? pontuacaoFinal
      : !isNaN(pontuacaoMonitoramento)
        ? pontuacaoMonitoramento
        : Math.min(1, maxima);

    origem = "provisoria_envio_fora_do_prazo_com_correcao";
  } else if (!isNaN(pontuacaoFinal)) {
    obtida = pontuacaoFinal;
    origem = campoOrigemPontuacao && item[campoOrigemPontuacao]
      ? String(item[campoOrigemPontuacao])
      : "Pontuação final estimada";
  } else if (!isNaN(pontuacaoMonitoramento)) {
    obtida = pontuacaoMonitoramento;
    origem = "Pontuação estimada de monitoramento";
  }

  return {
    obtida: isNaN(obtida) ? null : obtida,
    maxima: isNaN(maxima) ? 0 : maxima,
    origem,
    disponivel: !isNaN(obtida)
  };
}

function obterCriterioPontuacao(item, pontuacao) {
  const criterioBase = campoTipoPontuacao && item[campoTipoPontuacao]
    ? String(item[campoTipoPontuacao])
    : "";

  const situacao = inferirSituacaoOperacional(item);
  const situacaoPrazoBruta = normalizarTexto(campoSituacaoPrazo ? item[campoSituacaoPrazo] : item["situacao_prazo"]);

  if (!pontuacao.disponivel) {
    return item["motivo_sem_estimativa"] || "Estimativa indisponível — verificar evidência temporal.";
  }

  if (pontuacao.origem === "provisoria_envio_no_prazo_com_correcao") {
    return `${formatarPontosTexto(pontuacao.obtida)} provisório(s) — envio inicial no prazo com correção pendente`;
  }

  if (pontuacao.origem === "provisoria_envio_fora_do_prazo_com_correcao") {
    return `${formatarPontosTexto(pontuacao.obtida)} provisório(s) — envio fora do prazo com correção pendente`;
  }

  if (
    situacao === "Enviada com ajuste pendente" &&
    situacaoPrazoBruta.includes("envio no prazo") &&
    pontuacao.maxima > 0
  ) {
    return `${formatarPontosTexto(pontuacao.obtida)} provisório(s) — envio inicial no prazo com correção pendente`;
  }

  if (
    situacao === "Enviada com ajuste pendente" &&
    (
      situacaoPrazoBruta.includes("fora do prazo") ||
      situacaoPrazoBruta.includes("prazo vencido") ||
      situacaoPrazoBruta.includes("atrasad")
    )
  ) {
    return `${formatarPontosTexto(pontuacao.obtida)} provisório(s) — envio fora do prazo com correção pendente`;
  }

  if (criterioBase) return criterioBase;
  if (pontuacao.origem) return pontuacao.origem;

  if (situacao === "Não enviada") return "0 ponto — ainda não enviada";
  if (situacao === "Concluída") return `${formatarPontosTexto(pontuacao.obtida)} — entrega concluída`;
  if (situacao === "Enviada com ajuste pendente") return `${formatarPontosTexto(pontuacao.obtida)} provisório(s) — correção pendente`;
  if (situacao === "Retirada") return "0 ponto — atividade retirada";

  return "Critério não informado";
}

function formatarPontosTexto(valor) {
  const numero = Number(valor || 0);
  const texto = formatarNumeroCurto(numero);

  return numero === 1 ? `${texto} ponto` : `${texto} pontos`;
}

function obterUF(item) {
  if (campoUF && item[campoUF]) return String(item[campoUF]).trim();
  return obterValorCampo(item, ["uf", "UF", "sigla_uf", "estado"]);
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

function obterNomeAtividadeLimpo(item, codigo) {
  const nome = campoAtividade && item[campoAtividade] ? String(item[campoAtividade]).trim() : "";
  const limpo = limparNomeAtividade(nome);

  return removerNumeroDoComeco(limpo, codigo);
}

function obterPrazo(item) {
  if (campoPrazo && item[campoPrazo]) return item[campoPrazo];

  return obterValorCampo(item, ["prazo_atividade", "prazo", "data_prazo", "data_limite", "deadline"]);
}

function obterDataEnvioSegura(item) {
  const situacao = inferirSituacaoOperacional(item);

  if (situacao === "Não enviada" || situacao === "Retirada") return "";

  if (campoDataEnvio && item[campoDataEnvio]) {
    return formatarDataTexto(item[campoDataEnvio]);
  }

  return "";
}

function obterCodigoAtividadeApresentacao(item) {
  const codigo = obterCodigoAtividade(item);
  return codigo === "4.2.2" ? PERFIL_EIXO1_CODIGO : codigo;
}

function houveEnvioReal(item) {
  const flagEnvio = String(item.flag_envio_realizado ?? "").trim().toLowerCase();
  if (["1", "true", "sim", "yes"].includes(flagEnvio)) return true;

  const estadoOriginal = String(
    item.estado_submissao_consolidado
    || item.estado_submissao
    || item.submission_state
    || item.status_submissao
    || ""
  ).trim().toUpperCase();

  if (["TURNED_IN", "RETURNED", "SUBMITTED"].includes(estadoOriginal)) return true;

  const estadoNormalizado = normalizarTexto(estadoOriginal);
  return estadoNormalizado.includes("turned")
    || estadoNormalizado.includes("return")
    || estadoNormalizado.includes("submit")
    || estadoNormalizado.includes("entreg");
}

function obterDataEnvioBruta(item) {
  if (!houveEnvioReal(item)) return "";

  if (campoDataEnvio && item[campoDataEnvio]) {
    return item[campoDataEnvio];
  }

  return obterValorCampo(item, [
    "data_atualizacao_submissao",
    "data_envio",
    "data_entrega",
    "data_submissao",
    "submitted_at"
  ]);
}

function temDataEnvioBruta(item) {
  const valorData = obterDataEnvioBruta(item);
  const texto = String(valorData || "").trim();
  return !!texto && texto !== "None" && texto !== "null" && texto !== "--";
}

function obterNumeroAnexos(item) {
  if (item["numero_anexos"] !== undefined && item["numero_anexos"] !== null) {
    return obterNumeroSeguro(item["numero_anexos"]);
  }

  if (item["flag_tem_anexo"] !== undefined) {
    return Number(item["flag_tem_anexo"]) === 1 ? 1 : 0;
  }

  if (campoAnexo && item[campoAnexo] !== undefined && item[campoAnexo] !== null) {
    const valor = item[campoAnexo];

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

function obterResumoAnexo(item) {
  const situacao = inferirSituacaoOperacional(item);
  let numeroAnexos = obterNumeroAnexos(item);

  if (situacao === "Não enviada") {
    return `<span class="perfil-empty-anexo">—</span>`;
  }

  if (numeroAnexos === 0) {
    numeroAnexos = obterQuantidadeLinksArquivosDiretos(item);
  }

  if (numeroAnexos === 0) {
    return `<span class="perfil-empty-anexo">—</span>`;
  }

  const texto = numeroAnexos === 1 ? "1 arquivo" : `${numeroAnexos} arquivos`;

  return `<span class="perfil-anexo-chip perfil-anexo-quantidade">${escaparHtml(texto)}</span>`;
}

function obterQuantidadeLinksArquivosDiretos(item) {
  const linksDiretos = campoLinksArquivos && item[campoLinksArquivos]
    ? String(item[campoLinksArquivos])
    : String(item.links_arquivos || "");

  if (!linksDiretos.trim()) return 0;

  return linksDiretos
    .split(/[,;|\n]+/)
    .map(link => link.trim())
    .filter(link => link && link !== "None" && link !== "null").length;
}

function obterAlertaConsistenciaEntrega(item) {
  const alertaConsolidado = obterAlertaConsolidadoEntrega(item);
  if (alertaConsolidado !== null) return alertaConsolidado;

  const situacao = inferirSituacaoOperacional(item);
  const temData = temDataEnvioBruta(item);
  const numeroAnexos = obterNumeroAnexos(item);

  if (ehDevolucaoParaAjuste(item) || ehNaoEnviadaOuEmElaboracao(item)) {
    return "";
  }

  if (situacao === "Não enviada" && temData) {
    return "Verificar: há data de envio, mas a situação está como não enviada";
  }

  if (numeroAnexos > 0 && !temData && houveEnvioReal(item)) {
    return "Verificar: há anexo, mas não há data de envio";
  }

  return "";
}

function obterAlertaConsolidadoEntrega(item) {
  const alerta = String(item.alerta_verificacao_dados ?? "").trim().toLowerCase();
  const mensagem = String(item.mensagem_verificacao_dados ?? "").trim();

  if (!alerta && !mensagem) return null;
  if (["1", "true", "sim", "yes"].includes(alerta) && mensagem) return mensagem;
  return "";
}

function ehNaoEnviadaOuEmElaboracao(item) {
  const estadoOriginal = String(
    item.estado_submissao_consolidado
    || item.estado_submissao
    || item.submission_state
    || item.status_submissao
    || ""
  ).trim().toUpperCase();

  return ["NEW", "CREATED"].includes(estadoOriginal);
}

function ehDevolucaoParaAjuste(item) {
  const flagDevolvida = String(item.flag_devolvida_ajuste ?? "").trim().toLowerCase();
  if (["1", "1.0", "true", "sim", "yes"].includes(flagDevolvida)) return true;

  const estadoOriginal = String(
    item.estado_submissao_consolidado
    || item.estado_submissao
    || item.submission_state
    || item.status_submissao
    || ""
  ).trim().toUpperCase();

  return estadoOriginal === "RETURNED";
}

function renderizarAlertaConsistenciaPerfil(mensagem) {
  if (!mensagem) return "";

  return `
    <span class="data-quality-alert" title="${escaparHtml(mensagem)}">
      Verificar dados
    </span>
  `;
}

function obterLinksAnexos(item) {
  const linksDiretos = campoLinksArquivos && item[campoLinksArquivos]
    ? String(item[campoLinksArquivos])
    : "";

  const linkSubmissao = campoLinkSubmissao && item[campoLinkSubmissao]
    ? String(item[campoLinkSubmissao])
    : "";

  const links = [];

  if (linksDiretos && linksDiretos !== "None") {
    linksDiretos
      .split(/[,;|\n]+/)
      .map(link => link.trim())
      .filter(link => link.startsWith("http"))
      .forEach(link => links.push(link));
  }

  if (!links.length && linkSubmissao && linkSubmissao.startsWith("http")) {
    links.push(linkSubmissao);
  }

  return [...new Set(links)];
}

function textoAnexoCSV(item) {
  const numeroAnexos = obterNumeroAnexos(item);
  const nomesArquivos = item["nomes_arquivos"];

  if (numeroAnexos === 0) return "Nenhum anexo";

  if (nomesArquivos) {
    return String(nomesArquivos).trim();
  }

  if (numeroAnexos === 1) return "1 anexo";

  return `${numeroAnexos} anexos`;
}

function obterTerritorioUF(uf) {
  return TERRITORIOS_UF[uf] || "";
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

function obterNumeroSeguro(valor) {
  if (valor === undefined || valor === null || valor === "" || valor === "None") return NaN;

  const numero = Number(valor);

  return isNaN(numero) ? NaN : numero;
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

function formatarDataTexto(valor) {
  if (!valor) return "";

  const data = converterParaData(valor);

  if (!data) return String(valor);

  return data.toLocaleDateString("pt-BR");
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

function montarRotuloAtividade(codigo, nome) {
  const nomeLimpo = limparNomeAtividade(nome);
  const codigoLimpo = codigo || extrairNumeroAtividade(nomeLimpo);

  if (codigoLimpo === PERFIL_EIXO1_CODIGO) {
    return `Eixo 1 — ${PERFIL_EIXO1_TITULO}`;
  }

  if (codigoLimpo) {
    return `${codigoLimpo} — ${removerNumeroDoComeco(nomeLimpo, codigoLimpo)}`;
  }

  return nomeLimpo;
}

function limparRotuloResultado(valor) {
  if (!valor && valor !== 0) return "Resultado Sistêmico";

  const texto = String(valor).trim();
  const numero = extrairNumeroResultado(texto);

  if (numero && RS_NOMES[numero]) {
    return `RS ${numero} — ${RS_NOMES[numero]}`;
  }

  if (normalizarTexto(texto).includes("gestao")) {
    return "Participação Cidadã & Gestão";
  }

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

function classeSituacao(situacao) {
  const situacaoNorm = normalizarTexto(situacao);
  if (situacao === "Concluída") return "perfil-status-concluida";
  if (situacaoNorm.includes("meta alcancada")) return "perfil-status-concluida";
  if (situacao === "Enviada com ajuste pendente") return "perfil-status-ajuste";
  if (situacaoNorm === "em andamento") return "perfil-status-ajuste";
  if (situacao === "Não enviada") return "perfil-status-nao";
  if (situacaoNorm === "nao iniciada") return "perfil-status-nao";
  return "perfil-status-retirada";
}

function rotuloSituacao(situacao) {
  if (situacao === "Enviada com ajuste pendente") return "Entregue com ajuste solicitado";
  if (situacao === "Não enviada") return "Ainda não enviada";
  return situacao;
}

function formatarTerritorio(territorio) {
  if (territorio === "SAB") return "Território Semiárido";
  if (territorio === "TAM") return "Território Amazônico";
  return territorio || "Território não definido";
}

function obterCorRS(rsNumero, resultadoBruto = "") {
  if (rsNumero && RS_CORES[rsNumero]) return RS_CORES[rsNumero];

  if (normalizarTexto(resultadoBruto).includes("gestao")) {
    return "#006B63";
  }

  return "#1CABE2";
}

function obterValorSelect(id) {
  const campo = document.getElementById(id);
  return campo ? campo.value : "";
}

function formatarPercentualInteiro(valor) {
  return `${Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  })}%`;
}

function formatarPercentualNumero(valor) {
  return `${Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })}%`;
}

function formatarNumeroCurto(valor) {
  if (valor === null || valor === undefined || valor === "") return "—";
  const numero = Number(valor || 0);

  if (Number.isInteger(numero)) {
    return numero.toLocaleString("pt-BR", {
      maximumFractionDigits: 0
    });
  }

  return numero.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
}

function normalizarTexto(valor) {
  if (!valor) return "";

  return String(valor)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function normalizarArquivo(valor) {
  return normalizarTexto(valor)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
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

carregarPerfilMunicipio();
