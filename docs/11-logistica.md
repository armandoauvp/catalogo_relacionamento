# Logística

O módulo do time de Logística: o Dashboard Logístico em `/logistica`, com a
trilha de demandas cadastrada pela própria Logística, e a ponte que leva o
presente aprovado até a trilha. Por que é um módulo desta aplicação: [ADR 0008](adr/0008-logistica-no-mesmo-app.md).

## De onde vem

Dois documentos da área, guardados fora do repositório:

- **Proposta de Dashboard Logístico**: um painel "simples, visual e prático",
  com leitura rápida por qualquer colaborador, da operação à diretoria. O
  detalhamento operacional continua no ClickUp.
- **1º Relatório de Melhorias**: a primeira rodada sobre o protótipo.
- **Áudios de 09/10/2026**, da Logística, que fecharam três pontos:
  - a trilha é **manual**: não espelha o ClickUp, e a tarefa lá, quando
    existe, é só um link;
  - **horas saem**: medir o esforço de forma justa custaria mais do que vale;
  - **recorrentes** são 50 a 60% do trabalho e precisam aparecer.

O protótipo não tinha código. Tudo aqui foi construído do zero.

## O que o painel mostra

| Pedido da área                                                                | Onde                                | Situação   |
| ----------------------------------------------------------------------------- | ----------------------------------- | ---------- |
| Filtro global: semanal, mensal, anual ou datas livres (relatório, item 3)     | `src/lib/periodo.ts`                | pronto     |
| Status operacional em destaque: normal, alto volume, risco, crítica (item 1)  | dashboard                           | pronto     |
| "Volume de Pedidos por Departamento", com subsidiária e departamento (item 2) | dashboard                           | pronto     |
| Comparativo com o período anterior e evolução semanal (proposta, item 1)      | dashboard                           | pronto     |
| Trilha de demandas com a esteira prioritária dentro dela (item 4)             | dashboard                           | pronto     |
| Cadastro manual da trilha, com os campos da proposta (item 4) e dos áudios    | "Nova demanda" e "Editar" na trilha | pronto     |
| Status, item ou "Kit", observações no hover, previsão obrigatória (item 4)    | trilha                              | pronto     |
| Exportar a trilha respeitando o filtro de período (item 4)                    | trilha                              | pronto     |
| Link para a tarefa no ClickUp, quando existe (item 5)                         | título da demanda                   | pronto     |
| Tarefas recorrentes, com a próxima ocorrência automática                      | trilha e números                    | pronto     |
| Presente aprovado entra sozinho na trilha                                     | `src/lib/logistica/ponte.ts`        | pronto     |
| Link para os produtos que a AUVP tem fisicamente                              | catálogo, filtro "Só em estoque"    | pronto     |
| Apresentação da equipe (item 6)                                               | `/logistica/equipe`                 | pronto     |
| FAQ (item 7)                                                                  | `/logistica/faq`                    | pronto     |
| Fases operacionais padronizadas (proposta, item 5)                            | enum no schema                      | pronto     |
| Horas por produto (proposta, item 2)                                          | -                                   | abandonado |
| Custo na demanda, total e por departamento (áudios de 09/10/2026)             | -                                   | retirado   |
| Custo em cada envio lançado, por subsidiária e departamento (relatório 29/10) | botão "Envios" e cartão por depto.  | pronto     |
| Presente aprovado vira pedido no Tiny, com o rastreio de volta                | fila, [docs/13-tiny.md](13-tiny.md) | pronto     |
| Envio em lote por planilha, como no AUVP-Eventos, com demanda na trilha       | `/tiny/importar`                    | pronto     |

Equipe e FAQ são preenchidos pela própria Logística, nas telas de cada um.

## Como o painel conta

Regras em `src/lib/logistica/`, puras e testadas, com a leitura do banco à
parte em `painel.ts`:

- **Volume** é o que foi _pedido_ no período (`solicitadaEm`), que na trilha
  manual é o dia do cadastro. O comparativo é com o período anterior do mesmo
  tamanho, e os números separam recorrentes de pontuais.
- **Custo na demanda** saiu em 22/10/2026, a pedido da área: o card, a troca
  entre quantidade e custo no gráfico, o campo no cadastro e a coluna na
  exportação. A coluna `custo_envio` continua no banco, sem uso, com o que foi
  anotado.
- **Custo do envio** entrou em 05/11/2026, para fechar o relatório de 29/10: é
  um campo opcional em cada lançamento, e não na demanda, para o custo acompanhar
  o que saiu em cada semana. **Desde 06/11/2026 o painel mostra só a fatia (%)**:
  a vista "Custo" do cartão por departamento (`?volume=custo`) diz quanto cada
  subsidiária e departamento pesa no custo do período, sem valor em R$, e a
  exportação não leva custo. O valor fica com quem lança, no histórico de cada
  envio. É o custo **da Logística** (frete e operação), não o do item. Anulado
  sai da conta. **Nulo não é zero:** envio sem custo fica fora, e a tela diz
  quantos ficaram (`custoPorDepartamento`). O Consultor não vê: o filtro é no
  servidor (`logistica.verCustos`).
- **O gráfico de volume é de barras**, e não a rosca do protótipo. Comparar
  fatias de rosca é adivinhação; comprimento de barra se lê. Cada barra traz
  quantidade e percentual, então a tabela que ficava embaixo da rosca deixou
  de ser necessária. Uma cor só, porque o que se compara é tamanho.
- **A trilha** mostra o que esteve _em andamento_ em algum momento do período:
  pedido antes do fim e não concluído antes do início. Por isso a trilha de uma
  semana inclui o que vem aberto de semanas anteriores. Ordem: abertas antes
  de concluídas; dentro das abertas, prioritárias (urgente e alta), atrasadas
  antes; depois pela previsão mais próxima, com a demanda sem previsão no fim
  do seu grupo. A tela mostra até 200; a exportação leva todas. Desde
  30/10/2026 a trilha também se ordena por data do pedido (mais recente
  antes), início ou previsão de conclusão (mais próximos antes, sem data no
  fim), em ordem de calendário pura; a escolha fica na URL (`?ordem=pedido`)
  e a exportação segue a mesma ordem (`compararPorOrdem`).
- **Atrasada** é a demanda aberta com a previsão de conclusão vencida.
  **Sem previsão** aparece como aviso na trilha, porque a área considera a
  previsão obrigatória.
- **"Kit"**: mais de um item na demanda. A lista completa abre no hover.
- **Datas na linha**: a data do pedido e, quando houver, a previsão de início
  aparecem sempre, junto da previsão ou da conclusão. Até 29/10/2026 o início
  sumia quando a demanda começava, e a área pediu de volta no relatório de
  29/10.
- **A linha mostra o essencial** (06/11/2026): prioridade, título, o que vai, o
  despachado, a fase e as datas. Empresa › departamento, produto, responsável,
  complexidade e os selos de presente e recorrência ficam em "Detalhes", que
  abre sozinho quando um desses filtros está ligado. Todos recortam a trilha ao
  clique.
- **Empresa e departamento saem de lista** (06/11/2026), a do formulário do
  Financeiro, em `src/lib/logistica/cadastros.ts`. A demanda antiga mantém o
  valor que tem, marcado "fora da lista", mas não troca para outro de fora
  (`problemaDaClassificacao`, conferido no servidor).
- **Envios lançados na tarefa** (relatório de 29/10): a tarefa que dura
  semanas recebe o que saiu em cada uma ("500 cartas, dia 29"), em vez de
  virar uma demanda nova. Cada lançamento tem quantidade, dia do envio, quem
  lançou e uma observação opcional (`EnvioDaDemanda`). A linha mostra o
  acumulado e o último envio; o botão "Envios" abre o lançamento e o
  histórico. Lançamento errado é **anulado**, não apagado: fica riscado no
  histórico, com quem anulou, e sai da soma. Só tarefa aberta e não arquivada
  recebe envio, e o dia não pode ser futuro (`problemaDoEnvio`).
- **Itens despachados** somam os lançamentos pela data do envio, e não pela
  data do pedido: o número do topo e a vista "Despachados" do cartão por
  departamento (`?volume=despachados`) fecham o período por subsidiária e
  departamento. A exportação leva o despachado no período e no total de cada
  demanda.
- **Concluir** grava a data de conclusão; voltar de "Concluído" apaga.
- **Concluir lança o despachado** (06/11/2026): a tarefa que vai a "Concluído"
  pede "Quantos saíram" e registra o envio do dia, para passar de pedida a
  despachada sem ninguém abrir o botão Envios. Sem nada lançado antes, a
  quantidade é obrigatória; com lançamentos, é opcional, para não contar duas
  vezes (`despachoAoConcluir`). O presente que chega a "Entregue" lança sozinho
  a quantidade de peças do pedido, uma vez só (`despachoDoPresente`).
- **Recorrente** tem periodicidade: diária, semanal, quinzenal, mensal ou "a
  cada N dias" (1 a 365). Ao concluir, a próxima ocorrência nasce sozinha, com
  as previsões um período adiante, ou mais de um, se a anterior foi concluída
  tão tarde que a próxima já venceu. Com **data final** ("Até"), a série para
  quando a conclusão da próxima passaria dela (`serieTerminou`). O banco garante
  uma próxima só, mesmo que a conclusão seja salva de novo, e o intervalo só na
  periodicidade livre.
- **Arquivar** tira a demanda do painel inteiro sem apagar. É o caminho para o
  que foi cadastrado por engano e para o presente cancelado.
- **O status da semana** vale para a semana selecionada, ou para a semana
  atual quando o filtro é mês, ano ou personalizado. Sugestão automática, a
  mais grave que se aplica:

  | Situação         | Quando                                                      |
  | ---------------- | ----------------------------------------------------------- |
  | Operação crítica | 3 ou mais atrasadas, ou 2 ou mais que sejam 25% das abertas |
  | Risco de atraso  | ao menos 1 atrasada                                         |
  | Alto volume      | 10 ou mais pedidos e 1,5× a média das 8 semanas anteriores  |
  | Operação normal  | nenhuma das anteriores                                      |

  A Logística pode definir à mão, com um porquê, e voltar ao automático. O
  painel diz quem definiu e quando, e mostra ao lado o que os números sugerem.
  Os limiares são suposição, ver [perguntas em aberto](05-perguntas-em-aberto.md#logística),
  e moram em `LIMIARES`, em `status-operacional.ts`.

- **As observações** só chegam ao navegador de quem pode lê-las: o filtro é
  no servidor, na tela e na exportação.

## A ponte com os presentes

O presente aprovado entra na trilha sozinho, na mesma transação da mudança de
status, e cada status seguinte move a fase (`src/lib/logistica/ponte.ts`):

| Status do presente             | Fase na trilha         |
| ------------------------------ | ---------------------- |
| Pendente, aguardando aprovação | ainda não entra        |
| Aguardando compra              | Aguardando suprimentos |
| Comprado                       | Recebido               |
| Organizando envio              | Em execução            |
| Entregue, cliente confirmou    | Concluído              |
| Devolvido                      | Concluído              |
| Deu problema                   | Revisão                |
| Cancelado                      | arquivada              |

Devolvido é final: o pacote voltou e o envio terminou. Em "Revisão" ele
ficaria aberto e atrasado para sempre, sem status seguinte que o movesse. O
reenvio, quando a área faz, é outra solicitação e outra demanda. O devolvido
também conta em Despachados, porque o pacote saiu: hoje ele volta direto de
"Organizando envio", sem passar por "Entregue". Vindo de "Entregue", o
lançamento já existe e não se repete.

Ela nasce com o selo "Presente", o código e o cliente no título, os itens e
uma previsão de 7 dias (15 quando ainda há compra). O endereço não vai para a
trilha: ele está na Expedição. Subsidiária, departamento e prazos são
suposição, em `PONTE`.

A carta também está na Expedição: cada pedido abre em "Carta" a folha como o
consultor a viu na revisão, com "Copiar o texto", e a planilha leva a carta na
linha do primeiro item. Pedido da Maria em 25/11/2026: o perfil Logística, que
embala, não abre o detalhe da Gestão, onde a carta ficava.

## Pedidos da AUVP

Qualquer pessoa da AUVP pede trabalho à Logística em `/logistica/pedidos`
("Meus pedidos"): o que precisa, os itens, empresa e departamento (das mesmas
listas do formulário do Financeiro), para quando e detalhes. É o caminho do
perfil Colaborador AUVP, e vale para todos os perfis.

O pedido entra na trilha em "Recebido", com o selo "Pedido por" e o nome de
quem pediu (`origem: 'pedido'`, `solicitanteId`). Prioridade fica normal e
responsável vazio até a Logística triar; o "para quando" vira a previsão de
conclusão, que ela confirma ou ajusta. Os detalhes vão para as observações,
que só a Logística lê. Quem pediu acompanha fase, previsão e responsável na
mesma tela; o recorte é por quem pediu, no servidor (`pedirALogistica`, em
`src/lib/actions/logistica.ts`).

## Dados de exemplo

`npm run db:seed` cria meio ano **fictício** de Logística
(`prisma/exemplo-logistica.ts`), com datas relativas a hoje:

- cerca de 150 demandas **pontuais** em 26 semanas, em oito departamentos,
  com prazo, prioridade e atraso sorteados, e algumas arquivadas;
- cerca de 120 **recorrentes** em sete séries (malote, correspondência,
  reposição da Escola...), cada ocorrência ligada à anterior como a trilha
  faz ao concluir;
- os **presentes aprovados** das solicitações de exemplo
  (`prisma/exemplo-presentes.ts`), na fase que a ponte daria a eles;
- quatro membros de equipe inventados e dois status manuais no histórico.

Departamentos, subsidiárias e pessoas são ilustrativos. A carga de produção
(`db:catalogo`) não leva nada disso.

## O período

Um só período vale para o painel inteiro e para a exportação, e mora na URL:

| Tipo          | URL                                                   | Cobre                         |
| ------------- | ----------------------------------------------------- | ----------------------------- |
| Semanal       | `?periodo=semana&ref=2026-W34`                        | segunda a domingo, semana ISO |
| Mensal        | `?periodo=mes&ref=2026-08`                            | dia 1 ao último dia           |
| Anual         | `?periodo=ano&ref=2026`                               | 1º de janeiro a 31/12         |
| Personalizado | `?periodo=personalizado&de=2026-08-01&ate=2026-08-31` | as duas datas, inclusive      |

Regras, todas em `src/lib/periodo.ts` e cobertas por teste:

- **Semana ISO**, numerada como a área escreve, `2026-34`. A semana é do ano da
  sua quinta-feira: 01/01/2027, uma sexta, ainda é a `2026-53`.
- **Calendário de São Paulo.** Domingo às 23h ainda é a semana que termina,
  mesmo já sendo segunda em UTC.
- **Trocar de tipo mantém o ponto.** Quem olha a semana 34 e clica em "Mensal"
  vai para agosto, não para o mês de hoje.
- **Anterior e próximo** andam uma unidade do tipo; no personalizado, andam o
  mesmo número de dias, para comparar igual com igual.
- **Endereço inválido não quebra a tela:** volta para a semana atual e avisa.
- O personalizado vai até três anos.

## Recorte da trilha

Clicar num grupo de uma linha da trilha (fase, prioridade, subsidiária,
departamento, o selo "Presente" ou o de recorrência) recorta **só a trilha e a exportação dela**,
somando-se ao período: `?fase=em_execucao&departamento=RH`. Os números e os
gráficos de cima continuam do período inteiro (decisão de 26/10/2026). Um
valor por coluna; clicar de novo, ou no "×" da linha "Filtrando por", tira o
filtro. A regra mora em `src/lib/logistica/filtro-da-trilha.ts`.

## Perfis

Ver [perfis e permissões](02-perfis-e-permissoes.md#perfil-logística). Todo
perfil lê o dashboard e pede trabalho em "Meus pedidos"; Logística e Admin
cadastram e editam as demandas, cuidam do status manual, da equipe e do FAQ, e
são os únicos que leem as observações.

## O que depende da área

Ver [perguntas em aberto](05-perguntas-em-aberto.md#logística).
