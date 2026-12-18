# Orientações para trabalhar neste repositório

Ferramenta interna da área de Relacionamento da AUVP: catálogo de presentes,
solicitação com carta e acompanhamento do envio. O documento de origem é
`catalogo-presentes-spec-v1.md`.

## Antes de escrever código

Leia `docs/05-perguntas-em-aberto.md`. Boa parte das decisões pendentes já tem
uma suposição registrada e o ponto exato onde mudá-la. Não reinvente uma
resposta que já foi assumida em algum lugar.

## Onde as regras moram

Cada regra de negócio tem **um** lugar. Ao mexer numa delas, mexa lá, nunca
duplique numa tela.

| Regra                            | Arquivo                                   |
| -------------------------------- | ----------------------------------------- |
| Quem pode o quê                  | `src/lib/permissions.ts`                  |
| Quem pode entrar pelo SSO        | `src/lib/acesso-sso.ts`                   |
| Transições, motivos e lote       | `src/lib/status.ts`                       |
| Gasto do mês, limite e período   | `src/lib/saldo.ts`                        |
| Fila de compras do Financeiro    | `src/lib/compras.ts`                      |
| Correção do pedido pelo Admin    | `src/lib/correcao.ts`                     |
| Fila da expedição                | `src/lib/expedicao.ts`                    |
| Período do Dashboard Logístico   | `src/lib/periodo.ts`                      |
| Status da semana e limiares      | `src/lib/logistica/status-operacional.ts` |
| Trilha, "Kit", atraso e somas    | `src/lib/logistica/demandas.ts`           |
| Presente aprovado → trilha       | `src/lib/logistica/ponte.ts`              |
| Empresas e departamentos (lista) | `src/lib/logistica/cadastros.ts`          |
| Kit que exige bebida junto       | `src/lib/acompanhamentos.ts`              |
| Modelos e montagem da carta      | `src/lib/carta.ts`                        |
| Tour guiado de cada perfil       | `src/lib/tour.ts`                         |
| Perguntas da Caixinha (FAQ)      | `src/lib/assistente/faq.ts`               |
| Fornecedor de cada item          | `src/lib/fornecedores.ts`                 |
| Preço e estoque lidos na loja    | `src/lib/conferencia-do-fornecedor.ts`    |
| Upload e leitura de foto         | `src/lib/arquivos.ts`                     |
| Redução da foto antes do envio   | `src/lib/arquivos-no-navegador.ts`        |
| Logins (Google e Keycloak)       | `src/lib/auth.ts` e `src/lib/env.ts`      |
| Pedido no formato do Tiny        | `src/lib/tiny/pedido.ts`                  |
| Fila, envio e volta do Tiny      | `src/lib/tiny/fila.ts`                    |
| Erros do Tiny e novas tentativas | `src/lib/tiny/erros.ts`                   |
| Planilha do envio em lote        | `src/lib/tiny/lote.ts`                    |
| Ciclo de vida no Tiny (pauta)    | `src/lib/tiny/ciclo.ts`                   |
| Entrada no estoque do Tiny       | `src/lib/tiny/estoque.ts`                 |
| Contas do Tiny (três empresas)   | `src/lib/tiny/contas.ts`                  |
| Histórico do rastreio (Correios) | `src/lib/rastreio/`                       |
| Aviso ao consultor por status    | `src/lib/avisos/status.ts`                |
| Leitura do CSV de clientes       | `src/lib/importacao-clientes.ts`          |
| Tarefas trazidas do ClickUp      | `src/lib/importacao-clickup.ts`           |
| Filtro e exportação de clientes  | `src/lib/filtro-de-clientes.ts`           |
| Filtro por clique nos grupos     | `src/lib/filtro-por-grupo.ts`             |
| Recorte da gestão (com a rota)   | `src/lib/solicitacoes-filtradas.ts`       |
| Atalhos das pilhas da gestão     | `src/lib/atalhos-da-gestao.ts`            |
| Recorte da trilha da Logística   | `src/lib/logistica/filtro-da-trilha.ts`   |
| Cadastro que chega do site       | `src/lib/clientes.ts`                     |
| Leitura das respostas do Tiny    | `src/lib/tiny/leitura.ts`                 |
| Contato do Tiny (cliente de lá)  | `src/lib/tiny/contato.ts`                 |
| SKU conferido no Tiny e planilha | `src/lib/tiny/skus.ts`                    |
| SKU conferido gravado no item    | `src/lib/tiny/sku-do-item.ts`             |
| O que conta como livro vendido   | `src/lib/livro/contagem.ts`               |
| Saldo a doar, estoque e alerta   | `src/lib/livro/saldo.ts`                  |
| Vendas e estoque da Nuvemshop    | `src/lib/livro/sincronizacao.ts`          |
| Catálogo de presentes da área    | `prisma/catalogo-auvp.ts`                 |
| Aritmética de dinheiro           | `src/lib/money.ts`                        |
| Colunas e formato da exportação  | `src/lib/export/`                         |
| Validação de formulário          | `src/lib/validators/`                     |
| Leitura de catálogo e clientes   | `src/lib/providers/`                      |
| Cores, tipografia e raio         | `src/styles/auvp-tokens.css`              |

## Invariantes

Coisas que o código já garante e que não devem ser afrouxadas:

- **Nada é deletado.** Produto, categoria e usuário são desativados. Uma
  solicitação antiga precisa continuar legível como foi criada.
- **Valores congelam na criação.** `valorUnitario` é cópia, não referência.
  Reajuste de preço não mexe em solicitação já feita.
- **Endereço é snapshot** na solicitação. O cliente tem um endereço padrão,
  que só preenche a nova solicitação e os envios ao Tiny; mudar o padrão não
  reescreve nenhuma solicitação.
- **Importar não apaga.** CSV de clientes, planilha de contatos e cadastro do
  site só gravam o que veio preenchido, e as etiquetas se somam.
- **O site entra com chave e não lê nada.** `POST /api/publico/clientes` exige
  `CADASTRO_SITE_CHAVE` (24+ caracteres) e devolve só id e se é novo. Não
  existe consulta por CPF.
- **Dinheiro é `Prisma.Decimal`.** `number` só na fronteira de exibição.
- **Autorização acontece no servidor**, via `auth-guards.ts`. Esconder botão
  não é controle de acesso.
- **Só entra quem é da AUVP**, pelo domínio do e-mail, conferido antes de o
  usuário existir no banco. Vale para os dois logins, Google e Keycloak: não
  confie no client estar fechado no provedor; produção não sobe sem
  `AUTH_ALLOWED_EMAIL_DOMAINS` nem com um login configurado pela metade.
- **Consultor só enxerga as próprias solicitações.** Use
  `filtroDeSolicitacoes`, não um `where` escrito à mão. Nulo quer dizer
  **nenhuma**, e não todas: a Logística tem escopo nulo, e um `?? {}` abriria
  todas as solicitações para ela.
- **Preço de item vem do banco na hora de gravar.** `criarSolicitacao` relê o
  produto; valor que chega do navegador não é usado.
- **Tudo conta no saldo do mês, menos o cancelado**, que não chegou a ir; o
  devolvido conta, a área reenvia. `STATUS_FORA_DO_SALDO` tem só o
  `cancelado`. A outra exceção é a solicitação marcada como **teste** pelo Admin (`Solicitacao.teste`), que
  fica fora do saldo e da trilha da Logística e vai ao Tiny com "TESTE" na
  observação.
- **Quem decide a rota é `Produto.origem`**, não a quantidade em estoque. É a
  coluna "Estoque" da planilha da área: `estoque_interno` não passa pelo
  Financeiro, `mediante_pedido` passa. A contagem de peças é refinamento
  opcional, e a área não a mantém hoje.
- **Entrega direta não passa pela Logística.** O pedido marcado
  `entregaDireta` (Daniela, 18/12/2026) é todo comprado e a loja leva ao
  cliente: fora do Recebimento, do Tiny e da trilha, com "Entregue" como passo
  depois de "Comprado" (`problemaDaEntregaDireta`, `src/lib/status.ts`). O
  item específico sem link diz como comprar (`comoComprar`, CHECK).
- **Estoque não passa pelo Financeiro.** Solicitação com tudo em estoque é
  liberada para envio na própria aprovação (`proximoDepoisDaAprovacao`). O
  atalho pula o Financeiro, nunca a aprovação, nada vai do pedido do consultor
  para a expedição sem o OK do Admin.
- **A compra é por item.** O Financeiro compra por fornecedor (`agruparPorFornecedor`),
  e uma solicitação pode ter itens de lojas diferentes: cada item guarda
  `compradoEm`/`compradoPorId` (CHECK juntos), e a solicitação vai a "Comprado"
  quando o último item que precisa de compra é marcado (`compraCompleta`).
  Marcar a solicitação inteira registra os itens que faltavam.
- **Pedido se corrige até a compra, e fica registrado.** O Admin ajusta itens,
  entrega e carta (`corrigirSolicitacao`) enquanto `correcaoCabe`; item já
  comprado não muda nem sai. Cada campo vira uma linha em
  `SolicitacaoAlteracao`, com o antes e o depois, e o consultor também vê.
  Trocar o consultor do pedido é só de quem está em `QUEM_TROCA_O_CONSULTOR`
  (`trocaOConsultor`, a Lilian), conferido na action.
  Presente específico da casa (cuia, vela) é `doEstoque`: não passa pela fila
  de compras, e uma CHECK o limita ao item específico.
- **Comprado não é chegado.** O Financeiro só marca "Comprado"; quem leva o
  pedido para a expedição, e para o Tiny, é quem recebe o pacote, pelo "Chegou"
  do Recebimento, aba do Tiny em `/tiny/recebimento` (`receberItem`,
  `expedicao.receberItem`, `ehChegadaDoItem`). A Logística só processa o que
  está com ela. A Expedição fica só com o que está pronto para separar; quem
  confirma chegada sem operar o Tiny vê só a aba Recebimento.
- **A chegada é por item, como a compra.** "A caminho" lista cada item
  comprado (`chegaPelaCompra`); o de estoque do mesmo pedido não chega, não
  pede SKU e não entra de novo no estoque do Tiny. Cada item guarda
  `chegouEm`/`recebidoPorId` (CHECK juntos), e o pedido vai à expedição quando
  o último comprado chega (`chegadaCompleta`). O lote e a troca de status
  recebem de uma vez os que faltavam. O SKU digitado no "Chegou" vale antes do
  cadastro e corrige o presente cujo SKU o Tiny não tem (Murilo, 08/12/2026).
  O item de fora do catálogo que junta dois produtos ("Cuia + Vela") leva um
  SKU por produto (`skusExtrasTiny`, CHECK), e cada um vira linha do pedido e
  entrada no estoque; o do catálogo, nunca (Maria, 18/12/2026).
- **`Produto.valor` nulo não é zero.** Seis produtos vieram sem preço; a tela
  diz "valor a definir". `SolicitacaoItem.valorUnitario` continua obrigatório e
  congela como zero nesses casos.
- **Voltar uma etapa desfaz o que ela disparou.** O Admin volta direto para
  um status anterior (`ehVolta`), sempre com motivo, e `desfazAoChegar` diz o
  que se desfaz pelo destino: compra antes de "Comprado", pedido no Tiny antes
  de "Organizando envio", trilha antes da aprovação. O lote da Gestão não volta.
- **O lote não afrouxa a máquina de estados.** `caminhoDeEncaminhamento` insere
  o passo da aprovação quando ele falta, e cada passo vira uma linha do
  histórico. O que não pode andar volta como ignorado, com o motivo.
- **Carta feita é marca, com autor.** Quem cuida das cartas (Maria, Admin de
  Logística) marca a carta pronta na Gestão ou no detalhe (`carta.marcarFeita`,
  `marcarCartaFeita`); `cartaFeitaEm` e `cartaFeitaPorId` andam juntos (CHECK),
  e cada troca vira linha em `SolicitacaoAlteracao`. Cancelada e sem mensagem
  não ficam pendentes (`situacaoDaCarta`, em `src/lib/carta.ts`).
- **Kit que embala bebida não vai sozinho.** Três presentes existem para levar
  um vinho, e a planilha da área já diz isso no nome ("Escolha o vinho").
  O pareamento é por rótulo, não por produto: o kit declara
  `exigeAcompanhamento: 'vinho'` e cada garrafa declara
  `serveComoAcompanhamento: 'vinho'`, então acrescentar um vinho novo não mexe
  em nenhum kit. Presente específico nunca satisfaz: é texto livre, e trava que
  se contorna digitando qualquer coisa não é trava. A tela impede e
  `criarSolicitacao` valida de novo.

- **Modo demonstração nunca junto do uso real.** `MODO_DEMONSTRACAO` troca o
  login por cartões de perfil fictícios (`src/lib/demonstracao.ts`); `env.ts`
  recusa subir fora da Vercel, no endereço da TI ou com Google ou Keycloak
  configurados. Não afrouxe essas travas.
- **Perfil livre é fase de testes, e só para quem está na lista.** `PERFIL_LIVRE`
  liga a troca de perfil no menu da conta, mas só para as contas de
  `QUEM_TROCA_DE_PERFIL` (`trocaDePerfilLiberada`, em `permissions.ts`), hoje
  vazia (Armando, 14/12/2026); os
  demais veem com o perfil gravado, que o Admin ajusta em Usuários. A escolha mora no token, nunca na coluna
  `perfil`, para que apagar a variável devolva a delimitação sem migrar nada.
  O domínio continua conferido.
- **Quem entra pela primeira vez é Colaborador AUVP** (`PERFIL_DE_ENTRADA`, em
  `auth.ts`): o perfil de menos acesso, que pede trabalho à Logística, lê o
  painel e consulta o catálogo, a primeira tela dele (`telaInicial`), sem
  pedir presente. Na falta de perfil no token, vale ele também, nunca um com mais. A
  exceção é o domínio `auvpconsultoria.com.br`, que entra como Consultor
  (`perfilDeEntrada`, em `acesso-sso.ts`); quem dele ainda estava como
  Colaborador sobe no login seguinte, e nenhum outro perfil é trocado.
- **Admin por área não sai do próprio alcance.** Só o Admin geral promove a
  admin. O de Relacionamento alterna entre Colaborador e Consultor; o de
  Logística, entre Colaborador, Consultor e Logística, e nenhum mexe em quem está
  fora de `perfisAoAlcance`, conferido no servidor contra o perfil gravado. Ver
  `docs/02-perfis-e-permissoes.md`.
- **Pedido à Logística sabe quem pediu.** `pedirALogistica` grava a demanda
  com `origem: 'pedido'` e `solicitanteId`, e uma CHECK garante os dois juntos.
  "Meus pedidos" filtra por quem pediu no `where`; prioridade, complexidade e
  responsável são da Logística, nunca de quem pede.
- **Foto é reduzida no navegador** (`src/lib/arquivos-no-navegador.ts`) antes
  de subir: a Vercel recusa requisição acima de 4,5 MB, e o teto da aplicação
  é 4 MB.

- **A loja informa, o Admin decide.** A conferência diária do link de compra
  (`conferencia-do-fornecedor.ts`, docs/16-fornecedores.md) só grava o que a
  loja publica: esgotado vira selo, preço diferente vira "Usar R$ X". Ela
  nunca troca o preço nem desativa o presente, e o servidor só abre endereço
  de loja (`enderecoPermitido`).

- **Rastreio não muda status.** Gravar o código diz que saiu; "entregue" é
  decisão de quem acompanha. Quem opera a expedição, Logística inclusive, marca
  por `marcarEntregue` e `marcarDevolvido`, só com rastreio; nenhum outro status
  passa por ali. A devolução dos Correios só existe no texto do evento
  (`ehDevolucao`), vira selo e filtro, e "entregue ao remetente" (baixa de
  tipo 23) nunca conta como entrega (Murilo, 10/12/2026).
  O que já saiu (rastreio, ou o Tiny em "Enviado") aparece com o selo
  "Enviado" e sai da pilha a separar (`saiuParaEntrega`), sem mudar o status.
  O rastreio que veio do Tiny só se corrige lá (`rastreioVeioDoTiny`): a tela
  o mostra só para leitura e `registrarRastreio` recusa a troca.
- **Telas leem catálogo e clientes pelos providers**, não pelo Prisma direto.
- **A tela não pisca.** Filtro é mudança da mesma tela: navega por
  `FormDeFiltro`/`LinkDeFiltro` (`src/components/filtro-sem-piscar.tsx`), nunca
  por `<form method="get">` solto nem `<a href>` cru, que recarregam a
  aplicação inteira. O selo de grupo de uma linha (status, categoria,
  etiqueta...) filtra a tabela ao clique: envolva o selo em `FiltroDoGrupo`
  (`src/components/filtro-por-grupo.tsx`) com o endereço de `hrefDoGrupo`, um
  valor por coluna, e mostre o que está ligado com `FiltrosAtivos`. A entrada de conteúdo parte de `opacity: 0.65`, não de
  zero, e só roda na troca de rota. Na vitrine, `render()` só recria o elemento
  animado quando a tela muda, senão digitar uma letra reabriria a página.
- **Movimento não pode gerar layout shift.** Anime só `opacity` e `transform`,
  e a entrada de rota só `opacity`: `transform` no wrapper da transição prende
  todo `position: fixed` da página a ele (o login ficava numa faixa de 80 px).
  Todo `loading.tsx` reserva as medidas exatas do conteúdo, e toda imagem tem
  proporção e dimensões declaradas. O CLS medido hoje é ≤ 0,0031, com um
  contexto de navegador novo por rota, porque `addInitScript` é cumulativo e
  medir tudo na mesma página soma o mesmo deslocamento várias vezes.
- **A identidade visual vem do Design System AUVP**, portada de
  `ProdutosAUVP/central`. Use os tokens (`bg-success`, `text-muted-foreground`),
  nunca a paleta crua do Tailwind (`bg-amber-100`), ela não passa pelas travas
  de contraste do DS nem acompanha o tema escuro. Ver
  `docs/08-identidade-visual.md`.
- **O tema segue o computador da pessoa** até ela escolher: o botão de
  sol/lua do menu grava claro ou escuro neste navegador, e "Tema do
  computador", no menu da conta, apaga a escolha (`src/lib/tema.ts`). O
  `SCRIPT_DO_TEMA` do layout liga `.dark` no `<html>` antes da primeira
  pintura. O ícone troca por `dark:`, nunca por estado, que divergiria da
  hidratação. `dark:` segue essa classe
  (`@custom-variant`), nunca a media query solta, e toda tela nova é conferida
  nos dois temas.

- **A loja é a fonte da venda; o banco é espelho.** `VendaDoLivro` é reescrita
  pela sincronização; corrigir número se faz na Nuvemshop, não aqui. Filtre
  pelo `product_id`, nunca pelo SKU, que está em branco na loja
  (docs/17-livro.md).
- **A doação é lançamento, e lançamento não se apaga.** Erro se cancela com
  motivo e autor, e a linha continua à vista, como toda correção da
  ferramenta.
- **O Livro é do perfil Produto e do Admin geral.** Os três `livro.*` ficam só
  com eles; os demais perfis não veem a aba nem abrem a rota.
- **A página pública publica contagem, nunca pedido.** Nada que identifique
  cliente ou faturamento sai por ali, e ela só existe com `publicoLigado`.

## Convenções

- Código, comentários e mensagens de commit em português.
- Nomes de domínio em português (`solicitacao`, `consultor`), casando com o
  vocabulário da área e com o schema.
- Tabelas e colunas em `snake_case` via `@map`; modelos Prisma em `PascalCase`.
- Comentário explica **por quê**, não o que a linha faz.

## Ao alterar o banco

1. Edite `prisma/schema.prisma`.
2. `npm run db:migrate`: sempre gere a migration.
3. Regra que não pode ser violada por script vai também como CHECK constraint.

A CI recusa schema que não bate com as migrations.

## Antes de abrir PR

```bash
npm run check
```

Formato, lint, tipos e testes. É o que a CI roda.

Regra de negócio nova entra com teste. Os testes existentes cobrem transições
de status, permissões, aritmética monetária, CPF, fuso horário e exportação,
siga o mesmo padrão.

## O que está construído e o que não está

O caminho principal está construído de ponta a ponta: catálogo, nova
solicitação, mudança de status, fila de compras, fila da expedição com
exportação, CRUD de produto e categoria com upload de foto, CRUD de cliente
com importação CSV e edição de usuário.

A nova solicitação é a tela mais detalhada, porque é onde o consultor passa o
tempo dele: validação por campo (o "Continuar" acende o que falta e leva o
cursor até lá, em vez de ficar desligado sem explicar), histórico do que já foi
mandado para aquele cliente, limite do mês contado com o pedido atual dentro,
prévia da carta ao lado do campo e na revisão, e a rota que o pedido segue
depois da aprovação. As sugestões de texto da carta moram no banco
(`ModeloCarta`) e o Admin as edita em Administração → Modelos de carta; a
validação do texto, inclusive o marcador `{nome}`, é `problemaDoModelo`. A
saudação é editável e gravada com a solicitação (`saudacaoCarta`): vazia é carta
sem saudação, nula só nas anteriores ao campo. Na
mesma tela mora o guia de como escrever (`GuiaCarta`), que o consultor lê
recolhido na etapa da carta.

O caminho do Admin é por pilha: a gestão encaminha em lote, e a expedição
devolve o rastreio que o consultor lê na própria solicitação. O cartão "Para
aprovar" (`?fila=aprovar`) abre esse caminho na tela inicial e na gestão. O
passo seguinte de cada status vira um botão, no detalhe e na fila de compras, e
uma frase para quem pediu; os dois moram em `src/lib/status.ts` (`proximoPasso`
e `oQueAconteceAgora`).

A Caixinha, o mascote, fica num botão fixo no canto da tela e abre uma FAQ
pesquisável, sem IA, filtrada pelo perfil e com o link da tela certa
([docs/14-caixinha.md](docs/14-caixinha.md)). Ao mudar uma tela ou regra de
fluxo, revise a resposta correspondente em `src/lib/assistente/faq.ts`.

Cada perfil tem um tour guiado (`src/components/tour.tsx`, a partir do `Tour` do
Design System), que abre sozinho no primeiro acesso e fica no menu da conta. Os
passos apontam para o atributo `data-tour` das telas: ao mudar uma delas de
forma relevante, confira o passo; sem o alvo, ele só aparece centralizado.

O Tiny está integrado ([docs/13-tiny.md](docs/13-tiny.md)): o presente que
chega a "Organizando envio" (do estoque, na aprovação; comprado, no "Chegou" da
Logística) vira pedido lá pela fila, a importação em lote do
AUVP-Eventos mora em `/tiny/importar`, e situação e rastreio voltam sozinhos.

O que continua fora, por decisão registrada em
`docs/05-perguntas-em-aberto.md`: geração da carta em formato de impressão e o
Salesforce, que já tem provider e campos reservados.

## Logística

Módulo do time de Logística, na mesma aplicação ([ADR 0008](docs/adr/0008-logistica-no-mesmo-app.md)):
o Dashboard Logístico em `/logistica`, que todos os perfis leem, e o perfil
`logistica`, que opera a expedição. Ver `docs/11-logistica.md`.

- **Um período só** filtra o painel inteiro e a exportação, e mora na URL. Toda
  conta de semana, mês ou intervalo passa por `src/lib/periodo.ts`: semana
  ISO, calendário de São Paulo, intervalo `[inicio, fim)`.
- **Observação de demanda é filtrada no servidor.** Quem não tem
  `logistica.verObservacoes` não recebe o texto nem no HTML nem na planilha;
  esconder na tela não basta.
- **Custo de envio aparece só em percentual.** É o custo da Logística (frete e
  operação), não o do item, lançado em cada envio (`EnvioDaDemanda.custo`). O
  painel mostra a fatia de cada departamento, sem R$, e a planilha não leva
  custo; o valor fica no histórico de quem lança. Quem não tem
  `logistica.verCustos` não recebe nem isso. Nulo não é zero: fica fora da
  conta, e a tela diz quantos ficaram.
- **Concluir lança o despachado.** A tarefa que vai a "Concluído" registra o
  envio do dia (`despachoAoConcluir`), e o presente entregue lança as peças do
  pedido uma vez só (`despachoDoPresente`). Sem isso, a tarefa concluída
  ficaria em Pedidos sem nunca contar em Despachados.
- **A trilha é manual.** A Logística cadastra as demandas aqui; ela não
  espelha o ClickUp, que é só um link. O presente aprovado entra sozinho, na
  mesma transação da mudança de status (`src/lib/logistica/ponte.ts`).
- **Integração externa não trava a aprovação.** O Tiny entra por fila no banco,
  gravada na mesma transação da mudança de status ([ADR 0009](docs/adr/0009-integracoes-por-fila.md)).
  Escrita no Tiny só pela fila (`src/lib/tiny/fila.ts`); fora dela, apenas
  consultas de leitura (`src/lib/tiny/api.ts`), feitas no servidor. O token só
  existe no servidor, nunca no banco nem no navegador. Resposta do Tiny é lida
  em `src/lib/tiny/leitura.ts`, que traduz a situação em texto para o código.
- **Sem SKU não vai ao Tiny.** O SKU é obrigatório no cadastro do presente em
  estoque (`estoque_interno`), que vai ao Tiny na aprovação. O sob encomenda
  que nunca foi comprado pode ficar sem: o SKU nasce no primeiro "Chegou", em
  que a Logística o cadastra no Tiny e informa o código, conferido lá antes de
  aceitar, e ele fica no item e no presente, que não pede mais
  (`skusDaChegada`, `pedeSkuNaChegada`; Murilo, 03/12/2026). O específico
  comprado ganha SKU do mesmo jeito (`SolicitacaoItem.skuTiny`). Item sem SKU
  não entra no "Chegou" em lote e, na fila, fica em Falhou com o aviso, em vez
  de ir pela descrição. O específico `doEstoque` ainda vai pela descrição.
  A exceção é a lista `QUEM_CHEGA_SEM_CONFERIR_SKU` (`permissions.ts`): quem
  está nela dá o "Chegou" sem conferir no Tiny, nada de SKU é gravado, e o
  pedido e a entrada ficam em Falhou até alguém acertar e reenviar (João,
  09/12/2026). O pacote anda; o Tiny espera.
- **Presente entregue não volta ao Tiny.** Marcado entregue, confirmado ou
  devolvido (`jaFoiEntregue`) sem ter ido, o pedido que falhou sai de Falhou
  (`dispensarPresenteEntregue`) e o Reenviar é recusado.
- **O pedido no Tiny só anda para a frente:** Em aberto → Preparando envio
  (fechar expedição) → Pronto para envio (concluir), por `passoPermitido`. A
  exceção é o cancelamento: solicitação cancelada aqui cancela o pedido lá
  enquanto ele não foi "Enviado" (`cancelamentoCabe`).
- **Três Tinys, conta escolhida.** Consultoria, Do Not Scare e Super Nova, cada
  uma com o seu token (`TINY_API_TOKEN`, `_DNS`, `_SUPERNOVA`), conferido com
  a empresa pelo `info.php` antes de qualquer chamada (`src/lib/tiny/empresa.ts`):
  token de outra empresa não lê nem envia. Lote e nova
  venda perguntam a conta, sem padrão; presente vai sempre à Consultoria (CHECK
  `pedido_tiny_presente_na_consultoria`). Token nunca em `contas.ts`, que vai
  ao navegador: só `tokenDoTiny`, no servidor.
- **Histórico do rastreio vem dos Correios, e não muda status.** A API Rastro
  (CWS, contrato da AUVP) traz os eventos de código `AA123456789BR`; a entrega
  lida lá só acende o aviso, quem marca é `marcarEntregue`. Eventos só se somam,
  e objeto entregue não é mais consultado. Cada evento novo avisa o consultor
  no sininho (`Notificacao`, `src/lib/rastreio/avisos.ts`), na mesma transação;
  o que pede ação avisa também o Admin de Relacionamento. Ver `docs/15-rastreio.md`.
- **O "Chegou" lança a entrada no estoque do Tiny**, e o pedido dá a saída
  (`src/lib/tiny/estoque.ts`, pela fila e antes dos pedidos). Uma entrada por
  item, única no banco. Sem resposta do Tiny ela para em vez de tentar de
  novo, para não somar duas vezes. A reposição sem destinatário entra pela
  tela do produto em `/tiny/estoque`.
- **Lote não duplica pedido.** A chave é marcador + CPF/CNPJ + SKU
  (`chaveDoLote`), única no banco: reimportar a planilha pula quem já recebeu.

## Catálogo e fotos

O catálogo é o de verdade: 49 presentes transcritos da planilha da área em
`prisma/catalogo-auvp.ts`, conferidos campo a campo. Depois de a ferramenta
subir, quem manda é o CRUD, este arquivo é o ponto de partida.

Em produção a carga é `npm run db:catalogo` (`prisma/carga-catalogo.ts`), e não
o seed: o seed traz usuários e clientes fictícios junto e sobrescreve produto
que já existe, o que desfaria o preço corrigido pelo CRUD. A carga só cria o
que falta e nunca toca no que está lá.

As fotos originais que a área mandou ficam em `imgs produtos/`.
`npm run fotos:preparar` converte para `public/produtos/<slug>.webp`, na
moldura 3:4 que o catálogo serve. Rode de novo quando ela trocar ou
acrescentar foto. Quando o mesmo presente tem mais de um arquivo, porque a
foto voltou em outro formato, a conversão tenta um por um até abrir, JPG antes
de HEIC: não é preciso apagar o original ruim.

## Vitrine estática

`demo/` é uma demonstração com dados fictícios publicada no GitHub Pages, para
mostrar as telas a quem aprova o V1. **A aplicação real não roda no Pages**,
ela precisa de Postgres, sessão e servidor. A produção é a Vercel, a cada
commit no `main` (`docs/12-producao-vercel.md`); a imagem Docker para a TI
(`docs/10-entrega-ti.md`) fica pronta como alternativa. Migration nova roda
sozinha nas duas: no `npm run vercel-build` e no `docker-entrypoint.sh`. Na
Vercel, o catálogo real entra sozinho no primeiro deploy, com o banco vazio.

Ao mudar uma tela de forma relevante, vale refletir na vitrine.
