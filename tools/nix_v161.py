# -*- coding: utf-8 -*-
"""
v1.6.1 — A NIX (árvore da primeira noite), conforme os ditados 1 a 4 do Bruno.
Executado (exec) por gerar_parte2.py depois de pre_baile_v160.py.

  Vassoura: só se atendeu o telefone; só no MESMO DIA da Cozinha Básica, à tarde, antes de dormir. Se pular, nunca mais.
  Nix no quarto (Cozinha Básica): 3 variações (sem telefone / telefone sem vassoura / telefone com vassoura).
  Nix no Bar: depois do ataque da Elisabeta, só com telefone. Depois de iniciada, é obrigatória. Mordomo barra na área dos funcionários.
"""

def _cena_(cena_id):
    for c in C:
        if c["id"] == cena_id:
            return c
    raise SystemExit("cena não encontrada: " + cena_id)

def _tirar(ids):
    C[:] = [c for c in C if c["id"] not in ids]

# ---------------------------------------------------------------------
# 1. Cozinha Básica: marca o dia em que a Eugénie pediu os ingredientes
# ---------------------------------------------------------------------
_cena_("eugenie_primeira")["chegada"]["flags"]["eug_dia"] = "@dia"

# o homem enorme de terno (Mordomo) já pode ter sido visto na regra da noite
_cena_("regra_noite")["chegada"]["flags"]["mordomo_visto"] = True

# ---------------------------------------------------------------------
# 2. Vassoura: só no dia da Cozinha Básica, à tarde, antes de dormir
# ---------------------------------------------------------------------
for c in C:
    if c["id"] == "hub_corredores":
        for o in c["opcoes"]:
            if o["id"] == "nix_falar":
                o["se"] = [{"flag": "lily_conhecida", "valor": True},
                           {"flag": "nix_estado", "diferente": "pedido"}, {"flag": "nix_estado", "diferente": "concluida"},
                           {"flag": "eug_estado", "valor": "ingredientes"}, {"flag": "eug_dia", "valor": "@dia"},
                           {"flag": "@hora", "min": 12, "max": 21}]

_tirar({"nix_oferta"})
cena("nix_oferta", [
    "Uma camareira varre o tapete do corredor com uma pressa quase furiosa. Mal ergue os olhos, mas ao notar você, a vassoura trava no meio de um movimento.",
    n("Ela te olha de cima a baixo. “Você de novo. O hóspede da catorze.”", se={"flag": "nix_ja_apresentada", "valor": True}),
    f("thiago", "Oi. Você é a Nix? A Lily comentou de você.", se={"flag": "nix_ja_apresentada", "diferente": True}),
    f("nix", "A Lily me mandou ficar de olho em você, é? Ela fala demais. Mas é, sou a Nix.", se={"flag": "nix_ja_apresentada", "diferente": True}),
    f("nix", "Olha, desculpa a grosseria, mas estou atrasada em tudo. Tem quarto por limpar, bandeja por levar, e a minha vassoura está quase desmontando."),
    f("thiago", "Posso ajudar em alguma coisa?"),
    "Ela hesita. Dá uma olhada rápida para o corredor vazio e abaixa a voz.",
    f("nix", "Pode. No estoque tem uma vassoura de palha, nova. Se você buscar e me trouxer, eu adianto o resto. E, olha, isso fica entre nós. Os supervisores não gostam que a gente peça favor a hóspede."),
    sis("Esta missão é <b>curta</b>: só vale hoje, antes de você dormir. Se deixar passar, a Nix não fala mais disso."),
], destino_auto="hub_corredores",
   chegada={"flags": {"nix_estado": "pedido", "nix_ja_apresentada": True}, "conhece": ["nix"], "mapa": ["estoque"],
            "marcadores": [{"area": "estoque", "texto": "Vassoura para a Nix"}], "tempo": 6},
   dados={"raiz": True}, fundo="corredor")

# ---------------------------------------------------------------------
# 3. Nix no quarto: 3 variações (e a lista da Eugénie)
# ---------------------------------------------------------------------
_tirar({"nix_q1", "nix_q2", "nix_q3", "nix_q4"})
FIM_NIX = {"flags": {"nix_gatilho": False, "ing_dia": "@dia", "nix_ja_apresentada": True}, "conhece": ["nix"], "tempo": 8}
LISTA = [
    "Você tira do bolso a lista da Eugénie e entrega a ela: pão, ovos, algum tempero, frutas.",
    f("nix", "Hm. Difícil. Mas eu consigo. Entrego amanhã."),
]

cena("nix_q1", [
    "Ao girar a chave, você nota que a porta já estava destrancada. Dentro da suíte, uma camareira de uniforme cinza fecha uma gaveta com um estalo e dá um pulo ao vê-lo.",
    f("nix", "Ah. Desculpe! Eu estava só conferindo o quarto. Rotina. Você é o hóspede da catorze?"),
    f("thiago", "Sou. E você?"),
    f("nix", "Nix, da governança. Me avisaram que a suíte tinha recebido visita estranha. Eu confiro."),
] + LISTA + [
    "Ela sai com o pano no ombro, rápida como veio. Você olha para a gaveta que ela fechou e não consegue lembrar se estava aberta antes.",
], destino_auto="suite_base", chegada=FIM_NIX, dados={"raiz": True}, fundo="suite14")

cena("nix_q2", [
    "Ao girar a chave, você nota que a porta já estava destrancada. Uma camareira de uniforme cinza se vira com um pano na mão e te olha com atenção.",
    f("thiago", "Desculpe. Você conhece a Lily?"),
    f("nix", "Lily? Minha amiga! Então você é o amigo que ela comentou. Você é o Thiago, né?"),
    f("thiago", "Sou. E você?"),
    f("nix", "Nix. Da governança. Estava só olhando o quarto."),
] + LISTA + [
    "Ela sai deixando um cheiro de sabão e de pressa. Você tem a impressão de que alguma coisa na suíte mudou de lugar.",
], destino_auto="suite_base", chegada=FIM_NIX, dados={"raiz": True}, fundo="suite14")

cena("nix_q4", [
    "Ao girar a chave, você encontra a porta aberta. A camareira de uniforme cinza se vira com um pano na mão e ergue as sobrancelhas.",
    f("nix", "Ah, você de novo. E sem a minha vassoura ainda, pelo jeito."),
    f("thiago", "Ainda vou buscar no estoque. Mas a Eugénie me deu uma lista de ingredientes simples, para aprender a cozinhar."),
] + LISTA + [
    f("nix", "Mas traz a vassoura, hein?"),
    "Ela some pela porta com o pano no ombro.",
], destino_auto="suite_base", chegada=FIM_NIX, dados={"raiz": True}, fundo="suite14")

cena("nix_q3", [
    "Ao girar a chave, você encontra a porta aberta. A camareira de uniforme cinza endireita a cabeça ao vê-lo e abre um sorriso grande.",
    f("nix", "Olha quem é! Obrigada de novo pela vassoura, de verdade."),
] + LISTA + [
    "Ela some pela porta antes mesmo de você piscar.",
], destino_auto="suite_base", chegada=FIM_NIX, dados={"raiz": True}, fundo="suite14")

# ---------------------------------------------------------------------
# 4. NIX NO BAR — depois do ataque da Elisabeta (só se atendeu o telefone). Obrigatória depois de iniciada.
# ---------------------------------------------------------------------
cena("nix_bar", [
    "O bar está quase vazio. Na ponta do balcão, de ombros caídos e sapatos nas mãos, está a Nix. Jehan acaba de deslizar um copo na frente dela.",
    f("nix", "Thiago! Senta. Eu estou morta, e isso nem é piada neste hotel."),
    "Você se senta no banco ao lado. Ela gira o copo devagar, sem beber.",
    f("nix", "Dia horrível. Quarto de hóspede que não sai da cama, um que vomitou no tapete... E ninguém pergunta como a gente está."),
    f("thiago", "Eu pergunto. Como você está?"),
    "Ela sorri pela primeira vez no dia, de lado.",
    f("nix", "Cansada. Mas agora melhor. E você? Você fala pouco de si. Eu só sei que é órfão e que quase morreu na semana passada. Quem é o Thiago de verdade?"),
    f("thiago", "Eu mesmo não sei direito."),
    f("nix", "Boa resposta. Ninguém aqui sabe quem é, de verdade. Eu gosto disso em você."),
    "Os dois ficam um tempo em silêncio, ouvindo o barulho do gelo no copo. Ela termina a bebida de um gole.",
    f("nix", "Olha... meus pés não me levam mais. Você me acompanha até o meu quarto? É perto. Só até a porta."),
], opcoes=[
    op("nix_bar_aceita", "“Claro. Eu te acompanho.”", "nix_bar_corredor"),
], chegada={"flags": {"nix_bar_ini": True}, "conhece": ["nix"], "relacoes": {"nix": {"afeto": 3}}, "tempo": 25,
            "tirar_marcadores_texto": [{"area": "bar", "texto": "Nix está no bar (à noite)"}]},
   dados={"raiz": True}, fundo="bar")

cena("nix_bar_corredor", [
    "Vocês saem do bar juntos e atravessam o corredor, devagar, com a Nix apoiada de leve no seu braço. O hotel parece mais silencioso do que de costume.",
    "No fim do corredor há uma porta de ferro com uma placa discreta: “Somente funcionários”. Nix está a três passos dela quando uma sombra se destaca da parede.",
    n("Um homem enorme, de rosto cheio de cicatrizes, com um terno impecável: o mesmo que mandou você de volta ao quarto, uma noite dessas.", se={"flag": "mordomo_visto", "valor": True}),
    n("Um homem enorme, de rosto cheio de cicatrizes, com um terno impecável. A cabeça dele quase toca o teto. Você nunca o tinha visto de perto.", se={"flag": "mordomo_visto", "diferente": True}),
    f("mordomo", "Boa noite. Aonde o senhor vai?"),
    f("thiago", "Eu estou só acompanhando a Nix até o quarto dela."),
    f("mordomo", "Hóspedes não entram na área dos funcionários."),
    "A voz dele é baixa, educadíssima, e por isso mesmo assusta.",
    f("nix", "Perdão, senhor. Foi um erro meu, eu pedi. Boa noite, Thiago."),
    "Ela abaixa a cabeça, passa pela porta de ferro sem olhar para trás, e a porta se fecha com um estalo seco.",
    f("mordomo", "Que isto não se repita."),
    "Ele te acompanha de volta até a porta da suíte, sem pressa e sem fazer mais nenhuma pergunta.",
], destino_auto="nix_bar_fim", chegada={"conhece": ["mordomo"], "tempo": 12}, dados={"raiz": True}, fundo="corredor")

cena("nix_bar_fim", [
    sis("Missão concluída: <b>Nix no Bar</b>. Sua <b>Suspeita</b> subiu e a sua relação com o <b>Mordomo</b> ficou ruim. A relação com a Nix mudou."),
], destino_auto="hub_suite14",
   chegada={"flags": {"nix_bar_estado": "concluida", "mordomo_visto": True, "lugar": "suite14"},
            "relacoes": {"mordomo": {"afeto": -8}, "nix": {"afeto": 4}}, "barras": {"suspeita": 8, "sanidade": -2}, "tempo": 5},
   dados={"raiz": True}, fundo="suite14")

_inserir_opcao("bar_base", op("nix_bar_op", "Sentar ao lado da Nix, que está sozinha no balcão", "nix_bar",
    se=[{"flag": "lily_conhecida", "valor": True}, {"flag": "ataque_feito", "valor": True}, {"flag": "nix_bar_ini", "diferente": True}, HORA_BAR]))

for c in C:
    if c["id"] == "bar_base":
        c["dados"]["presencas"] = list(c["dados"].get("presencas", []))
        c["dados"]["presencas"].append({"quem": "nix", "horas": "à noite (depois do ataque)",
            "base": [{"flag": "lily_conhecida", "valor": True}, {"flag": "ataque_feito", "valor": True}],
            "se": [{"flag": "lily_conhecida", "valor": True}, {"flag": "ataque_feito", "valor": True}, {"flag": "nix_bar_ini", "diferente": True}, HORA_BAR]})

# aviso no bar assim que acaba o dia do ataque (marcador)
_cena_("desculpas_fim")["chegada"]["marcadores"].append({"area": "bar", "texto": "Nix está no bar (à noite)"})
