#!/bin/bash
# Cria o usuário, a pasta e o serviço da Copinha. Pode ser repetido.
# Não toca em nada dos outros sites. Uso: servico.sh [porta]
set -euo pipefail

PORTA="${1:-3003}"
BASE=/var/www/copinha
DADOS=/var/lib/copinha
UNIDADE=/etc/systemd/system/copinha.service

# O Node padrão deste servidor é de outra versão: exigimos um 22, pelo caminho completo.
NODE=""
for candidato in /opt/node-v22*/bin/node; do
    if [[ -x "$candidato" && "$("$candidato" --version)" == v22.* ]]; then NODE="$candidato"; fi
done
if [[ -z "$NODE" ]]; then
    echo "Erro: nenhum Node 22 em /opt/node-v22*." >&2
    exit 1
fi

if ! systemctl is-active --quiet copinha && [[ -n "$(ss -ltnH "sport = :$PORTA")" ]]; then
    echo "Erro: a porta $PORTA já está em uso por outro serviço." >&2
    exit 1
fi

id copinha > /dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin copinha
# Arquivos do root: o processo lê o próprio código, mas não consegue alterá-lo.
install -d -m 755 "$BASE" "$BASE/versoes"
# Os lançamentos manuais ficam fora das versões, para sobreviver a cada publicação.
install -d -m 755 "$DADOS"

cat > "$UNIDADE" <<UNIT
[Unit]
Description=Copinha 2027
After=network.target

[Service]
User=copinha
WorkingDirectory=$BASE/atual
Environment=NODE_ENV=production HOST=127.0.0.1 PORT=$PORTA COPINHA_MANUAL=$DADOS/manual.json COPINHA_ESPN_MEMORIA=/var/cache/copinha/espn.json
# A única pasta em que o processo escreve: /var/cache/copinha, criada pelo systemd.
CacheDirectory=copinha
ExecStart=$NODE --max-old-space-size=128 dist/server.cjs
Restart=on-failure
RestartSec=5
# Se vazar memória, cai a Copinha, não os vizinhos.
MemoryMax=256M
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable copinha
echo "Serviço pronto na porta $PORTA, com $NODE. Agora instale uma versão."
