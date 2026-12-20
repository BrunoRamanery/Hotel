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
// 1) Caminhos A e B
let s = base(); hora(s, 20); console.log("bar 20h opções:", visiveis(s, "bar_base"));
andar("a_jehan", s, []);
s = base(); hora(s, 14); console.log("biblioteca 14h opções:", visiveis(s, "biblioteca_base"));
andar("b_enola", s, []);
s = base(); hora(s, 10); console.log("biblioteca 10h (B não deve aparecer):", visiveis(s, "biblioteca_base").includes("b_enola_op"));
// 2) Cadeia depois de A (e de B)
for (const cam of ["A", "B"]) {
  console.log("=== depois do caminho", cam);
  s = base({ pos_estado: "concluido", caminho_fim: cam, caminho_escolhido: true, caminho: cam });
  hora(s, 20); let v = visiveis(s, "bar_base"); console.log("bar 20h:", v.includes("roupa_bar_op"));
  andar("roupa_bar", clone(s), []);
  s.flags.roupa_estado = "concluido"; s.flags.roupa_ini = true; s.flags.traje_baile = "formal";
  hora(s, 10); console.log("hall dia: teto_op?", visiveis(s, "hall_base").includes("teto_op"));
  andar("teto_jonathan", clone(s), []);
  s.flags.teto_ini = true; s.flags.pal_perdido = true; hora(s, 15); console.log("biblioteca: teto_pal_op?", visiveis(s, "biblioteca_base").includes("teto_pal_op"), " pal_op oculto?", !visiveis(s, "biblioteca_base").includes("pal_op"));
  andar("teto_pal", clone(s), []);
  s.flags.teto_pal_feito = true; console.log("hall: teto_fim_op?", visiveis(s, "hall_base").includes("teto_fim_op"));
  andar("teto_fim", clone(s), []);
  s.flags.teto_fim = true; s.flags.nix_r_aberta = true; hora(s, 12); console.log("refeitório 12h: nix_r_op?", visiveis(s, "hub_refeitorio").includes("nix_r_op"));
  hora(s, 15); console.log("refeitório 15h (não deve):", visiveis(s, "hub_refeitorio").includes("nix_r_op"));
  hora(s, 12); andar("nix_r_refeitorio", clone(s), []);
  s.flags.nix_r_ini = true; s.flags.nix_vestido = "preto"; andar("nix_r_vestido", clone(s), []);
  s.flags.nix_r_estado = "concluido"; s.flags.nix_dia = diaAtual(s);
  hora(s, 20); console.log("bar 20h mesmo dia: eug_bar_op?", visiveis(s, "bar_base").includes("eug_bar_op"));
  andar("eug_bar", clone(s), []);
  hora(s, 22); console.log("suíte 22h: lua_op?", visiveis(s, "suite_base").includes("lua_op"));
  andar("lua_quarto", clone(s), []);
  // dia seguinte, 19h
  s.minutos += MIN_POR_DIA; hora(s, 19); console.log("salão dia seguinte 19h: porta?", visiveis(s, "hub_salao_festas").includes("baile_nix_op"));
  const s3 = clone(s); s3.flags.inv2_estado = undefined; console.log("sem 2ª missão do Arthur (não deve):", visiveis(s3, "hub_salao_festas").includes("baile_nix_op"));
  const s4 = clone(s); s4.minutos -= MIN_POR_DIA; hora(s4, 19); console.log("mesmo dia (não deve):", visiveis(s4, "hub_salao_festas").includes("baile_nix_op"));
  andar("baile_nix_porta", clone(s), []);
}
// 3) Arthur com 5 fragmentos; Jehan só depois do Arthur
s = base(); s.flags.arthur_estado = undefined; s.flags.jehan_estado = undefined; s.flags.fragmentos = 5; console.log("@arthur com 5:", valorDeFlag(s, "@arthur"), " @jehan antes do Arthur:", valorDeFlag(s, "@jehan"));
s.flags.arthur_estado = "concluido"; console.log("@jehan depois do Arthur:", valorDeFlag(s, "@jehan"));
const ex = ["baile_arrumar_louise","baile_chegada"]; // Baile continua trancado
s = base(); s.flags.baile_aberto = undefined; andar("baile_entrada", s, []);
console.log("erros:", erros);
`;
new Function('cenas', codigo)(cenas);
