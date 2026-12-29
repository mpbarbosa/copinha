#!/bin/bash
# Publica a Copinha a partir desta máquina, pelo AWS SSM (sem SSH).
#
#   scripts/publicar.sh medir               estado do servidor; só lê
#   scripts/publicar.sh servico [porta]     usuário, pasta e serviço; uma vez
#   scripts/publicar.sh versao [commit] [--voltar]   instala o pacote do CI; padrão: origin/main
#   scripts/publicar.sh dominio [domínio]   nginx e certificado; uma vez, com o DNS pronto
#   scripts/publicar.sh lancar [...]        placar à mão; sem argumentos, mostra a ajuda
#
# Para voltar no tempo, use `versao` com um commit antigo.
# Usa o perfil padrão da AWS, com a política IAM copinha-publicar, e pede `gh` autenticado.
# O servidor é o único nó do SSM na região; se houver mais de um, informe COPINHA_SERVIDOR.
set -euo pipefail

export AWS_REGION="${AWS_REGION:-sa-east-1}"
PASTA="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPOSITORIO="${COPINHA_REPOSITORIO:-mpbarbosa/copinha}"
SITE="${COPINHA_SITE:-https://copinha.mpbarbosa.com}"

erro() {
    echo "Erro: $*" >&2
    exit 1
}

# Roda um script de scripts/servidor/ no servidor, como root, e devolve o código dele.
no_servidor() {
    local script="$1" servidor parametros comando estado resposta
    shift
    servidor="${COPINHA_SERVIDOR:-$(aws ssm describe-instance-information --output json \
        | jq -r '.InstanceInformationList[].InstanceId')}"
    [[ "$servidor" =~ ^m?i-[0-9a-f]+$ ]] || erro "não achei um único servidor no SSM: '$servidor'."

    # Em base64 porque o SSM usa sh, e para nenhuma aspa se perder no caminho.
    parametros="$(jq -n --arg corpo "$(base64 -w0 "$PASTA/servidor/$script")" --arg args "${*@Q}" '{
        executionTimeout: ["600"],
        commands: ["f=$(mktemp)", "echo \($corpo) | base64 -d > $f",
                   "bash $f \($args); rc=$?", "rm -f $f", "exit $rc"]
    }')"
    comando="$(aws ssm send-command --instance-ids "$servidor" --document-name AWS-RunShellScript \
        --comment "copinha $script" --parameters "$parametros" --query Command.CommandId --output text)"
    echo "==> $script no servidor (comando $comando)"
    for _ in $(seq 1 150); do
        sleep 2
        resposta="$(aws ssm get-command-invocation --command-id "$comando" --instance-id "$servidor" \
            --output json 2> /dev/null || echo '{}')"
        estado="$(jq -r '.Status // "Pending"' <<< "$resposta")"
        case "$estado" in Pending | InProgress | Delayed) ;; *) break ;; esac
    done
    jq -r '.StandardOutputContent // empty' <<< "$resposta"
    jq -r '.StandardErrorContent // empty' <<< "$resposta" >&2
    [[ "$estado" != Success ]] || return 0
    echo "O comando terminou como $estado." >&2
    return "$(jq -r '.ResponseCode // 1 | if . > 0 and . < 256 then . else 1 end' <<< "$resposta")"
}

# Instalar por cima de uma versão mais nova tira do ar o que ela trouxe. Quem quer mesmo
# voltar confirma no terminal ou com --voltar.
confirmar_volta() {
    local commit="$1" voltar="$2" saude sha no_ar resposta
    if ! saude="$(curl -fsS --max-time 10 "$SITE/api/health" 2> /dev/null)"; then
        # Com o site fora do ar, voltar pode ser justamente o conserto.
        echo "Aviso: $SITE não responde, e não sei qual versão está no ar." >&2
        return 0
    fi
    sha="$(jq -r '.sha // empty' <<< "$saude" 2> /dev/null || true)"
    if no_ar="$(git -C "$PASTA" rev-parse --quiet --verify "$sha^{commit}")"; then
        if git -C "$PASTA" merge-base --is-ancestor "$no_ar" "$commit"; then return 0; fi
        echo "A versão ${commit:0:7} é mais antiga que a do ar (${no_ar:0:7}). Sairiam do ar:" >&2
        git -C "$PASTA" log --first-parent --format='  %h %s: %b' "$commit..$no_ar" \
            | grep '^  [0-9a-f]' >&2 || true
    else
        echo "Não reconheço a versão que está no ar ('$sha'); pode ser mais nova que esta." >&2
    fi
    [[ "$voltar" != sim ]] || return 0
    [[ -t 0 ]] || erro "nada foi instalado. Para voltar mesmo assim, acrescente --voltar."
    read -r -p "Voltar mesmo assim? Digite sim: " resposta
    [[ "$resposta" == sim ]] || erro "nada foi instalado."
}

versao() {
    local commit pacote sha256 saude argumento alvo="" voltar=nao
    for argumento in "$@"; do
        case "$argumento" in
            --voltar) voltar=sim ;;
            -*) erro "opção desconhecida: $argumento" ;;
            *) [[ -z "$alvo" ]] || erro "informe um commit só."; alvo="$argumento" ;;
        esac
    done
    git -C "$PASTA" fetch --quiet origin main
    commit="$(git -C "$PASTA" rev-parse --verify "${alvo:-origin/main}^{commit}")"
    git -C "$PASTA" merge-base --is-ancestor "$commit" origin/main \
        || erro "$commit não está em origin/main."
    pacote="$(gh api "repos/$REPOSITORIO/releases/tags/deploy-$commit" \
        --jq '.assets[] | select(.name == "copinha.tar.gz")')" \
        || erro "não há pacote de $commit. O CI terminou e passou?"
    sha256="$(jq -r '.digest // "" | ltrimstr("sha256:")' <<< "$pacote")"
    [[ "$sha256" =~ ^[0-9a-f]{64}$ ]] || erro "o GitHub não informou o sha256 do pacote."

    confirmar_volta "$commit" "$voltar"
    no_servidor instalar.sh "$commit" "$sha256" "$(jq -r .browser_download_url <<< "$pacote")"

    # A palavra final é do site visto de fora. Antes do domínio, ele ainda não existe.
    if saude="$(curl -fsS --max-time 10 "$SITE/api/health" 2> /dev/null)"; then
        [[ "$commit" == "$(jq -r .sha <<< "$saude")"* ]] || erro "$SITE serve outra versão: $saude"
        echo "Conferido de fora: $SITE serve ${commit:0:7}."
    else
        echo "Instalada no servidor, mas $SITE não responde (normal antes de 'dominio')." >&2
    fi
}

acao="${1:-}"
shift || true
case "$acao" in
    medir) no_servidor medir.sh ;;
    servico) no_servidor servico.sh "$@" ;;
    versao) versao "$@" ;;
    dominio) no_servidor dominio.sh "$@" ;;
    lancar) no_servidor lancar.sh "$@" ;;
    *) sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
