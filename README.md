# Radar Municipal — Site

![Licença: AGPL-3.0](https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-blue)

**O dinheiro da sua prefeitura, traduzido.**

Painel web que mostra contratações municipais publicadas em linguagem simples:
quanto foi contratado, com quem, e o que merece pergunta. Projeto **independente**,
pensado para a população em geral — ninguém precisa entender de licitação para
fiscalizar.

## O que o painel mostra

- **Resumo em linguagem simples** — um parágrafo que conta o período antes dos
  números: quantos atos, quanto somam, quanto saiu sem disputa e se há pontos
  de atenção.
- **Retrato do período** — total em atos conclusivos (valor compacto em destaque,
  valor cheio na nota), fatia sem disputa, maior ato publicado e pontos de atenção.
- **Publicação mês a mês** — separando disputa pública de contratação direta.
- **Contratados e vencedores** — fornecedores identificados, sem agrupar atos
  desconhecidos como se fossem uma única empresa.
- **As dispensas, uma a uma** — cada dispensa comparada ao teto legal
  (Lei 14.133/2021, art. 75 — valores atualizados todo janeiro).
- **Todas as contratações, uma por linha** — lista completa do período (da mais
  recente para a mais antiga) com data, selo com/sem disputa, valor, objeto,
  fornecedor com CNPJ e modalidade, e link direto para o documento oficial de
  origem de cada ato.
- **Pontos de atenção** — padrões que merecem pergunta (nunca acusação), com a
  **pergunta pronta para copiar** e enviar à prefeitura pela Lei de Acesso à
  Informação.
- **Emendas federais para o município** — dinheiro que parlamentares federais
  direcionaram à cidade, segundo a execução financeira da CGU (Portal da
  Transparência): escada empenhado → liquidado → pago, lista por ano com autor,
  função e consulta oficial, e pagamento por habitante (Censo 2022, IBGE) só
  para comparar escala. Execução financeira não comprova a entrega do objeto —
  o painel diz isso explicitamente.
- **Exportação do recorte visível** — botões "Baixar CSV" e "Baixar JSON" com
  as contratações do município selecionado, para jornalistas e pesquisadores
  trabalharem os dados em qualquer planilha.
- **Tradutor do diário oficial** — glossário do burocratês em linguagem comum.

## Como funciona

O site é **estático** (um HTML + um JS + arquivos de dados), sem backend,
sem rastreamento e sem dependência de CDN — abre até num computador antigo de
biblioteca pública e roda de graça no GitHub Pages.

Os dados vêm do motor de coleta
[radar-municipal](https://github.com/Spacecoa/radar-municipal), que lê diários
oficiais (Querido Diário e Diário Oficial dos Municípios do Estado do Paraná).
A conversão é feita por `tools/gerar_dados.py`:

```bash
python tools/gerar_dados.py /caminho/radar-municipal/dados -o dados.js
```

O painel reúne quatro municípios em dois recortes de cobertura, sempre visíveis
na interface:

- **Colombo, Paranaguá e Umuarama:** 251 edições da AMP, de 18/12/2025 a
  17/12/2026 (um ano civil completo; 114 dias úteis sem edição publicada).
  Foram aceitos 111 atos conclusivos de Colombo (R$ 183.295.980,97),
  43 de Paranaguá (R$ 8.638.222,61) e 20 de Umuarama (R$ 3.590.783,27),
  com seções próprias dos municípios encontradas em 241, 242 e 193 edições,
  respectivamente. A edição de 18/12/2026 ficou fora da janela e não foi
  estimada.
- **Curitiba:** 538 documentos do Querido Diário entre 18/12/2025 e 17/12/2026
  (226 edições principais e 312 suplementos), com 75 atos conclusivos após uma
  deduplicação de republicação, totalizando R$ 238.819.295,38. A edição de
  18/12/2026 não estava indexada e não foi estimada.

Cada município oferece os links de todos os documentos de sua cobertura para
conferência. Curitiba também apresenta o link do portal oficial municipal.

As **emendas parlamentares federais** vêm do arquivo único de dados abertos da
CGU (`EmendasParlamentares.zip`, 95.239 linhas na extração de 26/12/2026),
filtrado somente pela coluna **Código Município IBGE** — localidade de texto
livre sem código nunca é atribuída por suposição. O processador é
`tools/processar_emendas_cgu.py`, no repositório do motor, e registra URL da
fonte, data e SHA-256 do arquivo. Cobertura municipal do piloto: Curitiba 83
emendas, Umuarama 33, Colombo 11 e Paranaguá 5 (anos 2014–2024 e 2026,
conforme a fonte; a ausência de um ano no recorte não prova ausência de
repasse, pois emendas sem código IBGE não entram).

A extração conservadora aceita somente atos com valor global explícito e atribuição
confiável. Editais, autorizações, justificativas, erratas, aditivos, reajustes,
prorrogações, alterações contratuais, apostilamentos e atas ou registros de preços
não entram como nova contratação. CNPJ inconsistente é preservado como publicado,
marcado com `*` e explicado na interface, sem correção por suposição.
Os valores representam **atos publicados, não pagamentos executados**, e não
representam todo o gasto municipal.

Arquivos opcionais `cobertura-geral.json` e `cobertura-<ibge>.json`, na pasta de
dados do motor, alimentam o período, a contagem de edições e os links das fontes.
O site conserva os campos de edição que efetivamente apresenta; hashes SHA-256,
URLs de TXT e demais metadados de integridade permanecem completos no motor.
Para reduzir o tráfego em conexões lentas, o JSON é comprimido em gzip/base64,
dividido em arquivos pequenos `dados-parte-N.js` (cada um verificável por hash,
evitando truncamento em transferências) e concatenado por `dados.js`, que o
descomprime pela API nativa `DecompressionStream`, sem CDN, biblioteca externa
ou requisição adicional. O gerador reproduz integralmente os arquivos, e o
painel informa quando o navegador não oferece esse recurso.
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
