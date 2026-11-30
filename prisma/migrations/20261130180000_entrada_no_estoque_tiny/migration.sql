-- CreateEnum
CREATE TYPE "OrigemEntradaEstoque" AS ENUM ('chegada', 'reposicao');

-- CreateTable
CREATE TABLE "entradas_estoque_tiny" (
    "id" TEXT NOT NULL,
    "conta" "ContaTiny" NOT NULL DEFAULT 'consultoria',
    "origem" "OrigemEntradaEstoque" NOT NULL,
    "solicitacao_item_id" TEXT,
    "sku" TEXT NOT NULL,
    "tiny_produto_id" TEXT,
    "descricao" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "preco_unitario" DECIMAL(12,2),
    "observacao" TEXT NOT NULL,
    "envio" "EnvioTiny" NOT NULL DEFAULT 'pendente',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "proxima_tentativa_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "erro" TEXT,
    "tiny_lancamento_id" TEXT,
    "saldo_depois" TEXT,
    "criado_por_id" TEXT,
    "enviado_em" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "entradas_estoque_tiny_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "entradas_estoque_tiny_solicitacao_item_id_key" ON "entradas_estoque_tiny"("solicitacao_item_id");

-- CreateIndex
CREATE INDEX "entradas_estoque_tiny_envio_proxima_tentativa_em_idx" ON "entradas_estoque_tiny"("envio", "proxima_tentativa_em");

-- CreateIndex
CREATE INDEX "entradas_estoque_tiny_sku_idx" ON "entradas_estoque_tiny"("sku");

-- CreateIndex
CREATE INDEX "entradas_estoque_tiny_criado_em_idx" ON "entradas_estoque_tiny"("criado_em");

-- AddForeignKey
ALTER TABLE "entradas_estoque_tiny" ADD CONSTRAINT "entradas_estoque_tiny_solicitacao_item_id_fkey" FOREIGN KEY ("solicitacao_item_id") REFERENCES "solicitacao_itens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entradas_estoque_tiny" ADD CONSTRAINT "entradas_estoque_tiny_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- A entrada da chegada sempre sabe qual item chegou; a reposição não tem item.
ALTER TABLE "entradas_estoque_tiny" ADD CONSTRAINT "entrada_estoque_item_da_chegada"
  CHECK (("origem" = 'chegada') = ("solicitacao_item_id" IS NOT NULL));

-- Entrada é sempre de pelo menos uma peça: saída e balanço não passam por aqui.
ALTER TABLE "entradas_estoque_tiny" ADD CONSTRAINT "entrada_estoque_quantidade_positiva"
  CHECK ("quantidade" > 0);

-- Presente vai sempre à Consultoria, e a entrada dele também.
ALTER TABLE "entradas_estoque_tiny" ADD CONSTRAINT "entrada_estoque_chegada_na_consultoria"
  CHECK ("origem" <> 'chegada' OR "conta" = 'consultoria');
