# -*- coding: utf-8 -*-
"""
v1.6.2 — AS BEBIDAS DO BAR (ditado do Bruno, 21/12/2026)
Executado (exec) por gerar_parte2.py depois de nix_v161.py.

  Três bebidas: Sidra da Casa (fraca, 1 ponto), Vinho da Adega Velha (média, 4), Aguardente de Âmbar (forte, 7).
  Níveis: sóbrio 0–3 | alegre 4–9 | tonto 10–13 | bêbado 14+.
  Tonto: se sair do bar andando, o Homem Invisível ataca (+1 fragmento). Bêbado: o Jehan manda dormir e o ataque vem na volta.
  Dormir zera o álcool. Sem dinheiro, sem ressaca. Quantas bebidas quiser (farmar fragmentos é permitido).
  A fama de bêbado continua só na linha do Heitor.
"""

ALC_ALEGRE = [{"flag": "alcool", "min": 4}, {"flag": "alcool", "max": 9}]
ALC_TONTO = [{"flag": "alcool", "min": 10}, {"flag": "alcool", "max": 13}]
ALC_BEBADO = {"flag": "alcool", "min": 14}
ALC_PODE = {"flag": "alcool", "max": 13}

NIVEL = [
    n("Você continua <b>sóbrio</b>.", se={"flag": "alcool", "max": 3}),
    sis("Você está <b>alegre</b>: tudo parece um pouco mais leve.", se=ALC_ALEGRE),
    sis("Você está <b>tonto</b>. O chão balança. Se sair do bar andando assim, algo pode te perseguir.", se=ALC_TONTO),
    sis("Você está <b>bêbado</b>. As pálpebras pesam e o balcão vira um barco.", se=ALC_BEBADO),
]

SEGUE = [
    op("beb_outra", "Pedir outra bebida", "bar_bebida", se=ALC_PODE),
    op("beb_voltar", "Voltar ao balcão", "bar_base", se=ALC_PODE),
    op("beb_chega", "Continuar", "bebado_expulsa", se=ALC_BEBADO),
]

cena("bar_bebida", [
    "Jehan apoia as mãos no balcão e inclina a cabeça, esperando.",
    f("jehan", "O que vai ser?"),
    n("Ele olha para você com um meio sorriso. “Vai com calma, hein.”", se=ALC_TONTO),
], opcoes=[
    op("beb_fraca", "Sidra da Casa (fraca)", "bebe_fraca"),
    op("beb_media", "Vinho da Adega Velha (média)", "bebe_media"),
    op("beb_forte", "Aguardente de Âmbar (forte)", "bebe_forte"),
    op("beb_nada", "Deixar para lá", "bar_base"),
], dados={"raiz": True}, fundo="bar")

cena("bebe_fraca", [
    "Jehan serve uma sidra dourada e gelada, de maçã verde. Tem gosto de verão num lugar onde nunca faz sol.",
] + NIVEL, opcoes=SEGUE,
   chegada={"somar": {"alcool": 1}, "barras": {"cansaco": -2}, "tempo": 10}, dados={"raiz": True}, fundo="bar")

cena("bebe_media", [
    "Ele abre uma garrafa de rótulo desbotado e serve um vinho escuro, quase preto. Cheira a madeira velha e a segredo.",
] + NIVEL, opcoes=SEGUE,
   chegada={"somar": {"alcool": 4}, "barras": {"cansaco": -6, "sanidade": 1}, "tempo": 10}, dados={"raiz": True}, fundo="bar")

cena("bebe_forte", [
    "O copo é pequeno e a bebida é cor de âmbar, grossa como mel. Desce queimando e deixa um calor que sobe até as orelhas.",
] + NIVEL, opcoes=SEGUE,
   chegada={"somar": {"alcool": 7}, "barras": {"cansaco": -10, "sanidade": 1}, "tempo": 10}, dados={"raiz": True}, fundo="bar")

cena("bebado_expulsa", [
    "O balcão balança. Você tenta falar e as palavras escorregam.",
    f("thiago", "Jehan... mais uma... só mais uma..."),
    f("jehan", "Chega por hoje, Thiago. Vai para o quarto. Eu não vou te carregar."),
    "Você se levanta devagar. O bar gira uma vez, devagar, e a porta parece estar mais longe do que devia.",
], destino_auto="alcool_ataque", chegada={"tempo": 5}, dados={"raiz": True}, fundo="bar")

cena("alcool_ataque", [
    "Você segue pelo corredor com a mão na parede. As portas dançam e a luz do teto se alonga como um chiclete.",
    "Alguma coisa na sua nuca esfria.",
    f("voz", "Cheirinho de bebida. Que beleza."),
    "Uma mão que você não vê te agarra pelo colarinho, te vira de ponta-cabeça por um instante e te larga. O chão vem mais rápido do que devia.",
    f("voz", "Humano bêbado: o meu brinquedo preferido."),
    "A risada some pelo corredor. Você engatinha, tateia, e quando acha a porta da suíte, não lembra como chegou.",
    n("Você apaga no chão do quarto, de roupa e tudo.", se=ALC_BEBADO),
    sis("O álcool atrai o Homem Invisível. <b>+1 fragmento</b>. Sua Sanidade caiu."),
], destino_auto="hub_suite14",
   chegada={"somar": {"fragmentos": 1}, "barras": {"sanidade": -4, "vida": -2}, "flags": {"lugar": "suite14"}, "tempo": 20},
   dados={"raiz": True}, fundo="corredor")

_inserir_opcao("bar_base", op("beb_op", "Pedir uma bebida ao Jehan", "bar_bebida",
    se=[{"flag": "jehan_estado", "valor": "concluido"}, HORA_BAR, ALC_PODE]))
