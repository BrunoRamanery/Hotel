// Testa o trecho novo (v1.6.0): validador do jogo inteiro + percursos das cenas novas + visibilidade das opções nos lugares
const fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '../game');
function mk() { const t = { style: {}, classList: { toggle() {}, add() {}, remove() {} }, _h: '', textContent: '', dataset: {} };
  return new Proxy(t, { get(o, k) { if (k in o) return o[k]; if (k === 'innerHTML') return o._h; if (k === 'querySelectorAll') return () => []; return typeof k === 'string' ? (() => mk()) : undefined; },
    set(o, k, v) { o[k === 'innerHTML' ? '_h' : k] = v; return true; } }); }
const els = {};
global.document = { getElementById: id => els[id] || (els[id] = mk()), body: { classList: { toggle() {} }, appendChild() {} }, createElement() { return mk(); } };
global.window = { addEventListener() {}, scrollTo() {} }; global.localStorage = {};
const src = ['personagens', 'tracos', 'itens', 'estado', 'regras', 'validador', 'motor', 'main']
  .map(f => fs.readFileSync(path.join(raiz, 'js', f + '.js'), 'utf8').replace(/^"use strict";/, '')).join('\n');
const cenas = [].concat(JSON.parse(fs.readFileSync(path.join(raiz, 'cenas/ato1.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(raiz, 'cenas/ato1_parte2.json'), 'utf8')));
const codigo = src + `
cenas.forEach(c => CENAS[c.id] = c);
const probs = validarCenas(CENAS, "c01_bilhete"); console.log("validador:", probs.length ? probs : "OK");
const clone = o => JSON.parse(JSON.stringify(o));
let erros = 0; const visit = new Set();
function base(extra) { const st = novoEstado(); st.minutos = st.minutos; Object.assign(st.flags, { elisabeta_desculpou: true, vestido_estado: "concluido", arthur_estado: "concluido", inv2_estado: "concluida", maya_vista: true, enola_conhecida: true, conv_biblio: true, bellacourt_vistos: true, jehan_estado: "concluido" }, extra || {}); st.flags.fragmentos = 10; return st; }
function hora(st, h) { st.minutos = st.minutos - (st.minutos % MIN_POR_DIA) + h * 60 + 5; }
function visiveis(st, cena) { estado = st; return (CENAS[cena].opcoes || []).filter(o => checarRequisitos(st, o.requisitos) && condicaoSe(st, o.se)).map(o => o.id); }
function andar(id, st, trilha, prof) {
  estado = st; const c = CENAS[id]; if (!c) { console.log("FALTA CENA", id); erros++; return; }
  visit.add(id); if (c.chegada) aplicarEfeitos(st, c.chegada);
  if (c.narrativa) { const bl = montarBlocosNarrativa(c.narrativa); (bl.acoes || []).forEach(a => (a || []).forEach(ef => aplicarEfeitos(st, ef))); }
  if (c.dados && c.dados.hub || id.startsWith("hub_") || id.endsWith("_base")) { console.log("   chegou ao lugar:", id, "<-", trilha.join(">")); return; }
  if (c.tipo === "condicional") { andar(c.dados.casos[String(st.flags[c.dados.flag])] || c.dados.padrao, st, trilha.concat(id)); return; }
  const vis = (c.opcoes || []).filter(o => checarRequisitos(st, o.requisitos) && condicaoSe(st, o.se));
  if (!vis.length) { if (c.destino_auto) { andar(c.destino_auto, st, trilha.concat(id)); return; } console.log("BECO SEM SAÍDA", id); erros++; return; }
  vis.forEach(o => { const s2 = clone(st); aplicarEfeitos(s2, o.efeitos); andar(o.destino, s2, trilha.concat(id)); });
}

console.log("--- v1.6.1: Nix");
function corr(st){ return visiveis(st, "hub_corredores").includes("nix_falar"); }
s = base({ lily_conhecida: true, eug_estado: "ingredientes" }); s.flags.eug_dia = diaAtual(s); s.flags.nix_gatilho = true;
hora(s, 14); console.log("vassoura 14h dia da Cozinha:", corr(s));
hora(s, 10); console.log("vassoura 10h (não deve):", corr(s));
hora(s, 14); const sx = clone(s); sx.flags.lily_conhecida = false; console.log("sem telefone (não deve):", corr(sx));
const sd = clone(s); sd.minutos += MIN_POR_DIA; hora(sd, 14); console.log("dia seguinte (não deve):", corr(sd));
const sp = clone(s); sp.flags.nix_estado = "pedido"; console.log("já pedida (não deve):", corr(sp));
andar("nix_oferta", clone(s), []);
const sn = clone(s); sn.flags.nix_ja_apresentada = true; andar("nix_oferta", sn, []);
// Nix no quarto: 4 casos
for (const [nome, fl] of [["sem telefone", { lily_conhecida: false }], ["telefone sem vassoura", { lily_conhecida: true }], ["telefone com vassoura", { lily_conhecida: true, nix_estado: "concluida" }], ["vassoura pedida", { lily_conhecida: true, nix_estado: "pedido" }]]) {
  const q = base(Object.assign({ eug_estado: "ingredientes", nix_gatilho: true }, fl)); console.log("quarto:", nome); andar("nix_quarto", q, []);
}
// Nix no bar
s = base({ lily_conhecida: true, ataque_feito: true }); hora(s, 20); console.log("bar 20h depois do ataque:", visiveis(s, "bar_base").includes("nix_bar_op"));
const b1 = clone(s); b1.flags.ataque_feito = false; console.log("antes do ataque (não deve):", visiveis(b1, "bar_base").includes("nix_bar_op"));
const b2 = clone(s); b2.flags.lily_conhecida = false; console.log("sem telefone (não deve):", visiveis(b2, "bar_base").includes("nix_bar_op"));
const b3 = clone(s); hora(b3, 15); console.log("15h (não deve):", visiveis(b3, "bar_base").includes("nix_bar_op"));
const b4 = clone(s); b4.flags.nix_bar_ini = true; console.log("já feita (não deve):", visiveis(b4, "bar_base").includes("nix_bar_op"));
const b5 = clone(s); b5.flags.mordomo_visto = true; andar("nix_bar", clone(s), []); andar("nix_bar", b5, []);
console.log("erros:", erros);
`;
new Function("cenas", codigo)(cenas);
