#!/bin/sh
# Copia o schema public de um Postgres para outro, pelo Docker, e compara as
# contagens. A origem só é lida. Uso, com a conexão direta (sem -pooler):
#
#   sh scripts/copiar-banco.sh arquivo-da-origem arquivo-do-destino [--substituir]
#
# Cada arquivo tem uma linha DATABASE_URL_UNPOOLED=... ou só a string. A senha
# vai por variável de ambiente, nunca pela linha de comando.
set -eu

ler() {
  url=$(sed -n 's/^DATABASE_URL_UNPOOLED=//p' "$1" | head -1 | tr -d '"\r')
  [ -n "$url" ] || url=$(grep -m1 -oE 'postgres(ql)?://[^"'"'"' ]+' "$1" | tr -d '\r')
  printf '%s' "$url"
}
host() { printf '%s' "$1" | sed -E 's#.*@([^/?]+).*#\1#'; }

ORIGEM=$(ler "$1")
DESTINO=$(ler "$2")
SUBSTITUIR=${3:-}
export ORIGEM DESTINO SUBSTITUIR

[ -n "$ORIGEM" ] && [ -n "$DESTINO" ] || { echo 'Falta a string de conexão.'; exit 1; }
[ "$(host "$ORIGEM")" != "$(host "$DESTINO")" ] || { echo 'Origem e destino são o mesmo banco.'; exit 1; }
case "$(host "$ORIGEM") $(host "$DESTINO")" in
  *-pooler*) echo 'Use a conexão direta, sem -pooler.'; exit 1 ;;
esac

echo "De:   $(host "$ORIGEM")"
echo "Para: $(host "$DESTINO")"

docker run --rm -i -e ORIGEM -e DESTINO -e SUBSTITUIR postgres:18-alpine sh -s <<'DENTRO'
set -eu
TABELAS="select count(*) from pg_tables where schemaname = 'public'"
CONTAGENS="select tablename || '=' || (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', tablename), false, true, '')))[1]::text from pg_tables where schemaname = 'public' order by 1"

if [ "$(psql "$DESTINO" -XAtc "$TABELAS")" != 0 ] && [ "$SUBSTITUIR" != '--substituir' ]; then
  echo 'O destino já tem tabelas. Para trocar tudo pela cópia nova, use --substituir.'
  exit 1
fi

pg_dump "$ORIGEM" --schema=public --no-owner --no-acl -Fc -f /tmp/copia.dump
# Uma transação só: se algo falhar, o destino fica como estava.
pg_restore --dbname="$DESTINO" --no-owner --no-acl --clean --if-exists --single-transaction /tmp/copia.dump

psql "$ORIGEM" -XAtc "$CONTAGENS" > /tmp/origem
psql "$DESTINO" -XAtc "$CONTAGENS" > /tmp/destino
if diff /tmp/origem /tmp/destino; then
  echo "Cópia conferida: $(wc -l < /tmp/destino) tabelas, com as mesmas contagens."
else
  echo 'As contagens não batem: alguém gravou na origem durante a cópia, ou algo falhou.'
  exit 1
fi
DENTRO
