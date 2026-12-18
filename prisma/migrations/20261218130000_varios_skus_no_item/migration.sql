-- O item fora do catálogo que junta mais de um produto do Tiny ("Cuia + Vela")
-- leva um SKU por produto (Maria, 18/12/2026).
ALTER TABLE "solicitacao_itens" ADD COLUMN     "skus_extras_tiny" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- O do catálogo usa o SKU do presente: juntar outros nele mudaria o que o
-- presente é.
ALTER TABLE "solicitacao_itens"
  ADD CONSTRAINT "solicitacao_item_skus_extras_so_fora_do_catalogo" CHECK (
    "produto_id" IS NULL OR coalesce(cardinality("skus_extras_tiny"), 0) = 0
  );

-- Uma entrada no estoque por item e SKU, em vez de uma por item.
DROP INDEX "entradas_estoque_tiny_solicitacao_item_id_key";

CREATE UNIQUE INDEX "entradas_estoque_tiny_solicitacao_item_id_sku_key" ON "entradas_estoque_tiny"("solicitacao_item_id", "sku");
