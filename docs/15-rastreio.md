# Histórico do rastreio (Correios)

O código de rastreio vem do Tiny ou é digitado na Expedição. Com ele, a
ferramenta busca nos Correios o histórico do objeto e mostra a linha do tempo:
postado, em transferência, saiu para entrega, entregue. É a mesma lista que a
tela de rastreio do Tiny mostra, e o Tiny também a busca nos Correios: a API do
Tiny só devolve o código e o link.

| Onde aparece                       | Quem vê                      |
| ---------------------------------- | ---------------------------- |
| Detalhe da solicitação, "Rastreio" | consultor e Admin            |
| Tiny → Pedidos no Tiny → um pedido | Admin e Logística            |
| Expedição, ao lado de "Entregue"   | aviso quando já foi entregue |

## Regras

- **Rastreio não muda status.** O evento de entrega dos Correios só acende um
  aviso ("Os Correios registraram a entrega em..."); quem marca "entregue" é a
  expedição, como sempre (`marcarEntregue`).
- **Devolução ao remetente é lida no texto do evento** (Murilo, 10/12/2026).
  A API não tem status de devolução: ela só aparece como "devolvido ao
  remetente", "em devolução" ou "entregue ao remetente". `ehDevolucao`
  reconhece o texto ("será devolvido", o prazo de retirada, não conta), e o
  objeto guarda o primeiro evento (`devolucao_em`) e a volta a quem postou
  (`voltou_em`). Na Expedição, o pedido ganha o selo "Em devolução" ou "Voltou
  ao remetente", o filtro "Em devolução" e o botão **Marcar como devolvido**
  (`marcarDevolvido`, só com rastreio); a Gestão tem a pilha "Em devolução nos
  Correios". Como a entrega, o status só muda quando alguém marca.
- **"Entregue ao remetente" não é entrega.** Os Correios usam a mesma baixa
  (`BDE`, `BDI`, `BDR`) com o tipo 23 no lugar do 01. Antes ela era lida como
  entrega ao cliente; a migration `20261210120000_devolucao_no_rastreio`
  recalculou os objetos gravados.
- **Só Correios.** Código no formato `AA123456789BR`. Outras transportadoras
  (Total Express) ficam só com o código e o link.
- **Só se soma.** Cada consulta grava os eventos novos
  (`eventos_de_rastreio`, único por objeto + data + código + tipo). Objeto
  entregue, ou de volta a quem postou, não é mais consultado.
- **Quando consulta:** no agendador do Tiny (`/api/tiny/cron`), no botão
  "Atualizar rastreios" da tela do Tiny e, quando alguém abre a tela com o
  histórico com mais de uma hora, logo depois da resposta, sem a tela esperar.
- **Credenciais só no servidor**, nunca no banco nem no navegador.

Código em `src/lib/rastreio/`: `leitura.ts` (formato da resposta, entrega e devolução),
`correios.ts` (token e consulta), `sincronizar.ts` (o que consultar e gravar).

## Ligar

1. **Credenciais do CWS.** Quem cuida do contrato com os Correios entra em
   [cws.correios.com.br](https://cws.correios.com.br) com o usuário do
   contrato (em nome da Vibrio) e, em **Gestão de acesso a API's**, gera o
   **código de acesso às APIs**. Anote também o **cartão de postagem de cada
   empresa** (o mesmo das etiquetas) e confira se a **API Rastro** está
   liberada para o contrato.
2. **Na Vercel** (Settings → Environment Variables, Production, Sensitive):
   - `CORREIOS_USUARIO`: o usuário do Meu Correios com que se entra no CWS
     (o Swagger da API Token chama o código de acesso de "senha" desse
     usuário);
   - `CORREIOS_CODIGO_ACESSO`: o código de acesso gerado no passo 1;
   - `CORREIOS_CARTAO_POSTAGEM`: os cartões de postagem, **um por empresa**,
     separados por vírgula (Consultoria, Do Not Scare, Super Nova), por
     exemplo `0012345678, 0087654321, 0011111111`. O contrato é um só, em nome
     da Vibrio, mas cada empresa posta com o seu cartão, e a API só mostra o
     objeto ao cartão que o postou: cada código é consultado com o primeiro
     cartão e, se ele não conhecer o objeto, com o próximo. Ponha primeiro o da
     Consultoria, que posta os presentes.
3. **Redeploy** (Deployments → ⋯ no mais recente → Redeploy): variável nova só
   vale depois dele.
4. Em **Tiny**, clique em **Atualizar rastreios**. A mensagem diz quantos
   rastreios foram consultados; credencial errada aparece em vermelho, com o
   motivo.

## Avisos no sininho

Pedido da área: o consultor fica sabendo de cada movimento do presente que
pediu. Cada evento novo dos Correios vira um aviso (`notificacoes`) para o
consultor da solicitação com aquele código, gravado na mesma transação do
evento. O sino fica no canto de cima, com o número de não lidos; `/avisos`
lista, leva à solicitação e marca como lidos ao abrir.

Cada mudança de status também avisa o consultor (Armando, 18/12/2026;
`src/lib/avisos/status.ts`), na mesma transação da mudança: um aviso por ação,
com o status em que o pedido parou (o lote que passa por dois status avisa
uma vez), a frase de `oQueAconteceAgora` e o motivo. Entrega em verde; volta,
problema, devolução e cancelamento em destaque. Quem mudou o próprio pedido
não é avisado. A chave é o registro do histórico, então nada se repete. O
e-mail fica para quando houver conta de envio: entra na mesma função.

- **Tom** (`src/lib/rastreio/avisos.ts`): entrega em verde; o que pede ação
  (retirada na agência, tentativa sem sucesso, ausente, endereço incorreto,
  extravio, roubo, devolução) em destaque; o resto é comum.
- **Quem:** o consultor da solicitação. O aviso em destaque vai também aos
  Admins de Relacionamento ativos.
- **Sem ruído:** na primeira consulta de um objeto chegam todos os eventos de
  uma vez, e só o mais recente avisa. Evento com mais de 7 dias não avisa. O
  mesmo evento nunca avisa a mesma pessoa duas vezes (`usuario_id` + `chave`).
- **Solicitação cancelada** não avisa.
- E-mail ficou para depois: precisa de um serviço de envio com o domínio
  `auvp.com.br` verificado. O gancho é o mesmo `avisarQuemPediu`.

## O formato da resposta

O Swagger da API Rastro só abre logado no CWS. A leitura usa os nomes que as
integrações conhecidas usam (`objetos[].eventos[]` com `codigo`, `tipo`,
`dtHrCriado`, `descricao`, `unidade.tipo`, `unidade.endereco.cidade/uf`) e é
tolerante: campo que falta vira vazio, evento sem data é descartado. Se a
primeira consulta real mostrar "O histórico dos Correios aparece aqui na
próxima atualização" para um objeto que tem eventos, o formato mudou: compare a
resposta com `src/lib/rastreio/leitura.ts`. `CORREIOS_API_URL` troca o
endereço (o padrão é `https://api.correios.com.br`).
