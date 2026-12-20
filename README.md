# Radar Municipal — Site

![Licença: AGPL-3.0](https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-blue)

**O dinheiro da sua prefeitura, traduzido.**

Painel web que mostra os gastos municipais em linguagem simples: quanto foi
gasto, com quem, e o que merece pergunta. Projeto **independente**, pensado
para a população em geral — ninguém precisa entender de licitação para
fiscalizar.

## O que o painel mostra

- **Retrato do período** — total contratado, fatia sem disputa, maior contrato,
  pontos de atenção.
- **Quando o dinheiro saiu** — gasto mês a mês, separando o que teve disputa
  pública do que saiu por dispensa.
- **Quem recebeu** — fornecedores em ordem de faturamento, com a fatia de cada
  um no total.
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

Enquanto o piloto não acumula histórico, o `dados.js` traz **exemplos fictícios
claramente sinalizados** no topo da página. O radar nunca inventa dado.

**Política para dados reais:** a primeira coleta real já foi validada
(edição 3681 de 18/12/2026 da AMP, para Colombo, Paranaguá e Umuarama), mas
um único dia rende poucas contratações por município — publicar isso como
"retrato do período" induziria erro. O painel troca para dados reais quando o
piloto acumular histórico suficiente (sugestão: ≥30 dias de coleta); a faixa
de origem muda automaticamente de amarelo (demonstração) para verde (real)
conforme o campo `meta.fonte` do `dados.js`.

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
