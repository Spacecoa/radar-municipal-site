/* Gerado por tools/gerar_dados.py — não editar à mão.
   JSON oficial em gzip/base64 dividido em partes; descompressão nativa, sem CDN. */
window.RADAR_DADOS_PROMESSA = (async () => {
  const aviso = document.getElementById("aviso-demo");
  if (aviso) aviso.textContent = "Carregando dados oficiais…";
  if (typeof DecompressionStream !== "function") {
    throw new Error("Descompressão nativa indisponível");
  }
  const b64 = (window.RADAR_PARTES || []).join("");
  const binario = atob(b64.replace(/\s/g, ""));
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  const fluxo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const texto = await new Response(fluxo).text();
  const inicio = texto.indexOf("{"), fim = texto.lastIndexOf("};");
  if (inicio < 0 || fim < inicio) throw new Error("Formato de dados inválido");
  const dados = JSON.parse(texto.slice(inicio, fim + 1));
  if (!dados.municipios) throw new Error("Dados municipais ausentes");
  window.RADAR_DADOS = dados;
  return dados;
})();
