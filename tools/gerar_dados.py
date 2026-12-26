#!/usr/bin/env python3
"""Gera dados.js do site a partir dos dados coletados pelo motor (radar-municipal).

Lê os arquivos JSONL produzidos pelo pipeline do radar
(radar-municipal/dados/contratacoes-<ibge>.jsonl) e as anomalias detectadas,
e escreve o arquivo dados.js consumido pelo index.html.

Uso:
    python tools/gerar_dados.py /caminho/radar-municipal/dados [-o dados.js]

Regra de ouro: o site mostra exatamente o que o motor coletou —
este script só converte formato, nunca cria nem corrige número.
"""
import argparse
import base64
import gzip
import json
import sys
import textwrap
from datetime import date
from pathlib import Path

LIMITES = {
    "rotulo": "Lei 14.133/2021, art. 75 (Decreto 12.807/2025)",
    "dispensa_compras": 65_492.11,
    "dispensa_obras": 130_984.20,
}

# A interface usa estes campos. Hashes e URLs de TXT continuam completos no
# arquivo de cobertura do motor; aqui seriam apenas duplicação sem uso.
CAMPOS_EDICAO_SITE = ("data", "edicao", "tipo", "suplemento", "url")

# Nomes/UF dos municípios do piloto — mesmo cadastro do motor.
NOMES = {
    "4106902": ("Curitiba", "PR"), "4105805": ("Colombo", "PR"),
    "4125506": ("São José dos Pinhais", "PR"), "4101804": ("Araucária", "PR"),
    "4104204": ("Campo Largo", "PR"), "4113700": ("Londrina", "PR"),
    "4115200": ("Maringá", "PR"), "4128104": ("Umuarama", "PR"),
    "4101408": ("Apucarana", "PR"), "4119905": ("Ponta Grossa", "PR"),
    "4109401": ("Guarapuava", "PR"), "4104808": ("Cascavel", "PR"),
    "4127700": ("Toledo", "PR"), "4108304": ("Foz do Iguaçu", "PR"),
    "4118204": ("Paranaguá", "PR"),
}


def detectar_anomalias(contratacoes):
    """Importa as regras do motor para garantir consistência com os alertas.

    Procura o radar-municipal: variável RADAR_MOTOR, depois como repo irmão
    (../radar-municipal). Se não achar, falha com mensagem clara — nunca
    inventa regra própria.
    """
    import os
    candidatos = [os.getenv("RADAR_MOTOR"),
                  str(Path(__file__).resolve().parents[2] / "radar-municipal")]
    for c in candidatos:
        if c and (Path(c) / "radar" / "anomalias.py").exists():
            sys.path.insert(0, c)
            break
    try:
        from radar import anomalias  # noqa: E402
    except ModuleNotFoundError:
        sys.exit("Motor radar-municipal não encontrado. Clone como repo irmão "
                 "ou defina RADAR_MOTOR=/caminho/radar-municipal")
    return anomalias.detectar(contratacoes)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dados", type=Path, help="pasta dados/ do radar-municipal")
    ap.add_argument("-o", "--saida", type=Path, default=Path("dados.js"))
    args = ap.parse_args()

    municipios = {}
    edicoes_globais = None
    arquivos = sorted(args.dados.glob("contratacoes-*.jsonl"))
    for arq in arquivos:
        ibge = arq.stem.split("-", 1)[1]
        cs = [json.loads(l) for l in arq.read_text("utf-8").splitlines() if l]
        nome, uf = NOMES.get(ibge, (ibge, "PR"))
        datas = [c["data_diario"] for c in cs if c.get("data_diario")]
        periodo = (f"{min(datas)[:7]} a {max(datas)[:7]}" if datas else "sem dados")
        cobertura_path = args.dados / f"cobertura-{ibge}.json"
        cobertura = (json.loads(cobertura_path.read_text("utf-8"))
                     if cobertura_path.exists() else None)
        if cobertura:
            periodo = f"{cobertura['primeira_data']} a {cobertura['ultima_data']}"
            if cobertura.get("edicoes"):
                cobertura["edicoes"] = [
                    {k: e[k] for k in CAMPOS_EDICAO_SITE if k in e}
                    for e in cobertura["edicoes"]
                ]
            if edicoes_globais is None:
                edicoes_globais = cobertura.get("edicoes") or []
            if cobertura.get("edicoes") == edicoes_globais:
                cobertura = {k: v for k, v in cobertura.items() if k != "edicoes"}
        for c in cs:  # normaliza nomes de campos para o formato do site
            c["data"] = c.pop("data_diario", "")
        anomalias = []
        for a in detectar_anomalias(cs):
            a = dict(a)
            forn = next((c.get("fornecedor") for c in cs
                         if c.get("cnpj") and c.get("cnpj") == a.get("cnpj")
                         and c.get("fornecedor")), None)
            a["fornecedor"] = forn  # None -> site mostra "Fornecedor não identificado"
            anomalias.append(a)
        emendas_path = args.dados / f"emendas-{ibge}.jsonl"
        emendas = ([json.loads(l) for l in emendas_path.read_text("utf-8").splitlines() if l]
                   if emendas_path.exists() else [])
        municipios[ibge] = {"nome": nome, "uf": uf, "periodo": periodo,
                            "contratacoes": cs, "anomalias": anomalias,
                            "cobertura": cobertura, "emendas": emendas}

    geral_path = args.dados / "cobertura-geral.json"
    geral = json.loads(geral_path.read_text("utf-8")) if geral_path.exists() else {}
    fonte = "diários oficiais (piloto)"
    fontes_distintas = {m["cobertura"].get("fonte") for m in municipios.values()
                        if m.get("cobertura") and m["cobertura"].get("fonte")}
    if len(fontes_distintas) > 1:
        fonte = ("Diários oficiais — AMP e Querido Diário/OKBR; "
                 "cobertura e período específicos em cada município")
    elif geral:
        fonte = (f"Diário Oficial dos Municípios do Paraná (AMP), "
                 f"{geral['edicoes_pesquisadas']} edições de "
                 f"{geral['primeira_data']} a {geral['ultima_data']}")
    em_cob_path = args.dados / "emendas-cobertura.json"
    em_cob = (json.loads(em_cob_path.read_text("utf-8"))
              if em_cob_path.exists() else None)
    saida = {"meta": {"gerado_em": date.today().isoformat(),
                      "fonte": fonte,
                      "limites_legais": LIMITES,
                      "edicoes": edicoes_globais or [],
                      "emendas_cobertura": em_cob},
             "municipios": municipios}
    payload = (
        "/* Gerado por tools/gerar_dados.py — não editar à mão. */\n"
        "window.RADAR_DADOS = " + json.dumps(
            saida, ensure_ascii=False, separators=(",", ":")) + ";\n"
    ).encode("utf-8")
    compactado = gzip.compress(payload, compresslevel=9, mtime=0)
    # O base64 é dividido em partes pequenas (dados-parte-N.js) para que
    # cada arquivo caiba em revisões e transferências sem truncamento;
    # dados.js apenas concatena as partes e descomprime.
    cru = base64.b64encode(compactado).decode("ascii")
    # Alvo de ~5.000 chars por parte: tamanho que sobrevive a transcrições
    # e transferências sem truncamento (lição dos incidentes de dez/2026).
    tam = 5000
    tam -= tam % 4
    n_partes = -(-len(cru) // tam)
    tam -= tam % 4
    partes = [cru[i:i + tam] for i in range(0, len(cru), tam)]
    while len(partes) > n_partes:  # funde a cauda na última parte
        partes[-2] += partes.pop()
    for i, parte in enumerate(partes):
        linhas = "\n".join(textwrap.wrap(parte, 76))
        args.saida.with_name(f"dados-parte-{i}.js").write_text(
            "/* Gerado por tools/gerar_dados.py — não editar à mão. */\n"
            f"(window.RADAR_PARTES = window.RADAR_PARTES || [])[{i}] = `\n"
            f"{linhas}\n`;\n",
            "utf-8")
    args.saida.write_text(
        "/* Gerado por tools/gerar_dados.py — não editar à mão.\n"
        "   JSON oficial em gzip/base64 dividido em partes; descompressão nativa, sem CDN. */\n"
        "window.RADAR_DADOS_PROMESSA = (async () => {\n"
        "  const aviso = document.getElementById(\"aviso-demo\");\n"
        "  if (aviso) aviso.textContent = \"Carregando dados oficiais…\";\n"
        "  if (typeof DecompressionStream !== \"function\") {\n"
        "    throw new Error(\"Descompressão nativa indisponível\");\n"
        "  }\n"
        "  const b64 = (window.RADAR_PARTES || []).join(\"\");\n"
        "  const binario = atob(b64.replace(/\\s/g, \"\"));\n"
        "  const bytes = new Uint8Array(binario.length);\n"
        "  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);\n"
        "  const fluxo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(\"gzip\"));\n"
        "  const texto = await new Response(fluxo).text();\n"
        "  const inicio = texto.indexOf(\"{\"), fim = texto.lastIndexOf(\"};\");\n"
        "  if (inicio < 0 || fim < inicio) throw new Error(\"Formato de dados inválido\");\n"
        "  const dados = JSON.parse(texto.slice(inicio, fim + 1));\n"
        "  if (!dados.municipios) throw new Error(\"Dados municipais ausentes\");\n"
        "  window.RADAR_DADOS = dados;\n"
        "  return dados;\n"
        "})();\n",
        "utf-8")
    print(f"{args.saida}: {len(municipios)} município(s)")


if __name__ == "__main__":
    main()
