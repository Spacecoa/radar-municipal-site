# Radar Municipal — Site

![Licença: AGPL-3.0](https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-blue)

**O dinheiro da sua prefeitura, traduzido.**

Painel web que mostra contratações municipais publicadas em linguagem simples:
quanto foi contratado, com quem, e o que merece pergunta. Projeto **independente**,
pensado para a população em geral — ninguém precisa entender de licitação para
fiscalizar.

## O que o painel mostra

- **Retrato do período** — total em atos conclusivos, fatia sem disputa, maior
  contrato e pontos de atenção.
- **Publicação mês a mês** — separando disputa pública de contratação direta.
- **Contratados e vencedores** — fornecedores identificados, sem agrupar atos
  desconhecidos como se fossem uma única empresa.
- **As dispensas, uma a uma** — cada dispensa comparada ao teto legal
  (Lei 14.133/2021, art. 75 — valores atualizados todo janeiro).
- **Pontos de atenção** — padrões que merecem pergunta (nunca acusação), com a
  **pergunta pronta para copiar** e enviar à prefeitura pela Lei de Acesso à
  Informação.
- **Tradutor do diário oficial** — glossário do burocratês em linguagem comum.

## Como funciona

O site é **estático** (um HTML + um JS + um arquivo de dados), sem backend,
sem rastreamento e sem dependência de CDN — abre até num computador antigo de
biblioteca pública e roda de graça no GitHub Pages.

Os dados vêm do motor de coleta
[radar-municipal](https://github.com/Spacecoa/radar-municipal), que lê diários
oficiais (Querido Diário e Diário Oficial dos Municípios do Estado do Paraná).
A conversão é feita por `tools/gerar_dados.py`:

```bash
python tools/gerar_dados.py /caminho/radar-municipal/dados -o dados.js
```

O painel publica o primeiro histórico real: **30 edições da AMP, de 06/11/2026
a 18/12/2026**, com seções próprias dos três municípios em todas elas. Foram
aceitos 11 atos conclusivos de Colombo e 4 de Paranaguá. Umuarama aparece com
zero registros porque os atos encontrados não passaram nos critérios conclusivos;
isso **não significa ausência de gastos**. Cada município oferece os links das
30 edições para conferência.

A extração conservadora da AMP aceita somente extratos, resumos de contrato e
homologações com valor explícito. Editais, autorizações, justificativas, erratas,
aditivos, apostilamentos e atas de registro de preços não entram como gasto.
Os valores representam **atos publicados, não pagamentos executados**.

Arquivos opcionais `cobertura-geral.json` e `cobertura-<ibge>.json`, na pasta de
dados do motor, alimentam o período, a contagem de edições e os links das fontes.
A faixa de origem muda automaticamente de amarelo (demonstração) para verde
(real) conforme `meta.fonte`. O radar nunca inventa dado.

## Rodar localmente

```bash
python -m http.server 8000
# abra http://localhost:8000
```

## Publicar (GitHub Pages)

Settings → Pages → Source: `main` → pasta raiz. Pronto.

## Licença

AGPL-3.0 — veja [LICENSE](LICENSE). Feito para coletivos, observatórios,
jornalistas locais e qualquer cidadã ou cidadão.
