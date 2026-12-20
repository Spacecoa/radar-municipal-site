/* DADOS DE DEMONSTRAÇÃO — exemplos gerados para mostrar o funcionamento.
 * No piloto, este arquivo é produzido por tools/gerar_dados.py a partir
 * dos dados reais coletados dos diários oficiais (nunca inventados).
 * Esquema: igual ao radar/pipeline.py (contratações + anomalias).
 */
window.RADAR_DADOS = {
  "meta": {
    "gerado_em": "2026-12-20",
    "fonte": "demonstração",
    "limites_legais": {
      "rotulo": "Lei 14.133/2021, art. 75 (Decreto 12.807/2025)",
      "dispensa_compras": 65492.11,
      "dispensa_obras": 130984.20
    }
  },
  "municipios": {
    "4105805": {
      "nome": "Colombo",
      "uf": "PR",
      "periodo": "jan–dez/2026 (exemplo)",
      "contratacoes": [
        {"fornecedor": "Merenda Boa Ltda", "cnpj": "11.222.333/0001-44", "valor": 58900.00, "modalidade": "dispensa", "objeto": "Material de merenda escolar", "data": "2026-03-12"},
        {"fornecedor": "Merenda Boa Ltda", "cnpj": "11.222.333/0001-44", "valor": 62100.00, "modalidade": "dispensa", "objeto": "Material de limpeza das escolas", "data": "2026-04-02"},
        {"fornecedor": "Merenda Boa Ltda", "cnpj": "11.222.333/0001-44", "valor": 59850.00, "modalidade": "dispensa", "objeto": "Gêneros alimentícios — creches", "data": "2026-05-19"},
        {"fornecedor": "Construir S/A", "cnpj": "55.666.777/0001-88", "valor": 182000.00, "modalidade": "pregão eletrônico", "objeto": "Reforma da EM Dom Pedro", "data": "2026-06-23"},
        {"fornecedor": "Farma Popular Ltda", "cnpj": "22.111.000/0001-12", "valor": 34200.00, "modalidade": "pregão eletrônico", "objeto": "Medicamentos básicos", "data": "2026-07-08"},
        {"fornecedor": "Farma Popular Ltda", "cnpj": "22.111.000/0001-12", "valor": 61400.00, "modalidade": "dispensa", "objeto": "Material hospitalar UBS Central", "data": "2026-09-14"},
        {"fornecedor": "Asfalto Já Ltda", "cnpj": "88.999.111/0001-02", "valor": 127500.00, "modalidade": "dispensa", "objeto": "Recapeamento Rua das Flores", "data": "2026-10-01"},
        {"fornecedor": "Asfalto Já Ltda", "cnpj": "88.999.111/0001-02", "valor": 129900.00, "modalidade": "dispensa", "objeto": "Recapeamento Av. Central", "data": "2026-11-13"}
      ],
      "anomalias": [
        {"tipo": "fracionamento", "cnpj": "11.222.333/0001-44", "fornecedor": "Merenda Boa Ltda",
         "n_contratacoes": 3, "valor_total": 180850.00,
         "pergunta": "Por que a Merenda Boa recebeu 3 dispensas seguidas com valores logo abaixo do limite que exigiria licitação?"},
        {"tipo": "fracionamento", "cnpj": "88.999.111/0001-02", "fornecedor": "Asfalto Já Ltda",
         "n_contratacoes": 2, "valor_total": 257400.00,
         "pergunta": "Por que dois recapeamentos da Asfalto Já saíram por dispensa, cada um a menos de R$ 1.600 do limite de licitação para obras?"},
        {"tipo": "concentracao", "cnpj": "11.222.333/0001-44", "fornecedor": "Merenda Boa Ltda",
         "valor_total": 180850.00, "participacao": 0.28,
         "pergunta": "Quase 1/3 do gasto do período foi com um único fornecedor. Houve concorrência real?"}
      ]
    },
    "4118209": {
      "nome": "Paranaguá",
      "uf": "PR",
      "periodo": "jan–dez/2026 (exemplo)",
      "contratacoes": [
        {"fornecedor": "Porto Limpo Ltda", "cnpj": "33.444.555/0001-66", "valor": 47100.00, "modalidade": "dispensa", "objeto": "Limpeza urbana — orla", "data": "2026-02-10"},
        {"fornecedor": "Saúde Já Ltda", "cnpj": "44.555.666/0001-77", "valor": 88300.00, "modalidade": "pregão eletrônico", "objeto": "Vacinas e insumos", "data": "2026-03-05"},
        {"fornecedor": "Porto Limpo Ltda", "cnpj": "33.444.555/0001-66", "valor": 45200.00, "modalidade": "dispensa", "objeto": "Limpeza urbana — centro", "data": "2026-06-18"},
        {"fornecedor": "Ilumina Tudo Ltda", "cnpj": "66.777.888/0001-99", "valor": 96300.00, "modalidade": "pregão eletrônico", "objeto": "Lâmpadas LED vias públicas", "data": "2026-08-22"}
      ],
      "anomalias": [
        {"tipo": "fracionamento", "cnpj": "33.444.555/0001-66", "fornecedor": "Porto Limpo Ltda",
         "n_contratacoes": 2, "valor_total": 92300.00,
         "pergunta": "Por que a limpeza urbana foi dividida em duas dispensas menores para a mesma empresa?"}
      ]
    },
    "4128104": {
      "nome": "Umuarama",
      "uf": "PR",
      "periodo": "jan–dez/2026 (exemplo)",
      "contratacoes": [
        {"fornecedor": "Agro Insumos Ltda", "cnpj": "12.345.678/0001-90", "valor": 154000.00, "modalidade": "pregão eletrônico", "objeto": "Kits agricultura familiar", "data": "2026-04-15"},
        {"fornecedor": "Tech Escola Ltda", "cnpj": "98.765.432/0001-10", "valor": 63300.00, "modalidade": "dispensa", "objeto": "Chromebooks laboratório", "data": "2026-05-30"},
        {"fornecedor": "Tech Escola Ltda", "cnpj": "98.765.432/0001-10", "valor": 64800.00, "modalidade": "dispensa", "objeto": "Tablets educação infantil", "data": "2026-09-02"},
        {"fornecedor": "Tech Escola Ltda", "cnpj": "98.765.432/0001-10", "valor": 245000.00, "modalidade": "pregão eletrônico", "objeto": "Rede wifi escolas", "data": "2026-10-20"}
      ],
      "anomalias": [
        {"tipo": "concentracao", "cnpj": "98.765.432/0001-10", "fornecedor": "Tech Escola Ltda",
         "valor_total": 373100.00, "participacao": 0.71,
         "pergunta": "71% do gasto do período foi com uma única empresa de tecnologia. Outras puderam concorrer?"},
        {"tipo": "fracionamento", "cnpj": "98.765.432/0001-10", "fornecedor": "Tech Escola Ltda",
         "n_contratacoes": 2, "valor_total": 128100.00,
         "pergunta": "Por que Chromebooks e tablets saíram em dispensas separadas, pouco abaixo do limite?"}
      ]
    }
  }
};
