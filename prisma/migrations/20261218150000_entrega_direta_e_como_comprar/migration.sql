-- Pedido que o fornecedor entrega direto ao cliente (Daniela, 18/12/2026).
ALTER TABLE "solicitacoes" ADD COLUMN "entrega_direta" BOOLEAN NOT NULL DEFAULT false;

-- Item específico sem link, como o Kit Private: diz como o Financeiro compra.
ALTER TABLE "solicitacao_itens" ADD COLUMN "como_comprar" TEXT;

-- O específico tem descrição e um caminho de compra: o link, a instrução ou os
-- dois. O do catálogo continua sem nenhum deles.
ALTER TABLE "solicitacao_itens" DROP CONSTRAINT "item_catalogo_ou_especifico";
ALTER TABLE "solicitacao_itens"
  ADD CONSTRAINT "item_catalogo_ou_especifico" CHECK (
    (
      "produto_id" IS NOT NULL
      AND "descricao_livre" IS NULL
      AND "url_externa" IS NULL
      AND "como_comprar" IS NULL
    )
    OR (
      "produto_id" IS NULL
      AND "descricao_livre" IS NOT NULL
      AND ("url_externa" IS NOT NULL OR "como_comprar" IS NOT NULL)
    )
  );
