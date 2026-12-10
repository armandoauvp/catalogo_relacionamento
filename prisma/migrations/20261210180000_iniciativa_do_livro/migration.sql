-- Iniciativa do Livro: vendas da HQ na Nuvemshop e as doações (docs/17-livro.md).

-- CreateTable
CREATE TABLE "configuracao_do_livro" (
    "id" TEXT NOT NULL DEFAULT 'unica',
    "produtos_da_loja" TEXT[],
    "nome" TEXT NOT NULL DEFAULT 'O Homem Mais Rico da Babilônia (HQ)',
    "doacoes_por_venda" INTEGER NOT NULL DEFAULT 1,
    "estoque_cobre_doacao" BOOLEAN NOT NULL DEFAULT true,
    "limite_de_alerta" INTEGER NOT NULL DEFAULT 100,
    "vendas_desde" TIMESTAMP(3),
    "publico_ligado" BOOLEAN NOT NULL DEFAULT false,
    "texto_publico" TEXT,
    "sincronizado_ate" TIMESTAMP(3),
    "estoque_na_loja" INTEGER,
    "estoque_lido_em" TIMESTAMP(3),
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configuracao_do_livro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendas_do_livro" (
    "id" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "pedido_id" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "produto_da_loja" TEXT NOT NULL,
    "variante_da_loja" TEXT,
    "sku" TEXT,
    "quantidade" INTEGER NOT NULL,
    "situacao" TEXT NOT NULL,
    "pagamento" TEXT NOT NULL,
    "conta" BOOLEAN NOT NULL,
    "criado_na_loja_em" TIMESTAMP(3) NOT NULL,
    "pago_em" TIMESTAMP(3),
    "atualizado_na_loja_em" TIMESTAMP(3) NOT NULL,
    "sincronizado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendas_do_livro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doacoes_do_livro" (
    "id" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "destino" TEXT NOT NULL,
    "cidade_uf" TEXT,
    "doado_em" TIMESTAMP(3) NOT NULL,
    "observacao" TEXT,
    "comprovante_id" TEXT,
    "lancado_por_id" TEXT,
    "cancelada_em" TIMESTAMP(3),
    "cancelada_por_id" TEXT,
    "motivo_cancelamento" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "doacoes_do_livro_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vendas_do_livro_chave_key" ON "vendas_do_livro"("chave");

-- CreateIndex
CREATE INDEX "vendas_do_livro_conta_criado_na_loja_em_idx" ON "vendas_do_livro"("conta", "criado_na_loja_em");

-- CreateIndex
CREATE INDEX "vendas_do_livro_atualizado_na_loja_em_idx" ON "vendas_do_livro"("atualizado_na_loja_em");

-- CreateIndex
CREATE INDEX "doacoes_do_livro_doado_em_idx" ON "doacoes_do_livro"("doado_em");

-- AddForeignKey
ALTER TABLE "doacoes_do_livro" ADD CONSTRAINT "doacoes_do_livro_comprovante_id_fkey" FOREIGN KEY ("comprovante_id") REFERENCES "arquivos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doacoes_do_livro" ADD CONSTRAINT "doacoes_do_livro_lancado_por_id_fkey" FOREIGN KEY ("lancado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doacoes_do_livro" ADD CONSTRAINT "doacoes_do_livro_cancelada_por_id_fkey" FOREIGN KEY ("cancelada_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Regra que script pode furar vai no banco.
ALTER TABLE "doacoes_do_livro"
  ADD CONSTRAINT "doacao_quantidade_positiva" CHECK ("quantidade" > 0);

ALTER TABLE "vendas_do_livro"
  ADD CONSTRAINT "venda_quantidade_positiva" CHECK ("quantidade" > 0);

-- Cancelar é um ato com autor e motivo, ou não é cancelamento.
ALTER TABLE "doacoes_do_livro"
  ADD CONSTRAINT "doacao_cancelada_completa" CHECK (
    ("cancelada_em" IS NULL AND "cancelada_por_id" IS NULL AND "motivo_cancelamento" IS NULL)
    OR ("cancelada_em" IS NOT NULL AND "cancelada_por_id" IS NOT NULL AND "motivo_cancelamento" IS NOT NULL)
  );

-- A linha única, com a HQ (product_id 377069238 na loja). O seed não roda em
-- produção, então ela nasce aqui; estoque e cursor ficam para a sincronização.
INSERT INTO "configuracao_do_livro" ("id", "produtos_da_loja", "atualizado_em")
VALUES ('unica', ARRAY['377069238'], CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
