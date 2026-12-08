-- AlterTable
ALTER TABLE "solicitacao_itens" ADD COLUMN     "chegou_em" TIMESTAMP(3),
ADD COLUMN     "recebido_por_id" TEXT;

-- CreateIndex
CREATE INDEX "solicitacao_itens_recebido_por_id_idx" ON "solicitacao_itens"("recebido_por_id");

-- AddForeignKey
ALTER TABLE "solicitacao_itens" ADD CONSTRAINT "solicitacao_itens_recebido_por_id_fkey" FOREIGN KEY ("recebido_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Como na compra: chegada sem quem recebeu (ou o contrário) não se audita.
ALTER TABLE "solicitacao_itens" ADD CONSTRAINT "solicitacao_itens_recebido_junto_check"
  CHECK (("chegou_em" IS NULL) = ("recebido_por_id" IS NULL));

-- O que já passou do "Chegou" chegou inteiro, como era até aqui: os itens
-- comprados ficam recebidos por quem deu o "Chegou" do pedido.
UPDATE "solicitacao_itens" AS i
SET "chegou_em" = h."criado_em", "recebido_por_id" = h."usuario_id"
FROM (
  SELECT DISTINCT ON ("solicitacao_id") "solicitacao_id", "criado_em", "usuario_id"
  FROM "solicitacao_historico"
  WHERE "status_anterior" = 'comprado' AND "status_novo" = 'organizando_envio'
    AND "usuario_id" IS NOT NULL
  ORDER BY "solicitacao_id", "criado_em" DESC
) AS h
WHERE i."solicitacao_id" = h."solicitacao_id" AND i."comprado_em" IS NOT NULL;
