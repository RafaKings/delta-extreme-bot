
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
  PermissionFlagsBits,
  StringSelectMenuBuilder
} = require('discord.js');
const fs = require('fs');
const path = require('path');

const TOKEN = process.env.TOKEN;
const CLIENT_ID = '1487153410531791080';
const GUILD_ID = '548708776979595304';
const RANKING_CHANNEL_ID = '1487110289098019098';
const ENVIO_CHANNEL_ID = '1487110334983442723';
const ANALISE_CHANNEL_ID = '1487110357217579128';
const LOADOUTS_CHANNEL_ID = '1487110398082813983';

// Cole aqui a URL da imagem que vai aparecer como thumbnail em TODAS as embeds.
const EMBED_THUMBNAIL_URL = 'https://cdn.discordapp.com/attachments/1462929230609518906/1463892588917428304/PixVerse_V5.5_Image_Text_720P_faca_essa_imagem_3_1.gif?ex=69cbd037&is=69ca7eb7&hm=432abfab3b95258d1da18e1983631da33391e8c88bf32986bc960b8b415bee07&';
const EMBED_GOLD = 0xD4AF37;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const DB_PATH = path.join(__dirname, 'db.json');

const ARMAS_CONFIG = {
  FUZIL: [
    'MCX LT', 'MK47', 'KC17', 'K437', 'CI-19', 'AS Val', 'CAR-15', 'PTR-32',
    'G3', 'SCAR-H', 'AK-12', 'SG552', 'M7', 'AUG', 'M16A4', 'K416',
    'ASh-12', 'AKS-74', 'QBZ95-1', 'AKM', 'M4A1'
  ],
  SMG: ['MK4', 'QCQ-171', 'MP7', 'VITYAZ', 'SR-3M', 'SMG-45', 'BIZON', 'UZI', 'VECTOR', 'P90', 'MPS'],
  ESCOPETA: ['FS-12', 'CANO DUPLO 725', 'M870', 'S12K', 'M1014'],
  LMG: ['QBJ-201', 'M250', 'M249', 'PKM'],
  MR: ['FUZIL DE AÇÃO DE ALAVANCA', 'PSG-1', 'SR9', 'SR-25', 'SKS', 'M14', 'SVD', 'VSS', 'MINI-14'],
  SR: ['AWM', 'M700', 'R93', 'SV-98'],
  PISTOLA: ['M1911', 'G17', '93R', 'G18', 'DESERT EAGLE', 'REVOLVER .357', 'QSZ-92G'],
  'ARMA ESPECIAL': ['ARCO COMPOSTO']
};
const CATEGORIAS = Object.keys(ARMAS_CONFIG);
const DISTANCIAS = ['Curta distância', 'Média distância', 'Longa distância'];

function mention(userId, fallback = 'Jogador') {
  return userId ? `<@${userId}>` : fallback;
}

function baseEmbed() {
  const embed = new EmbedBuilder().setColor(EMBED_GOLD);
  if (EMBED_THUMBNAIL_URL && EMBED_THUMBNAIL_URL.startsWith('http')) {
    embed.setThumbnail(EMBED_THUMBNAIL_URL);
  }
  return embed;
}

function defaultDB() {
  return {
    builds: [],
    confirmacoesPendentes: {},
    rankingMessageId: null,
    envioMessageId: null,
    metaMessageId: null,
    metaChannelId: null,
    comandosMessageId: null,
    comandosChannelId: null,
    admMessageId: null,
    admChannelId: null,
    pendentesAprovacao: {},
    aguardandoImagemAprovacao: {},
    temporadaAtual: {
      nome: 'Temporada 1',
      iniciadaEm: Date.now()
    },
    historicoTemporadas: []
  };
}

function loadDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const db = defaultDB();
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
      return db;
    }
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    return { ...defaultDB(), ...db };
  } catch (error) {
    console.error('Erro ao carregar db.json:', error);
    const db = defaultDB();
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    return db;
  }
}

let {
  builds,
  confirmacoesPendentes,
  rankingMessageId,
  envioMessageId,
  metaMessageId,
  metaChannelId,
  comandosMessageId,
  comandosChannelId,
  admMessageId,
  admChannelId,
  pendentesAprovacao,
  aguardandoImagemAprovacao,
  temporadaAtual,
  historicoTemporadas
} = loadDB();

function saveDB() {
  fs.writeFileSync(DB_PATH, JSON.stringify({
    builds,
    confirmacoesPendentes,
    rankingMessageId,
    envioMessageId,
    metaMessageId,
    metaChannelId,
    comandosMessageId,
    comandosChannelId,
    admMessageId,
    admChannelId,
    pendentesAprovacao,
    aguardandoImagemAprovacao,
    temporadaAtual,
    historicoTemporadas
  }, null, 2), 'utf8');
}

const fluxosEnvio = {};

const commands = [
  new SlashCommandBuilder().setName('ranking_setup').setDescription('Cria ou recria a mensagem fixa do ranking.'),
  new SlashCommandBuilder().setName('envio_setup').setDescription('Cria ou recria a mensagem fixa do canal de envio.'),
  new SlashCommandBuilder().setName('meta_setup').setDescription('Cria ou recria a mensagem fixa do META neste canal.'),
  new SlashCommandBuilder().setName('comandos_setup').setDescription('Cria ou recria o painel de comandos neste canal.'),
  new SlashCommandBuilder().setName('adm_setup').setDescription('Cria ou recria o painel ADM neste canal.').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('meta').setDescription('Abre o menu do META por categoria e arma.'),
  new SlashCommandBuilder().setName('nova_temporada').setDescription('Encerra a temporada atual e inicia uma nova.')
    .addStringOption(opt => opt.setName('nome').setDescription('Nome da nova temporada').setRequired(true)),
  new SlashCommandBuilder().setName('historico').setDescription('Mostra o histórico das temporadas encerradas.'),
  new SlashCommandBuilder().setName('hall_da_fama').setDescription('Mostra a temporada atual e quem venceu mais temporadas.'),
  new SlashCommandBuilder().setName('perfil').setDescription('Mostra o perfil de um player.')
    .addUserOption(opt => opt.setName('usuario').setDescription('Player para consultar').setRequired(false)),
  new SlashCommandBuilder().setName('remover_loadout').setDescription('Remove um loadout aprovado pelo ID.')
    .addStringOption(opt => opt.setName('id').setDescription('ID do loadout').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
].map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
  console.log('✅ Comandos registrados');
})();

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
  for (let i = 0; i < a.length; i++) if (a[i] === b[i]) iguais++;
  return iguais / a.length;
}

function gerarIdCurto() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function chunkArray(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function formatarData(ts) {
  try { return new Date(ts).toLocaleString('pt-BR'); } catch { return 'Data inválida'; }
}
function getCategoriaByIndex(index) { return CATEGORIAS[index] || null; }
function getArmaByIndex(categoria, index) { return (ARMAS_CONFIG[categoria] || [])[index] || null; }
function getDistanciaByIndex(index) { return DISTANCIAS[index] || null; }
function getImagemBuild(build) { return build.imagemUrl || 'https://via.placeholder.com/800x400?text=DELTA+FORCE+BUILD'; }
function medalha(index) { return index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`; }
function getTitulosTop(index) { return index === 0 ? ' **• Armeiro Lendário**' : index === 1 ? ' **• Armeiro Elite**' : index === 2 ? ' **• Armeiro Tático**' : ''; }

function getTopPlayers(limit = 10, sourceBuilds = builds) {
  const mapa = new Map();
  for (const build of sourceBuilds) {
    if (!mapa.has(build.user)) mapa.set(build.user, { userId: build.user, username: build.username, pontos: 0 });
    mapa.get(build.user).pontos += build.pontos;
  }
  return [...mapa.values()].sort((a, b) => b.pontos - a.pontos).slice(0, limit);
}
function getTopBuilds(limit = 10, sourceBuilds = builds) { return [...sourceBuilds].sort((a, b) => b.pontos - a.pontos).slice(0, limit); }
function getBuildDestaque(sourceBuilds = builds) { return [...sourceBuilds].sort((a, b) => b.pontos - a.pontos)[0] || null; }
function getArmaMaisCurtida(sourceBuilds = builds) {
  const mapa = new Map();
  for (const build of sourceBuilds) {
    if (!mapa.has(build.arma)) mapa.set(build.arma, 0);
    mapa.set(build.arma, mapa.get(build.arma) + build.pontos);
  }
  let melhor = null;
  for (const [arma, total] of mapa.entries()) if (!melhor || total > melhor.total) melhor = { arma, total };
  return melhor;
}
function getArmaMaisEnviada(sourceBuilds = builds) {
  const mapa = new Map();
  for (const build of sourceBuilds) {
    if (!mapa.has(build.arma)) mapa.set(build.arma, 0);
    mapa.set(build.arma, mapa.get(build.arma) + 1);
  }
  let melhor = null;
  for (const [arma, total] of mapa.entries()) if (!melhor || total > melhor.total) melhor = { arma, total };
  return melhor;
}
function getTopBuildsByCategoriaArma(categoria, arma, limit = 5) {
  return builds.filter(b => b.categoria === categoria && b.arma === arma)
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, limit)
    .map((b, i) => ({ tipo: 'TOP', rank: i + 1, build: b }));
}
function getNovidadesByCategoriaArma(categoria, arma, limit = 5) {
  return builds.filter(b => b.categoria === categoria && b.arma === arma)
    .sort((a, b) => (b.aprovadoEm || 0) - (a.aprovadoEm || 0))
    .slice(0, limit)
    .map((b, i) => ({ tipo: 'NOVIDADE', rank: i + 1, build: b }));
}
function gerarResumoTemporada(listaBuilds) {
  return {
    totalBuilds: listaBuilds.length,
    topPlayers: getTopPlayers(10, listaBuilds),
    topBuild: getBuildDestaque(listaBuilds),
    armaMaisCurtida: getArmaMaisCurtida(listaBuilds),
    armaMaisEnviada: getArmaMaisEnviada(listaBuilds)
  };
}
function getPerfil(userId) {
  const lista = builds.filter(b => b.user === userId);
  const totalBuilds = lista.length;
  const totalCurtidas = lista.reduce((acc, b) => acc + (b.pontos || 0), 0);
  const melhorBuild = [...lista].sort((a, b) => b.pontos - a.pontos)[0] || null;

  const armasMap = new Map();
  for (const build of lista) {
    if (!armasMap.has(build.arma)) armasMap.set(build.arma, 0);
    armasMap.set(build.arma, armasMap.get(build.arma) + 1);
  }
  let armaFavorita = null;
  for (const [arma, total] of armasMap.entries()) if (!armaFavorita || total > armaFavorita.total) armaFavorita = { arma, total };
  return { totalBuilds, totalCurtidas, melhorBuild, armaFavorita };
}
function getVencedoresHistorico() {
  const mapa = new Map();
  for (const temp of historicoTemporadas) {
    const vencedor = temp?.resumo?.topPlayers?.[0];
    if (!vencedor) continue;
    const key = vencedor.userId || vencedor.username;
    if (!mapa.has(key)) mapa.set(key, { userId: vencedor.userId || null, username: vencedor.username, temporadas: 0 });
    mapa.get(key).temporadas += 1;
  }
  return [...mapa.values()].sort((a, b) => b.temporadas - a.temporadas);
}

function iniciarNovaTemporada(nomeNovaTemporada) {
  const agora = Date.now();
  historicoTemporadas.unshift({
    id: gerarIdCurto(),
    nome: temporadaAtual.nome,
    iniciadaEm: temporadaAtual.iniciadaEm,
    encerradaEm: agora,
    resumo: gerarResumoTemporada(builds),
    builds: [...builds]
  });
  builds = [];
  confirmacoesPendentes = {};
  pendentesAprovacao = {};
  aguardandoImagemAprovacao = {};
  temporadaAtual = { nome: nomeNovaTemporada, iniciadaEm: agora };
  saveDB();
}

function criarEmbedBuild(build) {
  return baseEmbed()
    .setTitle('## 🔥 Loadout Registrado')
    .setDescription(
`**${build.nome}**

\`\`\`yaml
ID: ${build.id}
Categoria: ${build.categoria}
Arma: ${build.arma}
Distância: ${build.distancia || 'Não definida'}
Modo: ${build.modo}
\`\`\`

**Criador**
${mention(build.user, build.username)}

**Código completo**
\`\`\`
${build.fullCodigo}
\`\`\``)
    .setImage(getImagemBuild(build));
}
function criarEmbedAnalise(build, idTemp) {
  return baseEmbed()
    .setTitle('## 🧪 Build Aguardando Aprovação')
    .setDescription(
`**${build.nome}**

\`\`\`yaml
ID: ${idTemp}
Categoria: ${build.categoria}
Arma: ${build.arma}
Distância: ${build.distancia || 'Não definida'}
Modo: ${build.modo}
\`\`\`

**Enviado por**
${mention(build.user, build.username)}

**Código**
\`${build.fullCodigo}\`

## Próximo passo
1. Clique em **Aprovar**
2. Confirme ou troque a distância
3. Envie **apenas a imagem** da arma neste canal`);
}
function criarEmbedRanking() {
  const topPlayers = getTopPlayers(10);
  const topBuilds = getTopBuilds(10);
  const destaque = getBuildDestaque();
  const armaMaisCurtida = getArmaMaisCurtida();
  const armaMaisEnviada = getArmaMaisEnviada();
  const textoPlayers = topPlayers.length
    ? topPlayers.map((p, i) => `${medalha(i)} ${mention(p.userId, p.username)} — **${p.pontos} 👍**${getTitulosTop(i)}`).join('\n')
    : 'Nenhum jogador pontuou ainda.';
  const textoBuilds = topBuilds.length
    ? topBuilds.map((b, i) => `${medalha(i)} **${b.nome}** • ${b.arma} • ${b.distancia || 'N/D'} — **${b.pontos} 👍**`).join('\n')
    : 'Nenhuma build recebeu curtidas ainda.';
  const destaqueTexto = destaque
    ? `**${destaque.nome}**\n🔫 ${destaque.arma}\n📏 ${destaque.distancia || 'N/D'}\n👤 ${mention(destaque.user, destaque.username)}\n👍 **${destaque.pontos}**`
    : 'Nenhuma build destaque ainda.';
  return baseEmbed()
    .setTitle(`# 🏆 Ranking da ${temporadaAtual.nome}`)
    .setDescription(
`## 👑 Top Players
${textoPlayers}

━━━━━━━━━━━━━━━

## 🔫 Top Builds
${textoBuilds}

━━━━━━━━━━━━━━━

## 🌟 Build Destaque
${destaqueTexto}

━━━━━━━━━━━━━━━

## 📊 Estatísticas da Temporada
${armaMaisCurtida ? `**Arma mais curtida:** ${armaMaisCurtida.arma} • ${armaMaisCurtida.total} 👍` : 'Sem dados'}
${armaMaisEnviada ? `**Arma mais enviada:** ${armaMaisEnviada.arma} • ${armaMaisEnviada.total} envios` : 'Sem dados'}

**Início da temporada:** ${formatarData(temporadaAtual.iniciadaEm)}

> Atualizado automaticamente quando alguém usa **Curtir 👍**`);
}
function criarEmbedEnvio() {
  return baseEmbed()
    .setTitle('# 📦 Envie Seu Loadout')
    .setDescription(
`## Como funciona
1. Escolha a **categoria**
2. Escolha a **arma**
3. Escolha a **distância**
4. Informe o **nome da build**
5. Cole o **código completo**

## Importante
- O loadout vai para **análise da staff**
- Builds muito parecidas podem gerar aviso
- Duplicadas são bloqueadas

Clique em **Envie agora** para começar.`);
}
function criarEmbedMetaHome() {
  return baseEmbed()
    .setTitle(`# 🔥 META • ${temporadaAtual.nome}`)
    .setDescription(
`## Explore o meta do servidor
Você poderá navegar por:
- **Top 5** builds da arma
- **5 novidades** mais recentes

Clique em **Abrir meta** para começar.`);
}
function criarEmbedMetaCarrossel(categoria, arma, item, atual, total, modoLista) {
  const build = item.build;
  let selo = modoLista === 'top' ? `🏅 TOP ${item.rank}` : `🆕 NOVIDADE ${item.rank}`;
  if (modoLista === 'top' && item.rank === 1) selo = '🥇 TOP 1';
  if (modoLista === 'top' && item.rank === 2) selo = '🥈 TOP 2';
  if (modoLista === 'top' && item.rank === 3) selo = '🥉 TOP 3';
  return baseEmbed()
    .setTitle(`# ${modoLista === 'top' ? '🔥' : '🆕'} ${modoLista === 'top' ? 'Top' : 'Novidade'} • ${arma}`)
    .setDescription(
`## ${build.nome}

**Selo:** ${selo}

\`\`\`yaml
Categoria: ${categoria}
Arma: ${build.arma}
Distância: ${build.distancia || 'Não definida'}
Modo: ${build.modo}
Curtidas: ${build.pontos}
\`\`\`

**Criador**
${mention(build.user, build.username)}

**Código**
\`\`\`
${build.fullCodigo}
\`\`\``)
    .setImage(getImagemBuild(build))
    .setFooter({ text: `${atual + 1}/${total} • ${modoLista === 'top' ? 'Top 5' : 'Novidades 5'} • ${temporadaAtual.nome}` });
}
function criarEmbedHistorico() {
  if (!historicoTemporadas.length) return baseEmbed().setTitle('# 📚 Histórico de Temporadas').setDescription('Ainda não existe nenhuma temporada encerrada.');
  const texto = historicoTemporadas.slice(0, 10).map((temp, i) => {
    const topPlayer = temp.resumo?.topPlayers?.[0];
    const topBuild = temp.resumo?.topBuild;
    const armaDominante = temp.resumo?.armaMaisCurtida;
    return `## ${i + 1}. ${temp.nome}
**Período:** ${formatarData(temp.iniciadaEm)} → ${formatarData(temp.encerradaEm)}
**Builds:** ${temp.resumo?.totalBuilds || 0}
**Top Player:** ${topPlayer ? `${mention(topPlayer.userId, topPlayer.username)} (${topPlayer.pontos} 👍)` : 'N/A'}
**Build Destaque:** ${topBuild ? `${topBuild.nome} (${topBuild.pontos} 👍)` : 'N/A'}
**Arma Dominante:** ${armaDominante ? `${armaDominante.arma} (${armaDominante.total} 👍)` : 'N/A'}

━━━━━━━━━━━━━━━`;
  }).join('\n');
  return baseEmbed().setTitle('# 📚 Histórico de Temporadas').setDescription(texto);
}
function criarEmbedHallDaFama() {
  const topAtual = getTopPlayers(3);
  const vencedores = getVencedoresHistorico().slice(0, 10);
  const atualTexto = topAtual.length
    ? topAtual.map((p, i) => `${medalha(i)} ${mention(p.userId, p.username)} — **${p.pontos} 👍**${getTitulosTop(i)}`).join('\n')
    : 'Ainda não há líderes na temporada atual.';
  const historicoTexto = vencedores.length
    ? vencedores.map((p, i) => `${medalha(i)} ${mention(p.userId, p.username)} — **${p.temporadas} temporadas vencidas**`).join('\n')
    : 'Ainda não existe vencedor de temporada no histórico.';
  return baseEmbed().setTitle('# 🏛️ Hall da Fama').setDescription(
`## 🔥 Temporada Atual • ${temporadaAtual.nome}
${atualTexto}

━━━━━━━━━━━━━━━

## 👑 Quem venceu mais temporadas
${historicoTexto}`);
}
function criarEmbedPerfil(targetUser, perfil) {
  const melhorBuildTexto = perfil.melhorBuild
    ? `**${perfil.melhorBuild.nome}**\n🔫 ${perfil.melhorBuild.arma}\n📏 ${perfil.melhorBuild.distancia || 'N/D'}\n👍 ${perfil.melhorBuild.pontos}`
    : 'Nenhuma build aprovada ainda.';
  const armaFavoritaTexto = perfil.armaFavorita ? `${perfil.armaFavorita.arma} (${perfil.armaFavorita.total} builds)` : 'Sem arma favorita ainda.';
  return baseEmbed().setTitle(`# 👤 Perfil • ${mention(targetUser.id, targetUser.username)}`).setDescription(
`## Dados da Temporada Atual
**Builds aprovadas:** ${perfil.totalBuilds}
**Curtidas recebidas:** ${perfil.totalCurtidas}
**Arma favorita:** ${armaFavoritaTexto}

━━━━━━━━━━━━━━━

## 🌟 Melhor Build
${melhorBuildTexto}`);
}

function criarEmbedPainelComandos() {
  return baseEmbed()
    .setTitle('# 📘 Central de Comandos')
    .setDescription(
`## Comandos liberados para todos os players

Use os botões abaixo para entender:
- **o que cada comando faz**
- **como usar**
- **quando usar**

## Dica rápida
Quem quiser enviar build deve usar o painel de envio:
> **Envie Seu Loadout**

E para consultar builds aprovadas:
> **/meta**

Clique em qualquer botão abaixo para ver a explicação.`);
}
function criarEmbedPainelADM() {
  return baseEmbed()
    .setTitle('# 🛡️ Central ADM')
    .setDescription(
`## Comandos de administração

Este painel reúne os comandos usados para:
- setup de canais
- gerenciamento de temporadas
- remoção de loadouts
- manutenção dos painéis

## Importante
Use estes comandos apenas nas salas corretas, para manter o servidor organizado.`);
}

function helpTextCommon(id) {
  const map = {
    help_meta: `# /meta\n## O que faz\nAbre o menu do meta por **categoria** e **arma**.\n\n## Quando usar\nQuando você quiser ver as builds aprovadas mais fortes e as novidades de cada arma.`,
    help_perfil: `# /perfil\n## O que faz\nMostra o perfil de um player.\n\n## O que aparece\n- builds aprovadas\n- curtidas recebidas\n- arma favorita\n- melhor build`,
    help_historico: `# /historico\n## O que faz\nMostra o histórico das temporadas que já foram encerradas.`,
    help_hall: `# /hall_da_fama\n## O que faz\nMostra a **temporada atual** e também quem venceu mais temporadas no histórico.`,
    help_guia: `# Guia Rápido para Players\n## Para enviar build\n1. Vá no painel **Envie Seu Loadout**\n2. Escolha categoria\n3. Escolha arma\n4. Escolha distância\n5. Envie nome + código\n\n## Depois disso\nSua build vai para análise da staff.`,
  };
  return map[id] || 'Comando não encontrado.';
}
function helpTextAdm(id) {
  const map = {
    adm_help_ranking_setup: `# /ranking_setup\n## O que faz\nCria ou recria a mensagem fixa do ranking.`,
    adm_help_envio_setup: `# /envio_setup\n## O que faz\nCria ou recria a mensagem fixa do canal de envio.`,
    adm_help_meta_setup: `# /meta_setup\n## O que faz\nCria ou recria a mensagem fixa do META no canal atual.`,
    adm_help_comandos_setup: `# /comandos_setup\n## O que faz\nCria ou recria o painel de ajuda para players no canal atual.`,
    adm_help_adm_setup: `# /adm_setup\n## O que faz\nCria ou recria o painel ADM no canal atual.`,
    adm_help_nova_temporada: `# /nova_temporada nome:...\n## O que faz\nEncerra a temporada atual, joga ela para o histórico e inicia uma nova.`,
    adm_help_remover: `# /remover_loadout id:...\n## O que faz\nRemove um loadout aprovado pelo ID.\n\n## Dica\nO ID aparece na embed pública do loadout.`,
  };
  return map[id] || 'Comando ADM não encontrado.';
}

function criarBotoesBuildPublica(build) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`codigo|${build.id}`).setLabel('Copiar código').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`like|${build.id}`).setLabel(`Curtir 👍 (${build.pontos})`).setStyle(ButtonStyle.Primary)
  );
}
function criarBotoesAnalise(idTemp) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`codigo_analise|${idTemp}`).setLabel('Copiar código').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`aprovar|${idTemp}`).setLabel('Aprovar').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`reprovar|${idTemp}`).setLabel('Reprovar').setStyle(ButtonStyle.Danger)
  );
}
function criarBotoesCategorias(prefixo) {
  return chunkArray(CATEGORIAS, 5).map(grupo => {
    const row = new ActionRowBuilder();
    grupo.forEach(cat => {
      const catIndex = CATEGORIAS.indexOf(cat);
      row.addComponents(new ButtonBuilder().setCustomId(`${prefixo}|cat|${catIndex}`).setLabel(cat).setStyle(ButtonStyle.Primary));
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
      row.addComponents(new ButtonBuilder().setCustomId(`${prefixo}|arma|${catIndex}|${paginaAtual}|${armaIndex}`).setLabel(arma).setStyle(ButtonStyle.Primary));
    });
    return row;
  });

  rows.push(new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`${prefixo}|page|${catIndex}|${paginaAtual - 1}`).setLabel('◀').setStyle(ButtonStyle.Secondary).setDisabled(paginaAtual <= 0),
    new ButtonBuilder().setCustomId(`noop|${prefixo}|${catIndex}|${paginaAtual}`).setLabel(`Página ${paginaAtual + 1}/${totalPages}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
    new ButtonBuilder().setCustomId(`${prefixo}|page|${catIndex}|${paginaAtual + 1}`).setLabel('▶').setStyle(ButtonStyle.Secondary).setDisabled(paginaAtual >= totalPages - 1)
  ));
  return rows;
}
function criarBotoesDistancia(flowId) {
  return [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`distancia|${flowId}|0`).setLabel('Curta distância').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`distancia|${flowId}|1`).setLabel('Média distância').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`distancia|${flowId}|2`).setLabel('Longa distância').setStyle(ButtonStyle.Primary)
  )];
}
function criarSelectDistanciaAprovacao(idTemp, atual) {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(`select_dist_aprov|${idTemp}`)
      .setPlaceholder(`Distância atual: ${atual || 'Não definida'}`)
      .addOptions(DISTANCIAS.map((d, i) => ({ label: d, value: String(i), default: d === atual })))
  );
}
function criarBotoesMetaCarrossel(categoriaIndex, armaIndex, modoLista, atual, total, buildId) {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`meta_nav|prev|${categoriaIndex}|${armaIndex}|${modoLista}|${atual - 1}`).setLabel('⬅').setStyle(ButtonStyle.Secondary).setDisabled(atual <= 0),
      new ButtonBuilder().setCustomId(`meta_codigo|${buildId}`).setLabel('📋 Copiar código').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`meta_nav|next|${categoriaIndex}|${armaIndex}|${modoLista}|${atual + 1}`).setLabel('➡').setStyle(ButtonStyle.Secondary).setDisabled(atual >= total - 1)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`meta_switch|${categoriaIndex}|${armaIndex}|top`).setLabel('🏆 Top 5').setStyle(modoLista === 'top' ? ButtonStyle.Success : ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`meta_switch|${categoriaIndex}|${armaIndex}|novidades`).setLabel('🆕 Novidades 5').setStyle(modoLista === 'novidades' ? ButtonStyle.Success : ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`meta_back|${categoriaIndex}`).setLabel('↩ Voltar').setStyle(ButtonStyle.Danger)
    )
  ];
}
function criarBotoesPainelComandos() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('help_meta').setLabel('/meta').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('help_perfil').setLabel('/perfil').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('help_historico').setLabel('/historico').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('help_hall').setLabel('/hall_da_fama').setStyle(ButtonStyle.Primary)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('help_guia').setLabel('Guia rápido').setStyle(ButtonStyle.Success)
    )
  ];
}
function criarBotoesPainelADM() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('adm_help_ranking_setup').setLabel('/ranking_setup').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('adm_help_envio_setup').setLabel('/envio_setup').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('adm_help_meta_setup').setLabel('/meta_setup').setStyle(ButtonStyle.Secondary)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('adm_help_comandos_setup').setLabel('/comandos_setup').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('adm_help_adm_setup').setLabel('/adm_setup').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('adm_help_nova_temporada').setLabel('/nova_temporada').setStyle(ButtonStyle.Secondary)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('adm_help_remover').setLabel('/remover_loadout').setStyle(ButtonStyle.Danger)
    )
  ];
}

async function upsertFixedMessage(channelId, messageId, payload) {
  const canal = await client.channels.fetch(channelId);
  if (!canal || canal.type !== ChannelType.GuildText) return null;
  if (!messageId) {
    const msg = await canal.send(payload);
    return msg.id;
  }
  try {
    const msg = await canal.messages.fetch(messageId);
    await msg.edit(payload);
    return msg.id;
  } catch {
    const msg = await canal.send(payload);
    return msg.id;
  }
}

async function atualizarMensagemRanking() {
  try {
    rankingMessageId = await upsertFixedMessage(RANKING_CHANNEL_ID, rankingMessageId, { embeds: [criarEmbedRanking()] });
    saveDB();
  } catch (error) {
    console.error('Erro ao atualizar ranking:', error);
  }
}
async function atualizarMensagemEnvio() {
  try {
    envioMessageId = await upsertFixedMessage(ENVIO_CHANNEL_ID, envioMessageId, {
      embeds: [criarEmbedEnvio()],
      components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('abrir_fluxo_envio').setLabel('Envie agora').setStyle(ButtonStyle.Success)
      )]
    });
    saveDB();
  } catch (error) {
    console.error('Erro ao atualizar envio:', error);
  }
}
async function atualizarMensagemMeta() {
  try {
    if (!metaChannelId) return;
    metaMessageId = await upsertFixedMessage(metaChannelId, metaMessageId, {
      embeds: [criarEmbedMetaHome()],
      components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('abrir_fluxo_meta').setLabel('Abrir meta').setStyle(ButtonStyle.Primary)
      )]
    });
    saveDB();
  } catch (error) {
    console.error('Erro ao atualizar meta:', error);
  }
}
async function atualizarPainelComandos() {
  try {
    if (!comandosChannelId) return;
    comandosMessageId = await upsertFixedMessage(comandosChannelId, comandosMessageId, {
      embeds: [criarEmbedPainelComandos()],
      components: criarBotoesPainelComandos()
    });
    saveDB();
  } catch (error) {
    console.error('Erro ao atualizar painel comandos:', error);
  }
}
async function atualizarPainelADM() {
  try {
    if (!admChannelId) return;
    admMessageId = await upsertFixedMessage(admChannelId, admMessageId, {
      embeds: [criarEmbedPainelADM()],
      components: criarBotoesPainelADM()
    });
    saveDB();
  } catch (error) {
    console.error('Erro ao atualizar painel ADM:', error);
  }
}

async function publicarBuildNoCanal(build) {
  const canal = await client.channels.fetch(LOADOUTS_CHANNEL_ID);
  if (!canal || canal.type !== ChannelType.GuildText) throw new Error('Canal de loadouts aprovados não encontrado ou inválido.');
  const msg = await canal.send({ embeds: [criarEmbedBuild(build)], components: [criarBotoesBuildPublica(build)] });
  build.publicMessageId = msg.id;
  saveDB();
}
async function enviarParaAnalise(build) {
  const canal = await client.channels.fetch(ANALISE_CHANNEL_ID);
  if (!canal || canal.type !== ChannelType.GuildText) throw new Error('Canal de análise não encontrado ou inválido.');
  pendentesAprovacao[build.id] = build;
  saveDB();
  const msg = await canal.send({ embeds: [criarEmbedAnalise(build, build.id)], components: [criarBotoesAnalise(build.id)] });
  pendentesAprovacao[build.id].analiseMessageId = msg.id;
  saveDB();
}

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'ranking_setup') {
        await interaction.deferReply({ ephemeral: true });
        rankingMessageId = null;
        saveDB();
        await atualizarMensagemRanking();
        return interaction.editReply('✅ Ranking atualizado.');
      }

      if (interaction.commandName === 'envio_setup') {
        await interaction.deferReply({ ephemeral: true });
        envioMessageId = null;
        saveDB();
        await atualizarMensagemEnvio();
        return interaction.editReply('✅ Mensagem de envio atualizada.');
      }

      if (interaction.commandName === 'meta_setup') {
        await interaction.deferReply({ ephemeral: true });
        metaChannelId = interaction.channelId;
        metaMessageId = null;
        saveDB();
        await atualizarMensagemMeta();
        return interaction.editReply('✅ Painel do META criado/atualizado neste canal.');
      }

      if (interaction.commandName === 'comandos_setup') {
        await interaction.deferReply({ ephemeral: true });
        comandosChannelId = interaction.channelId;
        comandosMessageId = null;
        saveDB();
        await atualizarPainelComandos();
        return interaction.editReply('✅ Painel de comandos criado/atualizado neste canal.');
      }

      if (interaction.commandName === 'adm_setup') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: '❌ Apenas ADMs podem usar este comando.', ephemeral: true });
        }
        await interaction.deferReply({ ephemeral: true });
        admChannelId = interaction.channelId;
        admMessageId = null;
        saveDB();
        await atualizarPainelADM();
        return interaction.editReply('✅ Painel ADM criado/atualizado neste canal.');
      }

      if (interaction.commandName === 'nova_temporada') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: '❌ Apenas ADMs podem iniciar uma nova temporada.', ephemeral: true });
        }
        const nome = interaction.options.getString('nome')?.trim();
        if (!nome) return interaction.reply({ content: '❌ Informe um nome válido para a nova temporada.', ephemeral: true });
        await interaction.deferReply({ ephemeral: true });
        const nomeAntigo = temporadaAtual.nome;
        iniciarNovaTemporada(nome);
        await atualizarMensagemRanking();
        await atualizarMensagemEnvio();
        await atualizarMensagemMeta();
        await atualizarPainelComandos();
        await atualizarPainelADM();
        return interaction.editReply(`✅ Temporada encerrada: **${nomeAntigo}**\n🚀 Nova temporada iniciada: **${nome}**`);
      }

      if (interaction.commandName === 'historico') {
        return interaction.reply({ embeds: [criarEmbedHistorico()], ephemeral: true });
      }
      if (interaction.commandName === 'hall_da_fama') {
        return interaction.reply({ embeds: [criarEmbedHallDaFama()], ephemeral: true });
      }
      if (interaction.commandName === 'perfil') {
        const targetUser = interaction.options.getUser('usuario') || interaction.user;
        return interaction.reply({ embeds: [criarEmbedPerfil(targetUser, getPerfil(targetUser.id))], ephemeral: true });
      }
      if (interaction.commandName === 'meta') {
        return interaction.reply({ content: '🔥 Escolha a categoria da arma:', components: criarBotoesCategorias('meta'), ephemeral: true });
      }
      if (interaction.commandName === 'remover_loadout') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: '❌ Apenas ADMs podem remover loadouts.', ephemeral: true });
        }
        const id = interaction.options.getString('id');
        const idx = builds.findIndex(b => b.id === id);
        if (idx === -1) return interaction.reply({ content: `❌ Nenhum loadout encontrado com ID \`${id}\`.`, ephemeral: true });
        const build = builds[idx];
        builds.splice(idx, 1);
        saveDB();
        try {
          if (build.publicMessageId) {
            const canal = await client.channels.fetch(LOADOUTS_CHANNEL_ID);
            const msg = await canal.messages.fetch(build.publicMessageId);
            await msg.delete().catch(() => {});
          }
        } catch {}
        await atualizarMensagemRanking();
        return interaction.reply({ content: `🗑️ Loadout removido com sucesso:\n**${build.nome}** • ${build.arma} • ${build.distancia || 'N/D'}`, ephemeral: true });
      }
    }

    if (interaction.isStringSelectMenu()) {
      const parts = interaction.customId.split('|');
      if (parts[0] === 'select_dist_aprov') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: '❌ Apenas ADMs podem alterar a distância.', ephemeral: true });
        }
        const idTemp = parts[1];
        const build = pendentesAprovacao[idTemp];
        if (!build) return interaction.reply({ content: '❌ Build pendente não encontrada.', ephemeral: true });
        const dist = getDistanciaByIndex(Number(interaction.values[0]));
        build.distancia = dist;
        pendentesAprovacao[idTemp] = build;
        saveDB();
        return interaction.reply({ content: `✅ Distância da build **${build.nome}** atualizada para **${dist}**.`, ephemeral: true });
      }
    }

    if (interaction.isButton()) {
      const parts = interaction.customId.split('|');
      const action = parts[0];

      if (action.startsWith('help_')) {
        return interaction.reply({ content: helpTextCommon(action), ephemeral: true });
      }
      if (action.startsWith('adm_help_')) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
          return interaction.reply({ content: '❌ Esse painel é apenas para ADMs.', ephemeral: true });
        }
        return interaction.reply({ content: helpTextAdm(action), ephemeral: true });
      }

      if (action === 'noop') return interaction.reply({ content: 'ℹ️ Use as setas para navegar.', ephemeral: true });

      if (interaction.customId === 'abrir_fluxo_envio') {
        return interaction.reply({ content: '📦 Escolha a categoria da arma:', components: criarBotoesCategorias('envio'), ephemeral: true });
      }
      if (interaction.customId === 'abrir_fluxo_meta') {
        return interaction.reply({ content: '🔥 Escolha a categoria da arma:', components: criarBotoesCategorias('meta'), ephemeral: true });
      }

      if (action === 'envio' && parts[1] === 'cat') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        if (!categoria) return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        await interaction.deferUpdate();
        return interaction.editReply({ content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`, components: criarBotoesArmas('envio', categoria, 0) });
      }

      if (action === 'envio' && parts[1] === 'page') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        const page = Number(parts[3]) || 0;
        if (!categoria) return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        await interaction.deferUpdate();
        return interaction.editReply({ content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`, components: criarBotoesArmas('envio', categoria, page) });
      }

      if (action === 'envio' && parts[1] === 'arma') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        const arma = getArmaByIndex(categoria, Number(parts[4]));
        if (!categoria || !arma) return interaction.reply({ content: '❌ Arma inválida.', ephemeral: true });
        const flowId = gerarIdCurto();
        fluxosEnvio[flowId] = { userId: interaction.user.id, categoria, arma };
        await interaction.deferUpdate();
        return interaction.editReply({ content: `📏 Agora escolha a distância para a build da arma **${arma}**:`, components: criarBotoesDistancia(flowId) });
      }

      if (action === 'distancia') {
        const flowId = parts[1];
        const dist = getDistanciaByIndex(Number(parts[2]));
        const fluxo = fluxosEnvio[flowId];
        if (!fluxo) return interaction.reply({ content: '❌ Fluxo expirado. Clique em **Envie agora** novamente.', ephemeral: true });
        if (fluxo.userId !== interaction.user.id) return interaction.reply({ content: '❌ Esse fluxo pertence a outro usuário.', ephemeral: true });
        fluxo.distancia = dist;
        fluxosEnvio[flowId] = fluxo;

        const modal = new ModalBuilder().setCustomId(`modal_enviar_build_${flowId}`).setTitle('Enviar Build');
        const nomeInput = new TextInputBuilder().setCustomId('nome_build').setLabel('Nome da build').setStyle(TextInputStyle.Short).setPlaceholder('Ex: M4A1 Budget Hip Fire').setRequired(true).setMaxLength(60);
        const codigoInput = new TextInputBuilder().setCustomId('codigo_build').setLabel('Código completo da build').setStyle(TextInputStyle.Paragraph).setPlaceholder('Ex: Fuzil de assalto M4A1-Zona de Risco-6H6S1BS08BK38R05C0LGG').setRequired(true).setMaxLength(250);
        modal.addComponents(new ActionRowBuilder().addComponents(nomeInput), new ActionRowBuilder().addComponents(codigoInput));
        return interaction.showModal(modal);
      }

      if (action === 'meta' && parts[1] === 'cat') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        if (!categoria) return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        await interaction.deferUpdate();
        return interaction.editReply({ content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`, components: criarBotoesArmas('meta', categoria, 0) });
      }

      if (action === 'meta' && parts[1] === 'page') {
        const categoria = getCategoriaByIndex(Number(parts[2]));
        const page = Number(parts[3]) || 0;
        if (!categoria) return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        await interaction.deferUpdate();
        return interaction.editReply({ content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`, components: criarBotoesArmas('meta', categoria, page) });
      }

      if (action === 'meta' && parts[1] === 'arma') {
        const categoriaIndex = Number(parts[2]);
        const categoria = getCategoriaByIndex(categoriaIndex);
        const armaIndex = Number(parts[4]);
        const arma = getArmaByIndex(categoria, armaIndex);
        if (!categoria || !arma) return interaction.reply({ content: '❌ Arma inválida.', ephemeral: true });

        const top = getTopBuildsByCategoriaArma(categoria, arma, 5);
        if (top.length === 0) {
          await interaction.deferUpdate();
          return interaction.editReply({
            content: `❌ Ainda não existem builds aprovadas para **${arma}**.`,
            embeds: [],
            components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`meta_back|${categoriaIndex}`).setLabel('↩ Voltar').setStyle(ButtonStyle.Danger))]
          });
        }

        const item = top[0];
        await interaction.deferUpdate();
        return interaction.editReply({ content: '', embeds: [criarEmbedMetaCarrossel(categoria, arma, item, 0, top.length, 'top')], components: criarBotoesMetaCarrossel(categoriaIndex, armaIndex, 'top', 0, top.length, item.build.id) });
      }

      if (action === 'meta_nav') {
        const categoriaIndex = Number(parts[2]);
        const armaIndex = Number(parts[3]);
        const modoLista = parts[4];
        const atualIndex = Number(parts[5]);
        const categoria = getCategoriaByIndex(categoriaIndex);
        const arma = getArmaByIndex(categoria, armaIndex);
        if (!categoria || !arma) return interaction.reply({ content: '❌ Dados inválidos do meta.', ephemeral: true });

        const lista = modoLista === 'novidades' ? getNovidadesByCategoriaArma(categoria, arma, 5) : getTopBuildsByCategoriaArma(categoria, arma, 5);
        if (!lista.length) return interaction.reply({ content: '❌ Nenhuma build encontrada.', ephemeral: true });

        const novoIndex = Math.max(0, Math.min(atualIndex, lista.length - 1));
        const item = lista[novoIndex];
        await interaction.deferUpdate();
        return interaction.editReply({ content: '', embeds: [criarEmbedMetaCarrossel(categoria, arma, item, novoIndex, lista.length, modoLista)], components: criarBotoesMetaCarrossel(categoriaIndex, armaIndex, modoLista, novoIndex, lista.length, item.build.id) });
      }

      if (action === 'meta_switch') {
        const categoriaIndex = Number(parts[1]);
        const armaIndex = Number(parts[2]);
        const modoLista = parts[3];
        const categoria = getCategoriaByIndex(categoriaIndex);
        const arma = getArmaByIndex(categoria, armaIndex);
        if (!categoria || !arma) return interaction.reply({ content: '❌ Dados inválidos.', ephemeral: true });

        const lista = modoLista === 'novidades' ? getNovidadesByCategoriaArma(categoria, arma, 5) : getTopBuildsByCategoriaArma(categoria, arma, 5);
        if (!lista.length) return interaction.reply({ content: modoLista === 'novidades' ? '❌ Ainda não existem novidades para essa arma.' : '❌ Ainda não existem builds top para essa arma.', ephemeral: true });

        const item = lista[0];
        await interaction.deferUpdate();
        return interaction.editReply({ content: '', embeds: [criarEmbedMetaCarrossel(categoria, arma, item, 0, lista.length, modoLista)], components: criarBotoesMetaCarrossel(categoriaIndex, armaIndex, modoLista, 0, lista.length, item.build.id) });
      }

      if (action === 'meta_back') {
        const categoriaIndex = Number(parts[1]);
        const categoria = getCategoriaByIndex(categoriaIndex);
        if (!categoria) return interaction.reply({ content: '❌ Categoria inválida.', ephemeral: true });
        await interaction.deferUpdate();
        return interaction.editReply({ content: `🔥 Categoria selecionada: **${categoria}**\nAgora escolha a arma:`, embeds: [], components: criarBotoesArmas('meta', categoria, 0) });
      }

      if (action === 'meta_codigo' || action === 'codigo') {
        const build = builds.find(b => b.id === parts[1]);
        if (!build) return interaction.reply({ content: '❌ Build não encontrada.', ephemeral: true });
        return interaction.reply({ content: `📋 **Código completo da build ${build.nome}:**\n\n\`\`\`\n${build.fullCodigo}\n\`\`\``, ephemeral: true });
      }

      if (action === 'codigo_analise') {
        const build = pendentesAprovacao[parts[1]];
        if (!build) return interaction.reply({ content: '❌ Build pendente não encontrada.', ephemeral: true });
        return interaction.reply({ content: `📋 **Código completo da build ${build.nome}:**\n\n\`\`\`\n${build.fullCodigo}\n\`\`\``, ephemeral: true });
      }

      if (action === 'confirmar') {
        const idTemp = parts[1];
        const dados = confirmacoesPendentes[idTemp];
        if (!dados) return interaction.reply({ content: '❌ Essa confirmação expirou.', ephemeral: true });
        if (dados.userId !== interaction.user.id) return interaction.reply({ content: '❌ Apenas quem enviou pode confirmar.', ephemeral: true });
        delete confirmacoesPendentes[idTemp];
        saveDB();
        return enviarBuildParaFila({ ...dados, interaction, edit: true });
      }

      if (action === 'cancelar') {
        delete confirmacoesPendentes[parts[1]];
        saveDB();
        return interaction.update({ content: '❌ Envio cancelado.', components: [], embeds: [] });
      }

      if (action === 'aprovar') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: '❌ Apenas ADMs podem aprovar builds.', ephemeral: true });
        const idTemp = parts[1];
        const build = pendentesAprovacao[idTemp];
        if (!build) return interaction.reply({ content: '❌ Essa build pendente não foi encontrada.', ephemeral: true });
        aguardandoImagemAprovacao[interaction.user.id] = { pendenciaId: idTemp };
        saveDB();
        return interaction.reply({
          content: `🖼️ Agora você pode **confirmar ou trocar a distância** abaixo.\nDepois disso, envie **apenas a imagem** desta build neste canal para concluir a aprovação.`,
          components: [criarSelectDistanciaAprovacao(idTemp, build.distancia)],
          ephemeral: true
        });
      }

      if (action === 'reprovar') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: '❌ Apenas ADMs podem reprovar builds.', ephemeral: true });
        const idTemp = parts[1];
        const build = pendentesAprovacao[idTemp];
        if (!build) return interaction.reply({ content: '❌ Essa build pendente não foi encontrada.', ephemeral: true });
        delete pendentesAprovacao[idTemp];
        saveDB();
        return interaction.update({ content: `❌ Build **${build.nome}** reprovada por ${mention(interaction.user.id, interaction.user.username)}.`, embeds: [], components: [] });
      }

      if (action === 'like') {
        const build = builds.find(b => b.id === parts[1]);
        if (!build) return interaction.reply({ content: '❌ Build não encontrada.', ephemeral: true });
        if (build.votaram.includes(interaction.user.id)) return interaction.reply({ content: '⚠️ Você já curtiu essa build. Seu voto é permanente 👍', ephemeral: true });
        build.pontos++;
        build.votaram.push(interaction.user.id);
        saveDB();
        await interaction.update({ embeds: [criarEmbedBuild(build)], components: [criarBotoesBuildPublica(build)] });
        await atualizarMensagemRanking();
      }
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_enviar_build_')) {
      const flowId = interaction.customId.replace('modal_enviar_build_', '');
      const fluxo = fluxosEnvio[flowId];
      if (!fluxo) return interaction.reply({ content: '❌ Fluxo de envio expirou. Clique em **Envie agora** novamente.', ephemeral: true });
      if (fluxo.userId !== interaction.user.id) return interaction.reply({ content: '❌ Esse envio pertence a outro usuário.', ephemeral: true });

      const nome = interaction.fields.getTextInputValue('nome_build').trim();
      const texto = interaction.fields.getTextInputValue('codigo_build').trim();
      const { categoria, arma, distancia } = fluxo;
      delete fluxosEnvio[flowId];

      const parsed = parseCodigoCompleto(texto);
      if (!parsed) return interaction.reply({ content: '❌ Código inválido!\n\nUse o formato:\n`Fuzil de assalto M4A1-Zona de Risco-6H6S1BS08BK38R05C0LGG`', ephemeral: true });

      const { identificacao, modo, codigoFinal } = parsed;
      if (!/^[A-Z0-9]{20,40}$/.test(codigoFinal)) return interaction.reply({ content: `❌ O código final da build é inválido:\n\`${codigoFinal}\`\n\nEle precisa ter entre **20 e 40 caracteres** e usar apenas **letras maiúsculas e números**.`, ephemeral: true });
      if (!identificacao.toLowerCase().includes(arma.toLowerCase())) return interaction.reply({ content: `❌ O código enviado não parece ser da arma **${arma}** que você selecionou.`, ephemeral: true });

      const existe = builds.find(b => b.codigoFinal === codigoFinal);
      if (existe) return interaction.reply({ content: `❌ Essa build já existe!\n\n🔫 ${existe.nome}\nCategoria: ${existe.categoria}\nArma: ${existe.arma}\nModo: ${existe.modo}\n👍 ${existe.pontos}`, ephemeral: true });

      let buildParecida = null;
      let sim = 0;
      for (const b of builds) {
        if (b.arma === arma && b.modo === modo) {
          const s = similaridade(codigoFinal, b.codigoFinal);
          if (s >= 0.85) { buildParecida = b; sim = s; break; }
        }
      }

      if (buildParecida) {
        const idTemp = gerarIdCurto();
        confirmacoesPendentes[idTemp] = {
          id: idTemp, nome, categoria, arma, distancia, identificacao, modo,
          codigoFinal, fullCodigo: texto, userId: interaction.user.id,
          username: interaction.user.username, pontos: 0, votaram: []
        };
        saveDB();
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`confirmar|${idTemp}`).setLabel('Confirmar envio').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId(`cancelar|${idTemp}`).setLabel('Cancelar').setStyle(ButtonStyle.Danger)
        );
        return interaction.reply({
          content: `⚠️ Build parecida encontrada!\n\n🔫 ${buildParecida.nome}\nCategoria: ${buildParecida.categoria}\nArma: ${buildParecida.arma}\nModo: ${buildParecida.modo}\n👍 ${buildParecida.pontos}\n\n📊 Similaridade: ${(sim * 100).toFixed(0)}%\n\nEssa build pode não se destacar no meta.\nDeseja continuar mesmo assim?`,
          components: [row], ephemeral: true
        });
      }

      return enviarBuildParaFila({
        id: gerarIdCurto(), nome, categoria, arma, distancia, identificacao, modo,
        codigoFinal, fullCodigo: texto, interaction, username: interaction.user.username, userId: interaction.user.id
      });
    }
  } catch (error) {
    console.error('ERRO NO interactionCreate:', error);
    if (interaction.replied || interaction.deferred) {
      try { await interaction.followUp({ content: '❌ Ocorreu um erro ao processar essa ação.', ephemeral: true }); } catch {}
    } else {
      try { await interaction.reply({ content: '❌ Ocorreu um erro ao processar essa ação.', ephemeral: true }); } catch {}
    }
  }
});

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
      saveDB();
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

    const buildFinal = { ...build, imagemUrl: anexo.url, aprovadoEm: Date.now() };
    builds.push(buildFinal);
    saveDB();

    await publicarBuildNoCanal(buildFinal);
    await atualizarMensagemRanking();

    if (build.analiseMessageId) {
      try {
        const canalAnalise = await client.channels.fetch(ANALISE_CHANNEL_ID);
        const msgAnalise = await canalAnalise.messages.fetch(build.analiseMessageId);
        await msgAnalise.edit({ content: `✅ Build **${buildFinal.nome}** aprovada por ${mention(message.author.id, message.author.username)}.`, embeds: [], components: [] });
      } catch {}
    }

    await message.reply(`✅ Build **${buildFinal.nome}** aprovada com sucesso e enviada para o canal de loadouts.`);
  } catch (error) {
    console.error('ERRO NO messageCreate:', error);
  }
});

async function enviarBuildParaFila({ id, nome, categoria, arma, distancia, identificacao, modo, codigoFinal, fullCodigo, interaction, username, userId, edit = false }) {
  const build = {
    id, nome, categoria, arma, distancia, identificacao, modo, codigoFinal, fullCodigo,
    imagemUrl: null, user: userId, username, pontos: 0, votaram: []
  };
  await enviarParaAnalise(build);
  if (edit) return interaction.update({ content: '📨 Sua build foi enviada para análise dos ADMs.', components: [], embeds: [] });
  return interaction.reply({ content: '📨 Sua build foi enviada para análise dos ADMs.', ephemeral: true });
}

client.once('clientReady', async () => {
  console.log(`🔥 Bot online como ${client.user.tag}`);
  await atualizarMensagemRanking();
  await atualizarMensagemEnvio();
  await atualizarMensagemMeta();
  await atualizarPainelComandos();
  await atualizarPainelADM();
});

client.login(TOKEN);
