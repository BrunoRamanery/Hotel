// Testa o trecho novo (v1.6.0): validador do jogo inteiro + percursos das cenas novas + visibilidade das opções nos lugares
const fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '../game');
function mk() { const t = { style: {}, classList: { toggle() {}, add() {}, remove() {} }, _h: '', textContent: '', dataset: {} };
  return new Proxy(t, { get(o, k) { if (k in o) return o[k]; if (k === 'innerHTML') return o._h; if (k === 'querySelectorAll') return () => []; return typeof k === 'string' ? (() => mk()) : undefined; },
    set(o, k, v) { o[k === 'innerHTML' ? '_h' : k] = v; return true; } }); }
const els = {};
global.document = { getElementById: id => els[id] || (els[id] = mk()), body: { classList: { toggle() {} }, appendChild() {} }, createElement() { return mk(); } };
global.Image = class { set src(v) { setTimeout(() => this.onload && this.onload(), 0); } };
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

console.log("--- v1.6.2: bebidas");
const V = { fraca: 1, media: 4, forte: 7 };
function nivel(a){ return a >= 14 ? "bêbado" : a >= 10 ? "tonto" : a >= 4 ? "alegre" : "sóbrio"; }
const casos = [[["fraca","fraca","fraca"],"sóbrio"],[["media"],"alegre"],[["forte"],"alegre"],[["media","media"],"alegre"],[["media","media","media"],"tonto"],[["media","media","media","media"],"bêbado"],[["forte","forte"],"bêbado"],[["media","forte"],"tonto"]];
for (const [bs, esperado] of casos) { const a = bs.reduce((x,b)=>x+V[b],0); console.log(bs.join("+"), "=", a, nivel(a), nivel(a)===esperado ? "OK" : "ERRADO (esperado "+esperado+")"); }
// no jogo de verdade: bebe N vezes e confere o nível e as saídas
function beber(lista) { let st = base(); hora(st, 20); estado = st; for (const b of lista) { const id = "bebe_" + b; const c = CENAS[id]; aplicarEfeitos(st, c.chegada); const bl = montarBlocosNarrativa(c.narrativa); const vis = visiveis(st, id); console.log("   depois de", b, "alcool =", st.flags.alcool, "opções:", vis.join(",")); if (!vis.length) { console.log("BECO"); erros++; } }
  return st; }
console.log("3 sidras:"); beber(["fraca","fraca","fraca"]);
console.log("3 vinhos:"); beber(["media","media","media"]);
console.log("2 aguardentes:"); beber(["forte","forte"]);
s = base({ jehan_estado: "concluido" }); hora(s, 20); console.log("bar 20h: opção de beber?", visiveis(s, "bar_base").includes("beb_op"));
hora(s, 15); console.log("bar 15h (não deve):", visiveis(s, "bar_base").includes("beb_op"));
s.flags.alcool = 14; hora(s, 20); console.log("bêbado: opção de beber (não deve):", visiveis(s, "bar_base").includes("beb_op"));
andar("bar_bebida", base(), []); andar("bebado_expulsa", base({alcool: 14}), []); andar("alcool_ataque", base({alcool: 11}), []);
// dormir zera o álcool
s = base({ alcool: 12 }); aplicarEfeitos(s, { ate: "07:00", sono: true }); console.log("depois de dormir alcool =", s.flags.alcool);
// atacar ao sair do bar tonto
s = base({ alcool: 11 }); s.flags.lugar = "bar"; estado = s; try { irParaLugar("hall"); console.log("ao sair do bar tonto: cena =", cenaAtual); } catch (e) { console.log("ERRO irParaLugar:", e.message); erros++; }
s = base({ alcool: 5 }); s.flags.lugar = "bar"; estado = s; try { irParaLugar("hall"); console.log("ao sair do bar alegre (não deve atacar): cena =", cenaAtual); } catch (e) { console.log("ERRO irParaLugar:", e.message); erros++; }
console.log("erros:", erros);
`;
new Function("cenas", codigo)(cenas);
