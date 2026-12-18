-- Controle de carta feita, que a área tinha numa coluna da planilha (Maria, 18/12/2026).
ALTER TABLE "solicitacoes" ADD COLUMN     "carta_feita_em" TIMESTAMP(3),
ADD COLUMN     "carta_feita_por_id" TEXT;

ALTER TABLE "solicitacoes" ADD CONSTRAINT "solicitacoes_carta_feita_por_id_fkey" FOREIGN KEY ("carta_feita_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Quem fez e quando andam juntos: uma marca sem autor não diz nada.
ALTER TABLE "solicitacoes"
  ADD CONSTRAINT "solicitacao_carta_feita_completa" CHECK (
    ("carta_feita_em" IS NULL) = ("carta_feita_por_id" IS NULL)
  );

CREATE INDEX "solicitacoes_carta_feita_em_idx" ON "solicitacoes"("carta_feita_em");
