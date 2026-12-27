#!/bin/bash
# Instala uma versão e volta à anterior se ela não responder.
# Uso: instalar.sh <commit completo> <sha256 do pacote> <endereço do pacote>
#
# Saída: 0 no ar; 1 nada mudou, ou a primeira versão falhou; 2 voltou à anterior;
#        3 a anterior também não respondeu e o site está fora do ar.
set -euo pipefail

COMMIT="$1"
SHA256="$2"
ENDERECO="$3"
BASE="${COPINHA_BASE:-/var/www/copinha}"
TENTATIVAS="${COPINHA_TENTATIVAS:-20}"
PAUSA="${COPINHA_PAUSA:-0.5}"
GUARDAR=3

if [[ ! "$COMMIT" =~ ^[0-9a-f]{40}$ ]]; then
    echo "Erro: informe o commit completo, com 40 caracteres." >&2
    exit 1
fi

# A porta vem do próprio serviço: adivinhar poderia consultar um vizinho.
PORTA="$(systemctl show copinha -p Environment --value | sed -n 's/.*\bPORT=\([0-9]*\).*/\1/p')"
if [[ -z "$PORTA" ]]; then
    echo "Erro: o serviço copinha não existe. Rode servico.sh antes." >&2
    exit 1
fi

TEMP="$(mktemp -d "$BASE/versoes/.nova-XXXXXX")"
trap 'rm -rf "$TEMP"' EXIT

curl -fsSL --max-time 120 -o "$TEMP/pacote.tar.gz" "$ENDERECO"
echo "$SHA256  $TEMP/pacote.tar.gz" | sha256sum --check --quiet
mkdir "$TEMP/versao"
tar -xzf "$TEMP/pacote.tar.gz" -C "$TEMP/versao" --no-same-owner
for arquivo in dist/server.cjs dist/index.html; do
    if [[ ! -f "$TEMP/versao/$arquivo" ]]; then
        echo "Erro: o pacote não tem $arquivo." >&2
        exit 1
    fi
done
chmod -R u=rwX,go=rX "$TEMP/versao"

DESTINO="$BASE/versoes/$COMMIT"
ANTERIOR="$(readlink "$BASE/atual" || true)"
# Reinstalar a versão que está no ar não pode apagar a pasta que ela usa.
if [[ "$ANTERIOR" != "$DESTINO" ]]; then
    rm -rf "$DESTINO"
    mv "$TEMP/versao" "$DESTINO"
fi

ativar() {
    ln -sfn "$1" "$BASE/.atual"
    mv -T "$BASE/.atual" "$BASE/atual"
    systemctl reset-failed copinha 2> /dev/null || true
    systemctl restart copinha
}

# Responde "ok" e é a versão esperada: um processo antigo não passa por novo.
responde() {
    local commit="$1" saude sha
    for _ in $(seq 1 "$TENTATIVAS"); do
        saude="$(curl -fsS --max-time 3 "http://127.0.0.1:$PORTA/api/health" 2> /dev/null || true)"
        sha="$(sed -n 's/.*"sha":"\([0-9a-f]\{7,40\}\)".*/\1/p' <<< "$saude")"
        if [[ "$saude" == *'"servico":"copinha"'* && -n "$sha" && "$commit" == "$sha"* ]]; then
            return 0
        fi
        sleep "$PAUSA"
    done
    return 1
}

if ativar "$DESTINO" && responde "$COMMIT"; then
    touch "$DESTINO"
    # Guarda as mais recentes; a que está no ar nunca entra na lista.
    find "$BASE/versoes" -mindepth 1 -maxdepth 1 -type d -not -name '.*' \
        -not -path "$DESTINO" -printf '%T@ %p\n' | sort -rn | cut -d' ' -f2- \
        | tail -n "+$GUARDAR" | xargs -r rm -rf --
    echo "No ar: $COMMIT"
    exit 0
fi

echo "Erro: a versão $COMMIT não respondeu." >&2
journalctl -u copinha -n 30 --no-pager >&2 || true
if [[ -z "$ANTERIOR" || "$ANTERIOR" == "$DESTINO" ]]; then
    echo "Não há versão anterior para voltar." >&2
    exit 1
fi
if ativar "$ANTERIOR" && responde "$(basename "$ANTERIOR")"; then
    echo "Voltei à versão anterior: $(basename "$ANTERIOR")" >&2
    exit 2
fi
echo "CRÍTICO: a versão anterior também não respondeu. O site está fora do ar." >&2
exit 3
