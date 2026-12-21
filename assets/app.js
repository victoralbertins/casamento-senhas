// Funções compartilhadas: comunicação com a planilha (Apps Script),
// modo demonstração, QR code e utilidades.
(function () {
  const CFG = window.CASAMENTO;

  // ---------- endereço público do convite ----------
  function baseUrl() {
    const p = location.pathname.replace(/[^/]*$/, ''); // pasta do site
    return location.origin + p;
  }
  function linkConvite(senha) {
    return baseUrl() + '?c=' + encodeURIComponent(senha);
  }
  // Link do convite inteiro (todas as senhas da família numa página só).
  function linkFamilia(codigo) {
    return baseUrl() + '?f=' + encodeURIComponent(codigo);
  }
  // Aceita o conteúdo lido do QR (link completo) ou a senha digitada.
  function extrairSenha(texto) {
    texto = String(texto || '').trim();
    const m = texto.match(/[?&]c=([A-Za-z0-9-]+)/);
    return (m ? m[1] : texto).toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  // ---------- QR code ----------
  function qrSvg(texto, opcoes) {
    const qr = qrcode(0, 'M');
    qr.addData(texto);
    qr.make();
    const n = qr.getModuleCount();
    const margem = (opcoes && opcoes.margem != null) ? opcoes.margem : 2;
    const cor = (opcoes && opcoes.cor) || '#1f2a24';
    const t = n + margem * 2;
    let d = '';
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (qr.isDark(r, c)) d += `M${c + margem},${r + margem}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges">` +
      `<rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="${cor}"/></svg>`;
  }
  function qrNoCanvas(ctx, texto, x, y, tamanho, cor) {
    const qr = qrcode(0, 'M');
    qr.addData(texto);
    qr.make();
    const n = qr.getModuleCount();
    const m = tamanho / n;
    ctx.fillStyle = cor || '#1f2a24';
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (qr.isDark(r, c))
          ctx.fillRect(Math.floor(x + c * m), Math.floor(y + r * m), Math.ceil(m), Math.ceil(m));
  }

  // ---------- modo demonstração (sem planilha) ----------
  // Simula as abas Senhas e Convites: cada pessoa tem a sua senha, e as
  // pessoas da mesma família compartilham um convite (um link, um WhatsApp).
  const DEMO_KEY = 'casamento-demo-v2';
  function demoDados() {
    let d = localStorage.getItem(DEMO_KEY);
    if (d) return JSON.parse(d);
    const pessoas = [ // [nome, convite, mesa]
      ['Convidado Exemplo', 'Convidado Exemplo', '2'],
      ['Jackson', 'Família Jackson', '11'], ['Joseane', 'Família Jackson', '11'],
      ['Paulo Junior', 'Família Paulo', '12'], ['Evellyn', 'Família Paulo', '12'], ['Zé Filho', 'Família Paulo', '12'],
      ['Samara Dias', 'Samara Dias', '3'], ['Jullia Caldas', 'Jullia Caldas', '7'],
    ];
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const cod = (i, n) => { let s = ''; for (let k = 0; k < 6; k++) s += abc[(i * 7 + k * 13 + n * (k + 1)) % abc.length]; return s; };
    const senhas = pessoas.map(([nome, convite, mesa], i) =>
      ({ senha: cod(i, nome.length), nome, convite, mesa, situacao: 'VÁLIDA', entrada: '', por: '' }));
    senhas[0].senha = 'DEMO01';
    const convites = [];
    senhas.forEach(s => {
      let c = convites.find(x => x.convite === s.convite);
      if (!c) { c = { codigo: cod(convites.length + 40, s.convite.length), convite: s.convite, whats: '', enviado: '', abriu: '' }; convites.push(c); }
    });
    convites.find(c => c.convite === 'Família Paulo').codigo = 'FAM001';
    d = { senhas, convites };
    localStorage.setItem(DEMO_KEY, JSON.stringify(d));
    return d;
  }
  function demoSalvar(d) { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); }
  function agora() { return new Date().toLocaleString('pt-BR'); }
  function demoConvites(d) {
    return d.convites.map(c => {
      const ps = d.senhas.filter(s => s.convite === c.convite && s.situacao !== 'CANCELADA');
      return Object.assign({}, c, { pessoas: ps.length, quem: ps.map(s => s.nome).join(', '),
        mesa: [...new Set(ps.map(s => s.mesa).filter(Boolean))].join(' / ') });
    }).filter(c => c.pessoas > 0);
  }

  async function demoApi(p) {
    await new Promise(r => setTimeout(r, 150));
    const d = demoDados();
    const s = d.senhas.find(x => x.senha === p.c);
    const cv = d.convites.find(x => x.codigo === p.f);
    const publico = x => ({ senha: x.senha, nome: x.nome, mesa: x.mesa, situacao: x.situacao });
    const abriu = c => { if (c && !c.abriu) { c.abriu = agora(); demoSalvar(d); } };
    switch (p.acao) {
      case 'familia': {
        if (!cv) return { ok: false, motivo: 'inexistente' };
        const ps = d.senhas.filter(x => x.convite === cv.convite && x.situacao !== 'CANCELADA');
        if (!ps.length) return { ok: false, motivo: 'inexistente' };
        abriu(cv);
        return { ok: true, codigo: cv.codigo, convite: cv.convite, pessoas: ps.map(publico) };
      }
      case 'convite':
        if (!s) return { ok: false, motivo: 'inexistente' };
        if (s.situacao === 'CANCELADA') return { ok: false, motivo: 'cancelada' };
        abriu(d.convites.find(x => x.convite === s.convite));
        return Object.assign({ ok: true, convite: s.convite }, publico(s));
      case 'lista':
        if (p.pin !== '1234') return { ok: false, motivo: 'pin' };
        return { ok: true, senhas: d.senhas, convites: demoConvites(d) };
      case 'enviada':
        if (cv && !cv.enviado) { cv.enviado = agora(); demoSalvar(d); }
        return { ok: true };
      case 'entrada':
        if (p.pin !== '1234') return { ok: false, motivo: 'pin' };
        if (!s) return { ok: false, motivo: 'inexistente' };
        if (s.situacao === 'USADA') return { ok: false, motivo: 'usada', nome: s.nome, mesa: s.mesa, entrada: s.entrada, por: s.por };
        if (s.situacao === 'CANCELADA') return { ok: false, motivo: 'cancelada', nome: s.nome };
        s.situacao = 'USADA'; s.entrada = p.quando || agora(); s.por = p.por || '';
        demoSalvar(d);
        return { ok: true, nome: s.nome, mesa: s.mesa, entrada: s.entrada };
    }
    return { ok: false, motivo: 'acao' };
  }

  // ---------- chamada à planilha ----------
  async function api(params) {
    if (!CFG.api) return demoApi(params);
    const url = CFG.api + '?' + new URLSearchParams(params).toString();
    const r = await fetch(url, { method: 'GET', redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  window.App = {
    CFG, api, linkConvite, linkFamilia, extrairSenha, qrSvg, qrNoCanvas, esc,
    modoDemo: !CFG.api,
  };
})();
