-- A devolução ao remetente, lida do texto dos eventos (Murilo, 10/12/2026).
ALTER TABLE "objetos_rastreados" ADD COLUMN     "devolucao_em" TIMESTAMP(3),
ADD COLUMN     "voltou_em" TIMESTAMP(3);

-- Os objetos já consultados, com as mesmas regras de src/lib/rastreio/leitura.ts.
-- "Entregue ao remetente" usa a baixa da entrega (BDE, tipo 23) e era lido
-- como entrega ao cliente: a entrega é recalculada sem ele, e o objeto que
-- só tinha a volta passa a ser consultado de novo.
WITH lidos AS (
  SELECT
    e."codigo_objeto",
    e."ocorrido_em",
    (e."descricao" ~* 'entregue ao remetente'
      OR (e."codigo" IN ('BDE', 'BDI', 'BDR') AND e."tipo" = '23'
          AND e."descricao" !~* 'destinat[aá]rio')) AS volta,
    e."descricao" ~* 'ser[aá] devolvid' AS so_prazo,
    e."descricao" ~* '(devolvid|devolu[cç][aã]o|ao remetente)' AS fala_de_devolucao,
    (e."descricao" ~* 'entregue ao destinat[aá]rio'
      OR (e."codigo" IN ('BDE', 'BDI', 'BDR') AND e."tipo" = '01')) AS baixa
  FROM "eventos_de_rastreio" e
),
classificados AS (
  SELECT
    "codigo_objeto",
    "ocorrido_em",
    volta,
    (volta OR (NOT so_prazo AND fala_de_devolucao)) AS devolucao,
    baixa
  FROM lidos
),
por_objeto AS (
  SELECT
    "codigo_objeto",
    MIN("ocorrido_em") FILTER (WHERE devolucao) AS devolucao_em,
    MAX("ocorrido_em") FILTER (WHERE volta) AS voltou_em,
    MAX("ocorrido_em") FILTER (WHERE baixa AND NOT devolucao) AS entregue_em
  FROM classificados
  GROUP BY "codigo_objeto"
)
UPDATE "objetos_rastreados" o
SET "devolucao_em" = p.devolucao_em,
    "voltou_em" = p.voltou_em,
    "entregue_em" = p.entregue_em
FROM por_objeto p
WHERE p."codigo_objeto" = o."codigo";
