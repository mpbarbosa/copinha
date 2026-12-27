#!/bin/bash
# Publica o domínio no nginx e emite o certificado. Pode ser repetido.
# Pede o DNS já apontado para este servidor e uma versão já instalada.
# Uso: dominio.sh [domínio]
#
# Sem `default_server` (outro site já o declara, e dois impedem o nginx de carregar)
# e sem `gzip_types` (substituiria a lista comum de conf.d em vez de somar).
set -euo pipefail

DOMINIO="${1:-copinha.mpbarbosa.com}"
SITE="/etc/nginx/sites-available/$DOMINIO"
ATIVO="/etc/nginx/sites-enabled/$DOMINIO"
CERTIFICADO="/etc/letsencrypt/live/$DOMINIO"
PORTA="$(systemctl show copinha -p Environment --value | sed -n 's/.*\bPORT=\([0-9]*\).*/\1/p')"

if [[ -z "$PORTA" ]] || ! curl -fsS "http://127.0.0.1:$PORTA/api/health" | grep -q '"servico":"copinha"'; then
    echo "Erro: a Copinha não está respondendo neste servidor." >&2
    exit 1
fi
# Se a configuração já está quebrada, a culpa não pode parecer nossa.
nginx -t

encaminhar() {
    cat <<NGINX
    location / {
        proxy_pass http://127.0.0.1:$PORTA;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 30s;
    }
NGINX
}

registros() {
    echo "    access_log /var/log/nginx/copinha.access.log;"
    echo "    error_log  /var/log/nginx/copinha.error.log;"
}

site_http() {
    cat <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name $DOMINIO;
$(registros)
$(encaminhar)
}
NGINX
}

site_https() {
    cat <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name $DOMINIO;
    return 301 https://\$host\$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name $DOMINIO;
    ssl_certificate     $CERTIFICADO/fullchain.pem;
    ssl_certificate_key $CERTIFICADO/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
$(registros)
$(encaminhar)
}
NGINX
}

# Só recarrega se o conjunto for válido; senão desfaz, para não derrubar os vizinhos.
aplicar() {
    local copia
    copia="$(mktemp)"
    [[ ! -f "$SITE" ]] || cp "$SITE" "$copia"
    cat > "$SITE"
    ln -sfn "$SITE" "$ATIVO"
    if ! nginx -t; then
        if [[ -s "$copia" ]]; then cp "$copia" "$SITE"; else rm -f "$SITE" "$ATIVO"; fi
        rm -f "$copia"
        echo "Erro: configuração recusada e desfeita; o nginx não foi recarregado." >&2
        return 1
    fi
    rm -f "$copia"
    systemctl reload nginx
}

if [[ ! -s "$CERTIFICADO/fullchain.pem" ]]; then
    site_http | aplicar
    sleep 1
    # Prova que o DNS chega aqui antes de gastar uma tentativa do Let's Encrypt.
    if ! curl -fsS --max-time 10 "http://$DOMINIO/api/health" | grep -q '"servico":"copinha"'; then
        echo "Erro: http://$DOMINIO não chega a este servidor. Confira o DNS e rode de novo." >&2
        exit 1
    fi
    certbot certonly --nginx --non-interactive --cert-name "$DOMINIO" -d "$DOMINIO" \
        --deploy-hook "systemctl reload nginx"
fi
site_https | aplicar
echo "No ar: https://$DOMINIO"
