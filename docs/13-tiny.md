# Integração com o Tiny (Olist ERP)

A ferramenta manda pedidos ao Tiny por dois caminhos e traz de volta a
situação e o rastreio de cada um. Substitui a parte de importação e de pedidos
do AUVP-Eventos, com as correções listadas no fim.

| De onde vem o pedido | Quando                                          | Tela                     |
| -------------------- | ----------------------------------------------- | ------------------------ |
| Presente aprovado    | a solicitação chega a "Organizando envio" ¹     | `/tiny`, e a solicitação |
| Envio em lote        | alguém importa uma planilha em `/tiny/importar` | `/tiny/lotes/<lote>`     |
| Nova venda (avulso)  | alguém monta o pedido em `/tiny/nova-venda`     | `/tiny`                  |

¹ Do estoque, na aprovação. Comprado, só quando a Logística confirma que o item
chegou ("Chegou", na aba Recebimento do Tiny): o pedido não entra no Tiny antes de o item
estar com quem vai processá-lo. Ver [fluxo de status](03-fluxo-de-status.md).

Quem opera: **Admin e Logística** (`tiny.operar` em `src/lib/permissions.ts`).

## Três contas

A AUVP tem um Tiny por empresa, cada um com produtos, SKUs, contatos e pedidos
próprios. A lista mora em `src/lib/tiny/contas.ts`, e cada pedido, lote e
contato guarda a conta (`conta`, enum `ContaTiny`).

| Conta            | Variável na Vercel         | O que vai para ela                       |
| ---------------- | -------------------------- | ---------------------------------------- |
| AUVP Consultoria | `TINY_API_TOKEN`           | presentes (sempre) e o que for escolhido |
| Do Not Scare     | `TINY_API_TOKEN_DNS`       | só o que alguém escolher                 |
| Super Nova       | `TINY_API_TOKEN_SUPERNOVA` | só o que alguém escolher                 |

- **Importar lote e Nova venda perguntam a conta** antes de tudo, sem padrão:
  o primeiro lote da Logística foi para a Consultoria porque não havia
  escolha. Produto, SKU e transportadora são procurados na conta escolhida.
- **Pedidos, Estoque e Contatos** leem a conta de `?conta=`, trocada pela
  fileira "Tiny:" abaixo das abas; sem ela, a Consultoria.
- **Presente vai sempre à Consultoria**, e uma CHECK no banco
  (`pedido_tiny_presente_na_consultoria`) garante.
- **A fila roda conta por conta.** Token recusado numa não para as outras; a
  rodada diz qual parou. Conta sem token não manda nada, e as telas dizem qual
  variável falta.
- **A chave do lote leva a conta** (`lote@dns:...`): a mesma planilha pode ir a
  dois Tinys. A da Consultoria ficou sem prefixo, como as gravadas antes.
- **Cada token é conferido com a empresa.** Antes de falar com uma conta, a API
  pergunta ao Tiny de quem é o token (`info.php`) e compara o nome com o esperado
  (`src/lib/tiny/empresa.ts`; a Do Not Scare está em nome da Investidor
  Sardinha). Token de outra empresa não lê nem envia nada: as telas e a fila
  dizem qual variável está trocada. Em novembro de 2026 os tokens da
  Consultoria e da DNS foram cadastrados um no lugar do outro, e a tela
  "Consultoria" listava pedidos da DNS. A conferência vale por 30 minutos.
- **Token nunca no código.** Só o servidor lê (`tokenDoTiny`, em `env.ts`);
  `contas.ts` é importado pelo navegador e guarda só o nome da variável.

## Ligar

1. **Token.** Em cada conta do Tiny: Menu → Início → Extensões da Olist →
   instale **Token API**; depois Menu → Configurações → aba E-commerce → Token
   API. Cadastre o valor na variável daquela conta (tabela acima) na Vercel
   (Production, Sensitive). Se o Tiny já tem um token em uso por outra
   integração, use o mesmo: gerar outro derruba a anterior.
2. **Agendador.** Gere um segredo (`openssl rand -base64 32`) e cadastre o
   mesmo valor em dois lugares:
   - `CRON_SECRET` na Vercel (Production, Sensitive);
   - secret `CRON_SECRET` no GitHub: Settings → Secrets and variables →
     Actions do repositório.

   Se o endereço da produção mudar, ajuste a variável `URL_DA_PRODUCAO` no
   mesmo lugar do GitHub (o padrão é `https://catalogo-logistica.vercel.app`).

   O GitHub não cumpre o intervalo: entre 22 e 28/10/2026 o workflow rodou a
   cada 3 a 6 horas, e não a cada 10 minutos. Para a fila andar de verdade,
   cadastre também um agendador externo, como o [cron-job.org](https://cron-job.org)
   (gratuito): a cada 5 minutos, `POST https://catalogo-logistica.vercel.app/api/tiny/cron`
   com o cabeçalho `Authorization: Bearer <CRON_SECRET>`. Os três agendadores
   podem conviver: duas rodadas ao mesmo tempo não duplicam pedido.

3. **SKUs.** Em Administração → Produtos, preencha **SKU no Tiny** de cada
   presente, um por um ou de uma vez em **SKUs por planilha**
   (`/admin/catalogo/skus`). É obrigatório no presente em estoque (pauta de
   22/10/2026, responsável: Murilo), que vai ao Tiny direto da aprovação. O
   presente sob encomenda que nunca foi comprado pode ficar sem, para não
   criar no Tiny produto que não existe (Murilo, 03/12/2026): o primeiro
   "Chegou" pede o SKU, confere no Tiny e grava no presente, e os pedidos
   seguintes já vão com ele. No catálogo ele aparece com o selo "sem SKU:
   ganha no 1º Chegou"; o selo amarelo "sem SKU no Tiny" fica para o que
   falta de verdade. O cartão "Sem SKU no Tiny" conta os dois e "Mostrar só
   estes" filtra. O código precisa existir no Tiny **antes**: o cadastro e a planilha
   o procuram lá e recusam código inexistente ou de produto-pai de variações,
   que o Tiny não vende (regra em `src/lib/tiny/skus.ts`).
   Presente com produto sem SKU **não vai**: fica em Falhou com o aviso de
   quais produtos faltam, e o Reenviar o leva depois de preenchido. O presente
   específico, comprado fora do catálogo, entra no Tiny pelo "Chegou" do
   Recebimento: a Logística confere o pacote, cadastra o produto no Tiny e
   informa o SKU, que a plataforma confere lá antes de aceitar e guarda no
   item (`SolicitacaoItem.skuTiny`, regra em `skusDaChegada`). É a entrada no
   estoque que a Lobby fazia por e-mail (27/11/2026). Só o específico que sai
   do estoque da casa (`doEstoque`), que não passa pelo "Chegou", ainda vai
   pela descrição.
4. **Padrão dos presentes.** Na tela `/tiny`, em "Presentes aprovados":
   transportadora (da lista do Tiny, com o nome como está cadastrado lá),
   serviço e marcador. Vazios usam o padrão da conta no Tiny.
5. Publique (Redeploy). A tela `/tiny` deixa de mostrar o aviso amarelo.

## A fila

Nada fala com o Tiny no meio da aprovação nem da importação
([ADR 0009](adr/0009-integracoes-por-fila.md)). Quem cria o pedido grava uma
linha em `pedidos_tiny` na mesma transação e segue. Quem envia é
`processarFila` (`src/lib/tiny/fila.ts`), que roda:

- logo depois de cada aprovação ou importação, em segundo plano (`after()`);
- pelo GitHub Actions (`.github/workflows/tiny.yml`), pedido a cada 10
  minutos, mas que na prática roda de horas em horas;
- pelo agendador externo, se cadastrado (ver "Ligar");
- uma vez por dia, pelo cron da Vercel (`vercel.json`; o plano Hobby não
  permite mais que isso);
- no botão **Processar fila agora**.

Regras, todas em `src/lib/tiny/`:

- **Um pedido por vez, dois segundos entre um e outro.** O Tiny bloqueia por um
  minuto quem passa do limite (códigos 6 e 11); nesse caso o pedido volta para
  a fila e espera.
- **Duas rodadas ao mesmo tempo não duplicam:** cada pedido é reservado com uma
  atualização condicionada ao status.
- **Nova tentativa com espera crescente** (1, 5, 15, 30 e 60 minutos), até 6
  tentativas. Recusa por validação (CEP, cidade, CPF) não é repetida: vira
  **Falhou**, com o motivo do Tiny, e o botão **Reenviar**. No presente, o
  **Corrigir SKU** mostra o SKU de cada item, confere o digitado no Tiny,
  grava no item (e no presente do catálogo, se o dele não existe lá) e reenvia
  (`corrigirSkuEReenviar`, `src/lib/tiny/sku-do-item.ts`; João, 09/12/2026).
- **Presente entregue não volta ao Tiny** (`jaFoiEntregue`, em
  `src/lib/status.ts`). Marcado entregue, confirmado ou devolvido sem o
  pedido ter ido, o pedido que falhou sai de Falhou e não vai mais
  (`dispensarPresenteEntregue`), e o Reenviar é recusado. Sem isso, os Kits
  Mochila SOL-0058 a 0062, entregues por fora em 30/11, viraram pedidos no
  Tiny ao serem reenviados em 10/12/2026.
- **Token inválido ou conta bloqueada** param a rodada inteira, para não gastar
  as tentativas dos outros pedidos.
- **Duplicidade** acusada pelo Tiny é tratada como enviado, com aviso: quase
  sempre é um pedido criado numa tentativa que caiu antes da resposta.
- **O token nunca vai ao banco nem ao navegador.** A fila guarda só o pedido.

## O pedido

Montado por `montarPedido` (`src/lib/tiny/pedido.ts`), no formato de
`pedido.incluir.php`:

- **cliente** com `atualizar_cliente: S`: o Tiny cria quem não existe e
  atualiza quem existe, pelo CPF/CNPJ, sem chamada separada de contato;
- **endereço de entrega** com o nome de quem recebe;
- **itens** com o SKU (`codigo`), o **id do produto** (`id_produto`), a
  descrição, a quantidade e o valor. Só com o código, o Tiny criava um produto
  novo em vez de usar o cadastrado (Maria, 25/11/2026). Lote e Nova venda
  levam o id da própria busca; o presente, que só tem o SKU do catálogo, é
  procurado no cadastro pela fila logo antes do envio (`ligarItensAoCadastro`),
  e vai com o código de lá e a descrição do catálogo, porque o SKU pode ser
  genérico (os 16 vinhos são `AUVP-BEBIDAS-VINHO`). SKU que o Tiny não tem deixa o pedido em
  Falhou com o aviso, em vez de criar produto repetido;
- **marcador**, **transportadora** e **serviço** (`forma_frete`);
- **frete por conta do remetente** (`R`). O AUVP-Eventos mandava `E`, que não
  está entre os valores da documentação;
- no presente, o código da solicitação em `numero_pedido_ecommerce`.

Campos acima do tamanho que o Tiny aceita são cortados antes do envio.

## O ciclo de vida

Definido na pauta de 22/10/2026 (regra em `src/lib/tiny/ciclo.ts`):

| Momento                   | Situação no Tiny e aqui | Quem faz                                      |
| ------------------------- | ----------------------- | --------------------------------------------- |
| O pedido nasce            | Em aberto               | a fila, em "Organizando envio" ou no lote     |
| A expedição fecha a lista | Preparando envio        | **Fechar expedição**, na Expedição ou no lote |
| A expedição conclui       | Pronto para envio       | **Concluir**, em cada pedido                  |

- O pedido sempre sai como **Pedido de Venda**: é o que `pedido.incluir` cria,
  e a integração não usa outro tipo.
- Os dois passos vão ao Tiny pela fila (`pedido.alterar.situacao`), sem quem
  clicou esperar. Enquanto não chegam, o selo mostra a situação nova com "a
  caminho do Tiny".
- O passo só anda para a frente. Se alguém já andou o pedido direto no Tiny, a
  sincronização traz a situação de lá e o passo pedido aqui é descartado,
  para não fazer o pedido voltar.
- O que alguém mudar direto no Tiny aparece aqui na próxima sincronização.
- **Cancelar a solicitação cancela o pedido no Tiny**, a única volta permitida
  (`cancelarPresenteNoTiny`). Se o pedido ainda não nasceu lá, ele não vai
  mais (envio "Cancelado", sem Reenviar). Se já está lá e ainda na AUVP, de
  "Em aberto" a "Pronto para envio", vai a "Cancelado" pela fila. Se já foi
  "Enviado", nada muda lá: o presente está com a transportadora, e o
  histórico registra o aviso.
- Entradas pelo e-commerce não passam por esta ferramenta: nascem direto no
  Tiny e seguem o fluxo de lá. Ficou como pauta da reunião.

## A volta

`sincronizarPedidos` consulta `pedido.obter.php` dos pedidos que ainda andam,
no máximo a cada 30 minutos cada um e por até 90 dias, e grava situação,
rastreio e nota. Os presentes vêm primeiro em cada rodada, e o pedido que já
tem rastreio é lido uma vez por dia: os do lote passavam de cem e tomavam a
vez, e o SOL-0028 ficou sem leitura de 08/12 a 18/12/2026. O agendador do
GitHub, marcado para cada 10 minutos, roda na prática a cada poucas horas. No presente, o rastreio vai para a solicitação, onde o
consultor lê; o rastreio digitado à mão só é substituído se o Tiny trouxer
outro. O rastreio que veio do Tiny fica travado na Expedição e só se corrige
lá (`rastreioVeioDoTiny`). **Rastreio não muda status**: "Entregue" continua
decisão de quem acompanha.

Quem está em `QUEM_CHEGA_SEM_CONFERIR_SKU` (`src/lib/permissions.ts`) pode,
quando o SKU não confere, "Dar chegada mesmo assim": o pacote vai para a
expedição, nenhum SKU é gravado, e o pedido e a entrada no estoque ficam em
Falhou na tela do Tiny até o cadastro ser acertado e o pedido reenviado. O
histórico registra a chegada sem conferência.

O lote abre uma demanda na trilha do Dashboard Logístico e conclui sozinho
quando todos os pedidos dele chegam a "Entregue" ou "Cancelado" no Tiny.

A situação chega do Tiny como a tela de lá escreve ("Em aberto", "Preparando
envio", "Atendido") e é traduzida para o código (`preparando_envio`) por
`codigoDaSituacao`, em `src/lib/tiny/leitura.ts`, antes de qualquer
comparação. Sem isso, o passo "Concluir" sumia depois da primeira
sincronização.

## Nova venda

`/tiny/nova-venda` monta um pedido avulso, a "Nova venda" do AUVP-Eventos:

- **Cliente** buscado pelo nome ou CPF/CNPJ no Tiny (`contatos.pesquisa.php`,
  com o endereço de lá) e na base de clientes daqui, ou digitado. O CEP
  preenche o endereço. A validação é a mesma da linha do lote.
- **Produtos** do Tiny, quantos forem, com quantidade e preço ajustáveis.
  Sem SKU não vai, como no resto.
- **Transportadora, serviço, marcador** (opcional) e observação.
- **Natureza da operação**, opcional, como no lote: pelo nome do Tiny, com as
  já usadas nos lotes daquela conta como sugestão (`naturezasJaUsadas`).

O pedido entra na mesma fila (`origem = avulso`, com quem montou). A tela gera
uma chave quando abre: dois cliques no enviar devolvem o mesmo pedido.

## Contatos

`/tiny/contatos` busca os clientes do Tiny pelo nome ou CPF/CNPJ
(`contatos.pesquisa.php`) e abre cada um para editar (`contato.obter.php`).
Também cadastra um novo e faz a **atualização cadastral em massa** por
planilha (`/tiny/contatos/importar`), sem gerar pedido: só Nome e CPF/CNPJ são
obrigatórios.

Tudo o que grava vai pela fila, numa tabela própria (`contatos_tiny`), na
mesma rodada e com o mesmo intervalo dos pedidos:

- **Inclui ou altera pelo documento.** Sem o id do Tiny, a fila procura o
  CPF/CNPJ antes: achou, altera; não achou, inclui. Cadastrar quem já existe
  não duplica.
- **Campo vazio não apaga.** Na alteração só vão os campos preenchidos; a
  planilha pode trazer só o que muda.
- **O mesmo CPF/CNPJ esperando a vez é atualizado**, não repetido: vale o dado
  mais novo, numa chamada só.
- A parte de baixo da tela mostra cada gravação, de onde veio, quem mandou e se
  foi incluída, alterada ou recusada, com o Reenviar.

## Da base de clientes ao Tiny

Em Administração → Clientes (Admin), quem opera o Tiny escolhe clientes na
tabela, que pode estar filtrada por etiqueta e período, e:

- **Cadastrar no Tiny**: viram contatos, pela fila de contatos. Quem não tem
  nome e CPF válidos fica de fora, com o motivo.
- **Gerar lote de pedidos**: abre a importação de lote com eles nas linhas,
  cada um com o endereço padrão. Quem não tem endereço completo aparece com o
  erro e se corrige na prévia, como uma linha de planilha.

## Pedidos no Tiny

`/tiny/pedidos` consulta **todos** os pedidos da conta, inclusive os do
e-commerce e os criados direto no Tiny (`pedidos.pesquisa.php`). Uma caixa só
de busca: só dígitos e curto é número do pedido, 11 ou 14 dígitos é CPF/CNPJ,
o resto é nome do cliente. Filtros por situação e período, paginação do
próprio Tiny, dos mais novos para os mais antigos (a API devolve do mais
antigo, então a página 1 daqui é a última de lá, invertida). O detalhe (`pedido.obter.php`) mostra itens, cliente, entrega,
transporte, rastreio e marcadores, e leva à solicitação ou ao lote quando o
pedido nasceu aqui.

É só leitura, direto da API a cada abertura: nada é guardado, para a tela
nunca divergir do Tiny.

## Estoque no Tiny

`/tiny/estoque` busca o produto pelo nome ou pelo SKU (`produtos.pesquisa.php`)
e abre o saldo de cada um (`produto.obter.estoque.php`): disponível, saldo
geral, reservado e cada depósito, com os que não contam no geral marcados, e
a foto do cadastro de lá. O saldo não vem na busca; buscá-lo linha a linha
estouraria o limite de chamadas. No cadastro de produtos daqui, o SKU leva
direto ao saldo no Tiny.

O estoque do catálogo daqui continua sendo o que decide a rota
(`Produto.origem`); o do Tiny é consulta.

### Entrada no estoque

Pedido do Murilo, 30/11/2026: o pedido do presente só dava a saída, e o
produto que chegava ficava negativo no controle de estoque do Tiny. Agora
esta ferramenta lança a entrada (`produto.atualizar.estoque.php`, tipo `E`
sempre explícito: sem ele o Tiny faz balanço e substitui o saldo).

- **No "Chegou"** (um item no Recebimento, ou os que faltavam no lote da Gestão
  e na troca de status), cada item recebido ganha uma linha em
  `entradas_estoque_tiny`, na mesma transação, com SKU, quantidade, o valor
  congelado como custo e a observação "Chegou · SOL-...". Uma por item e
  SKU (`solicitacao_item_id` + `sku` únicos): chegar de novo depois de uma
  volta não soma duas vezes. O item de estoque do mesmo pedido e o específico da casa
  (`doEstoque`) não entram: já estavam na prateleira. O pedido só vai ao Tiny
  quando chega o último item comprado.
- **SKU no "Chegou"**: o campo vem com o SKU do cadastro e aceita outro. O
  digitado é conferido no Tiny, fica no item e vale antes do cadastro; se o
  SKU do cadastro não existe no Tiny, o presente passa a usar o novo
  (Murilo, 08/12/2026, a cadeira cadastrada com um código que o Tiny não tinha).
- **Item que junta mais de um produto** (Maria, 18/12/2026): o de fora do
  catálogo, como "Cuia AUVP + Vela artesanal", recebe um SKU por produto,
  separados por vírgula. O primeiro fica em `sku_tiny`, os demais em
  `skus_extras_tiny` (CHECK: só no item de fora do catálogo). Cada SKU vira
  uma linha do pedido, com a quantidade do item e o valor só na primeira
  (`linhasDoItem`), e uma entrada no estoque.
- **Recebimento por pedido** (Maria, 18/12/2026): um cartão por pedido
  comprado, com todos os itens e a origem do SKU de cada um (`origemDoSku`:
  do cadastro, informado ou faltando). As abas "Falta SKU" e "SKU automático"
  separam o que preencher do que conferir. "Salvar SKUs"
  (`salvarSkusDoPedido`) confere e guarda sem dar chegada; "Chegou tudo"
  (`receberPedido`) recebe o pedido inteiro, como a troca de status.
- **Reposição sem destinatário**: na tela do produto em `/tiny/estoque`,
  "Dar entrada" com quantidade, custo e observação. Só soma ao estoque, sem
  pedido. Pede `tiny.operar`, e o produto é lido de novo no Tiny no servidor.
- **Pela fila, antes dos pedidos** (`src/lib/tiny/estoque.ts`): o item entra e
  o pedido dá a saída. Sem resposta do Tiny a entrada **não** tenta de novo
  sozinha, porque não dá para saber se ela entrou; fica "Parada" com o
  aviso de conferir no Tiny antes de reenviar. As entradas aparecem na tela do
  Tiny e na do produto.
- O que chegou antes desta mudança não é lançado de novo: acerta-se no Tiny.

## Importação em lote

`/tiny/importar`: planilha .xlsx ou .csv, uma linha por destinatário.

- **Colunas** achadas pelo nome do cabeçalho, com sinônimos
  (`src/lib/tiny/lote.ts`). Obrigatórias: Nome, CPF/CNPJ, CEP, Endereço,
  Número, Bairro, Cidade, UF. Opcionais: Email, Telefone, Complemento,
  Quantidade (padrão 1), Valor. A planilha do AUVP-Eventos é lida como está; o botão
  "Baixar modelo" gera uma vazia.
- **Prévia** com o erro de cada linha: CPF ou CNPJ inválido ou repetido, CEP
  sem 8 dígitos, UF inexistente, campo obrigatório vazio. Só as linhas certas
  são enviadas; o servidor valida de novo.
- **Corrigir na prévia.** Cada linha tem "Corrigir", que abre os campos com a
  validação ao vivo, e o "x", que a tira do envio. A conferência de CPF/CNPJ
  repetido é refeita a cada mudança. A planilha não é alterada.
- **Preço.** O do cadastro do Tiny vem preenchido e pode ser ajustado para o
  lote. A coluna opcional **Valor** (ou "Preço", a do AUVP-Eventos) vale para
  a própria linha; vazia, vale o preço do lote.
- CPF e CEP que o Excel guardou como número voltam com os zeros da frente.
- **Um produto do Tiny** (busca pelo nome, com o preço do cadastro de lá), uma
  **transportadora** e um **marcador** para todas as linhas.
- **Natureza da operação**, opcional, pelo nome exato do cadastro no Tiny
  (`nome_natureza_operacao`). Vazia, vale a padrão da conta. A API v2 não
  lista as naturezas, então a tela sugere as já usadas naquela conta e começa
  pela última. Nome que o Tiny não reconhece volta como falha do pedido.
- **Sem duplicar:** a chave de cada pedido é marcador + CPF/CNPJ + SKU.
  Importar a mesma planilha de novo pula quem já recebeu e diz quem foi pulado.

## O que mudou em relação ao AUVP-Eventos

| No AUVP-Eventos                                     | Aqui                                                  |
| --------------------------------------------------- | ----------------------------------------------------- |
| Reimportar a planilha duplicava os pedidos          | chave por marcador, CPF e SKU                         |
| A linha ficava em "Fila" para sempre                | cada linha mostra o pedido criado ou o motivo do erro |
| A fila só andava com a aba aberta                   | agendador, `after()` e botão                          |
| Token em texto puro na fila e entregue ao navegador | só no servidor, em variável de ambiente               |
| Rota de processamento aberta                        | exige `CRON_SECRET`                                   |
| Permissão de importar existia mas não era conferida | `tiny.operar`, conferida no servidor                  |
| Status e rastreio nunca voltavam                    | sincronização a cada rodada                           |
| Colunas lidas pela posição                          | lidas pelo nome, com sinônimos                        |
| Contato gravado direto, apagando campo vazio        | pela fila, só com o que veio preenchido               |
| Cadastro público aberto, com consulta por CPF       | com chave, sem consulta (`/api/publico/clientes`)     |
| Histórico sem filtro, e às vezes sem quem fez       | `/tiny/historico`, por período, tipo, pessoa e texto  |

## Histórico

`/tiny/historico` lista cada acontecimento da integração: pedido que entrou na
fila, foi criado, adiado, recusado ou reenviado; passo da expedição; situação
e rastreio que voltaram; lote importado, venda montada e contatos mandados.
Cada um diz quem fez (`EventoTiny.usuarioId`), ou "automático" quando foi a
própria fila. Filtra por período, tipo, pessoa e texto, 50 por página, e leva
à solicitação, ao lote ou ao pedido no Tiny. A tela da fila mostra os 12
últimos, com o link para o histórico.

## O que não veio do AUVP-Eventos

Por decisão de 23/10/2026, ficaram de fora os módulos que não são de envio:
compras com nota e parcelas, receitas e despesas, ingressos, vendas internas
com baixa de estoque, entregas próprias com motoristas, e o que sobrou do
modelo de restaurante de onde ele nasceu (cardápio, garçom, comandas). Também
de propósito: token na tela, fila no navegador, cadastro com senha e
aprovação manual de contas (trocados pelo SSO), e permissões por usuário
(trocadas pela matriz por perfil).

## Testar sem o Tiny

Os testes de `src/lib/tiny/` cobrem a montagem do pedido, a leitura da
planilha, a classificação de erros e as esperas. Para ponta a ponta sem
token real, aponte `TINY_API_BASE_URL` para um servidor que imite a API v2 e
use um token qualquer.
