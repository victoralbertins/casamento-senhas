// =====================================================================
//  CONFIGURAÇÃO DO CASAMENTO — edite só este arquivo
// =====================================================================
window.CASAMENTO = {
  noivos: 'Vanessa & Gabriel',
  iniciais: 'V & G',
  data: '13 de março de 2027',
  horario: '',                 // ex.: '16h00'
  local: 'Chácara Jó',
  endereco: '',                // ex.: 'Estrada X, km 3 — Aldeia, Camaragibe/PE'
  mapa: '',                    // link do Google Maps do local

  // URL do Apps Script publicado como "App da Web" (termina em /exec).
  // Enquanto estiver vazio, o site funciona em MODO DEMONSTRAÇÃO.
  api: 'https://script.google.com/macros/s/AKfycbx4rPxVFHVg9SG366ClBSQrIQtn449mdO6z0x4VOzdo7gfo7ZqFuQ1OKsYED599Rm_P/exec',

  // Mensagem enviada no WhatsApp (uma por convite/família).
  // {nome} = primeiro nome (convite individual) ou nome do convite (ex.: "Família Jones");
  // {pessoas} = "1 pessoa" / "4 pessoas"; {link} = link com as senhas do convite.
  mensagem:
    'Olá, {nome}! 💍\n\n' +
    'Vanessa & Gabriel têm a alegria de convidar vocês para o casamento, ' +
    'no dia 13 de março de 2027, na Chácara Jó.\n\n' +
    'Neste link estão as senhas de entrada do convite ({pessoas}). ' +
    'Cada pessoa tem a sua senha, que vale para uma entrada. ' +
    'Guarde o link ou salve as imagens das senhas no celular:\n{link}',
};
