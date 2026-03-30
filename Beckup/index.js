const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  REST,
  Routes,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionFlagsBits
} = require('discord.js');
const fs = require('fs');
const path = require('path');

const TOKEN = 'COLE_SEU_TOKEN_AQUI';
const CLIENT_ID = '1487153410531791080';
const GUILD_ID = '548708776979595304';
const RANKING_CHANNEL_ID = '1487110289098019098';
const ENVIO_CHANNEL_ID = '1487110334983442723';
const ANALISE_CHANNEL_ID = '1487110357217579128';
const LOADOUTS_CHANNEL_ID = '1487110398082813983';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const DB_PATH = path.join(__dirname, 'db.json');

// =============================
// CONFIG DE ARMAS
// =============================
const ARMAS_CONFIG = {
  FUZIL: [
    'MCX LT', 'MK47', 'KC17', 'K437', 'CI-19', 'AS Val', 'CAR-15', 'PTR-32',
    'G3', 'SCAR-H', 'AK-12', 'SG552', 'M7', 'AUG', 'M16A4', 'K416',
    'ASh-12', 'AKS-74', 'QBZ95-1', 'AKM', 'M4A1'
  ],
  SMG: [
    'MK4', 'QCQ-171', 'MP7', 'VITYAZ', 'SR-3M', 'SMG-45',
    'BIZON', 'UZI', 'VECTOR', 'P90', 'MPS'
  ],
  ESCOPETA: [
    'FS-12', 'CANO DUPLO 725', 'M870', 'S12K', 'M1014'
  ],
  LMG: [
    'QBJ-201', 'M250', 'M249', 'PKM'
  ],
  MR: [
    'FUZIL DE AÇÃO DE ALAVANCA', 'PSG-1', 'SR9', 'SR-25',
    'SKS', 'M14', 'SVD', 'VSS', 'MINI-14'
  ],
  SR: [
    'AWM', 'M700', 'R93', 'SV-98'
  ],
  PISTOLA: [
    'M1911', 'G17', '93R', 'G18', 'DESERT EAGLE', 'REVOLVER .357', 'QSZ-92G'
  ],
  'ARMA ESPECIAL': [
    'ARCO COMPOSTO'
  ]
};

const CATEGORIAS = Object.keys(ARMAS_CONFIG);

// =============================
// DB
// =============================
function criarDBPadrao() {
  return {
    builds: [],
    confirmacoesPendentes: {},
    rankingMessageId: null,
    envioMessageId: null,
    metaMessageId: null,
    metaChannelId: null,
    pendentesAprovacao: {},
    aguardandoImagemAprovacao: {},
    temporadaAtual: {
      nome: 'Temporada 1',
      iniciadaEm: Date.now()
    },
    historicoTemporadas: []
  };
}

function carregarDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const dbPadrao = criarDBPadrao();
      fs.writeFileSync(DB_PATH, JSON.stringify(dbPadrao, null, 2), 'utf8');
      return dbPadrao;
    }

    const conteudo = fs.readFileSync(DB_PATH, 'utf8');
    const db = JSON.parse(conteudo);
    const padrao = criarDBPadrao();

    return {
      builds: Array.isArray(db.builds) ? db.builds : [],
      confirmacoesPendentes:
        db.confirmacoesPendentes && typeof db.confirmacoesPendentes === 'object'
          ? db.confirmacoesPendentes
          : {},
      rankingMessageId:
        typeof db.rankingMessageId === 'string' || db.rankingMessageId === null
          ? db.rankingMessageId
          : null,
      envioMessageId:
        typeof db.envioMessageId === 'string' || db.envioMessageId === null
          ? db.envioMessageId
          : null,
      metaMessageId:
        typeof db.metaMessageId === 'string' || db.metaMessageId === null
          ? db.metaMessageId
          : null,
      metaChannelId:
        typeof db.metaChannelId === 'string' || db.metaChannelId === null
          ? db.metaChannelId
          : null,
      pendentesAprovacao:
        db.pendentesAprovacao && typeof db.pendentesAprovacao === 'object'
          ? db.pendentesAprovacao
          : {},
      aguardandoImagemAprovacao:
        db.aguardandoImagemAprovacao && typeof db.aguardandoImagemAprovacao === 'object'
          ? db.aguardandoImagemAprovacao
          : {},
      temporadaAtual:
        db.temporadaAtual && typeof db.temporadaAtual === 'object'
          ? {
              nome: typeof db.temporadaAtual.nome === 'string' && db.temporadaAtual.nome.trim()
                ? db.temporadaAtual.nome
                : padrao.temporadaAtual.nome,
              iniciadaEm: typeof db.temporadaAtual.iniciadaEm === 'number'
                ? db.temporadaAtual.iniciadaEm
                : padrao.temporadaAtual.iniciadaEm
            }
          : padrao.temporadaAtual,
      historicoTemporadas: Array.isArray(db.historicoTemporadas) ? db.historicoTemporadas : []
    };
  } catch (error) {
    console.error('Erro ao carregar db.json:', error);
    const dbPadrao = criarDBPadrao();
    fs.writeFileSync(DB_PATH, JSON.stringify(dbPadrao, null, 2), 'utf8');
    return dbPadrao;
  }
}

let {
  builds,
  confirmacoesPendentes,
  rankingMessageId,
  envioMessageId,
  metaMessageId,
  metaChannelId,
  pendentesAprovacao,
  aguardandoImagemAprovacao,
  temporadaAtual,
  historicoTemporadas
} = carregarDB();

function salvarDB() {
  fs.writeFileSync(
    DB_PATH,
    JSON.stringify({
      builds,
      confirmacoesPendentes,
      rankingMessageId,
      envioMessageId,
      metaMessageId,
      metaChannelId,
      pendentesAprovacao,
      aguardandoImagemAprovacao,
      temporadaAtual,
      historicoTemporadas
    }, null, 2),
    'utf8'
  );
}

const fluxosEnvio = {};

// =============================
// COMANDOS
// =============================
const commands = [
  new SlashCommandBuilder()
    .setName('ranking_setup')
    .setDescription('Cria ou recria a mensagem fixa do ranking')
    .toJSON(),

  new SlashCommandBuilder()
    .setName('envio_setup')
    .setDescription('Cria ou recria a mensagem fixa do canal ENVIE SEU LOADOUT')
    .toJSON(),

  new SlashCommandBuilder()
    .setName('meta_setup')
    .setDescription('Cria ou recria a mensagem fixa do META no canal atual')
    .toJSON(),

  new SlashCommandBuilder()
    .setName('meta')
    .setDescription('Ver meta por categoria e arma')
    .toJSON(),

  new SlashCommandBuilder()
    .setName('nova_temporada')
    .setDescription('Encerra a temporada atual e inicia uma nova')
    .addStringOption(opt =>
      opt
        .setName('nome')
        .setDescription('Nome da nova temporada')
        .setRequired(true)
    )
    .toJSON()
];

const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );
  console.log('✅ Comandos registrados');
})();

// =============================
// HELPERS
// =============================
function parseCodigoCompleto(texto) {
  const partes = texto.split('-').map(p => p.trim());
  if (partes.length < 3) return null;

  const codigoFinal = partes[partes.length - 1];
  const modo = partes[partes.length - 2];
  const identificacao = partes.slice(0, partes.length - 2).join('-');

  if (!identificacao || !modo || !codigoFinal) return null;
  return { identificacao, modo, codigoFinal };
}

function similaridade(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let iguais = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) iguais++;
  }
  return iguais / a.length;
}

function gerarIdCurto() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function getImagemBuild(build) {
  return build.imagemUrl || 'https://via.placeholder.com/800x400?text=DELTA+FORCE+BUILD';
}

function medalha(index) {
  if (index === 0) return '🥇';
  if (index === 1) return '🥈';
  if (index === 2) return '🥉';
  return `#${index + 1}`;
}

function chunkArray(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function getCategoriaByIndex(index) {
  return CATEGORIAS[index] || null;
}

function getArmaByIndex(categoria, index) {
  const armas = ARMAS_CONFIG[categoria] || [];
  return armas[index] || null;
}

function getTier(build) {
  if (build.pontos >= 15) return { nome: 'S-TIER', emoji: '🔥', cor: 0xff3b30 };
  if (build.pontos >= 10) return { nome: 'A-TIER', emoji: '⚡', cor: 0xff9500 };
  if (build.pontos >= 5) return { nome: 'B-TIER', emoji: '💠', cor: 0x5b8cff };
  return { nome: 'C-TIER', emoji: '🧪', cor: 0x34c759 };
}

function formatarData(ts) {
  try {
    return new Date(ts).toLocaleString('pt-BR');
  } catch {
    return 'Data inválida';
  }
}

// =============================
// ESTATÍSTICAS
// =============================
function getTopPlayers(limit = 10) {
  const mapa = new Map();
  for (const build of builds) {
    if (!mapa.has(build.user)) {
      mapa.set(build.user, { userId: build.user, username: build.username, pontos: 0 });
    }
    mapa.get(build.user).pontos += build.pontos;
  }
  return [...mapa.values()].sort((a, b) => b.pontos - a.pontos).slice(0, limit);
}

function getTopBuilds(limit = 10) {
  return [...builds].sort((a, b) => b.pontos - a.pontos).slice(0, limit);
}

function getBuildDestaque() {
  return [...builds].sort((a, b) => b.pontos - a.pontos)[0] || null;
}

function getArmaMaisCurtida() {
  const mapa = new Map();
  for (const build of builds) {
    if (!mapa.has(build.arma)) mapa.set(build.arma, 0);
    mapa.set(build.arma, mapa.get(build.arma) + build.pontos);
  }

  let melhor = null;
  for (const [arma, total] of mapa.entries()) {
    if (!melhor || total > melhor.total) melhor = { arma, total };
  }
  return melhor;
}

function getArmaMaisEnviada() {
  const mapa = new Map();
  for (const build of builds) {
    if (!mapa.has(build.arma)) mapa.set(build.arma, 0);
    mapa.set(build.arma, mapa.get(build.arma) + 1);
  }

  let melhor = null;
  for (const [arma, total] of mapa.entries()) {
    if (!melhor || total > melhor.total) melhor = { arma, total };
  }
  return melhor;
}

function getArmaMaisAprovada() {
  const mapa = new Map();
  for (const build of builds) {
    if (!mapa.has(build.arma)) mapa.set(build.arma, 0);
    mapa.set(build.arma, mapa.get(build.arma) + 1);
  }

  let melhor = null;
  for (const [arma, total] of mapa.entries()) {
    if (!melhor || total > melhor.total) melhor = { arma, total };
  }
  return melhor;
}

function getTopBuildsByCategoriaArma(categoria, arma, limit = 5) {
  return builds
    .filter(b => b.categoria === categoria && b.arma === arma)
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, limit)
    .map((b, i) => ({
      tipo: 'TOP',
      rank: i + 1,
      build: b
    }));
}

function getNovidadesByCategoriaArma(categoria, arma, limit = 2) {
  return builds
    .filter(b => b.categoria === categoria && b.arma === arma)
    .sort((a, b) => (b.aprovadoEm || 0) - (a.aprovadoEm || 0))
    .slice(0, limit)
    .map((b, i) => ({
      tipo: 'NOVIDADE',
      rank: i + 1,
      build: b
    }));
}

function gerarResumoTemporada(listaBuilds) {
  const topPlayersMap = new Map();
  const armaCurtidaMap = new Map();
  const armaEnviadaMap = new Map();

  for (const build of listaBuilds) {
    if (!topPlayersMap.has(build.user)) {
      topPlayersMap.set(build.user, {
        username: build.username,
        pontos: 0
      });
    }
    topPlayersMap.get(build.user).pontos += build.pontos;

    if (!armaCurtidaMap.has(build.arma)) armaCurtidaMap.set(build.arma, 0);
    armaCurtidaMap.set(build.arma, armaCurtidaMap.get(build.arma) + build.pontos);

    if (!armaEnviadaMap.has(build.arma)) armaEnviadaMap.set(build.arma, 0);
    armaEnviadaMap.set(build.arma, armaEnviadaMap.get(build.arma) + 1);
  }

  const topPlayers = [...topPlayersMap.entries()]
    .map(([userId, dados]) => ({ userId, ...dados }))
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 10);

  const topBuild = [...listaBuilds].sort((a, b) => b.pontos - a.pontos)[0] || null;

  let armaMaisCurtida = null;
  for (const [arma, total] of armaCurtidaMap.entries()) {
    if (!armaMaisCurtida || total > armaMaisCurtida.total) {
      armaMaisCurtida = { arma, total };
    }
  }

  let armaMaisEnviada = null;
  for (const [arma, total] of armaEnviadaMap.entries()) {
    if (!armaMaisEnviada || total > armaMaisEnviada.total) {
      armaMaisEnviada = { arma, total };
    }
  }

  return {
    totalBuilds: listaBuilds.length,
    topPlayers,
    topBuild,
    armaMaisCurtida,
    armaMaisEnviada
  };
}

// =============================
// TEMPORADA
// =============================
function iniciarNovaTemporada(nomeNovaTemporada) {
  const agora = Date.now();

  const temporadaEncerrada = {
    id: gerarIdCurto(),
    nome: temporadaAtual.nome,
    iniciadaEm: temporadaAtual.iniciadaEm,
    encerradaEm: agora,
    resumo: gerarResumoTemporada(builds),
    builds: [...builds]
  };

  historicoTemporadas.unshift(temporadaEncerrada);

  builds = [];
  confirmacoesPendentes = {};
  pendentesAprovacao = {};
  aguardandoImagemAprovacao = {};

  temporadaAtual = {
    nome: nomeNovaTemporada,
    iniciadaEm: agora
  };

  salvarDB();
}

// =============================
// EMBEDS
// =============================
function criarEmbedBuild(build) {
  const tier = getTier(build);

  return new EmbedBuilder()
    .setTitle(`${tier.emoji} ${build.nome}`)
    .setDescription(
`📊 **Build registrada**

**Categoria:** ${build.categoria}
**Arma:** ${build.arma}
**Modo:** ${build.modo}
**Tier:** ${tier.nome}

**Código completo:** 
\`${build.fullCodigo}\``)
    .setColor(tier.cor)
    .setImage(getImagemBuild(build))
    .setFooter({ text: `Por ${build.username}` });
}

function criarEmbedRanking() {
  const topPlayers = getTopPlayers(10);
  const topBuilds = getTopBuilds(10);
  const destaque = getBuildDestaque();
  const armaMaisCurtida = getArmaMaisCurtida();
  const armaMaisEnviada = getArmaMaisEnviada();
  const armaMaisAprovada = getArmaMaisAprovada();

  const textoPlayers = topPlayers.length
    ? topPlayers.map((p, i) => `${medalha(i)} **${p.username}** — ${p.pontos} 👍`).join('\n')
    : 'Nenhum jogador pontuou ainda.';

  const textoBuilds = topBuilds.length
    ? topBuilds.map((b, i) => `${medalha(i)} **${b.nome}** — ${b.pontos} 👍`).join('\n')
    : 'Nenhuma build recebeu curtidas ainda.';

  const destaqueTexto = destaque
    ? `🔥 **${destaque.nome}**\n🔫 ${destaque.arma}\n👤 ${destaque.username}\n👍 ${destaque.pontos}`
    : 'Nenhuma build destaque ainda.';

  const armaCurtidaTexto = armaMaisCurtida
    ? `🔫 **${armaMaisCurtida.arma}** — ${armaMaisCurtida.total} 👍`
    : '🔫 Sem dados';

  const armaEnviadaTexto = armaMaisEnviada
    ? `📦 **${armaMaisEnviada.arma}** — ${armaMaisEnviada.total} envios`
    : '📦 Sem dados';

  const armaAprovadaTexto = armaMaisAprovada
    ? `✅ **${armaMaisAprovada.arma}** — ${armaMaisAprovada.total} aprovadas`
    : '✅ Sem dados';

  return new EmbedBuilder()
    .setTitle(`🏆 Ranking da ${temporadaAtual.nome}`)
    .setDescription(
`**👑 Top Players**
${textoPlayers}

━━━━━━━━━━━━━━━

**🔫 Top Builds**
${textoBuilds}

━━━━━━━━━━━━━━━

**🌟 Build Destaque**
${destaqueTexto}

━━━━━━━━━━━━━━━

**📊 Estatísticas da Temporada**
${armaCurtidaTexto}
${armaEnviadaTexto}
${armaAprovadaTexto}

📅 Início da temporada: ${formatarData(temporadaAtual.iniciadaEm)}

🔄 Atualizado automaticamente quando alguém curte uma build.`)
    .setColor(0xffcc00)
    .setFooter({ text: 'DF EXTREME BOT' });
}

function criarEmbedEnvio() {
  return new EmbedBuilder()
    .setTitle(`📦 ENVIE SEU LOADOUT • ${temporadaAtual.nome}`)
    .setDescription(
`Clique no botão abaixo para enviar sua build.

**Fluxo do envio:**
• Escolher categoria
• Escolher arma
• Informar nome da build
• Informar código completo

⚠️ A build será enviada para análise antes de entrar na lista pública.`)
    .setColor(0x00b0f4)
    .setFooter({ text: 'DF EXTREME BOT' });
}

function criarEmbedMetaHome() {
  return new EmbedBuilder()
    .setTitle(`🔥 META • ${temporadaAtual.nome}`)
    .setDescription('Clique no botão abaixo para abrir o menu do meta.')
    .setColor(0x5b8cff)
    .setFooter({ text: 'DF EXTREME BOT' });
}

function criarEmbedMetaCarrossel(categoria, arma, item, atual, total, modoLista) {
  const build = item.build;
  const tier = getTier(build);

  let titulo = '';
  let selo = '';

  if (modoLista === 'top') {
    titulo = `🔥 Meta • ${arma}`;
    if (item.rank === 1) selo = '🥇 TOP 1';
    else if (item.rank === 2) selo = '🥈 TOP 2';
    else if (item.rank === 3) selo = '🥉 TOP 3';
    else selo = `🏅 TOP ${item.rank}`;
  } else {
    titulo = `🆕 Novidade • ${arma}`;
    selo = `🆕 NOVIDADE ${atual + 1}`;
  }

  return new EmbedBuilder()
    .setTitle(titulo)
    .setDescription(
`**Categoria:** ${categoria}
**Selo:** ${selo}
**Tier:** ${tier.emoji} ${tier.nome}

**Build:** ${build.nome}
**Criador:** ${build.username}
**Modo:** ${build.modo}
**Curtidas:** 👍 ${build.pontos}

**Código completo:**
\`${build.fullCodigo}\``)
    .setColor(tier.cor)
    .setImage(getImagemBuild(build))
    .setFooter({ text: `${atual + 1}/${total} • ${modoLista === 'top' ? 'Top Meta' : 'Novidades'} • ${temporadaAtual.nome}` });
}

// =============================
// BOTÕES
// =============================
function criarBotoesBuildPublica(build) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`codigo|${build.id}`)
      .setLabel('Copiar código')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`like|${build.id}`)
      .setLabel(`👍 ${build.pontos}`)
      .setStyle(ButtonStyle.Primary)
  );
}

function criarBotoesAnalise(idTemp) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`codigo_analise|${idTemp}`)
      .setLabel('Copiar código')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`aprovar|${idTemp}`)
      .setLabel('Aprovar')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`reprovar|${idTemp}`)
      .setLabel('Reprovar')
      .setStyle(ButtonStyle.Danger)
  );
}

function criarBotoesCategorias(prefixo) {
  const linhas = chunkArray(CATEGORIAS, 5);
  return linhas.map(grupo => {
    const row = new ActionRowBuilder();
    grupo.forEach(cat => {
      const catIndex = CATEGORIAS.indexOf(cat);
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`${prefixo}|cat|${catIndex}`)
          .setLabel(cat)
          .setStyle(ButtonStyle.Primary)
      );
    });
    return row;
  });
}

function criarBotoesArmas(prefixo, categoria, page = 0) {
  const armas = ARMAS_CONFIG[categoria] || [];
  const porPagina = 10;
  const totalPages = Math.max(1, Math.ceil(armas.length / porPagina));
  const paginaAtual = Math.min(Math.max(0, page), totalPages - 1);
  const slice = armas.slice(paginaAtual * porPagina, paginaAtual * porPagina + porPagina);
  const linhas = chunkArray(slice, 5);
  const catIndex = CATEGORIAS.indexOf(categoria);

  const rows = linhas.map(grupo => {
    const row = new ActionRowBuilder();
    grupo.forEach(arma => {
      const armaIndex = armas.indexOf(arma);
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`${prefixo}|arma|${catIndex}|${paginaAtual}|${armaIndex}`)
          .setLabel(arma)
          .setStyle(ButtonStyle.Primary)
      );
    });
    return row;
  });

  const nav = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${prefixo}|page|${catIndex}|${paginaAtual - 1}`)
      .setLabel('◀')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(paginaAtual <= 0),
    new ButtonBuilder()
      .setCustomId(`noop|${prefixo}|${catIndex}|${paginaAtual}`)
      .setLabel(`Página ${paginaAtual + 1}/${totalPages}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId(`${prefixo}|page|${catIndex}|${paginaAtual + 1}`)
      .setLabel('▶')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(paginaAtual >= totalPages - 1)
  );

  rows.push(nav);
  return rows;
}

function criarBotoesMetaCarrossel(categoriaIndex, armaIndex, modoLista, atual, total, buildId) {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`meta_nav|prev|${categoriaIndex}|${armaIndex}|${modoLista}|${atual - 1}`)
        .setLabel('⬅')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(atual <= 0),

      new ButtonBuilder()
        .setCustomId(`meta_codigo|${buildId}`)
        .setLabel('📋 Copiar código')
        .setStyle(ButtonStyle.Primary),

      new ButtonBuilder()
        .setCustomId(`meta_nav|next|${categoriaIndex}|${armaIndex}|${modoLista}|${atual + 1}`)
        .setLabel('➡')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(atual >= total - 1)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`meta_switch|${categoriaIndex}|${armaIndex}|top`)
        .setLabel('🏆 Top')
        .setStyle(modoLista === 'top' ? ButtonStyle.Success : ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId(`meta_switch|${categoriaIndex}|${armaIndex}|novidades`)
        .setLabel('🆕 Novidades')
        .setStyle(modoLista === 'novidades' ? ButtonStyle.Success : ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId(`meta_back|${categoriaIndex}`)
        .setLabel('↩ Voltar')
        .setStyle(ButtonStyle.Danger)
    )
  ];
}

// =============================
// MENSAGENS FIXAS
// =============================
async function atualizarMensagemRanking() {
  try {
    const canal = await client.channels.fetch(RANKING_CHANNEL_ID);
    if (!canal || canal.type !== ChannelType.GuildText) return;

    const embed = criarEmbedRanking();

    if (!rankingMessageId) {
      const msg = await canal.send({ embeds: [embed] });
      rankingMessageId = msg.id;
      salvarDB();
      return;
    }

    try {
      const msg = await canal.messages.fetch(rankingMessageId);
      await msg.edit({ embeds: [embed] });
    } catch {
      const novaMsg = await canal.send({ embeds: [embed] });
      rankingMessageId = novaMsg.id;
      salvarDB();
    }
  } catch (error) {
    console.error('Erro ao atualizar ranking:', error);
  }
}

async function atualizarMensagemEnvio() {
  try {
    const canal = await client.channels.fetch(ENVIO_CHANNEL_ID);
    if (!canal || canal.type !== ChannelType.GuildText) return;

    const embed = criarEmbedEnvio();
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('abrir_fluxo_envio')
        .setLabel('Envie agora')
        .setStyle(ButtonStyle.Success)
    );

    if (!envioMessageId) {
      const msg = await canal.send({ embeds: [embed], components: [row] });
      envioMessageId = msg.id;
      salvarDB();
      return;
    }

    try {
      const msg = await canal.messages.fetch(envioMessageId);
      await msg.edit({ embeds: [embed], components: [row] });
    } catch {
      const novaMsg = await canal.send({ embeds: [embed], components: [row] });
      envioMessageId = novaMsg.id;
      salvarDB();
    }
  } catch (error) {
    console.error('Erro ao atualizar mensagem de envio:', error);
  }
}

async function atualizarMensagemMeta() {
  try {
    if (!metaChannelId) return;

    const canal = await client.channels.fetch(metaChannelId);
    if (!canal || canal.type !== ChannelType.GuildText) return;

    const embed = criarEmbedMetaHome();
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('abrir_fluxo_meta')
        .setLabel('Abrir meta')
        .setStyle(ButtonStyle.Primary)
    );

    if (!metaMessageId) {
      const msg = await canal.send({ embeds: [embed], components: [row] });
      metaMessageId = msg.id;
      salvarDB();
      return;
    }

    try {
      const msg = await canal.messages.fetch(metaMessageId);
      await msg.edit({ embeds: [embed], components: [row] });
    } catch {
      const novaMsg = await canal.send({ embeds: [embed], components: [row] });
      metaMessageId = novaMsg.id;
      salvarDB();
    }
  } catch (error) {
    console.error('Erro ao atualizar mensagem do meta:', error);
  }
}

async function publicarBuildNoCanal(build) {
  const canal = await client.channels.fetch(LOADOUTS_CHANNEL_ID);
  if (!canal || canal.type !== ChannelType.GuildText) {
    throw new Error('Canal de loadouts aprovados não encontrado ou inválido.');
  }

  return canal.send({
    embeds: [criarEmbedBuild(build)],
    components: [criarBotoesBuildPublica(build)]
  });
}

async function enviarParaAnalise(build) {
  const canal = await client.channels.fetch(ANALISE_CHANNEL_ID);
  if (!canal || canal.type !== ChannelType.GuildText) {
    throw new Error('Canal de análise não encontrado ou inválido.');
  }

  const idTemp = build.id;
  pendentesAprovacao[idTemp] = build;
  salvarDB();

  const msg = await canal.send({
    embeds: [criarEmbedAnalise(build, idTemp)],
    components: [criarBotoesAnalise(idTemp)]
  });

  pendentesAprovacao[idTemp].analiseMessageId = msg.id;
  salvarDB();
}

// =============================
// INTERAÇÕES
// =============================
client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'ranking_setup') {
        await interaction.deferReply({ ephemeral: true });
        rankingMessageId = null;
        salvarDB();
        await atualizarMensagemRanking();
        return interaction.editReply('✅ Ranking atualizado.');
      }

      if (interaction.commandName === 'envio_setup') {
        await interaction.deferReply({ ephemeral: true });
        envioMessageId = null;
        salvarDB();
        await atualizarMensagemEnvio();
        return interaction.editReply('✅ Mensagem de envio atualizada.');
      }

      if (interaction.commandName === 'meta_setup') {
        await interaction.deferReply({ ephemeral: true });
        metaChannelId = interaction.channelId;
        metaMessageId = null;
        salvarDB();
        await atualizarMensagemMeta();
        return interaction.editReply('✅ Mensagem do meta criada/atualizada neste canal.');
      }

      if (interaction.commandName === 'nova_temporada') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({
            content: '❌ Apenas ADMs podem iniciar uma nova temporada.',
            ephemeral: true
          });
        }

        const nome = interaction.options.getString('nome')?.trim();
        if (!nome) {
          return interaction.reply({
            content: '❌ Informe um nome válido para a nova temporada.',
            ephemeral: true
          });
        }

        await interaction.deferReply({ ephemeral: true });

        const nomeAntigo = temporadaAtual.nome;
        iniciarNovaTemporada(nome);

        await atualizarMensagemRanking();
        await atualizarMensagemEnvio();
        await atualizarMensagemMeta();

        return interaction.editReply(
          `✅ Temporada encerrada: **${nomeAntigo}**\n🚀 Nova temporada iniciada: **${nome}**`
        );
      }

      if (interaction.commandName === 'meta') {
        return interaction.reply({
          content: '🔥 Escolha a categoria da arma:',
          components: criarBotoesCategorias('meta'),
          ephemeral: true
        });
      }
    }

    if (interaction.isButton()) {
      const parts = interaction.customId.split('|');
      const action = parts[0];

      if (action === 'noop') {
        return interaction.reply({
          content: 'ℹ️ Use as setas para navegar.',
          ephemeral: true
        });
      }

      if (interaction.customId === 'abrir_fluxo_envio') {
        return interaction.reply({
          content: '📦 Escolha a categoria da arma:',
          components: criarBotoesCategorias('envio'),
          ephemeral: true
        });
      }

      if (interaction.customId === 'abrir_fluxo_meta') {
        return interaction.reply({
          content: '🔥 Escolha a categoria da arma:',
          components: criarBotoesCategorias('meta'),
          ephemeral: true
        });
      }

      if (action === 'envio' && parts[1] === 'cat') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        if (!categoria) {
          return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        }

        await interaction.deferUpdate();
        return interaction.editReply({
          content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`,
          components: criarBotoesArmas('envio', categoria, 0)
        });
      }

      if (action === 'envio' && parts[1] === 'page') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        const page = Number(parts[3]) || 0;
        if (!categoria) {
          return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        }

        await interaction.deferUpdate();
        return interaction.editReply({
          content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`,
          components: criarBotoesArmas('envio', categoria, page)
        });
      }

      if (action === 'envio' && parts[1] === 'arma') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        const arma = getArmaByIndex(categoria, Number(parts[4]));
        if (!categoria || !arma) {
          return interaction.reply({ content: '❌ Arma inválida.', ephemeral: true });
        }

        const flowId = gerarIdCurto();
        fluxosEnvio[flowId] = {
          userId: interaction.user.id,
          categoria,
          arma
        };

        const modal = new ModalBuilder()
          .setCustomId(`modal_enviar_build_${flowId}`)
          .setTitle('Enviar Build');

        const nomeInput = new TextInputBuilder()
          .setCustomId('nome_build')
          .setLabel('Nome da build')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('Ex: M4A1 Budget Hip Fire')
          .setRequired(true)
          .setMaxLength(60);

        const codigoInput = new TextInputBuilder()
          .setCustomId('codigo_build')
          .setLabel('Código completo da build')
          .setStyle(TextInputStyle.Paragraph)
          .setPlaceholder('Ex: Fuzil de assalto M4A1-Zona de Risco-6H6S1BS08BK38R05C0LGG')
          .setRequired(true)
          .setMaxLength(250);

        modal.addComponents(
          new ActionRowBuilder().addComponents(nomeInput),
          new ActionRowBuilder().addComponents(codigoInput)
        );

        return interaction.showModal(modal);
      }

      if (action === 'meta' && parts[1] === 'cat') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        if (!categoria) {
          return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        }

        await interaction.deferUpdate();
        return interaction.editReply({
          content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`,
          components: criarBotoesArmas('meta', categoria, 0)
        });
      }

      if (action === 'meta' && parts[1] === 'page') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        const page = Number(parts[3]) || 0;
        if (!categoria) {
          return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        }

        await interaction.deferUpdate();
        return interaction.editReply({
          content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`,
          components: criarBotoesArmas('meta', categoria, page)
        });
      }

      if (action === 'meta' && parts[1] === 'arma') {
        const categoriaIndex = Number(parts[2]);
        const categoria = getCategoriaByIndex(categoriaIndex);
        const armaIndex = Number(parts[4]);
        const arma = getArmaByIndex(categoria, armaIndex);

        if (!categoria || !arma) {
          return interaction.reply({ content: '❌ Arma inválida.', ephemeral: true });
        }

        const top = getTopBuildsByCategoriaArma(categoria, arma, 5);

        if (top.length === 0) {
          await interaction.deferUpdate();
          return interaction.editReply({
            content: `❌ Ainda não existem builds aprovadas para **${arma}**.`,
            embeds: [],
            components: [
              new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                  .setCustomId(`meta_back|${categoriaIndex}`)
                  .setLabel('↩ Voltar')
                  .setStyle(ButtonStyle.Danger)
              )
            ]
          });
        }

        const atual = 0;
        const item = top[atual];

        await interaction.deferUpdate();
        return interaction.editReply({
          content: '',
          embeds: [criarEmbedMetaCarrossel(categoria, arma, item, atual, top.length, 'top')],
          components: criarBotoesMetaCarrossel(categoriaIndex, armaIndex, 'top', atual, top.length, item.build.id)
        });
      }

      if (action === 'meta_nav') {
        const categoriaIndex = Number(parts[2]);
        const armaIndex = Number(parts[3]);
        const modoLista = parts[4];
        const atualIndex = Number(parts[5]);

        const categoria = getCategoriaByIndex(categoriaIndex);
        const arma = getArmaByIndex(categoria, armaIndex);

        if (!categoria || !arma) {
          return interaction.reply({ content: '❌ Dados inválidos do meta.', ephemeral: true });
        }

        const lista = modoLista === 'novidades'
          ? getNovidadesByCategoriaArma(categoria, arma, 2)
          : getTopBuildsByCategoriaArma(categoria, arma, 5);

        if (lista.length === 0) {
          return interaction.reply({ content: '❌ Nenhuma build encontrada.', ephemeral: true });
        }

        const novoIndex = Math.max(0, Math.min(atualIndex, lista.length - 1));
        const item = lista[novoIndex];

        await interaction.deferUpdate();
        return interaction.editReply({
          content: '',
          embeds: [criarEmbedMetaCarrossel(categoria, arma, item, novoIndex, lista.length, modoLista)],
          components: criarBotoesMetaCarrossel(categoriaIndex, armaIndex, modoLista, novoIndex, lista.length, item.build.id)
        });
      }

      if (action === 'meta_switch') {
        const categoriaIndex = Number(parts[1]);
        const armaIndex = Number(parts[2]);
        const modoLista = parts[3];

        const categoria = getCategoriaByIndex(categoriaIndex);
        const arma = getArmaByIndex(categoria, armaIndex);

        if (!categoria || !arma) {
          return interaction.reply({ content: '❌ Dados inválidos.', ephemeral: true });
        }

        const lista = modoLista === 'novidades'
          ? getNovidadesByCategoriaArma(categoria, arma, 2)
          : getTopBuildsByCategoriaArma(categoria, arma, 5);

        if (lista.length === 0) {
          return interaction.reply({
            content: modoLista === 'novidades'
              ? '❌ Ainda não existem novidades para essa arma.'
              : '❌ Ainda não existem builds top para essa arma.',
            ephemeral: true
          });
        }

        const item = lista[0];

        await interaction.deferUpdate();
        return interaction.editReply({
          content: '',
          embeds: [criarEmbedMetaCarrossel(categoria, arma, item, 0, lista.length, modoLista)],
          components: criarBotoesMetaCarrossel(categoriaIndex, armaIndex, modoLista, 0, lista.length, item.build.id)
        });
      }

      if (action === 'meta_back') {
        const categoriaIndex = Number(parts[1]);
        const categoria = getCategoriaByIndex(categoriaIndex);

        if (!categoria) {
          return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        }

        await interaction.deferUpdate();
        return interaction.editReply({
          content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`,
          embeds: [],
          components: criarBotoesArmas('meta', categoria, 0)
        });
      }

      if (action === 'meta_codigo') {
        const buildId = parts[1];
        const build = builds.find(b => b.id === buildId);

        if (!build) {
          return interaction.reply({ content: '❌ Build não encontrada.', ephemeral: true });
        }

        return interaction.reply({
          content:
`📋 **Código completo da build ${build.nome}:**

\`\`\`
${build.fullCodigo}
\`\`\``,
          ephemeral: true
        });
      }

      if (action === 'codigo') {
        const buildId = parts[1];
        const build = builds.find(b => b.id === buildId);

        if (!build) {
          return interaction.reply({ content: '❌ Build não encontrada.', ephemeral: true });
        }

        return interaction.reply({
          content:
`📋 **Código completo da build ${build.nome}:**

\`\`\`
${build.fullCodigo}
\`\`\``,
          ephemeral: true
        });
      }

      if (action === 'codigo_analise') {
        const idTemp = parts[1];
        const build = pendentesAprovacao[idTemp];

        if (!build) {
          return interaction.reply({ content: '❌ Build pendente não encontrada.', ephemeral: true });
        }

        return interaction.reply({
          content:
`📋 **Código completo da build ${build.nome}:**

\`\`\`
${build.fullCodigo}
\`\`\``,
          ephemeral: true
        });
      }

      if (action === 'confirmar') {
        const idTemp = parts[1];
        const dados = confirmacoesPendentes[idTemp];

        if (!dados) {
          return interaction.reply({ content: '❌ Essa confirmação expirou.', ephemeral: true });
        }

        if (dados.userId !== interaction.user.id) {
          return interaction.reply({ content: '❌ Apenas quem enviou pode confirmar.', ephemeral: true });
        }

        delete confirmacoesPendentes[idTemp];
        salvarDB();

        return enviarBuildParaFila({
          ...dados,
          interaction,
          edit: true
        });
      }

      if (action === 'cancelar') {
        const idTemp = parts[1];
        delete confirmacoesPendentes[idTemp];
        salvarDB();

        return interaction.update({
          content: '❌ Envio cancelado.',
          components: [],
          embeds: []
        });
      }

      if (action === 'aprovar') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: '❌ Apenas ADMs podem aprovar builds.', ephemeral: true });
        }

        const idTemp = parts[1];
        const build = pendentesAprovacao[idTemp];

        if (!build) {
          return interaction.reply({ content: '❌ Essa build pendente não foi encontrada.', ephemeral: true });
        }

        aguardandoImagemAprovacao[interaction.user.id] = { pendenciaId: idTemp };
        salvarDB();

        return interaction.reply({
          content:
`🖼️ Agora envie **apenas a imagem** desta build aqui neste canal para concluir a aprovação.

**Build:** ${build.nome}
**Categoria:** ${build.categoria}
**Arma:** ${build.arma}`,
          ephemeral: true
        });
      }

      if (action === 'reprovar') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: '❌ Apenas ADMs podem reprovar builds.', ephemeral: true });
        }

        const idTemp = parts[1];
        const build = pendentesAprovacao[idTemp];

        if (!build) {
          return interaction.reply({ content: '❌ Essa build pendente não foi encontrada.', ephemeral: true });
        }

        delete pendentesAprovacao[idTemp];
        salvarDB();

        return interaction.update({
          content: `❌ Build **${build.nome}** reprovada por ${interaction.user.username}.`,
          embeds: [],
          components: []
        });
      }

      if (action === 'like') {
        const buildId = parts[1];
        const build = builds.find(b => b.id === buildId);

        if (!build) {
          return interaction.reply({ content: '❌ Build não encontrada.', ephemeral: true });
        }

        if (build.votaram.includes(interaction.user.id)) {
          return interaction.reply({
            content: '⚠️ Você já curtiu essa build. Seu voto é permanente 👍',
            ephemeral: true
          });
        }

        build.pontos++;
        build.votaram.push(interaction.user.id);
        salvarDB();

        await interaction.update({
          embeds: [criarEmbedBuild(build)],
          components: [criarBotoesBuildPublica(build)]
        });

        await atualizarMensagemRanking();
      }
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_enviar_build_')) {
      const flowId = interaction.customId.replace('modal_enviar_build_', '');
      const fluxo = fluxosEnvio[flowId];

      if (!fluxo) {
        return interaction.reply({
          content: '❌ Fluxo de envio expirou. Clique em **Envie agora** novamente.',
          ephemeral: true
        });
      }

      if (fluxo.userId !== interaction.user.id) {
        return interaction.reply({
          content: '❌ Esse envio pertence a outro usuário.',
          ephemeral: true
        });
      }

      const nome = interaction.fields.getTextInputValue('nome_build').trim();
      const texto = interaction.fields.getTextInputValue('codigo_build').trim();
      const { categoria, arma } = fluxo;
      delete fluxosEnvio[flowId];

      const parsed = parseCodigoCompleto(texto);

      if (!parsed) {
        return interaction.reply({
          content:
            '❌ Código inválido!\n\nUse o formato:\n`Fuzil de assalto M4A1-Zona de Risco-6H6S1BS08BK38R05C0LGG`',
          ephemeral: true
        });
      }

      const { identificacao, modo, codigoFinal } = parsed;

      if (!/^[A-Z0-9]{20,40}$/.test(codigoFinal)) {
        return interaction.reply({
          content:
            `❌ O código final da build é inválido:\n\`${codigoFinal}\`\n\n` +
            'Ele precisa ter entre **20 e 40 caracteres** e usar apenas **letras maiúsculas e números**.',
          ephemeral: true
        });
      }

      if (!identificacao.toLowerCase().includes(arma.toLowerCase())) {
        return interaction.reply({
          content: `❌ O código enviado não parece ser da arma **${arma}** que você selecionou.`,
          ephemeral: true
        });
      }

      const existe = builds.find(b => b.codigoFinal === codigoFinal);
      if (existe) {
        return interaction.reply({
          content:
`❌ Essa build já existe!

🔫 ${existe.nome}
Categoria: ${existe.categoria}
Arma: ${existe.arma}
Modo: ${existe.modo}
👍 ${existe.pontos}`,
          ephemeral: true
        });
      }

      let buildParecida = null;
      let sim = 0;

      for (const b of builds) {
        if (b.arma === arma && b.modo === modo) {
          const s = similaridade(codigoFinal, b.codigoFinal);
          if (s >= 0.85) {
            buildParecida = b;
            sim = s;
            break;
          }
        }
      }

      if (buildParecida) {
        const idTemp = gerarIdCurto();

        confirmacoesPendentes[idTemp] = {
          id: idTemp,
          nome,
          categoria,
          arma,
          identificacao,
          modo,
          codigoFinal,
          fullCodigo: texto,
          userId: interaction.user.id,
          username: interaction.user.username,
          pontos: 0,
          votaram: []
        };
        salvarDB();

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`confirmar|${idTemp}`)
            .setLabel('Confirmar envio')
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId(`cancelar|${idTemp}`)
            .setLabel('Cancelar')
            .setStyle(ButtonStyle.Danger)
        );

        return interaction.reply({
          content:
`⚠️ Build parecida encontrada!

🔫 ${buildParecida.nome}
Categoria: ${buildParecida.categoria}
Arma: ${buildParecida.arma}
Modo: ${buildParecida.modo}
👍 ${buildParecida.pontos}

📊 Similaridade: ${(sim * 100).toFixed(0)}%

Essa build pode não se destacar no meta.
Deseja continuar mesmo assim?`,
          components: [row],
          ephemeral: true
        });
      }

      return enviarBuildParaFila({
        id: gerarIdCurto(),
        nome,
        categoria,
        arma,
        identificacao,
        modo,
        codigoFinal,
        fullCodigo: texto,
        interaction,
        username: interaction.user.username,
        userId: interaction.user.id
      });
    }
  } catch (error) {
    console.error('ERRO NO interactionCreate:', error);

    if (interaction.replied || interaction.deferred) {
      try {
        await interaction.followUp({
          content: '❌ Ocorreu um erro ao processar essa ação.',
          ephemeral: true
        });
      } catch {}
    } else {
      try {
        await interaction.reply({
          content: '❌ Ocorreu um erro ao processar essa ação.',
          ephemeral: true
        });
      } catch {}
    }
  }
});

// =============================
// ADM ENVIA FOTO
// =============================
client.on('messageCreate', async (message) => {
  try {
    if (message.author.bot) return;
    if (message.channel.id !== ANALISE_CHANNEL_ID) return;

    const aguardando = aguardandoImagemAprovacao[message.author.id];
    if (!aguardando) return;

    const pendenciaId = aguardando.pendenciaId;
    const build = pendentesAprovacao[pendenciaId];

    if (!build) {
      delete aguardandoImagemAprovacao[message.author.id];
      salvarDB();
      return;
    }

    if (message.attachments.size === 0) return;

    const anexo = message.attachments.first();
    const tiposPermitidos = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];

    if (!tiposPermitidos.includes(anexo.contentType)) {
      await message.reply('❌ O arquivo enviado precisa ser uma imagem PNG, JPG, JPEG, WEBP ou GIF.');
      return;
    }

    delete aguardandoImagemAprovacao[message.author.id];
    delete pendentesAprovacao[pendenciaId];

    const buildFinal = {
      ...build,
      imagemUrl: anexo.url,
      aprovadoEm: Date.now()
    };

    builds.push(buildFinal);
    salvarDB();

    await publicarBuildNoCanal(buildFinal);
    await atualizarMensagemRanking();

    if (build.analiseMessageId) {
      try {
        const canalAnalise = await client.channels.fetch(ANALISE_CHANNEL_ID);
        const msgAnalise = await canalAnalise.messages.fetch(build.analiseMessageId);
        await msgAnalise.edit({
          content: `✅ Build **${buildFinal.nome}** aprovada por ${message.author.username}.`,
          embeds: [],
          components: []
        });
      } catch {}
    }

    await message.reply(`✅ Build **${buildFinal.nome}** aprovada com sucesso e enviada para o canal de loadouts.`);
  } catch (error) {
    console.error('ERRO NO messageCreate:', error);
  }
});

// =============================
// FILA
// =============================
async function enviarBuildParaFila({
  id,
  nome,
  categoria,
  arma,
  identificacao,
  modo,
  codigoFinal,
  fullCodigo,
  interaction,
  username,
  userId,
  edit = false
}) {
  const build = {
    id,
    nome,
    categoria,
    arma,
    identificacao,
    modo,
    codigoFinal,
    fullCodigo,
    imagemUrl: null,
    user: userId,
    username,
    pontos: 0,
    votaram: []
  };

  await enviarParaAnalise(build);

  if (edit) {
    return interaction.update({
      content: '📨 Sua build foi enviada para análise dos ADMs.',
      components: [],
      embeds: []
    });
  }

  return interaction.reply({
    content: '📨 Sua build foi enviada para análise dos ADMs.',
    ephemeral: true
  });
}

client.once('clientReady', async () => {
  console.log(`🔥 Bot online como ${client.user.tag}`);
  await atualizarMensagemRanking();
  await atualizarMensagemEnvio();
  await atualizarMensagemMeta();
});

client.login(TOKEN);