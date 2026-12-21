"use strict";

/* ============================================================
 * motor.js  —  O CORAÇÃO DO JOGO
 * ------------------------------------------------------------
 * Este é o "diretor da peça": ele pega uma cena e a coloca na
 * tela — desenha o texto, os botões das escolhas, a barra de
 * status e os painéis — e escuta os cliques do jogador.
 *
 * Ele USA os outros arquivos:
 *   - estado.js  (a ficha do jogador e o relógio)
 *   - regras.js  (efeitos, condições "se", testes)
 *   - itens.js   (itens e áreas do mapa)
 *
 * Quem começa o jogo é o main.js. Este arquivo só sabe DESENHAR.
 * ============================================================ */

// O "cofre" de todas as cenas do jogo. O main.js enche isto.
const CENAS = {};

// A ficha viva do jogador e a cena em que ele está agora.
let estado = novoEstado();
let cenaAtual = null;

/* ----- mostrar / esconder um elemento da tela ----- */
function mostrarElemento(id, ligado) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle("oculto", !ligado);
}

/* ----- desenhar a barra de status (topo) -----
 * A interface "acorda" aos poucos: cada peça só aparece depois que o
 * jogo a apresenta (efeito "hud" nas cenas). */
function pintarStatus() {
  const hud = estado.hud;

  mostrarElemento("status", hud.length > 0);
  mostrarElemento("bloco-tempo", hud.includes("tempo"));
  mostrarElemento("btn-perfil", hud.includes("perfil"));
  mostrarElemento("btn-social", hud.includes("social"));
  mostrarElemento("btn-diario", hud.includes("mapa"));
  mostrarElemento("btn-inventario", hud.includes("inventario"));
  mostrarElemento("btn-mapa", hud.includes("mapa"));

  // nome completo + relógio (hora, período, data, estação)
  document.getElementById("nome-jogador").textContent =
    `${estado.flags.nome} ${estado.flags.sobrenome || ""}`.trim();
  const icone = ehDeDia(estado) ? "☀" : "☾";
  const { dia, mes } = dataAtual(estado);
  document.getElementById("tempo").innerHTML =
    `<span class="rel-icone">${icone}</span> ${horaTexto(estado)}` +
    `<span class="rel-periodo">${periodoDoDia(estado)}</span>` +
    `<span class="rel-data">${dia} de ${MESES[mes - 1]} · ${estacaoDoAno(estado)}</span>`;
  document.body.classList.toggle("noite-fora", !ehDeDia(estado));

  // as 4 barras
  for (const barra of ["vida", "fome", "cansaco", "sanidade", "suspeita"]) {
    mostrarElemento("b-" + barra, hud.includes(barra));
    const max = barra === "fome" ? estado.fomeMax : 100;
    document.getElementById("p-" + barra).style.width = (estado[barra] / max * 100) + "%";
    document.getElementById("v-" + barra).textContent = estado[barra];
  }

  // quando a suspeita passa de 50, a tela "esquenta" de perigo
  document.body.classList.toggle("perigo", hud.includes("suspeita") && estado.suspeita >= 50);

  // avisos de fome, cansaço e horário
  const avisos = avisosDeStatus(estado);
  const caixa = document.getElementById("alerta-status");
  if (caixa) { caixa.innerHTML = avisos.map(t => `<p>${t}</p>`).join(""); mostrarElemento("alerta-status", avisos.length > 0); }

  // se um painel está aberto, mantém ele atualizado
  if (painelAberto) desenharPainel(painelAberto);
}

/** Quem costuma estar num lugar (só gente que Thiago já conhece e que ainda circula por lá). */
function presencasDoLugar(area) {
  const hub = CENAS[HUB_DA_AREA[area]];
  const lista = (hub && hub.dados && hub.dados.presencas) || [];
  const linhas = lista.filter(p => condicaoSe(estado, p.base)).map(p => {
    const nome = PERSONAGENS[p.quem] ? PERSONAGENS[p.quem].nome : p.quem;
    const agora = condicaoSe(estado, p.se);
    return `<span class="presenca${agora ? " agora" : ""}">${nome} · ${p.horas}${agora ? " · agora" : ""}</span>`;
  });
  return linhas.length ? `<div class="presencas">${linhas.join("")}</div>` : "";
}

/* ----- PAINÉIS (Perfil, Social, Inventário, Mapa) -----
 * Ficam fechados. Abrir um fecha o outro, para a tela não ficar poluída. */
let painelAberto = null;

function alternarPainel(qual) {
  painelAberto = (painelAberto === qual) ? null : qual;
  if (painelAberto) desenharPainel(painelAberto);
  else document.getElementById("painel").classList.add("oculto");
}
function fecharPainel() {
  painelAberto = null;
  document.getElementById("painel").classList.add("oculto");
}

function desenharPainel(qual) {
  const el = document.getElementById("painel");
  let titulo = "", corpo = "";

  if (qual === "perfil") {
    titulo = `${estado.flags.nome} ${estado.flags.sobrenome || ""}`.trim();
    corpo = `<h4>Atributos</h4><ul class="lista-attr">` +
      ATRIBUTOS.map(a => `<li title="${ATRIBUTO_DICA[a]}"><span>${ATRIBUTO_ROTULO[a]}</span><b>${estado[a]}</b></li>`).join("") +
      `</ul><h4>Características</h4>`;
    const v = estado.tracos.virtudes.map(id => (VIRTUDES.find(x => x.id === id) || {}).nome).filter(Boolean);
    const vicio = (VICIOS.find(x => x.id === estado.tracos.vicio) || {}).nome;
    corpo += (v.length || vicio)
      ? `<p>${v.map(n => `<span class="tag tag-virtude">${n}</span>`).join("")}${vicio ? `<span class="tag tag-vicio">${vicio}</span>` : ""}</p>`
      : `<p class="vazio">Ainda por descobrir.</p>`;
    const hab = (estado.habilidades || []).map(id => HABILIDADES[id]).filter(Boolean);
    corpo += `<h4>Habilidades</h4>` + (hab.length
      ? `<p>${hab.map(h => `<span class="tag tag-virtude" title="${h.dica}">${h.nome}</span>`).join("")}</p>`
      : `<p class="vazio">Nenhuma aprendida ainda.</p>`);
  }
  if (qual === "social") {
    titulo = "Social";
    corpo = estado.conhecidos.length
      ? `<ul class="lista-social">` + estado.conhecidos.map(id => {
          const p = PERSONAGENS[id];
          const r = estado.relacoes[id] || {};
          const afeto = r.afeto || 0;
          const pos = Math.round((afeto + 100) / 2);                 // 0 a 100 na barra
          const etiqueta = etiquetaAfeto(afeto);
          let lig = "";
          if (r.tipo && TIPOS_LIGACAO[r.tipo]) {
            const nv = Math.max(0, Math.min(100, r.nivel || 0));
            lig = `<div class="rel-linha"><span>${TIPOS_LIGACAO[r.tipo].nome}</span><b>${etiquetaLigacao(r.tipo, nv)}</b></div>
                   <div class="rel-barra rel-barra-lig"><i style="width:${nv}%"></i></div>`;
          }
          const foto = p && p.retrato ? `<img src="${p.retrato}" alt="">` : "";
          return `<li tabindex="0"><span>${p ? p.nome : id}</span><i>${etiqueta}</i>
            <div class="rel-cartao">${foto}<div class="rel-corpo">
              <div class="rel-linha"><span>${p ? p.nome : id}</span><b>${etiqueta}</b></div>
              <div class="rel-barra"><i class="rel-marca" style="left:${pos}%"></i></div>
              <div class="rel-pontas"><em>Inimigo</em><em>Amigo</em></div>
              ${lig}</div></div></li>`;
        }).join("") + `</ul>`
      : `<p class="vazio">Você ainda não conhece ninguém.</p>`;
  }
  if (qual === "inventario") {
    titulo = "Inventário";
    corpo = `<p class="peso-total">Capacidade de peso: <b>${pesoCarregado(estado)}/${estado.peso}</b></p>` +
      (estado.inventario.length
        ? `<ul class="lista-itens">` + estado.inventario.map(id => {
            const it = ITENS[id] || { nome: id, peso: 0 };
            const usar = it.usar ? `<button class="btn-ir" onclick="usarItem('${id}', ${estado.inventario.indexOf(id)})">usar</button>` : "";
            return `<li><span>${it.nome}</span><i>peso ${it.peso}</i>${usar}</li>`;
          }).join("") + `</ul>`
        : `<p class="vazio">Você não está carregando nada.</p>`) +
      `<p class="dica">O que não está aqui fica guardado no armário da Suíte 14.</p>`;
  }
  if (qual === "diario") {
    titulo = "Diário";
    const abertas = estado.marcadores.map(m => `<li><b>${AREAS[m.area] || m.area}:</b> ${m.texto}</li>`).join("");
    const feitas = DIARIO_MISSOES.filter(([f, v]) => estado.flags[f] === v).map(([, , t]) => `<li>${t}</li>`).join("");
    const estranhos = estado.flags.fragmentos || 0;
    corpo = `<h4>Em aberto</h4>` + (abertas ? `<ul class="lista-diario">${abertas}</ul>` : `<p class="vazio">Nada pendente no mapa agora.</p>`) +
      `<h4>Resolvido</h4>` + (feitas ? `<ul class="lista-diario feitas">${feitas}</ul>` : `<p class="vazio">Ainda nada.</p>`) +
      (estranhos ? `<h4>Coisas sem explicação</h4><p>Você anotou ${estranhos} ${estranhos === 1 ? "acontecimento" : "acontecimentos"} que não consegue explicar.</p>` : "") +
      `<h4>As regras da casa</h4><ul class="lista-diario"><li>Refeições: café 7h–9h, almoço 12h–14h, jantar 19h–21h.</li><li>Não circule pelos corredores entre 22h e 6h.</li><li>Não entre em áreas proibidas.</li></ul>`;
  }
  if (qual === "mapa") {
    titulo = "Mapa do Hotel";
    const podeIr = cenaEhHub(cenaAtual);
    corpo = estado.mapa.length
      ? `<ul class="lista-mapa">` + estado.mapa.map(id => {
          const marcas = estado.marcadores.filter(m => m.area === id);
          const aqui = estado.flags.lugar === id;
          const botao = podeIr && !aqui
            ? `<button class="btn-ir" onclick="irParaLugar('${id}')">ir</button>` : (aqui && podeIr ? `<i class="aqui">você está aqui</i>` : "");
          return `<li><span>${AREAS[id] || id}</span>` +
            marcas.map(m => `<i class="marcador">! ${m.texto}</i>`).join("") + botao + presencasDoLugar(id) + `</li>`;
        }).join("") + `</ul>` + (podeIr ? "" : `<p class="dica">Termine a conversa para poder andar pelo hotel.</p>`)
      : `<p class="vazio">Você ainda não tem um mapa.</p>`;
  }

  el.innerHTML = `<div class="painel-topo"><h3>${titulo}</h3>
    <button class="painel-fechar" onclick="fecharPainel()">fechar ✕</button></div>${corpo}`;
  el.querySelectorAll(".lista-social li").forEach(li => li.onclick = () => {
    const ja = li.classList.contains("aberto");
    el.querySelectorAll(".lista-social li.aberto").forEach(x => x.classList.remove("aberto"));
    if (!ja) li.classList.add("aberto");
  });
  el.classList.remove("oculto");
}

/* ----- transformar a narrativa em BLOCOS (narração + falas) -----
 * Cada item de "narrativa" pode ser:
 *   - uma string                     -> texto narrado
 *   - ""                             -> quebra de parágrafo
 *   - {quem, texto}                  -> fala de um personagem (com quadradinho)
 *   - {texto}                        -> narração (útil junto com "se")
 *   - {estilo, texto}                -> bilhete | pensamento | sistema
 *   - {item: "id"}                   -> "Item recebido: ..." (e entra no inventário)
 * Qualquer item de objeto aceita  "se": {...}  -> só aparece se a condição valer.
 * {nome} e {sobrenome} são trocados pelo nome do jogador.
 *
 * Devolve um ARRAY de blocos de HTML — um por parágrafo/fala — para
 * revelar um de cada vez (estilo "caixa de diálogo" de RPG).
 */
function montarBlocosNarrativa(linhas) {
  const blocos = [];
  const acoes = [];          // acoes[i] = efeitos que acontecem quando o bloco i APARECE
  let acaoPend = [];         // efeitos das linhas do bloco que ainda está sendo montado
  let paragrafoAtual = [];   // narração acumulada
  let falaAtual = null;      // { quem, paragrafos: [] }

  function empurrar(html) {
    blocos.push(html);
    acoes[blocos.length - 1] = acaoPend;
    acaoPend = [];
  }
  function fecharParagrafo() {
    if (paragrafoAtual.length) {
      const texto = paragrafoAtual.join(" ");
      // letra grande (capitular) só em parágrafos longos
      empurrar(`<p class="${texto.length > 140 ? "longo" : "curto"}">${texto}</p>`);
      paragrafoAtual = [];
    }
  }
  function fecharFala() {
    if (falaAtual) {
      empurrar(montarBlocoDeFala(falaAtual.quem, falaAtual.paragrafos));
      falaAtual = null;
    }
  }
  // quem fala passa a ser "conhecido" (painel Social) no momento em que aparece
  const NAO_CONHECIVEIS = ["thiago", "desconhecida"];

  // só o que vale para o estado atual (campo "se")
  linhas.filter(l => typeof l === "string" || condicaoSe(estado, l.se)).forEach(linha => {
    if (typeof linha === "object" && linha !== null) {
      if (linha.quem) {
        // fala: se for a MESMA pessoa de antes, empilha no mesmo quadradinho
        fecharParagrafo();
        if (falaAtual && falaAtual.quem === linha.quem) {
          falaAtual.paragrafos.push(substituirNome(linha.texto));
        } else {
          fecharFala();
          falaAtual = { quem: linha.quem, paragrafos: [substituirNome(linha.texto)] };
        }
        if (!NAO_CONHECIVEIS.includes(linha.quem)) {
          acaoPend.push({ conhece: [linha.quem], hud: ["social"] });
        }
        if (linha.ao_mostrar) acaoPend.push(linha.ao_mostrar);
      } else if (linha.item) {
        fecharParagrafo(); fecharFala();
        const it = ITENS[linha.item] || { nome: linha.item };
        acaoPend.push({ itens: [linha.item], hud: ["inventario"] });
        if (linha.ao_mostrar) acaoPend.push(linha.ao_mostrar);
        empurrar(`<p class="estilo-item">Item recebido: <b>${it.nome}</b></p>`);
      } else if (linha.estilo) {
        fecharParagrafo(); fecharFala();
        const t = substituirNome(linha.texto);
        if (linha.ao_mostrar) acaoPend.push(linha.ao_mostrar);
        empurrar(linha.estilo === "sistema"
          ? `<div class="estilo-sistema"><p>${t}</p></div>`
          : `<p class="estilo-${linha.estilo}">${t}</p>`);
      } else {
        fecharFala();
        paragrafoAtual.push(substituirNome(linha.texto));
        if (linha.ao_mostrar) acaoPend.push(linha.ao_mostrar);
      }
    } else if (linha === "") {
      fecharParagrafo();
      fecharFala();
    } else {
      fecharFala();
      paragrafoAtual.push(substituirNome(linha));
    }
  });
  fecharParagrafo();
  fecharFala();
  blocos.acoes = acoes;
  return blocos;
}

/** Versão "tudo de uma vez" (usada pelo espelho: cena curta com interação própria). */
function montarNarrativa(linhas) {
  return montarBlocosNarrativa(linhas).join("");
}

/** Monta o quadradinho + um ou mais parágrafos de fala do mesmo personagem. */
function montarBlocoDeFala(quemId, paragrafos) {
  const p = PERSONAGENS[quemId];
  const nome = p ? p.nome : quemId;
  const retratoHtml = (p && p.retrato)
    ? `<img src="${p.retrato}" alt="${nome}">`
    : `<span class="interrogacao">?</span>`;
  const textoHtml = paragrafos.map(t => `<p class="fala-texto">${t}</p>`).join("");

  return `<div class="fala">
    <div class="avatar" title="${nome}">
      ${retratoHtml}
      <span class="avatar-nome">${nome}</span>
    </div>
    <div class="fala-textos">${textoHtml}</div>
  </div>`;
}

/** Troca {nome} e {sobrenome} pelos do jogador. */
function substituirNome(texto) {
  return texto
    .replace(/\{nome\}/g, estado.flags.nome || "Thiago")
    .replace(/\{sobrenome\}/g, estado.flags.sobrenome || "");
}

/* ----- imagem de fundo da cena -----
 * Cada cena pode ter "fundo": "hall" (arquivo img/fundos/hall.jpg) ou null (sem imagem).
 * A imagem troca com um desvanecer suave. Se o arquivo não existir, fica só o preto. */
let fundoAtual = null;
// Lugares que têm uma versão de DIA (arquivo NOME_dia.jpg). De manhã e à tarde o jogo usa
// essa versão; à noite e de madrugada usa a normal. Se o arquivo de dia não existir, usa a normal.
const FUNDOS_COM_DIA = ["suite14", "corredor"];
function pintarFundo(nome) {
  if (nome === undefined) return;
  const arquivo = (nome && FUNDOS_COM_DIA.includes(nome) && ehDeDia(estado)) ? nome + "_dia" : nome;
  if (arquivo === fundoAtual) return;
  fundoAtual = arquivo;
  const el = document.getElementById("fundo");
  if (!el) return;
  el.classList.remove("visivel");
  const mostrar = (nomeArq) => setTimeout(() => {
    if (fundoAtual !== arquivo) return;
    el.style.backgroundImage = nomeArq ? `url("img/fundos/${nomeArq}.jpg")` : "none";
    if (nomeArq) el.classList.add("visivel");
  }, 350);
  if (arquivo && arquivo !== nome) {
    // versão de dia: confere se o arquivo existe; se não, usa a normal
    const teste = new Image();
    teste.onload = () => mostrar(arquivo);
    teste.onerror = () => mostrar(nome);
    teste.src = `img/fundos/${arquivo}.jpg`;
  } else mostrar(arquivo);
}

/* ----- mostrar uma cena na tela ----- */
function mostrarCena(id, restaurando = false) {
  if (id === "@hub") id = "hub_" + (estado.flags.lugar || "suite14");   // volta para o lugar onde Thiago está
  cenaAtual = id;
  const cena = CENAS[id];
  const palco = document.getElementById("palco");

  // O que acontece ao CHEGAR nesta cena (campo "chegada" no JSON): tempo que
  // passa, flags, hud... Tudo o que o "efeitos" de uma opção aceita.
  // Se a cena só está sendo recarregada de um save, não aplica de novo.
  if (cena && !restaurando) {
    if (cena.chegada) aplicarEfeitos(estado, cena.chegada);
    // conversar e agir também gasta tempo: cenas de história (fora dos lugares do mapa)
    // que não declaram tempo próprio passam 2 minutos — só depois do tutorial da Fome.
    const ch = cena.chegada || {};
    if (estado.flags.fome_ativa && !cena.tipo && !(cena.dados && cena.dados.hub) && !ch.tempo && !ch.ate) {
      avancarTempo(estado, TEMPO_POR_CENA);
    }
  }
  pintarStatus();
  window.scrollTo && window.scrollTo(0, 0);

  if (!cena) {
    palco.innerHTML = `<div class="cena"><p>[erro] cena '${id}' não encontrada.</p></div>`;
    return;
  }

  pintarFundo(cena.fundo);
  if (cena.dados && cena.dados.hub) autoSalvar();       // salvamento automático nos lugares do mapa

  // cenas especiais
  if (cena.tipo === "espelho") return mostrarEspelho(cena);
  if (cena.tipo === "tracos") return mostrarTracos(cena);
  if (cena.tipo === "selecao") return mostrarSelecao(cena);
  if (cena.tipo === "combate") return mostrarCombate(cena);

  // sorteio: escolhe um destino ao acaso (opção = id simples ou {destino, efeitos})
  if (cena.tipo === "sorteio") {
    const opcoes = cena.dados.opcoes;
    const sorteado = opcoes[Math.floor(Math.random() * opcoes.length)];
    if (typeof sorteado === "object") {
      aplicarEfeitos(estado, sorteado.efeitos);
      mostrarCena(sorteado.destino);
    } else {
      mostrarCena(sorteado);
    }
    return;
  }
  // condicional: decide o destino sozinha olhando uma flag
  if (cena.tipo === "condicional") {
    const valor = valorDeFlag(estado, cena.dados.flag);      // aceita flags virtuais (@baile, @hora...)
    mostrarCena(cena.dados.casos[valor] || cena.dados.padrao);
    return;
  }

  // cena normal: narrativa em blocos + escolhas
  const ehFinal = cena.dados && cena.dados.final;
  const blocos = montarBlocosNarrativa(cena.narrativa);
  avancarLeitura(cena, blocos, 0, ehFinal);
}

/* ----- leitura em blocos (estilo "caixa de diálogo" de RPG clássico) -----
 * Mostra UM bloco por vez. Ao clicar em "continuar", o atual some e o
 * próximo aparece. No último bloco aparecem as escolhas (ou o botão de
 * seguir, se a cena tem só "destino_auto"; ou o recomeçar, se for final). */
function avancarLeitura(cena, blocos, indice, ehFinal) {
  const palco = document.getElementById("palco");
  // itens, pessoas conhecidas etc. só valem a partir do momento em que o bloco aparece
  const acaoDoBloco = blocos.acoes && blocos.acoes[indice];
  if (acaoDoBloco && acaoDoBloco.length) {
    acaoDoBloco.forEach(ef => aplicarEfeitos(estado, ef));
    pintarStatus();
  }
  const textoAtual = blocos[indice] || "";
  const ehUltimoBloco = indice >= blocos.length - 1;
  const classe = `cena ${cena.classe || ""} ${ehFinal ? "final" : ""}`;

  let html = `<div class="${classe}">
                <div class="narrativa">${textoAtual}</div>`;

  if (!ehUltimoBloco) {
    html += `<div class="avancar">
               <button class="btn-avancar" id="btn-avancar">continuar ▼</button>
             </div></div>`;
    palco.innerHTML = html;
    document.getElementById("btn-avancar").onclick =
      () => avancarLeitura(cena, blocos, indice + 1, ehFinal);
    return;
  }

  // último bloco
  if (ehFinal) {
    let extra = "";
    if (cena.dados.mostrar_tempo) {
      const t = resumoTempo(estado);
      const partes = [];
      if (t.dias) partes.push(`${t.dias} dia${t.dias > 1 ? "s" : ""}`);
      if (t.horas || !t.dias) partes.push(`${t.horas} hora${t.horas === 1 ? "" : "s"}`);
      extra = `<p class="tempo-final">Tempo no hotel: ${partes.join(" e ")} — ${t.noites} noite${t.noites === 1 ? "" : "s"} vivida${t.noites === 1 ? "" : "s"}.</p>`;
    }
    html += `${extra}<div class="escolhas">
               <button class="escolha" onclick="reiniciar()">— recomeçar —</button>
             </div></div>`;
    palco.innerHTML = html;
    return;
  }

  const visiveis = (cena.opcoes || []).filter(op =>
    checarRequisitos(estado, op.requisitos) && condicaoSe(estado, op.se));

  if (!visiveis.length && cena.destino_auto) {
    html += `<div class="avancar">
               <button class="btn-avancar" id="btn-seguir">continuar ▼</button>
             </div></div>`;
    palco.innerHTML = html;
    document.getElementById("btn-seguir").onclick = () => {
      if (cena.efeitos_saida) aplicarEfeitos(estado, cena.efeitos_saida);
      mostrarCena(cena.destino_auto);
    };
    return;
  }

  html += `<div class="escolhas">`;
  visiveis.forEach((op, i) => {
    const risco = op.teste ? `<span class="risco">⚄ risco</span>` : "";
    html += `<button class="escolha" data-i="${i}">${substituirNome(op.texto)}${risco}</button>`;
  });
  html += `</div></div>`;
  palco.innerHTML = html;

  palco.querySelectorAll(".escolha").forEach(botao => {
    botao.addEventListener("click", () => escolher(visiveis[+botao.dataset.i]));
  });
}

/* ----- o que acontece quando o jogador clica numa escolha ----- */
function escolher(op) {
  // escolha com teste de atributo (pode dar certo ou errado)
  if (op.teste) {
    const resultado = rolarTeste(estado, op.teste);
    const ramo = resultado.passou ? op.sucesso : op.falha;
    aplicarEfeitos(estado, ramo.efeitos);
    pintarStatus();
    const palco = document.getElementById("palco");
    palco.insertAdjacentHTML("afterbegin",
      `<div class="cena" style="animation:none">
         <p class="aviso-teste">Teste de ${op.teste.atributo}: ${resultado.categoria}</p>
       </div>`);
    setTimeout(() => mostrarCena(ramo.destino), 900);
    return;
  }
  // escolha simples
  aplicarEfeitos(estado, op.efeitos);
  if (op.destino === "@mapa") { pintarStatus(); alternarPainelAberto("mapa"); return; }
  mostrarCena(op.destino);
}

/* ----- cena especial: o espelho (distribuir os atributos) -----
 * Regras (em "dados" da cena, com estes padrões):
 *   base 50 · pontos 30 · passo 10 (blocos) · máximo 80 na criação.
 * O jogador pode ir e voltar, mas só confirma quando gastar tudo. */
function mostrarEspelho(cena) {
  const palco = document.getElementById("palco");
  const d = cena.dados || {};
  const TOTAL = d.pontos ?? 30;
  const PASSO = d.passo ?? 10;
  const MAXIMO = d.max ?? 80;
  let pontos = TOTAL;

  // valor de entrada = "piso": os pontos do espelho nunca descem abaixo dele
  const piso = {};
  ATRIBUTOS.forEach(attr => { piso[attr] = estado[attr]; });

  function desenhar() {
    let html = `<div class="cena">
      <div class="narrativa">${montarNarrativa(cena.narrativa)}</div>
      <div class="espelho">
        <h3>Quem é você</h3>
        <p class="restam">pontos a distribuir: <b>${pontos}</b> <span class="dica-inline">(de ${PASSO} em ${PASSO}, máximo ${MAXIMO})</span></p>`;

    ATRIBUTOS.forEach(attr => {
      const noMinimo = estado[attr] <= piso[attr];
      const semPontos = pontos < PASSO || estado[attr] + PASSO > MAXIMO;
      html += `<div class="attr" title="${ATRIBUTO_DICA[attr]}">
        <span class="nome">${ATRIBUTO_ROTULO[attr]}<small>${ATRIBUTO_DICA[attr]}</small></span>
        <button class="pill" data-menos="${attr}" ${noMinimo ? "disabled" : ""}>−</button>
        <span class="n">${estado[attr]}</span>
        <button class="pill" data-mais="${attr}" ${semPontos ? "disabled" : ""}>+</button>
      </div>`;
    });

    html += `<button class="confirmar" ${pontos !== 0 ? "disabled" : ""}>Confirmar</button>
      </div></div>`;
    palco.innerHTML = html;

    palco.querySelectorAll("[data-mais]").forEach(b => b.onclick = () => {
      const attr = b.dataset.mais;
      if (pontos >= PASSO && estado[attr] + PASSO <= MAXIMO) {
        estado[attr] += PASSO; pontos -= PASSO; desenhar();
      }
    });
    palco.querySelectorAll("[data-menos]").forEach(b => b.onclick = () => {
      const attr = b.dataset.menos;
      if (estado[attr] > piso[attr]) { estado[attr] -= PASSO; pontos += PASSO; desenhar(); }
    });
    palco.querySelector(".confirmar").onclick = () => {
      if (pontos === 0) mostrarCena(cena.destino_auto);
    };
  }

  desenhar();
}

/* ----- cena especial: o sonho de voar (2 virtudes + 1 vício) -----
 * Três sub-passos, na mesma cena:
 *   1) escolhe 2 VIRTUDES (de VIRTUDES em tracos.js)
 *   2) uma frase de transição ("perfeito demais...")
 *   3) escolhe 1 VÍCIO (de VICIOS em tracos.js)
 * Ao terminar, guarda tudo em estado.tracos e segue para destino_auto.
 */
function mostrarTracos(cena) {
  const palco = document.getElementById("palco");
  const QTD_VIRTUDES = (cena.dados && cena.dados.virtudes) || 2;
  const QTD_VICIOS = (cena.dados && cena.dados.vicios) || 1;
  const virtudesEscolhidas = [];
  let vicioEscolhido = null;

  function desenharVirtudes() {
    let html = `<div class="cena">
      <div class="narrativa">${montarNarrativa(cena.narrativa)}</div>
      <div class="tracos">
        <h3>Escolha ${QTD_VIRTUDES} virtudes</h3>
        <div class="traco-lista">`;
    VIRTUDES.forEach(v => {
      const marcado = virtudesEscolhidas.includes(v.id);
      const travado = !marcado && virtudesEscolhidas.length >= QTD_VIRTUDES;
      html += `<button class="traco-opcao ${marcado ? "selecionado" : ""}"
                 data-id="${v.id}" ${travado ? "disabled" : ""}>
                 <span class="traco-nome">${v.nome}</span>
                 <span class="traco-desc">${v.descricao}</span>
               </button>`;
    });
    html += `</div>
        <button class="confirmar" ${virtudesEscolhidas.length !== QTD_VIRTUDES ? "disabled" : ""}>Confirmar</button>
      </div></div>`;
    palco.innerHTML = html;

    palco.querySelectorAll("[data-id]").forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      const i = virtudesEscolhidas.indexOf(id);
      if (i >= 0) {
        virtudesEscolhidas.splice(i, 1);
      } else if (virtudesEscolhidas.length < QTD_VIRTUDES) {
        virtudesEscolhidas.push(id);
      }
      desenharVirtudes();
    });
    palco.querySelector(".confirmar").onclick = () => {
      if (virtudesEscolhidas.length === QTD_VIRTUDES) desenharTransicao();
    };
  }

  function desenharTransicao() {
    const html = `<div class="cena">
      <div class="narrativa"><p>Perfeito. Perfeito demais. Nenhum humano é perfeito.</p></div>
      <div class="avancar">
        <button class="btn-avancar" id="btn-avancar-tracos">continuar ▼</button>
      </div></div>`;
    palco.innerHTML = html;
    document.getElementById("btn-avancar-tracos").onclick = desenharVicios;
  }

  function desenharVicios() {
    let html = `<div class="cena">
      <div class="tracos">
        <h3>Escolha ${QTD_VICIOS} vício</h3>
        <div class="traco-lista">`;
    VICIOS.forEach(v => {
      const marcado = vicioEscolhido === v.id;
      html += `<button class="traco-opcao ${marcado ? "selecionado" : ""}" data-id="${v.id}">
                 <span class="traco-nome">${v.nome}</span>
                 <span class="traco-desc">${v.descricao}</span>
               </button>`;
    });
    html += `</div>
        <button class="confirmar" ${!vicioEscolhido ? "disabled" : ""}>Confirmar</button>
      </div></div>`;
    palco.innerHTML = html;

    palco.querySelectorAll("[data-id]").forEach(b => b.onclick = () => {
      vicioEscolhido = b.dataset.id;
      desenharVicios();
    });
    palco.querySelector(".confirmar").onclick = () => {
      if (vicioEscolhido) {
        estado.tracos = { virtudes: virtudesEscolhidas.slice(), vicio: vicioEscolhido };
        mostrarCena(cena.destino_auto);
      }
    };
  }

  desenharVirtudes();
}

/* ----- salvar / continuar / recomeçar (gaveta do navegador — rápido) -----
 * Dois lugares: "hotel_save" (botão Salvar) e "hotel_auto" (automático, toda vez
 * que Thiago chega a um lugar do mapa). Carregar usa o mais recente. */
/* GERACAO_SAVE: sobe quando uma atualização muda a história tanto que saves antigos
 * não fazem mais sentido (v1.6.5: Ato 1 refeito até a porta do Baile). Save de geração
 * antiga é apagado ao abrir o jogo e a pessoa recomeça do início. */
const GERACAO_SAVE = 2;
function limparSavesAntigos() {
  let apagou = false;
  ["hotel_save", "hotel_auto"].forEach(chave => {
    try {
      const d = JSON.parse(localStorage.getItem(chave));
      if (d && d.geracao !== GERACAO_SAVE) { localStorage.removeItem(chave); apagou = true; }
    } catch (e) { try { localStorage.removeItem(chave); } catch (e2) {} }
  });
  return apagou;
}
function lerSave(chave) {
  try { const d = JSON.parse(localStorage.getItem(chave)); return (d && d.estado && d.cenaAtual && d.geracao === GERACAO_SAVE) ? d : null; }
  catch (e) { return null; }
}
function ultimoSave() {
  const a = lerSave("hotel_save"), b = lerSave("hotel_auto");
  if (a && b) return (b.quando || 0) > (a.quando || 0) ? b : a;
  return a || b;
}
function descreverSave(d) {
  if (!d) return "nenhum save encontrado";
  const nome = (d.estado.flags && d.estado.flags.nome) || "Thiago";
  let quando = "";
  if (d.quando) { const dt = new Date(d.quando); quando = " · salvo " + dt.toLocaleDateString("pt-BR") + " " + dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); }
  return nome + ", dia " + (diaAtual(d.estado) || 1) + quando;
}
function salvar() {
  try {
    localStorage.setItem("hotel_save", JSON.stringify({ estado, cenaAtual, quando: Date.now(), geracao: GERACAO_SAVE }));
    aviso("jogo salvo (neste computador)");
  } catch (e) { aviso("não foi possível salvar aqui"); }
}
function autoSalvar() {
  try {
    localStorage.setItem("hotel_auto", JSON.stringify({ estado, cenaAtual, quando: Date.now(), geracao: GERACAO_SAVE }));
    const ind = document.getElementById("salvo-ind");
    if (ind) { ind.classList.add("ligado"); clearTimeout(autoSalvar._t); autoSalvar._t = setTimeout(() => ind.classList.remove("ligado"), 1800); }
  } catch (e) {}
}
function continuar() {
  const dados = ultimoSave();
  if (!dados) { aviso("nenhum jogo salvo"); return false; }
  try {
    estado = migrarEstado(dados.estado);
    esconderTitulo();
    mostrarCena(dados.cenaAtual, true);
    return true;
  } catch (e) { aviso("não consegui carregar este save"); return false; }
}
function reiniciar() {
  estado = novoEstado();
  fecharPainel();
  esconderTitulo();
  mostrarCena(INICIO);
}

/* ----- exportar / importar save como ARQUIVO de verdade ----- */
// Gera um arquivo .json de verdade e manda o navegador baixá-lo.
// Esse arquivo é independente do navegador: pode ser copiado, enviado,
// guardado em outro lugar, e usado para continuar em qualquer computador.
function exportarSave() {
  const nome = (estado.flags && estado.flags.nome) ? estado.flags.nome : "jogo";
  const dados = JSON.stringify({ estado, cenaAtual, geracao: GERACAO_SAVE }, null, 2);
  const blob = new Blob([dados], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const dataHoje = new Date().toISOString().slice(0, 10);
  const link = document.createElement("a");
  link.href = url;
  link.download = `hotel_save_${nome}_${dataHoje}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  aviso("arquivo de save baixado");
}

// Abre o seletor de arquivos do sistema e carrega um save de volta.
function importarSave() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json";
  input.onchange = () => {
    const arquivo = input.files[0];
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = () => {
      try {
        const dados = JSON.parse(leitor.result);
        if (!dados.estado || !dados.cenaAtual) throw new Error("arquivo inválido");
        if (dados.geracao !== GERACAO_SAVE) { aviso("este save é de uma versão antiga e não funciona mais. Comece de novo."); return; }
        estado = migrarEstado(dados.estado);
        esconderTitulo();
        mostrarCena(dados.cenaAtual, true);
        aviso("save carregado");
      } catch (e) {
        aviso("este arquivo não é um save válido");
      }
    };
    leitor.readAsText(arquivo);
  };
  input.click();
}

/* ----- avisinho flutuante no rodapé ----- */
function aviso(texto) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = texto;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1600);
}


/* ============================================================
 * NAVEGAÇÃO PELO MAPA
 * ------------------------------------------------------------
 * O mapa é um menu de lugares. Cada lugar tem uma cena-base ("hub_<lugar>",
 * com "dados": {"hub": true}). Tocar em "ir" gasta tempo, confere as regras do
 * hotel (noite proibida), as emergências do corpo (fome, cansaço) e, de vez
 * em quando, sorteia uma peça do Homem Invisível. Depois mostra o lugar.
 * Lugares secretos NÃO entram no mapa: abrem por opções dentro das cenas.
 * ============================================================ */
function cenaEhHub(id) {
  const c = CENAS[id];
  return !!(c && c.dados && c.dados.hub);
}
function alternarPainelAberto(qual) {   // abre (não fecha) um painel
  painelAberto = qual;
  desenharPainel(qual);
}

function irParaLugar(id) {
  fecharPainel();
  // saiu do bar tonto ou bêbado: o Homem Invisível aproveita (cena "alcool_ataque")
  if ((estado.flags.alcool || 0) >= 10 && estado.flags.lugar === "bar" && id !== "bar") {
    return mostrarCena("alcool_ataque");
  }
  // regra do hotel: ninguém circula de 22h às 6h
  if (valorDeFlag(estado, "@noite") && id !== "suite14" && !estado.flags.noite_livre) {
    aplicarEfeitos(estado, { barras: { suspeita: 15 }, tempo: 5 });
    pintarStatus();
    return mostrarCena("regra_noite");
  }
  aplicarEfeitos(estado, { tempo: TEMPO_VIAGEM[id] || TEMPO_VIAGEM.padrao });
  estado.flags.lugar = id;
  pintarStatus();

  liberarPorRegras();
  // o corpo pede socorro (fome, cansaço)?
  const critica = situacaoCritica(estado);
  if (critica) {
    if (critica === "alucinacao") estado.flags.alucinou_bloco = Math.floor(estado.minutos / 180);
    return mostrarCena(critica);
  }
  // o Homem Invisível aprontou algo no caminho?
  const evento = sortearEventoInvisivel(id);
  if (evento) return mostrarCena(evento);

  // eventos do dia seguinte (ex.: aviso no alto-falante depois do ataque)
  if (estado.flags.clinica_ataque && !estado.flags.alto_falante) {
    estado.flags.alto_falante = true;
    return mostrarCena("alto_falante");
  }
  mostrarCena("hub_" + id);
}

/** Procura uma travessura do Homem Invisível para este lugar (ou nenhuma). */
function sortearEventoInvisivel(area) {
  if (!estado.flags.invisivel_ativo) return null;
  estado.flags.viagens_desde_evento = (estado.flags.viagens_desde_evento || 0) + 1;
  if (estado.flags.viagens_desde_evento < 3) return null;     // pelo menos 2 viagens sossegadas
  if (Math.random() > 0.45) return null;
  const pool = Object.values(CENAS).filter(c => {
    const ev = c.dados && c.dados.evento_invisivel;
    return ev && !estado.flags["ev_" + c.id]
      && (!ev.areas || ev.areas.includes(area)) && condicaoSe(estado, ev.se);
  });
  if (!pool.length) return null;
  const escolhida = pool[Math.floor(Math.random() * pool.length)];
  estado.flags["ev_" + escolhida.id] = true;
  estado.flags.viagens_desde_evento = 0;
  return escolhida.id;
}

/** Usa um item do inventário (comer, beber). */
function usarItem(id) {
  const it = ITENS[id];
  if (!it || !it.usar) return;
  aplicarEfeitos(estado, it.usar);
  estado.inventario = estado.inventario.filter(x => x !== id);
  pintarStatus();
  const palco = document.getElementById("palco");
  palco.insertAdjacentHTML("afterbegin",
    `<div class="cena" style="animation:none"><p class="aviso-teste">${it.usar.texto || ""}</p></div>`);
}


/* ----- cena de SELEÇÃO (ex.: estoque): sorteia N objetos do catálogo e o jogador escolhe K -----
 * dados: { catalogo:[{id,nome,estilo}], sortear:10, sortear_extra:{flag,valor,mais},
 *          escolher:6, destino:"cena", flag_sorteio:"x", prefixo:"dec_" , flag_estilo:"decoracao_estilo" }
 * Guarda o sorteio numa flag (continua o mesmo se o jogador sair e voltar),
 * liga uma flag "<prefixo><id>" para cada escolhido e a flag do estilo dominante. */
function mostrarSelecao(cena) {
  const palco = document.getElementById("palco");
  const d = cena.dados;
  let total = d.sortear;
  if (d.sortear_extra && estado.flags[d.sortear_extra.flag] === d.sortear_extra.valor) total += d.sortear_extra.mais;
  if (!Array.isArray(estado.flags[d.flag_sorteio]) || estado.flags[d.flag_sorteio].length !== total) {
    const emb = d.catalogo.map(x => x.id).sort(() => Math.random() - 0.5);
    estado.flags[d.flag_sorteio] = emb.slice(0, total);
  }
  const ofertados = d.catalogo.filter(x => estado.flags[d.flag_sorteio].includes(x.id));
  const marcados = new Set();

  function desenhar() {
    const lista = ofertados.map(x => `<button class="sel-item ${marcados.has(x.id) ? "marcado" : ""}" data-id="${x.id}">${x.nome}</button>`).join("");
    palco.innerHTML = `<div class="cena">
      <div class="narrativa">${montarNarrativa(cena.narrativa)}</div>
      <div class="selecao"><p class="restam">escolhidos: <b>${marcados.size}</b> de ${d.escolher}</p>
        <div class="sel-grade">${lista}</div>
        <button class="confirmar" ${marcados.size !== d.escolher ? "disabled" : ""}>Levar estas peças</button></div></div>`;
    palco.querySelectorAll(".sel-item").forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      if (marcados.has(id)) marcados.delete(id);
      else if (marcados.size < d.escolher) marcados.add(id);
      desenhar();
    });
    palco.querySelector(".confirmar").onclick = () => {
      const cont = {};
      marcados.forEach(id => {
        estado.flags[d.prefixo + id] = true;
        const est = ofertados.find(x => x.id === id).estilo;
        cont[est] = (cont[est] || 0) + 1;
      });
      const ordenado = Object.entries(cont).sort((a, b) => b[1] - a[1]);
      estado.flags[d.flag_estilo] = (ordenado[0][1] >= 3) ? ordenado[0][0] : "improvisado";
      aplicarEfeitos(estado, d.efeitos);
      pintarStatus();
      mostrarCena(d.destino);
    };
  }
  desenhar();
}


/** Liberações automáticas do mapa (regras que não pertencem a uma cena só). */
function liberarPorRegras() {
  if (valorDeFlag(estado, "@propostas") && !estado.flags.liberou_bar) {
    estado.flags.liberou_bar = true;
    if (!estado.mapa.includes("bar")) estado.mapa.push("bar");
    estado.marcadores.push({ area: "bar", texto: "Há movimento no bar" });
    if (estado.flags.eug_estado === undefined) estado.marcadores.push({ area: "refeitorio", texto: "Uma senhora de avental" });
    if (estado.flags.morte_estado === undefined) estado.marcadores.push({ area: "refeitorio", texto: "Uma moça de preto" });
  }
  // Arthur: some do mapa até as duas condições valerem juntas; depois aparece e nunca mais some
  if (valorDeFlag(estado, "@arthur") && !estado.flags.liberou_arthur) {
    estado.flags.liberou_arthur = true;
    estado.marcadores.push({ area: "biblioteca", texto: "Arthur quer mostrar algo" });
  }
  // Jehan: só à noite (19h às 22h), depois do Vestido (e de Arthur, se ele foi liberado)
  if (valorDeFlag(estado, "@jehan") && !estado.flags.liberou_jehan) {
    estado.flags.liberou_jehan = true;
    estado.marcadores.push({ area: "bar", texto: "O barman (à noite)" });
  }
}


/* ============================================================
 * COMBATE  (cena do tipo "combate")
 * ------------------------------------------------------------
 * dados.combate = {
 *   inimigo: { nome, retrato (id em PERSONAGENS), vida, dano: [min, max] },
 *   intro: "texto",
 *   roteiro: "derrota"  -> luta impossível de vencer: acaba depois de N rodadas (rodadas_derrota)
 *            "livre"    -> luta normal: vence quem zerar a vida do outro
 *   piso: vida mínima do Thiago (ele nunca morre na luta, no máximo fica no chão)
 *   vitoria, derrota, fuga (opcional): cenas de destino
 * }
 * Ações: Atacar (Força), Defender, Esquivar (Agilidade), Recuar (só se houver "fuga").
 * Virtudes e vícios mudam um pouco o resultado: Corajoso, Prudente, Covarde, Impulsivo, Determinado.
 * ============================================================ */
function mostrarCombate(cena) {
  const palco = document.getElementById("palco");
  const cb = cena.dados.combate;
  const ini = cb.inimigo;
  const virtudes = (estado.tracos && estado.tracos.virtudes) || [];
  const vicio = estado.tracos && estado.tracos.vicio;
  const piso = cb.piso !== undefined ? cb.piso : 5;
  const ehRoteiro = cb.roteiro === "derrota";
  let vidaIni = ini.vida, rodada = 0, fim = null;
  let log = [cb.intro || ""];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const chance = p => Math.random() * 100 < p;

  function dano() {   // dano do Thiago
    let d = rnd(9, 15) + Math.floor((estado.forca - 50) / 10) * 2;
    if (virtudes.includes("corajoso")) d += 3;
    if (virtudes.includes("determinado")) d += 1;
    if (vicio === "covarde") d -= 3;
    if (vicio === "impulsivo") d += 2;
    return Math.max(4, d);
  }
  function danoRecebido(defendeu) {
    let d = rnd(ini.dano[0], ini.dano[1]);
    if (defendeu) d = Math.round(d * (virtudes.includes("prudente") ? 0.3 : 0.5));
    if (vicio === "impulsivo") d += 2;
    return d;
  }
  const retrato = (PERSONAGENS[ini.retrato] && PERSONAGENS[ini.retrato].retrato) || "";

  function desenhar() {
    const pctIni = Math.max(0, Math.round(100 * vidaIni / ini.vida));
    const verIni = ehRoteiro ? 100 : pctIni;      // no combate impossível a barra dele quase não desce
    const linhas = log.slice(-4).map(l => `<p>${l}</p>`).join("");
    let botoes = "";
    if (!fim) {
      botoes = `<button class="escolha" data-acao="atacar">⚔ Atacar</button>
                <button class="escolha" data-acao="defender">🛡 Defender (recebe menos dano)</button>
                <button class="escolha" data-acao="esquivar">💨 Esquivar (depende da Agilidade)</button>
                ${cb.fuga ? `<button class="escolha" data-acao="recuar">↩ Recuar</button>` : ""}`;
    } else {
      botoes = `<button class="escolha" data-acao="seguir">continuar ▼</button>`;
    }
    palco.innerHTML = `<div class="cena combate">
      <div class="cb-topo">
        ${retrato ? `<img class="cb-retrato" src="${retrato}" alt="${ini.nome}">` : ""}
        <div class="cb-info">
          <b>${ini.nome}</b>
          <div class="cb-barra inimigo"><i style="width:${verIni}%"></i></div>
          <span class="cb-rotulo">Você: ${estado.vida} de vida</span>
          <div class="cb-barra voce"><i style="width:${estado.vida}%"></i></div>
        </div>
      </div>
      <div class="cb-log">${linhas}</div>
      <div class="escolhas">${botoes}</div>
    </div>`;
    palco.querySelectorAll(".escolha").forEach(b => b.onclick = () => acao(b.dataset.acao));
  }

  function acao(tipo) {
    if (tipo === "seguir") return mostrarCena(fim);
    rodada++;
    let defendeu = false, esquivou = false;
    avancarTempo(estado, 1);
    if (tipo === "atacar") {
      const chanceAcerto = 62 + (estado.agilidade - 50) / 2 + (estado.sorte - 50) / 5;
      if (chance(chanceAcerto)) {
        const d = dano();
        vidaIni -= ehRoteiro ? 0 : d;
        log.push(ehRoteiro ? `Seu golpe acerta, mas mal arranha as escamas dele.` : `Você acerta o golpe (-${d}).`);
      } else log.push("Seu golpe pega no ar.");
    } else if (tipo === "defender") {
      defendeu = true;
      log.push("Você levanta os braços e se encolhe, esperando o impacto.");
    } else if (tipo === "esquivar") {
      const chanceEsq = 42 + (estado.agilidade - 50) + (estado.sorte - 50) / 5;
      if (chance(chanceEsq)) { esquivou = true; log.push("Você se joga de lado. O golpe passa raspando."); }
      else log.push("Você tenta desviar, mas tropeça.");
    } else if (tipo === "recuar") {
      if (chance(45 + (estado.agilidade - 50))) { fim = cb.fuga; log.push("Você recua e consegue escapar."); return desenhar(); }
      log.push("Você tenta recuar, mas ele corta o seu caminho.");
    }
    // vitória?
    if (!ehRoteiro && vidaIni <= 0) { log.push(`${ini.nome} cambaleia e cai.`); fim = cb.vitoria; return finalizar(); }
    // contra-ataque
    if (!esquivou) {
      const d = danoRecebido(defendeu);
      const novo = Math.max(piso, estado.vida - d);
      const real = estado.vida - novo;
      estado.vida = novo;
      estado.sanidade = Math.max(0, estado.sanidade - 1);
      log.push(real > 0 ? `${ini.nome} acerta você (-${real}).` : `${ini.nome} avança, mas você já está no limite.`);
    }
    if (ehRoteiro && rodada >= (cb.rodadas_derrota || 3)) { fim = cb.derrota; return finalizar(); }
    if (estado.vida <= piso) { fim = cb.derrota; return finalizar(); }
    pintarStatus(); desenhar();
  }
  function finalizar() { pintarStatus(); desenhar(); }

  pintarStatus();
  desenhar();
}
