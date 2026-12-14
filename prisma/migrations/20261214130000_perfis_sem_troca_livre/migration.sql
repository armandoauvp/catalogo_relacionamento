-- A troca livre de perfil foi desligada (14/12/2026): passa a valer o perfil
-- gravado. Quem usava a troca para trabalhar fica no perfil que exercia.
UPDATE "usuarios" SET "perfil" = 'admin'
  WHERE lower("email") = 'armando.custodio@auvp.com.br';

-- A Lilian entrou pelo domínio da consultoria (Consultor); só sobe se estiver abaixo.
UPDATE "usuarios" SET "perfil" = 'admin_relacionamento'
  WHERE lower("email") = 'lilian.araujo@auvpconsultoria.com.br'
    AND "perfil" IN ('colaborador', 'consultor');
