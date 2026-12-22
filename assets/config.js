// =====================================================================
//  CONFIGURAÇÃO DO CASAMENTO — edite só este arquivo
// =====================================================================
window.CASAMENTO = {
  noivos: 'Vanessa e Gabriel',
  iniciais: 'G & V',
  data: '13 de março de 2027',
  dataCurta: '13 • 03 • 2027',
  horario: '',                 // ex.: '16h00'

  // Cerimônia (igreja)
  cerimonia: "Igreja Matriz de Sant'Anna",
  cerimoniaCidade: 'Vicência-PE',
  cerimoniaMapa: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent("Igreja Matriz de Sant'Anna, Vicência - PE"),

  // Recepção (onde a senha é conferida)
  local: 'Chácara Dornelas',
  endereco: 'PE-074 - Vicência, PE, 55850-000',
  mapa: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Chácara Dornelas, PE-074, Vicência - PE, 55850-000'),

  // Lista de presentes (botão em destaque no convite). Deixe '' para esconder.
  presentes: 'https://script.google.com/macros/s/AKfycbyFL_QLqC0E4vgI0OKKeiAjuRM39v4xygzDbnB728MB8nrNzJWR_ydsj_r4qmuaby45zA/exec',

  // URL do Apps Script publicado como "App da Web" (termina em /exec).
  // Enquanto estiver vazio, o site funciona em MODO DEMONSTRAÇÃO.
  api: 'https://script.google.com/macros/s/AKfycbx4rPxVFHVg9SG366ClBSQrIQtn449mdO6z0x4VOzdo7gfo7ZqFuQ1OKsYED599Rm_P/exec',

  // Mensagem enviada no WhatsApp (uma por convite/família).
  // {nome} = primeiro nome (convite individual) ou nome do convite (ex.: "Família Jones");
  // {pessoas} = "1 pessoa" / "4 pessoas"; {link} = link com as senhas do convite.
  mensagem:
    'Olá, {nome}! 💍\n\n' +
    'Vanessa e Gabriel têm a alegria de convidar vocês para o casamento, ' +
    "no dia 13 de março de 2027, na Igreja Matriz de Sant'Anna (Vicência-PE), " +
    'com recepção na Chácara Dornelas (PE-074, Vicência/PE).\n\n' +
    'Neste link estão as senhas de entrada do convite ({pessoas}). ' +
    'Cada pessoa tem a sua senha, que vale para uma entrada. ' +
    'Guarde o link ou salve as imagens das senhas no celular:\n{link}',
};
