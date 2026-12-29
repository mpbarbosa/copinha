#!/usr/bin/env python3
"""Extrai do IBGE os contornos do mapa das sedes para src/data/mapa-sp.json.

Uso:  python3 -I scripts/extrair-mapa.py src/data/mapa-sp.json

Grava o contorno do estado e o dos municípios que aparecem no recorte da Grande São Paulo,
em [longitude, latitude]. As ilhas do litoral ficam de fora. Só precisa rodar de novo se o
recorte mudar; as posições dos estádios ficam em src/data/sedes.ts.
"""

import json
import sys
import urllib.request

IBGE = "https://servicodados.ibge.gov.br/api"
MALHA = IBGE + "/v3/malhas/estados/35?formato=application/vnd.geo%2Bjson&qualidade=minima"
# Oeste, sul, leste, norte. O mesmo de RECORTES.capital, em mapa-core.ts.
RECORTE = (-47.0, -23.78, -46.14, -23.36)


def ler(endereco):
    with urllib.request.urlopen(endereco, timeout=60) as resposta:
        return json.load(resposta)


def maior_anel(geometria):
    """O contorno externo da maior parte: descarta ilhas e buracos."""
    partes = geometria["coordinates"]
    if geometria["type"] == "Polygon":
        partes = [partes]
    aneis = [[[round(x, 3), round(y, 3)] for x, y in parte[0]] for parte in partes]
    return max(aneis, key=len)


def no_recorte(anel):
    oeste, sul, leste, norte = RECORTE
    xs, ys = [x for x, _ in anel], [y for _, y in anel]
    return min(xs) < leste and max(xs) > oeste and min(ys) < norte and max(ys) > sul


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    nomes = {
        str(item["id"]): item["nome"]
        for item in ler(IBGE + "/v1/localidades/estados/35/municipios")
    }
    estado = maior_anel(ler(MALHA)["features"][0]["geometry"])
    municipios = {
        nomes[item["properties"]["codarea"]]: maior_anel(item["geometry"])
        for item in ler(MALHA + "&intrarregiao=municipio")["features"]
    }
    capital = {nome: anel for nome, anel in sorted(municipios.items()) if no_recorte(anel)}
    if len(nomes) != 645 or "São Paulo" not in capital:
        sys.exit("O IBGE respondeu algo inesperado; nada foi gravado.")
    with open(sys.argv[1], "w", encoding="utf-8") as arquivo:
        json.dump({"estado": estado, "capital": capital}, arquivo, ensure_ascii=False)
        arquivo.write("\n")
    print(f"{len(estado)} pontos no estado; {len(capital)} municípios no recorte.")


main()
