#!/bin/bash
# Lança um placar à mão, com o programa da versão que está no ar.
# Uso: lancar.sh <comando> [...]; sem argumentos, mostra a ajuda.
set -euo pipefail

NODE="$(systemctl show copinha -p ExecStart --value | sed -n 's/.*path=\([^ ;]*\).*/\1/p')"
AMBIENTE="$(systemctl show copinha -p Environment --value)"
ARQUIVO="$(sed -n 's/.*\bCOPINHA_MANUAL=\([^ ]*\).*/\1/p' <<< "$AMBIENTE")"
ESPN="$(sed -n 's/.*\bCOPINHA_ESPN_MEMORIA=\([^ ]*\).*/\1/p' <<< "$AMBIENTE")"
if [[ -z "$NODE" || -z "$ARQUIVO" || -z "$ESPN" ]]; then
    echo "Erro: o serviço não está preparado para lançamentos. Rode servico.sh de novo." >&2
    exit 1
fi

# A trava impede que dois lançamentos ao mesmo tempo apaguem um ao outro.
COPINHA_MANUAL="$ARQUIVO" COPINHA_ESPN_MEMORIA="$ESPN" exec flock --wait 20 "$(dirname "$ARQUIVO")/.trava" \
    "$NODE" /var/www/copinha/atual/dist/lancar.cjs "$@"
