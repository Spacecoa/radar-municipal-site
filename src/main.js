/* Radar Municipal — renderização dos dados (vanilla JS, sem dependências).
 * Lê window.RADAR_DADOS ou aguarda sua descompressão assíncrona em dados.js.
 */
(function () {
  "use strict";

  function iniciar(D) {
  if (!D || !D.municipios) {
    document.getElementById("aviso-demo").textContent =
      "Dados indisponíveis. Recarregue a página ou consulte o repositório do projeto.";
    return;
  }
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun",
                 "jul", "ago", "set", "out", "nov", "dez"];

  const fmtBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  const fmtBRLCurto = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 0 });
  const fmtPct = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });
  const fmtCurto1 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
  // 0% com contratações diretas existentes parece contradição: mostra "<1%".
  const fmtPctClaro = (v) => (v > 0 && v < 0.01 ? "<1%" : fmtPct.format(v));

  const EXPLICACOES = {
    fracionamento: "Quando uma compra grande é dividida em várias menores, cada uma abaixo do valor que exige licitação, a disputa pública some. Juntas, as compras passariam do teto — separadas, passam sem concorrência.",
    concentracao: "Receber muito não é problema por si só. Mas quando um único fornecedor concentra a maior parte do gasto, vale perguntar se outras empresas tiveram chance real de competir.",
    pico_dispensa: "Quando as compras sem licitação disparam num mês, fora da média do município, vale perguntar o que mudou — uma emergência real ou uma rotina que virou exceção."
  };

  const GLOSSARIO = [
    { termo: "Dispensa de licitação",
      def: "Compra feita direto, sem disputa, porque o valor ficou abaixo do teto legal. É legal — mas quando vira rotina, a concorrência desaparece.",
      original: "no diário: “dispensa de licitação”, art. 75 da Lei 14.133/2021" },
    { termo: "Pregão eletrônico",
      def: "Leilão ao contrário, pela internet: as empresas disputam oferecendo o menor preço. É o jeito mais comum (e mais disputado) de comprar.",
      original: "no diário: “pregão eletrônico nº …”" },
    { termo: "Inexigibilidade",
      def: "Contratação sem licitação porque só existe um fornecedor possível (ex.: serviço exclusivo). Exige justificativa detalhada.",
      original: "no diário: “inexigibilidade de licitação”" },
    { termo: "CNPJ",
      def: "O “RG” da empresa. Serve para você conferir quem recebe o dinheiro e descobrir se a mesma empresa aparece muitas vezes.",
      original: "14 dígitos no formato 00.000.000/0000-00" },
    { termo: "Lei de Acesso à Informação (LAI)",
      def: "Lei federal que obriga prefeituras a responder pedidos de qualquer pessoa em até 20 dias (prorrogável por mais 10).",
      original: "Lei 12.527/2011 — a pergunta pronta deste painel usa este direito" },
    { termo: "Teto da dispensa",
      def: "Valor máximo que a prefeitura pode gastar sem licitação. Muda todo ano por decreto federal.",
      original: "em 2026: R$ 65.492,11 (compras/serviços) e R$ 130.984,20 (obras)" }
  ];

  /* ---------- utilitários ---------- */
  function el(tag, attrs, texto) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (texto != null) e.textContent = texto;
    return e;
  }
  const mesDa = (data) => {
    const m = /^\d{4}-(\d{2})-(\d{2})/.exec(data || "");
    return m ? Number(m[1]) - 1 : -1;
  };
  const ehDispensa = (c) => (c.modalidade || "").includes("dispensa");
  const ehDireta = (c) => /dispensa|inexigibilidade|adesão|carona/.test(c.modalidade || "");
  const dataBR = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || "data não informada");
  };
  const periodoBR = (p) => {
    const partes = (p || "").split(" a ");
    return partes.length === 2 ? `${dataBR(partes[0])} a ${dataBR(partes[1])}` : (p || "não informado");
  };
  const nomeForn = (c) => c.fornecedor || "Fornecedor não identificado";
  const objetoDe = (c) => c.objeto || "Objeto não informado";
  const larguraGrafico = (id) => {
    const disponivel = document.getElementById(id).clientWidth;
    return Math.max(280, Math.min(640, Math.round(disponivel || 640)));
  };
  const esc = (v) => String(v).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);

  /* ---------- seletor ---------- */
  const seletor = document.getElementById("seletor-municipio");
  for (const [ibge, m] of Object.entries(D.municipios)) {
    seletor.appendChild(el("option", { value: ibge }, `${m.nome || "Município"} (${m.uf || "UF"})`));
  }
  seletor.addEventListener("change", () => render(seletor.value));

  /* ---------- resumo em linguagem simples ---------- */
  function renderResumo(m) {
    const box = document.getElementById("resumo-periodo");
    const cs = m.contratacoes;
    if (!cs.length) {
      box.textContent = `Em resumo: nenhum ato conclusivo foi identificado em ${m.nome} ` +
        "neste período sob os critérios do radar. Isso não significa ausência de gastos — " +
        "as fontes oficiais seguem listadas em “Como o radar funciona”.";
      return;
    }
    const total = cs.reduce((s, c) => s + c.valor, 0);
    const totalDiretas = cs.filter(ehDireta).reduce((s, c) => s + c.valor, 0);
    const n = m.anomalias.length;
    const alertas = n
      ? `O radar encontrou ${n} ${n === 1 ? "ponto de atenção" : "pontos de atenção"} — ` +
        "abaixo, cada um vira uma pergunta pronta para a prefeitura."
      : "O radar não encontrou padrões de atenção neste período.";
    box.textContent = `Em resumo: ${m.nome} publicou ${cs.length} ` +
      `${cs.length === 1 ? "ato de contratação" : "atos de contratação"} entre ${periodoBR(m.periodo)}, ` +
      `somando ${fmtBRLCurto.format(total)} (${fmtBRL.format(total)}) em valores de atos, não de pagamentos. ` +
      `${fmtPctClaro(total ? totalDiretas / total : 0)} desse valor foi contratado sem disputa pública. ${alertas}`;
  }

  /* ---------- lista completa de contratações ---------- */
  function renderLista(m) {
    const box = document.getElementById("lista-contratacoes");
    const cs = [...m.contratacoes].sort((a, b) => (b.data || "").localeCompare(a.data || ""));
    if (!cs.length) { box.replaceChildren(); return; }
    const det = el("details", { class: "edicoes-oficiais" });
    det.append(el("summary", null,
      `Abrir a lista completa (${cs.length} ${cs.length === 1 ? "ato" : "atos"})`));
    const lista = el("ol", { class: "lista-contratacoes" });
    for (const c of cs) {
      const li = el("li", { class: "ato" });
      const topo = el("div", { class: "ato-topo" });
      topo.append(el("span", { class: "ato-data" }, dataBR(c.data)));
      const direta = ehDireta(c);
      topo.append(el("span", { class: `ato-selo ${direta ? "selo-dispensa" : "selo-disputa"}` },
        direta ? "Sem disputa" : "Com disputa"));
      topo.append(el("span", { class: "ato-valor" }, fmtBRL.format(c.valor)));
      li.append(topo);
      li.append(el("p", { class: "ato-objeto" }, objetoDe(c)));
      const rod = el("p", { class: "ato-fornecedor" },
        nomeForn(c) +
        (c.cnpj ? ` — CNPJ ${c.cnpj}${c.cnpj_valido === false ? " (dígito inconsistente na fonte)" : ""}` : "") +
        (c.modalidade ? ` · ${c.modalidade}` : ""));
      if (c.fonte_url) {
        rod.append(" · ");
        rod.append(el("a", { href: c.fonte_url, target: "_blank", rel: "noopener" },
          "fonte oficial"));
      }
      li.append(rod);
      lista.append(li);
    }
    det.append(lista);
    box.replaceChildren(det);
  }

  /* ---------- KPIs ---------- */
  function renderKpis(m) {
    const cs = m.contratacoes || [];
    const total = cs.reduce((s, c) => s + (c.valor || 0), 0);
    const diretas = cs.filter(ehDireta);
    const totalDiretas = diretas.reduce((s, c) => s + (c.valor || 0), 0);
    const kpis = [
      ["Total em atos conclusivos", fmtBRLCurto.format(total),
       `${fmtBRL.format(total)} em ${cs.length} ${cs.length === 1 ? "registro" : "registros"} no período`],
      ["Sem disputa", fmtPctClaro(total ? totalDiretas / total : 0),
       `${diretas.length} ${diretas.length === 1 ? "contratação direta" : "contratações diretas"}`],
      ["Maior ato publicado", cs.length ? fmtBRL.format(Math.max(...cs.map(c => c.valor || 0))) : "—", "maior valor individual"],
      ["Pontos de atenção", String(m.anomalias.length), "padrões que merecem pergunta"]
    ];
    const box = document.getElementById("kpis");
    box.replaceChildren(...kpis.map(([dt, dd, nota]) => {
      const div = el("div");
      div.append(el("dt", null, dt));
      const d = el("dd", null, dd);
      d.append(el("span", { class: "kpi-nota" }, nota));
      div.append(d);
      return div;
    }));
  }

  /* ---------- gráfico mensal (barras empilhadas) ---------- */
  function renderMensal(m) {
    const porMes = Array.from({ length: 12 }, () => ({ disputa: 0, dispensa: 0 }));
    for (const c of m.contratacoes) {
      const i = mesDa(c.data);
      if (i < 0) continue; // data ausente/inválida: fora do gráfico, nunca quebra
      if (ehDireta(c)) porMes[i].dispensa += c.valor || 0;
      else porMes[i].disputa += c.valor || 0;
    }
    const usados = porMes.map((v, i) => ({ ...v, i })).filter(v => v.disputa || v.dispensa);
    if (!usados.length) {
      document.getElementById("grafico-mensal").textContent = "Sem contratações datadas no período.";
      return;
    }
    const max = Math.max(...usados.map(v => v.disputa + v.dispensa));
    const W = larguraGrafico("grafico-mensal"), compacto = W < 480;
    const H = compacto ? 290 : 240, base = compacto ? 240 : 200;
    const topo = compacto ? 70 : 20, margem = compacto ? 28 : 48;
    const passo = (W - 2 * margem) / usados.length, larg = Math.min(56, passo * 0.62);
    const esc = (v) => (max ? (base - topo) * (v / max) : 0);

    const svg = [`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`];
    svg.push(`<line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="currentColor" stroke-opacity="0.25"/>`);
    usados.forEach((v, k) => {
      const x = margem + passo * k + (passo - larg) / 2;
      let y = base;
      const hD = esc(v.disputa);
      svg.push(`<rect x="${x.toFixed(1)}" y="${(y - hD).toFixed(1)}" width="${larg}" height="${hD.toFixed(1)}" fill="var(--cor-disputa)" rx="2"><title>${MESES[v.i]}: ${fmtBRL.format(v.disputa)} com disputa</title></rect>`);
      y -= hD;
      const hS = esc(v.dispensa);
      svg.push(`<rect x="${x.toFixed(1)}" y="${(y - hS).toFixed(1)}" width="${larg}" height="${hS.toFixed(1)}" fill="var(--cor-dispensa)" rx="3"><title>${MESES[v.i]}: ${fmtBRL.format(v.dispensa)} sem disputa</title></rect>`);
      const cx = x + larg / 2;
      const yRotulo = Math.max(compacto ? 72 : 12, y - hS - 6 - (k % 2) * 10);
      const valorRotulo = fmtBRLCurto.format(v.disputa + v.dispensa);
      if (compacto) {
        const angulo = k < usados.length / 2 ? -55 : 55;
        const ancora = angulo < 0 ? "start" : "end";
        svg.push(`<text class="rotulo-valor" x="${cx.toFixed(1)}" y="${yRotulo.toFixed(1)}" text-anchor="${ancora}" transform="rotate(${angulo} ${cx.toFixed(1)} ${yRotulo.toFixed(1)})">${valorRotulo}</text>`);
      } else {
        svg.push(`<text class="rotulo-valor" x="${cx.toFixed(1)}" y="${yRotulo.toFixed(1)}" text-anchor="middle">${valorRotulo}</text>`);
      }
      svg.push(`<text class="rotulo-eixo" x="${cx.toFixed(1)}" y="${base + 18}" text-anchor="middle">${MESES[v.i]}</text>`);
    });
    svg.push("</svg>");
    document.getElementById("grafico-mensal").innerHTML = svg.join("");
  }

  /* ---------- fornecedores (barras horizontais) ---------- */
  function renderFornecedores(m) {
    const porForn = new Map();
    m.contratacoes.forEach((c, i) => {
      // Sem CNPJ/nome, cada ato fica separado: desconhecidos não formam uma empresa fictícia.
      const chave = c.cnpj || (c.fornecedor ? `nome:${c.fornecedor}` :
        `ato:${c.identificador_ato || i}`);
      const atual = porForn.get(chave) || {
        nome: nomeForn(c), cnpj: c.cnpj || "CNPJ não extraído",
        cnpj_valido: c.cnpj_valido, valor: 0
      };
      atual.valor += c.valor || 0;
      porForn.set(chave, atual);
    });
    const total = m.contratacoes.reduce((s, c) => s + (c.valor || 0), 0);
    const lista = [...porForn.values()]
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 6);
    if (!lista.length) {
      document.getElementById("grafico-fornecedores").textContent = "Sem fornecedores no período.";
      document.getElementById("nota-concentracao").textContent = "";
      return;
    }

    const W = larguraGrafico("grafico-fornecedores"), compacto = W < 480;
    const alturaLinha = 52, rotuloW = compacto ? Math.round(W * 0.39) : 200;
    const barraW = W - rotuloW - (compacto ? 55 : 90);
    const max = lista[0] && lista[0].valor > 0 ? lista[0].valor : 1;
    const svg = [`<svg viewBox="0 0 ${W} ${lista.length * alturaLinha + 10}" xmlns="http://www.w3.org/2000/svg">`];
    lista.forEach((f, i) => {
      const y = i * alturaLinha + 8;
      const w = Math.max(2, barraW * (f.valor / max));
      const concentrada = m.anomalias.some(a => a.tipo === "concentracao" && a.cnpj === f.cnpj);
      const cor = concentrada ? "var(--cor-dispensa)" : "var(--cor-disputa)";
      const participacao = total ? f.valor / total : 0;
      const nomeCurto = f.nome.length > (compacto ? 19 : 26)
        ? f.nome.slice(0, compacto ? 18 : 25) + "…" : f.nome;
      svg.push(`<text class="rotulo-eixo" x="0" y="${y + 16}">${esc(nomeCurto)}</text>`);
      const cnpjRotulo = f.cnpj + (f.cnpj_valido === false ? " *" : "");
      svg.push(`<text class="rotulo-eixo" x="0" y="${y + 31}" opacity="0.7">${esc(cnpjRotulo)}</text>`);
      svg.push(`<rect x="${rotuloW}" y="${y}" width="${w.toFixed(1)}" height="34" fill="${cor}" rx="3"><title>${esc(f.nome)}: ${fmtBRL.format(f.valor)} (${fmtPct.format(participacao)} do total)</title></rect>`);
      svg.push(`<text class="rotulo-valor" x="${(rotuloW + w + 8).toFixed(1)}" y="${y + 22}">${fmtPct.format(participacao)}</text>`);
    });
    svg.push("</svg>");
    document.getElementById("grafico-fornecedores").innerHTML = svg.join("");

    const conc = m.anomalias.find(a => a.tipo === "concentracao");
    const notas = [];
    if (conc) notas.push(Number.isFinite(conc.participacao)
      ? `Atenção: ${conc.fornecedor || "um único fornecedor"} responde por ${fmtPct.format(conc.participacao)} do gasto do período.`
      : "Atenção: há um padrão de concentração a verificar no período.");
    const invalidos = m.contratacoes.filter(c => c.cnpj && c.cnpj_valido === false).length;
    if (invalidos) notas.push((invalidos === 1
      ? "Há 1 CNPJ com dígito verificador inconsistente" : `Há ${invalidos} CNPJs com dígito verificador inconsistente`) +
      " no texto da fonte. O dado foi preservado sem correção por suposição; consulte o documento oficial.");
    document.getElementById("nota-concentracao").textContent = notas.join(" ");
  }

  /* ---------- dispensas vs teto legal ---------- */
  function renderDispensas(m) {
    const L = D.meta.limites_legais;
    document.getElementById("limite-rotulo").textContent = L.rotulo;
    const disp = m.contratacoes.filter(ehDispensa).sort((a, b) => a.valor - b.valor);
    const box = document.getElementById("grafico-dispensas");
    if (!disp.length) { box.textContent = "Nenhuma dispensa no período."; return; }

    const W = larguraGrafico("grafico-dispensas"), compacto = W < 480;
    const alturaLinha = 46, rotuloW = compacto ? 105 : 210;
    const areaW = W - rotuloW - 100;
    const maiorValor = Math.max(L.dispensa_obras, ...disp.map(c => c.valor || 0));
    const escalaMax = maiorValor * 1.15; // reserva espaço para o rótulo do maior valor
    const xTetoCompras = rotuloW + areaW * (L.dispensa_compras / escalaMax);
    const xTetoObras = rotuloW + areaW * (L.dispensa_obras / escalaMax);
    const alturaSvg = disp.length * alturaLinha + 72;
    const svg = [`<svg viewBox="0 0 ${W} ${alturaSvg}" xmlns="http://www.w3.org/2000/svg">`];
    // régua
    svg.push(`<line x1="${rotuloW}" y1="${disp.length * alturaLinha + 14}" x2="${rotuloW + areaW}" y2="${disp.length * alturaLinha + 14}" stroke="currentColor" stroke-opacity="0.25"/>`);
    // tetos
    svg.push(`<line x1="${xTetoCompras.toFixed(1)}" y1="0" x2="${xTetoCompras.toFixed(1)}" y2="${disp.length * alturaLinha + 14}" stroke="var(--cor-teto)" stroke-width="2" stroke-dasharray="5 4"/>`);
    svg.push(`<text class="rotulo-eixo" x="${compacto ? 0 : (xTetoCompras - 4).toFixed(1)}" y="${disp.length * alturaLinha + 30}" text-anchor="${compacto ? "start" : "end"}">teto compras ${fmtBRL.format(L.dispensa_compras)}</text>`);
    svg.push(`<line x1="${xTetoObras.toFixed(1)}" y1="0" x2="${xTetoObras.toFixed(1)}" y2="${disp.length * alturaLinha + 14}" stroke="var(--cor-teto-obras)" stroke-width="2" stroke-dasharray="5 4"/>`);
    svg.push(`<text class="rotulo-eixo" x="${compacto ? W : xTetoObras.toFixed(1)}" y="${disp.length * alturaLinha + 48}" text-anchor="${compacto ? "end" : "start"}">teto obras ${fmtBRL.format(L.dispensa_obras)}</text>`);
    disp.forEach((c, i) => {
      const y = i * alturaLinha + 12;
      const w = Math.max(3, areaW * (c.valor / escalaMax));
      const perto = c.valor >= L.dispensa_compras * 0.75;
      const objeto = objetoDe(c);
      const limiteObjeto = compacto ? 17 : 30;
      const objetoCurto = objeto.length > limiteObjeto ? objeto.slice(0, limiteObjeto - 1) + "…" : objeto;
      svg.push(`<text class="rotulo-eixo" x="0" y="${y + 16}">${esc(objetoCurto)}</text>`);
      svg.push(`<rect x="${rotuloW}" y="${y}" width="${w.toFixed(1)}" height="26" fill="${perto ? "var(--cor-dispensa)" : "var(--cor-disputa)"}" rx="3"><title>${esc(objeto)} — ${esc(nomeForn(c))}: ${fmtBRL.format(c.valor)}</title></rect>`);
      svg.push(`<text class="rotulo-valor" x="${(rotuloW + w + 8).toFixed(1)}" y="${y + 18}">${fmtBRL.format(c.valor)}</text>`);
    });
    svg.push("</svg>");
    box.innerHTML = svg.join("");
  }

  /* ---------- emendas federais (CGU) ---------- */
  function renderEmendas(m) {
    const boxResumo = document.getElementById("resumo-emendas");
    const boxEscada = document.getElementById("escada-emendas");
    const boxLista = document.getElementById("lista-emendas");
    const nota = document.getElementById("nota-emendas");
    const cob = D.meta.emendas_cobertura;
    const em = m.emendas || [];
    boxLista.replaceChildren();
    if (!cob) {
      boxResumo.textContent = "Sem dados de emendas nesta carga.";
      boxEscada.replaceChildren(); nota.textContent = "";
      return;
    }
    const pop = cob.municipios && cob.municipios[seletor.value]
      ? cob.municipios[seletor.value].populacao_censo2022 : null;
    if (!em.length) {
      boxResumo.textContent = `Nenhuma emenda com o código IBGE de ${m.nome} no ` +
        "arquivo oficial da CGU. Isso não significa ausência de repasses — " +
        "emendas sem código municipal não entram no recorte.";
      boxEscada.replaceChildren(); nota.textContent = "";
      return;
    }
    const soma = (k) => em.reduce((s, e) => s + (e[k] || 0), 0);
    const emp = soma("empenhado"), liq = soma("liquidado"),
          pago = soma("pago") + soma("rp_pagos");
    const anos = [...new Set(em.map(e => e.ano))].sort((a, b) => a - b);
    boxResumo.textContent = `Em resumo: ${em.length} ` +
      `${em.length === 1 ? "emenda federal" : "emendas federais"} com destino registrado ` +
      `a ${m.nome} (${anos[0]}–${anos[anos.length - 1]}), ${fmtBRL.format(emp)} ` +
      `empenhados e ${fmtBRL.format(pago)} pagos, incluindo restos a pagar. ` +
      "Empenhado e pago não comprovam a entrega do objeto — cada emenda vira " +
      "uma pergunta: o que foi construído ou comprado com esse dinheiro?";
    const W = larguraGrafico("escada-emendas"), compacto = W < 480;
    const rotuloW = compacto ? 86 : 120, barraMax = W - rotuloW - 96;
    const etapas = [["Empenhado", emp, "var(--tinta)"],
                    ["Liquidado", liq, "var(--ouro)"],
                    ["Pago", pago, "var(--cor-disputa)"]];
    const maxV = Math.max(emp, 1);
    const svg = [`<svg viewBox="0 0 ${W} ${etapas.length * 46 + 8}" xmlns="http://www.w3.org/2000/svg">`];
    etapas.forEach(([rot, v, cor], i) => {
      const y = i * 46 + 6;
      const w = Math.max(2, barraMax * (v / maxV));
      svg.push(`<text class="rotulo-eixo" x="0" y="${y + 21}">${rot}</text>`);
      svg.push(`<rect x="${rotuloW}" y="${y}" width="${w.toFixed(1)}" height="30" fill="${cor}" rx="2"><title>${rot}: ${fmtBRL.format(v)}</title></rect>`);
      svg.push(`<text class="rotulo-valor" x="${(rotuloW + w + 8).toFixed(1)}" y="${y + 21}">${fmtCurto1.format(v)}</text>`);
    });
    svg.push("</svg>");
    boxEscada.innerHTML = svg.join("");
    const det = el("details", { class: "edicoes-oficiais" });
    det.append(el("summary", null,
      `Ver as ${em.length} ${em.length === 1 ? "emenda" : "emendas"}, uma por linha`));
    const lista = el("ol", { class: "lista-contratacoes" });
    for (const e of [...em].sort((a, b) => b.ano - a.ano || a.codigo.localeCompare(b.codigo))) {
      const li = el("li", { class: "ato" });
      const topo = el("div", { class: "ato-topo" });
      topo.append(el("span", { class: "ato-data" }, String(e.ano)));
      const tipoCurto = /individual/i.test(e.tipo) ? "Individual"
        : /bancada/i.test(e.tipo) ? "Bancada"
        : /comiss/i.test(e.tipo) ? "Comissão"
        : /relator/i.test(e.tipo) ? "Relator" : "Emenda";
      topo.append(el("span", { class: "ato-selo selo-emenda" }, tipoCurto));
      topo.append(el("span", { class: "ato-valor" },
        `${fmtBRL.format(e.pago + e.rp_pagos)} pagos`));
      li.append(topo);
      li.append(el("p", { class: "ato-objeto" },
        `${e.funcao || "Função não informada"}${e.subfuncao ? " — " + e.subfuncao : ""}`));
      const rod = el("p", { class: "ato-fornecedor" },
        `${e.autor || "Autor não informado"}` +
        `${e.numero && e.numero !== "Sem informação" ? ` · ${e.numero}` : ""}` +
        ` · empenhado ${fmtBRL.format(e.empenhado)}`);
      if (e.consulta_url) {
        rod.append(" · ");
        rod.append(el("a", { href: e.consulta_url, target: "_blank", rel: "noopener" },
          "consulta oficial CGU"));
      }
      li.append(rod);
      lista.append(li);
    }
    det.append(lista);
    boxLista.append(det);
    const notas = [];
    if (pop && pago > 0) {
      notas.push(`Equivale a ${fmtBRL.format(pago / pop)} pagos por habitante ` +
        `(população do Censo 2022: ${pop.toLocaleString("pt-BR")}) — serve apenas ` +
        "para comparar escala entre municípios.");
    }
    notas.push(`Fonte: arquivo oficial da CGU, extraído em ${dataBR(cob.extraido_em)}.`);
    nota.textContent = notas.join(" ");
  }

  /* ---------- exportação do recorte visível ---------- */
  function baixar(nome, conteudo, tipo) {
    const a = el("a", { href: URL.createObjectURL(new Blob([conteudo], { type: tipo })),
                        download: nome });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function renderExportar(m) {
    const box = document.getElementById("exportar");
    if (!m.contratacoes.length) { box.replaceChildren(); return; }
    const btnCsv = el("button", { class: "botao-exportar", type: "button" }, "Baixar CSV");
    btnCsv.addEventListener("click", () => {
      const cab = "data;valor;modalidade;fornecedor;cnpj;objeto;identificador_ato;edicao;fonte_url";
      const linhas = m.contratacoes.map(c => [
        c.data, String(c.valor).replace(".", ","), c.modalidade,
        c.fornecedor || "", c.cnpj || "",
        (c.objeto || "").replace(/[\r\n;]+/g, " "),
        c.identificador_ato || "", c.edicao || "", c.fonte_url || ""
      ].join(";"));
      baixar(`contratacoes-${seletor.value}.csv`,
        "\uFEFF" + cab + "\n" + linhas.join("\n"), "text/csv;charset=utf-8");
    });
    const btnJson = el("button", { class: "botao-exportar", type: "button" }, "Baixar JSON");
    btnJson.addEventListener("click", () => {
      baixar(`contratacoes-${seletor.value}.json`,
        JSON.stringify({ municipio: m.nome, periodo: m.periodo,
                         gerado_em: D.meta.gerado_em,
                         contratacoes: m.contratacoes }, null, 1),
        "application/json");
    });
    box.replaceChildren(
      el("span", { class: "exportar-rotulo" }, "Leve os dados com você:"),
      btnCsv, btnJson);
  }

  /* ---------- pontos de atenção ---------- */
  function renderAnomalias(m) {
    const box = document.getElementById("lista-anomalias");
    if (!m.anomalias.length) {
      box.replaceChildren(el("p", { class: "secao-texto" },
        `Nenhum padrão de atenção detectado em ${m.nome} neste período.`));
      return;
    }
    box.replaceChildren(...m.anomalias.map((a, i) => {
      const det = el("details", { class: "alerta" });
      if (i === 0) det.setAttribute("open", "");
      const sum = el("summary");
      sum.append(el("span", { class: `etiqueta ${a.tipo}` },
        a.tipo === "fracionamento" ? "Compra fatiada"
        : a.tipo === "concentracao" ? "Um fornecedor só" : "Fora da média"));
      const h3 = el("h3", null, a.fornecedor ||
        (a.tipo === "pico_dispensa" ? `Dispensas em ${a.mes || "um mês"}` : "Fornecedor não identificado"));
      sum.append(h3);
      const corpo = el("div", { class: "alerta-corpo" });
      const valor = a.valor_total || a.valor || 0;
      corpo.append(el("p", { class: "valor-mono" }, fmtBRL.format(valor) +
        (a.n_contratacoes ? ` em ${a.n_contratacoes} contratações` : "")));
      corpo.append(el("p", { class: "explicacao" }, EXPLICACOES[a.tipo] || ""));
      const pq = el("div", { class: "pergunta-pronta" });
      const pergunta = a.pergunta ||
        "Qual é a justificativa e a documentação deste padrão de contratação no período?";
      pq.append(el("p", null, `Pergunta pronta para a prefeitura: “${pergunta}”`));
      const btn = el("button", { class: "botao-copiar", type: "button" }, "Copiar pergunta");
      btn.addEventListener("click", async () => {
        const texto = `${pergunta} (pedido baseado na Lei de Acesso à Informação, Lei 12.527/2011 — dados do diário oficial)`;
        try {
          await navigator.clipboard.writeText(texto);
        } catch {
          const ta = el("textarea"); ta.value = texto; document.body.appendChild(ta);
          ta.select(); document.execCommand("copy"); ta.remove();
        }
        btn.textContent = "Copiado ✓";
        btn.classList.add("copiado");
        setTimeout(() => { btn.textContent = "Copiar pergunta"; btn.classList.remove("copiado"); }, 2200);
      });
      pq.append(btn);
      corpo.append(pq);
      det.append(sum, corpo);
      return det;
    }));
  }

  /* ---------- glossário ---------- */
  function renderGlossario() {
    const box = document.getElementById("glossario");
    box.replaceChildren(...GLOSSARIO.map(g => {
      const det = el("details");
      const sum = el("summary", null, g.termo);
      const def = el("div", { class: "termo-def" });
      def.append(g.def, el("span", { class: "original" }, g.original));
      det.append(sum, def);
      return det;
    }));
  }

  /* ---------- cobertura e fontes oficiais ---------- */
  function renderCobertura(m) {
    const box = document.getElementById("cobertura");
    const cob = m.cobertura;
    box.replaceChildren();
    if (!cob) { box.hidden = true; return; }
    box.hidden = false;
    const anual = Number.isFinite(cob.documentos_pesquisados);
    const resumo = anual
      ? `${cob.documentos_pesquisados} documentos oficiais pesquisados em ${cob.periodo_dias} dias, de ` +
        `${dataBR(cob.primeira_data)} a ${dataBR(cob.ultima_data)}: ` +
        `${cob.edicoes_principais} edições principais e ${cob.suplementos} suplementos.`
      : `${cob.edicoes_pesquisadas} edições oficiais pesquisadas, de ` +
        `${dataBR(cob.primeira_data)} a ${dataBR(cob.ultima_data)}. ` +
        `${cob.edicoes_com_secao} têm seção própria deste município.`;
    box.append(el("p", { class: "cobertura-resumo" }, resumo));
    const nDedup = cob.republicacoes_deduplicadas || 0;
    const dedup = nDedup
      ? ` ${nDedup} ${nDedup === 1 ? "republicação foi deduplicada" : "republicações foram deduplicadas"}.` : "";
    box.append(el("p", { class: "cobertura-metodo" },
      `${cob.registros_conclusivos} atos conclusivos entraram no painel.${dedup} ${cob.metodo}`));
    if (Array.isArray(cob.limitacoes) && cob.limitacoes.length) {
      const limites = el("ul", { class: "cobertura-metodo cobertura-limitacoes" });
      for (const texto of cob.limitacoes) limites.append(el("li", null, texto));
      box.append(limites);
    }
    if (!m.contratacoes.length) {
      box.append(el("p", { class: "secao-texto" },
        "Nenhum ato conclusivo foi identificado com esses critérios. " +
        "Isso não significa ausência de gastos: as edições abaixo continuam disponíveis para consulta."));
    }
    if (cob.fonte_oficial) {
      const p = el("p", { class: "cobertura-metodo" }, "Referência municipal: ");
      p.append(el("a", { href: cob.fonte_oficial, target: "_blank", rel: "noopener" },
        "portal oficial do Diário de Curitiba"));
      box.append(p);
    }
    const det = el("details", { class: "edicoes-oficiais" });
    const edicoes = cob.edicoes || D.meta.edicoes || [];
    const unidade = anual ? "documentos oficiais" : "edições na fonte oficial";
    det.append(el("summary", null, `Conferir os ${edicoes.length} ${unidade}`));
    const lista = el("div", { class: "lista-edicoes" });
    for (const e of edicoes) {
      const complemento = e.tipo === "suplemento"
        ? `, suplemento ${e.suplemento}` : e.tipo === "principal" ? ", principal" : "";
      lista.append(el("a", { href: e.url, target: "_blank", rel: "noopener" },
        `Edição ${e.edicao}${complemento} — ${dataBR(e.data)}`));
    }
    det.append(lista);
    box.append(det);
  }

  /* ---------- render principal ---------- */
  function render(ibge) {
    const bruto = D.municipios[ibge];
    if (!bruto) return;
    const contratacoes = Array.isArray(bruto.contratacoes)
      ? bruto.contratacoes.map(c => ({
          ...c, valor: Number.isFinite(c.valor) ? c.valor : 0
        }))
      : [];
    const m = {
      ...bruto,
      nome: bruto.nome || "Município",
      periodo: bruto.periodo || "não informado",
      contratacoes,
      anomalias: Array.isArray(bruto.anomalias) ? bruto.anomalias : []
    };
    document.getElementById("periodo").textContent = `período: ${periodoBR(m.periodo)}`;
    renderResumo(m);
    renderKpis(m);
    renderEmendas(m);
    renderExportar(m);
    renderLista(m);
    renderMensal(m);
    renderFornecedores(m);
    renderDispensas(m);
    renderAnomalias(m);
    renderCobertura(m);
  }

  renderGlossario();
  // Faixa de origem dos dados: demo (amarelo) ou real (sálvia), conforme dados.js
  const aviso = document.getElementById("aviso-demo");
  if (D.meta.fonte !== "demonstração") {
    aviso.style.background = "var(--savia)";
    aviso.textContent = `Dados reais — ${D.meta.fonte}. Gerado em ${dataBR(D.meta.gerado_em)}. ` +
      "Valores de atos conclusivos, não de pagamentos executados. " +
      "Ponto de atenção é pergunta, nunca acusação. O radar nunca inventa dado.";
  }
  render(seletor.value);

  // Recalcula apenas os SVGs ao mudar a largura, sem fechar acordeões abertos.
  let temporizadorLargura;
  window.addEventListener("resize", () => {
    clearTimeout(temporizadorLargura);
    temporizadorLargura = setTimeout(() => {
      const m = D.municipios[seletor.value];
      if (!m) return;
      renderMensal(m);
      renderFornecedores(m);
      renderDispensas(m);
      renderEmendas(m);
    }, 80);
  });
  }

  const falhaDados = () => {
    document.getElementById("aviso-demo").textContent =
      "Não foi possível abrir os dados. Atualize o navegador ou consulte as fontes no repositório do projeto.";
  };
  if (window.RADAR_DADOS_PROMESSA) {
    window.RADAR_DADOS_PROMESSA.then(iniciar).catch(falhaDados);
  } else {
    iniciar(window.RADAR_DADOS);
  }
})();
