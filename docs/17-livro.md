# Iniciativa do Livro

Para cada livro vendido na loja da AUVP, a AUVP doa um. O módulo acompanha
quantos livros a loja vendeu, quantos já foram doados, quanto falta doar e se
o estoque ainda cobre o compromisso.

O livro é **O Homem Mais Rico da Babilônia (HQ)**, `product_id` 377069238 na
Nuvemshop (loja Investidor Sardinha). O SKU dele está em branco na loja, então
tudo é filtrado pelo id do produto, nunca pelo SKU. O "Exclusivo Piratas" fica
de fora por enquanto (ver [perguntas em aberto](05-perguntas-em-aberto.md#iniciativa-do-livro)).

| Tela                  | O que faz                                            | Quem vê                |
| --------------------- | ---------------------------------------------------- | ---------------------- |
| `/livro`              | Vendidos, doados, a doar, estoque, evolução e alerta | Produto e Admin geral  |
| `/livro/doacoes`      | Doações do período; lançar e cancelar                | Produto e Admin geral  |
| `/livro/configuracao` | Produto, doações por venda, alerta, data de corte    | Produto e Admin geral  |
| `/publico/livro`      | Prestação de contas sem login, só contagem           | qualquer um, se ligada |

Permissões (`src/lib/permissions.ts`): as três, `livro.ver`,
`livro.registrarDoacao` e `livro.gerenciar`, são do perfil **Produto** e do
**Admin geral**, e de mais ninguém (decisão de 11/12/2026). O Produto também lê
o catálogo e o painel da Logística e pede envios em "Meus pedidos"; entra direto
em `/livro`. Só o Admin geral põe alguém nesse perfil, em Usuários.

## Regras

- **A loja é a fonte da venda; o banco é espelho.** `VendaDoLivro` guarda uma
  linha por item de pedido que traz o livro (chave `pedido:linha`), e a
  sincronização a reescreve quando a situação muda. Número errado se corrige
  na Nuvemshop.
- **O que conta como venda** é `contaComoVenda` (`src/lib/livro/contagem.ts`):
  pago ou estornado em parte, e não cancelado. Pendente, autorizado,
  abandonado e estornado ficam de fora. O resultado é gravado em `conta`, e a
  tela soma só essa coluna.
- **Saldo e alerta** são `calcularSaldo` (`src/lib/livro/saldo.ts`). A doar é
  vendidos × doações por venda − doados, nunca negativo. Se o estoque não
  cobre o a doar, a faixa vermelha avisa (compromisso); se o que sobra depois
  de reservar a doação fica abaixo do limite, a amarela (estoque baixo).
  Estoque sem controle na loja é "sem controle de estoque", nunca zero.
- **A doação é lançamento, e lançamento não se apaga.** Erro se cancela com
  motivo e autor (CHECK `doacao_cancelada_completa`), e a linha continua na
  lista, fora da soma.
- **A página pública publica contagem, nunca pedido.** Vendidos, doados, a
  doar, a data da apuração e o texto da configuração. Desligada, é o "não
  encontrado". Os números ficam em cache por 5 minutos e são renovados quando
  alguém lança doação, muda a configuração ou a sincronização roda.

## Sincronização

`src/lib/livro/sincronizacao.ts`, por cursor e upsert. A Nuvemshop aqui só é
lida, então não há fila.

- Lê os pedidos alterados desde `sincronizadoAte` menos **48 horas**:
  cancelamento e estorno mexem no `updated_at`, e a janela garante que nenhum
  se perca entre duas rodadas.
- Não filtra por pagamento na chamada: pedido pago e depois estornado sairia
  do filtro e contaria para sempre.
- O cursor só avança quando a leitura chegou à última página. Se o prazo
  acabar antes, a próxima rodada relê, e o upsert torna isso inofensivo.
- Depois das vendas, lê o estoque das variantes e grava em
  `ConfiguracaoDoLivro.estoqueNaLoja`.

Quem chama é o GitHub Actions, a cada 30 minutos (`.github/workflows/livro.yml`),
na rota `/api/livro/cron`, com o mesmo `CRON_SECRET` do Tiny. Na tela, quem
gerencia tem **Sincronizar agora** e **Resincronizar tudo**, que zera o cursor
e relê a loja inteira (o conserto quando pedidos antigos mudam lá). Trocar a
lista de produtos na configuração também zera o cursor.

O cliente da API está em `src/lib/livro/nuvemshop/` (`api.ts`, `leitura.ts`,
`erros.ts`): respeita o limite de chamadas (pausa quando sobram menos de 5 no
balde e espera o `reset` no 429), segue o cabeçalho `Link` para paginar e pede
só os campos que usa (`fields`). Nenhum dado de cliente entra no banco.

## Para ligar

1. No painel da loja, em **Aplicativos → Aplicativos sob medida → Criar
   aplicativo sob medida**, crie um com permissão só de **leitura** em pedidos
   e produtos. O ID da loja aparece junto do token.
2. Na Vercel, cadastre `NUVEMSHOP_ACCESS_TOKEN` e `NUVEMSHOP_STORE_ID` e faça
   um novo deploy.
3. No GitHub, confira que o secret `CRON_SECRET` existe (o mesmo do Tiny).
4. Em `/livro`, aperte **Sincronizar agora** e compare "Livros vendidos" com a
   contagem da loja. Se divergir, o erro está em `contaComoVenda` ou na lista
   de produtos, não na tela.
5. Informe a data de corte em Configuração, se a contagem não for da loja
   inteira, e ligue a página pública quando a área quiser divulgar.

Se a primeira chamada der 401 com o token novo, o token pode ser do esquema
antigo: troque `ESQUEMA_DE_AUTENTICACAO` em `nuvemshop/api.ts`. Um 400 quase
sempre é o `NUVEMSHOP_USER_AGENT` sem contato.
