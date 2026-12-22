/**
 * Controle de senhas — Casamento Vanessa & Gabriel
 *
 * Cole este código em: Planilha_Casamento → Extensões → Apps Script,
 * SUBSTITUINDO todo o código anterior (o antigo recebia as confirmações de RSVP,
 * que foram encerradas; as respostas já gravadas continuam na aba Confirmações).
 * Veja o passo a passo no README.md do repositório.
 *
 * Aba de origem:  "Convidados"  (A = nome, B = lado, E = RSVP, H = mesa, J = convite/família,
 *                                 coluna "Online?" = caixa marcada para quem recebe o convite online)
 * Abas geradas:   "Senhas"      (uma linha por pessoa: cada pessoa tem a sua senha)
 *                 "Convites"    (uma linha por família: um link e um WhatsApp por convite)
 *
 * Quem tiver o mesmo texto na coluna J da aba Convidados fica no mesmo convite
 * (ex.: "Família Jones"). Com a coluna J vazia, a pessoa recebe um convite só dela.
 *
 * Só quem está marcado na coluna "Online?" tem senha válida. Quem está desmarcado
 * (convite físico) fica com a senha "NÃO ONLINE": não aparece em convite, não entra na
 * lista de envio e não vale na portaria. Marcando depois, a mesma senha volta a valer.
 */

const ABA_CONVIDADOS = 'Convidados';
const ABA_SENHAS = 'Senhas';
const ABA_CONVITES = 'Convites';
const COL_CONVITE_CONVIDADOS = 10; // coluna J
const NAO_ONLINE = 'NÃO ONLINE';
// Senha que vale (aparece no convite e é aceita na portaria).
const ativa_ = s => s.situacao !== 'CANCELADA' && s.situacao !== NAO_ONLINE;

const CAB_SENHAS = ['Senha', 'Convidado', 'Convite', 'Lado', 'Mesa',
  'Situação', 'Entrada em', 'Conferida por'];
const CS = { senha: 1, nome: 2, convite: 3, lado: 4, mesa: 5, situacao: 6, entrada: 7, por: 8 };

const CAB_CONVITES = ['Código', 'Convite', 'Pessoas', 'Quem', 'Mesa', 'WhatsApp', 'Link',
  'Enviado em', 'Abriu em'];
const CC = { codigo: 1, convite: 2, pessoas: 3, quem: 4, mesa: 5, whats: 6, link: 7, enviado: 8, abriu: 9 };

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I

// ---------------------------------------------------------------------
//  Menu na planilha
// ---------------------------------------------------------------------
function onOpen() {
  SpreadsheetApp.getUi().createMenu('💍 Senhas')
    .addItem('Gerar/atualizar senhas e convites', 'gerarSenhas')
    .addItem('Definir PIN da equipe', 'definirPin')
    .addItem('Definir endereço do site', 'definirSite')
    .addToUi();
}

function definirPin() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('PIN da equipe', 'PIN usado na página de envio e na portaria (ex.: 4 a 6 números):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  PropertiesService.getScriptProperties().setProperty('PIN', r.getResponseText().trim());
  ui.alert('PIN salvo.');
}

function definirSite() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Endereço do site', 'Ex.: https://victoralbertins.github.io/casamento-senhas/', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  let url = r.getResponseText().trim();
  if (url && !url.endsWith('/')) url += '/';
  PropertiesService.getScriptProperties().setProperty('SITE', url);
  atualizarLinks_();
  ui.alert('Endereço salvo e links atualizados.');
}

// ---------------------------------------------------------------------
//  Gera uma senha para cada convidado que ainda não tem e monta os convites.
//  Pode rodar quantas vezes quiser: quem já tem senha mantém a mesma,
//  e cada convite mantém o código, o WhatsApp e o histórico de envio.
// ---------------------------------------------------------------------
function gerarSenhas() {
  const ss = SpreadsheetApp.getActive();
  const conv = ss.getSheetByName(ABA_CONVIDADOS);
  if (!conv.getRange(1, COL_CONVITE_CONVIDADOS).getValue()) {
    conv.getRange(1, COL_CONVITE_CONVIDADOS).setValue('Convite (família)').setFontWeight('bold');
  }
  const aba = abaCom_(ABA_SENHAS, CAB_SENHAS);

  // Coluna "Online?" (caixa de seleção), procurada pelo título. Sem ela, todos são online.
  const titulos = conv.getRange(1, 1, 1, conv.getLastColumn()).getDisplayValues()[0]
    .map(t => t.trim().toLowerCase());
  const colOnline = titulos.findIndex(t => t.startsWith('online')) + 1; // 0 = não existe
  const largura = Math.max(COL_CONVITE_CONVIDADOS, colOnline);
  const marcado = v => v === true || /^(true|sim|s|x|verdadeiro|1)$/i.test(String(v).trim());

  // Lê os convidados e define o nome do convite de cada um.
  const contagem = {};
  const convidados = conv.getRange(2, 1, Math.max(conv.getLastRow() - 1, 1), largura).getValues()
    .map(r => ({ nome: String(r[0]).trim(), lado: r[1], rsvp: String(r[4]).trim().toLowerCase(),
      mesa: r[7], grupo: String(r[9] || '').trim(), online: !colOnline || marcado(r[colOnline - 1]) }))
    .filter(c => c.nome && c.rsvp !== 'não' && c.rsvp !== 'nao');
  convidados.forEach(c => { const k = c.nome.toLowerCase(); contagem[k] = (contagem[k] || 0) + 1; });

  const atuais = lerSenhas_(aba);
  const usadas = new Set(atuais.map(s => s.senha));
  lerConvites_().forEach(c => usadas.add(c.codigo));
  // Quantas vezes cada nome já aparece na aba Senhas (há nomes repetidos, ex.: "Caio").
  const jaTem = {};
  atuais.forEach(s => { const k = s.nome.toLowerCase(); jaTem[k] = (jaTem[k] || 0) + 1; });

  const vistos = {}, novas = [];
  const blocoAtual = atuais.length
    ? aba.getRange(2, CS.convite, aba.getLastRow() - 1, 3).getValues() : [];
  const situacoes = atuais.length
    ? aba.getRange(2, CS.situacao, aba.getLastRow() - 1, 1).getValues() : [];
  let mudou = false, mudouSituacao = false, online = 0;

  convidados.forEach(c => {
    const k = c.nome.toLowerCase();
    vistos[k] = (vistos[k] || 0) + 1;
    // Sem coluna J: convite individual (nomes repetidos ganham um número).
    const convite = c.grupo || (contagem[k] > 1 ? c.nome + ' (' + vistos[k] + ')' : c.nome);
    if (c.online) online++;

    if (vistos[k] <= (jaTem[k] || 0)) {
      // Já tem senha: só atualiza convite, lado e mesa se mudaram.
      const s = atuais.filter(x => x.nome.toLowerCase() === k)[vistos[k] - 1];
      const i = s.linha - 2;
      const novo = [convite, c.lado, c.mesa];
      if (blocoAtual[i].some((v, j) => String(v) !== String(novo[j]))) { blocoAtual[i] = novo; mudou = true; }
      // Online desmarcado desativa a senha; marcado de novo, ela volta a valer (USADA não muda).
      const sit = String(situacoes[i][0] || 'VÁLIDA');
      const nova = !c.online && sit === 'VÁLIDA' ? NAO_ONLINE : (c.online && sit === NAO_ONLINE ? 'VÁLIDA' : sit);
      if (nova !== sit) { situacoes[i][0] = nova; mudouSituacao = true; }
      return;
    }
    let senha;
    do { senha = novoCodigo_(); } while (usadas.has(senha));
    usadas.add(senha);
    novas.push([senha, c.nome, convite, c.lado, c.mesa, c.online ? 'VÁLIDA' : NAO_ONLINE, '', '']);
  });

  if (mudou) aba.getRange(2, CS.convite, blocoAtual.length, 3).setValues(blocoAtual);
  if (mudouSituacao) aba.getRange(2, CS.situacao, situacoes.length, 1).setValues(situacoes);
  if (novas.length) aba.getRange(aba.getLastRow() + 1, 1, novas.length, CAB_SENHAS.length).setValues(novas);

  const nConvites = montarConvites_(usadas);
  SpreadsheetApp.getUi().alert(
    online + ' convidado(s) online com senha válida, em ' + nConvites + ' convites.\n' +
    (convidados.length - online) + ' sem convite online (senha desativada: "' + NAO_ONLINE + '").\n' +
    novas.length + ' senha(s) nova(s) nesta rodada.');
}

// Reescreve a aba Convites a partir da aba Senhas, mantendo código, WhatsApp e datas.
function montarConvites_(usadas) {
  const aba = abaCom_(ABA_CONVITES, CAB_CONVITES);
  const site = PropertiesService.getScriptProperties().getProperty('SITE') || '';
  const antigos = {};
  lerConvites_().forEach(c => { antigos[c.convite] = c; });

  const grupos = [], porNome = {};
  lerSenhas_(SpreadsheetApp.getActive().getSheetByName(ABA_SENHAS))
    .filter(ativa_)
    .forEach(s => {
      if (!porNome[s.convite]) { porNome[s.convite] = { convite: s.convite, pessoas: [] }; grupos.push(porNome[s.convite]); }
      porNome[s.convite].pessoas.push(s);
    });

  const linhas = grupos.map(g => {
    const a = antigos[g.convite] || {};
    let codigo = a.codigo;
    if (!codigo) { do { codigo = novoCodigo_(); } while (usadas.has(codigo)); usadas.add(codigo); }
    delete antigos[g.convite];
    const mesas = [...new Set(g.pessoas.map(p => String(p.mesa)).filter(String))].join(' / ');
    return [codigo, g.convite, g.pessoas.length, g.pessoas.map(p => p.nome).join(', '), mesas,
      a.whats || '', site ? site + '?f=' + codigo : '', a.enviado || '', a.abriu || ''];
  });
  // Convites que deixaram de existir (ex.: família renomeada) ficam no fim com 0 pessoas,
  // para não perder o WhatsApp digitado.
  Object.keys(antigos).forEach(k => {
    const a = antigos[k];
    if (!a.whats && !a.enviado && !a.abriu) return; // nada a preservar
    linhas.push([a.codigo, a.convite, 0, '', '', a.whats, '', a.enviado, a.abriu]);
  });

  if (aba.getLastRow() > 1) aba.getRange(2, 1, aba.getLastRow() - 1, CAB_CONVITES.length).clearContent();
  aba.getRange(2, CC.whats, Math.max(linhas.length, 1), 1).setNumberFormat('@'); // WhatsApp como texto
  if (linhas.length) aba.getRange(2, 1, linhas.length, CAB_CONVITES.length).setValues(linhas);
  return grupos.length;
}

function abaCom_(nome, cabecalho) {
  const ss = SpreadsheetApp.getActive();
  let aba = ss.getSheetByName(nome);
  if (!aba) {
    aba = ss.insertSheet(nome);
    aba.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]).setFontWeight('bold');
    aba.setFrozenRows(1);
  }
  return aba;
}

function novoCodigo_() {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
  return s;
}

function atualizarLinks_() {
  const aba = SpreadsheetApp.getActive().getSheetByName(ABA_CONVITES);
  if (!aba || aba.getLastRow() < 2) return;
  const site = PropertiesService.getScriptProperties().getProperty('SITE') || '';
  const n = aba.getLastRow() - 1;
  const codigos = aba.getRange(2, CC.codigo, n, 1).getValues();
  aba.getRange(2, CC.link, n, 1).setValues(codigos.map(r => [r[0] ? site + '?f=' + r[0] : '']));
}

function lerSenhas_(aba) {
  if (!aba || aba.getLastRow() < 2) return [];
  return aba.getRange(2, 1, aba.getLastRow() - 1, CAB_SENHAS.length).getDisplayValues()
    .map((r, i) => ({
      linha: i + 2, senha: r[0].trim().toUpperCase(), nome: r[1], convite: r[2] || r[1], mesa: r[4],
      situacao: r[5] || 'VÁLIDA', entrada: r[6], por: r[7],
    }))
    .filter(s => s.senha);
}

function lerConvites_() {
  const aba = SpreadsheetApp.getActive().getSheetByName(ABA_CONVITES);
  if (!aba || aba.getLastRow() < 2) return [];
  return aba.getRange(2, 1, aba.getLastRow() - 1, CAB_CONVITES.length).getDisplayValues()
    .map((r, i) => ({
      linha: i + 2, codigo: r[0].trim().toUpperCase(), convite: r[1], pessoas: Number(r[2]) || 0,
      quem: r[3], mesa: r[4], whats: r[5], enviado: r[7], abriu: r[8],
    }))
    .filter(c => c.codigo);
}

// ---------------------------------------------------------------------
//  API usada pelo site (publicar como App da Web)
// ---------------------------------------------------------------------
function doGet(e) {
  const p = (e && e.parameter) || {};
  let r;
  try { r = responder_(p); } catch (err) { r = { ok: false, motivo: 'erro', detalhe: String(err) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function responder_(p) {
  const ss = SpreadsheetApp.getActive();
  const aba = ss.getSheetByName(ABA_SENHAS);
  const limpar = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const c = limpar(p.c), f = limpar(p.f);
  const pinOk = () => {
    const pin = PropertiesService.getScriptProperties().getProperty('PIN');
    return pin && String(p.pin) === pin;
  };
  const agora = () => Utilities.formatDate(new Date(), 'America/Recife', 'dd/MM/yyyy HH:mm:ss');
  const marcarAbriu = cv => {
    if (cv && !cv.abriu) ss.getSheetByName(ABA_CONVITES).getRange(cv.linha, CC.abriu).setValue(agora());
  };
  const publico = s => ({ senha: s.senha, nome: s.nome, mesa: s.mesa, situacao: s.situacao });

  switch (p.acao) {
    // Público: o convidado abre o link da família (?f=) ...
    case 'familia': {
      const cv = lerConvites_().find(x => x.codigo === f);
      if (!cv) return { ok: false, motivo: 'inexistente' };
      const pessoas = lerSenhas_(aba).filter(s => s.convite === cv.convite && ativa_(s));
      if (!pessoas.length) return { ok: false, motivo: 'inexistente' };
      marcarAbriu(cv);
      return { ok: true, codigo: cv.codigo, convite: cv.convite, pessoas: pessoas.map(publico) };
    }

    // ... ou o link de uma senha só (?c=).
    case 'convite': {
      const s = lerSenhas_(aba).find(x => x.senha === c);
      if (!s) return { ok: false, motivo: 'inexistente' };
      if (!ativa_(s)) return { ok: false, motivo: 'cancelada' };
      marcarAbriu(lerConvites_().find(x => x.convite === s.convite));
      return Object.assign({ ok: true, convite: s.convite }, publico(s));
    }

    // Equipe (PIN): lista completa para envio e portaria.
    case 'lista': {
      if (!pinOk()) return { ok: false, motivo: 'pin' };
      return {
        ok: true,
        senhas: lerSenhas_(aba).map(s => { delete s.linha; return s; }),
        convites: lerConvites_().filter(x => x.pessoas > 0).map(x => { delete x.linha; return x; }),
      };
    }

    case 'enviada': {
      if (!pinOk()) return { ok: false, motivo: 'pin' };
      const cv = lerConvites_().find(x => x.codigo === f);
      if (cv && !cv.enviado) ss.getSheetByName(ABA_CONVITES).getRange(cv.linha, CC.enviado).setValue(agora());
      return { ok: true };
    }

    // Equipe (PIN): registra a entrada de UMA pessoa. O "lock" impede que dois
    // celulares da portaria aceitem a mesma senha ao mesmo tempo.
    case 'entrada': {
      if (!pinOk()) return { ok: false, motivo: 'pin' };
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        const s = lerSenhas_(aba).find(x => x.senha === c);
        if (!s) return { ok: false, motivo: 'inexistente' };
        if (s.situacao === 'CANCELADA') return { ok: false, motivo: 'cancelada', nome: s.nome };
        if (s.situacao === NAO_ONLINE) return { ok: false, motivo: 'naoonline', nome: s.nome, mesa: s.mesa };
        if (s.situacao === 'USADA') return { ok: false, motivo: 'usada', nome: s.nome, mesa: s.mesa, entrada: s.entrada, por: s.por };
        const quando = p.quando || agora();
        aba.getRange(s.linha, CS.situacao, 1, 3).setValues([['USADA', quando, p.por || '']]);
        SpreadsheetApp.flush();
        return { ok: true, nome: s.nome, mesa: s.mesa, entrada: quando };
      } finally {
        lock.releaseLock();
      }
    }
  }
  return { ok: false, motivo: 'acao' };
}
