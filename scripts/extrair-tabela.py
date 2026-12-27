#!/usr/bin/env python3
"""Extrai a tabela da 1ª fase do PDF da FPF para src/data/tabela-fpf.json.

Uso:  python3 -I scripts/extrair-tabela.py <tabela.pdf> src/data/tabela-fpf.json

Requer `pdftotext` (poppler) e `mutool` (mupdf). O PDF não é versionado; o
endereço oficial está em docs/plano-desenvolvimento.md.

O canal de cada jogo não é texto: é uma de três imagens, reconhecida pelo tamanho
em pixels e ligada ao jogo pela posição vertical. O PDF distingue a Record sozinha
da Record com o texto "TV ABERTA"; guardamos os dois casos separados, sem supor o
que significa o primeiro. Qualquer divergência interrompe a extração sem gravar.
"""

import datetime
import html
import json
import re
import subprocess
import sys

PAGINAS = range(3, 11)
CANAL_POR_TAMANHO = {
    ("900", "128"): "paulistao",
    ("1203", "344"): "cazetv",
    ("254", "99"): "record",
}
DIAS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"]
# Tolerâncias em pontos do PDF; as linhas da tabela distam cerca de 23.
MEIA_LINHA = 11


def rodar(*comando):
    return subprocess.run(comando, check=True, capture_output=True, text=True).stdout


def palavras(pdf, pagina):
    saida = rodar("pdftotext", "-bbox", "-f", str(pagina), "-l", str(pagina), pdf, "-")
    padrao = r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>'
    return [
        (float(x0), (float(y0) + float(y1)) / 2, html.unescape(texto))
        for x0, y0, _, y1, texto in re.findall(padrao, saida)
    ]


def canais(pdf, pagina):
    saida = rodar("mutool", "trace", pdf, str(pagina))
    padrao = r'<fill_image [^>]*transform="([^"]+)" width="(\d+)" height="(\d+)"'
    achados = []
    for matriz, largura, altura in re.findall(padrao, saida):
        canal = CANAL_POR_TAMANHO.get((largura, altura))
        if canal:
            _, _, _, h, _, y = map(float, matriz.split())
            achados.append((y + h / 2, canal))
    return achados


def grupos_da_pagina(pdf, pagina):
    linhas = [
        re.sub(r"\s{2,}", "  ", linha.strip())
        for linha in rodar(
            "pdftotext", "-layout", "-f", str(pagina), "-l", str(pagina), pdf, "-"
        ).splitlines()
        if linha.strip()
    ]
    achados = []
    for i, linha in enumerate(linhas):
        m = re.fullmatch(r"GRUPO (\d\d)  (.+)", linha)
        if m:
            achados.append({"grupo": int(m[1]), "sede": m[2], "estadio": linhas[i + 1]})
    return achados


def jogos_da_pagina(pdf, pagina):
    todas = palavras(pdf, pagina)
    imagens = canais(pdf, pagina)
    jogos = []
    for x, y, texto in todas:
        if not (x < 60 and re.fullmatch(r"\d{1,3}", texto)):
            continue
        linha = sorted(p for p in todas if abs(p[1] - y) < MEIA_LINHA)
        textos = [t for _, _, t in linha]
        data = next(t for t in textos if re.fullmatch(r"\d\d/01", t))
        hora = next(t for t in textos if re.fullmatch(r"\d\d:\d\d", t))
        dia_semana = next(t for t in textos if t in DIAS)
        dia = datetime.date(2027, 1, int(data[:2]))
        assert DIAS[dia.weekday()] == dia_semana, (texto, data, dia_semana)

        x_versus = next(px for px, _, t in linha if t == "×")
        x_hora = next(px for px, _, t in linha if t == hora)
        casa = [t for px, _, t in linha if x_hora < px < x_versus]
        fora = [t for px, _, t in linha if x_versus < px < 490]
        for lado in (casa, fora):
            assert re.fullmatch(r"[A-Z]{2}", lado[-1]), (texto, lado)

        da_linha = [canal for py, canal in imagens if abs(py - y) < MEIA_LINHA]
        assert len(da_linha) == 1, (texto, da_linha)
        canal = da_linha[0]
        if "ABERTA" in textos:
            assert canal == "record", (texto, canal)
            canal = "record-tv-aberta"

        jogos.append(
            {
                "numero": int(texto),
                "data": dia.isoformat(),
                "hora": hora,
                "mandante": " ".join(casa),
                "visitante": " ".join(fora),
                "canal": canal,
                "_y": y,
            }
        )
    return sorted(jogos, key=lambda j: j["_y"])


def main():
    pdf, destino = sys.argv[1:3]
    grupos = []
    for pagina in PAGINAS:
        da_pagina = grupos_da_pagina(pdf, pagina)
        jogos = jogos_da_pagina(pdf, pagina)
        assert len(da_pagina) == 4 and len(jogos) == 24, (pagina, len(da_pagina), len(jogos))
        for i, grupo in enumerate(da_pagina):
            grupo["jogos"] = jogos[i * 6 : i * 6 + 6]
            for jogo in grupo["jogos"]:
                del jogo["_y"]
            grupos.append(grupo)

    assert [g["grupo"] for g in grupos] == list(range(1, 33))
    assert sorted(j["numero"] for g in grupos for j in g["jogos"]) == list(range(1, 193))
    with open(destino, "w", encoding="utf-8") as saida:
        json.dump(grupos, saida, ensure_ascii=False, indent=2)
        saida.write("\n")
    print(f"{len(grupos)} grupos e 192 jogos gravados em {destino}")


if __name__ == "__main__":
    main()
