#!/bin/bash
# Mostra o estado do servidor. Só lê; rode antes de instalar qualquer coisa.
set -uo pipefail

echo "## Memória, disco e carga"
free -m
df -h / | tail -1
uptime
echo "## Portas em uso"
ss -ltnpH | awk '{print $4, $6}' | sort -u
echo "## Memória por serviço"
for unidade in $(systemctl list-units --type=service --state=running --no-legend --plain | awk '{print $1}'); do
    echo "$(systemctl show "$unidade" -p MemoryCurrent --value) $unidade"
done | sort -rn | head -12
echo "## Node"
ls -ld /opt/node* /usr/local/bin/node 2>/dev/null
echo "## nginx"
nginx -t 2>&1
grep -HnE '^\s*(listen|server_name)' /etc/nginx/sites-enabled/*
ls /etc/nginx/conf.d
echo "## Certificados"
ls /etc/letsencrypt/live /etc/letsencrypt/options-ssl-nginx.conf /etc/letsencrypt/ssl-dhparams.pem
echo "## Copinha"
ls -ld /var/www/copinha /var/www/copinha/* 2>/dev/null
systemctl is-active copinha || true
