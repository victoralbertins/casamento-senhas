# 💍 Senhas — Casamento Vanessa & Gabriel

Cada **convite** (família ou pessoa sozinha) recebe pelo WhatsApp **um link**, que mostra
**uma senha em QR code para cada pessoa** do convite. Na festa, a portaria lê o QR de cada
pessoa e registra a entrada na planilha (cada senha entra uma vez só).

| Página | Para quem | O que faz |
|---|---|---|
| `index.html?f=CONVITE` | Família | Todas as senhas do convite: nome, QR code e código de cada pessoa, data, local e mesa. Botão para salvar as senhas como imagens. |
| `index.html?c=SENHA` | Convidado | A senha de uma pessoa só (é o que o QR code contém). |
| `envio.html` | Noivos (PIN) | Lista de **convites** com botão **WhatsApp** (uma mensagem por família) e acompanhamento de quem já recebeu e abriu. |
| `portaria.html` | Equipe da entrada (PIN) | Lê o QR pela câmera, mostra **verde (pode entrar)** ou **vermelho (já usada / não existe)**. Também busca por nome. Funciona sem internet e sincroniza depois. |

Os dados ficam na **Planilha_Casamento**, em duas abas geradas a partir da aba **Convidados**:
- **Senhas**: uma linha por pessoa (senha, nome, convite, mesa, situação, entrada).
- **Convites**: uma linha por família (código, nome do convite, nº de pessoas, WhatsApp, link, enviado/abriu).

**Como agrupar as famílias:** na aba *Convidados*, coluna **J – Convite (família)**, escreva o mesmo
nome para todas as pessoas do mesmo convite (ex.: `Família Jones`). Quem ficar com a coluna J vazia
recebe um convite só seu.

## Como colocar no ar

### 1. Apps Script (na planilha)
O projeto Apps Script da planilha já tem o código que recebe as confirmações (RSVP).
**Não apague esse código** — o de senhas entra ao lado dele:

1. Abra a **Planilha_Casamento** → *Extensões* → *Apps Script*.
2. No arquivo que já existe (`Código.gs`), troque só a função `doGet` pela versão de
   [`apps-script/Rsvp.gs`](apps-script/Rsvp.gs) (ela repassa os pedidos do site de senhas).
   Clique em **+** → *Script*, chame de `Senhas` e cole [`apps-script/Senhas.gs`](apps-script/Senhas.gs). Salve.
3. Recarregue a planilha. Vai aparecer o menu **💍 Senhas**.
4. **💍 Senhas → Definir PIN da equipe** (ex.: `4821`).
5. Preencha a coluna **J** da aba *Convidados* com o nome de cada família.
6. **💍 Senhas → Gerar/atualizar senhas e convites** → cria as abas *Senhas* e *Convites*
   (quem respondeu "Não" na coluna RSVP fica de fora). Pode rodar de novo sempre que mudar
   convidados ou famílias: quem já tem senha mantém a mesma, e cada convite mantém código,
   WhatsApp e histórico de envio.
7. *Implantar* → **Gerenciar implantações** → na implantação que já existe, ✏️ *Editar* →
   *Versão*: **Nova versão** → *Implantar*. A URL `/exec` continua a mesma (o site de RSVP
   não muda nada) e é essa URL que vai no `config.js`. A primeira vez pede autorização nova.
   (Se ainda não houver implantação: *Nova implantação* → **App da Web**, executar como **Eu**,
   acesso **Qualquer pessoa**.)

### 2. Site (GitHub Pages)
1. Em `assets/config.js`, cole a URL `/exec` em `api:` e preencha horário, endereço e link do mapa.
2. No GitHub: *Settings* → *Pages* → *Deploy from a branch* → `main` / `(root)`.
3. Na planilha: **💍 Senhas → Definir endereço do site** com o endereço do GitHub Pages
   (ex.: `https://victoralbertins.github.io/casamento-senhas/`). Isso preenche a coluna *Link* da aba *Convites*.

### 3. Enviar
Abra `envio.html`, entre com o PIN e toque em **WhatsApp** em cada convite.
Se a coluna *WhatsApp* da aba **Convites** estiver preenchida (ex.: `81999998888`), a conversa já abre
no contato certo; se estiver vazia, o WhatsApp pede para escolher o contato.

## No dia
- Cada celular da portaria abre `portaria.html`, digita o nome de quem está conferindo e o PIN.
- Abra a página **com internet antes** de os convidados chegarem: a lista fica salva no aparelho.
- Se a internet cair, a portaria continua liberando pela lista salva e envia os registros quando voltar.
- Para **cancelar** uma senha (ex.: link repassado), escreva `CANCELADA` na coluna *Situação*.

## Segurança
- A senha tem 6 caracteres aleatórios (cerca de 1 bilhão de combinações): não dá para adivinhar a de outra pessoa.
- Cada senha só entra **uma vez**. Se alguém repassar o print, a segunda leitura aparece em vermelho com o horário da primeira entrada.
- A lista completa e o registro de entrada só funcionam com o PIN.

## Testar sem planilha
Com `api: ''` em `assets/config.js` o site roda em **modo demonstração** (PIN `1234`,
convite de família `?f=FAM001`, senha individual `?c=DEMO01`).
