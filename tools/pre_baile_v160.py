# -*- coding: utf-8 -*-
"""
v1.6.0 — DO PEDIDO DE DESCULPA ATÉ A PORTA DO BAILE (ditados 5 a 7 do Bruno, 20/12/2026)
Executado (exec) por gerar_parte2.py depois de arvore_v3.py. Usa f, n, pens, sis, item, op, cena, C, _inserir_opcao.

  Caminho A (Jehan, só à noite, no bar)  |  Caminho B (sozinho, só à tarde)  — um bloqueia o outro
  -> Roupa do Baile (Louise e Gabriel, bar à noite)  -> Teto de Vidro (Jonathan)  -> Senhor Pálido (não dá o frasco)
  -> Roupa do Baile da Nix (refeitório, área dos funcionários)  -> latidos e Aurora  -> bar: onde está a Eugénie?
  -> 19h: a Nix na porta do salão. O Baile continua TRANCADO (flag "baile_aberto").
"""

def _tirar_cenas(ids):
    C[:] = [c for c in C if c["id"] not in ids]

def _opcao(cena_id, op_id):
    for c in C:
        if c["id"] == cena_id:
            for o in c.get("opcoes", []):
                if o["id"] == op_id:
                    return o
    raise SystemExit("opção não encontrada: %s/%s" % (cena_id, op_id))

def _tirar_opcao(cena_id, op_id):
    for c in C:
        if c["id"] == cena_id:
            c["opcoes"] = [o for o in c.get("opcoes", []) if o["id"] != op_id]

HORA_TARDE = {"flag": "@hora", "min": 12, "max": 18}
HORA_BAR = {"flag": "@hora", "min": 19, "max": 21}
DIA = {"flag": "@noite", "valor": False}

# ---------------------------------------------------------------------
# 0. Limpeza: o Caminho B antigo (Arthur + sala de música + estoque) sai do jogo
# ---------------------------------------------------------------------
_tirar_cenas({"a_jehan", "a_biblioteca", "a_fim", "b_enola", "b_enola2", "b_leitura", "b_jonathan", "b_jon_fim", "b_mavis",
              "b_arthur_ponte", "b_arthur", "dormir_gate3", "b_bate_hora", "b_bate", "b_bate_madrugada", "b_musica",
              "b_fuga", "b_estoque"})
_tirar_opcao("biblioteca_base", "b_arthur_op")
for c in C:
    if c["id"] == "dormir_gate2":
        c["dados"]["padrao"] = "dormiu"

# Caminho B só à tarde; Pálido some do Teto de Vidro em diante se o livro não foi feito
_opcao("biblioteca_base", "b_enola_op")["se"] = [{"flag": "elisabeta_desculpou"}, {"flag": "caminho_escolhido", "diferente": True}, HORA_TARDE]
_opcao("biblioteca_base", "pal_op")["se"].append({"flag": "pal_perdido", "diferente": True})

# =====================================================================
# CAMINHO A — Jehan, à noite, no bar; Enola interrompe
# =====================================================================
cena("a_jehan", [
    "O bar está quase vazio. Jehan enxuga um copo e, quando vê a sua cara, deixa o copo de lado e serve só um copo d’água.",
    f("jehan", "Você está pálido, mano. Senta aí."),
    f("thiago", "Jehan... tem alguma coisa errada neste lugar. Eu acho que estou enlouquecendo."),
    f("jehan", "Foi depois daquela noite, não foi?"),
    f("thiago", "Eu vi uma mulher tocando piano. Ela me atacou. Eu acordei na clínica."),
    "Ele olha para os lados antes de responder.",
    f("jehan", "Aqui não. A biblioteca ainda está aberta. Vem comigo."),
], destino_auto="a_biblioteca",
   chegada={"flags": {"caminho_escolhido": True, "caminho": "A"}, "relacoes": {"jehan": {"afeto": 3}}, "tempo": 10,
            "tirar_marcadores_texto": [{"area": "bar", "texto": "Conversar com Jehan (à noite)"}, {"area": "biblioteca", "texto": "Investigar a história de Elisabeta"}]},
   dados={"raiz": True}, fundo="bar")

cena("a_biblioteca", [
    "A biblioteca está iluminada só por duas lâmpadas verdes. Jehan escolhe uma mesa entre as estantes, olha em volta e baixa a voz.",
    f("jehan", "Eu vou te contar o que sei, e você acredita no que quiser. Provavelmente você viu um fantasma. Não precisa acreditar."),
    f("jehan", "A esposa do fundador do hotel morreu aqui, faz muito tempo. E muita gente jura que já viu essa mulher pelos corredores."),
    f("thiago", "Ela se chama Elisabeta. Mas por que ela me atacaria?"),
    f("jehan", "Ninguém sabe se foi ataque ou se ela estava assustada. Quem morre cedo demais às vezes não entende que morreu."),
    f("thiago", "E o fundador? Tem a ver com a Mavis?"),
    "Jehan desvia o olhar por um segundo.",
    f("jehan", "Isso você vai entender melhor no Baile. Não sou eu quem conta."),
    "Passos leves entre as estantes. Enola aparece com a coruja no ombro, uma mão na cintura.",
    f("enola", "Jehan. Pare de assustar os hóspedes. Isto não está certo."),
    f("jehan", "Dona Enola, eu só..."),
    f("enola", "Não confie em tudo que ele diz, meu jovem. Esta casa tem histórias demais e prudência de menos."),
    f("jehan", "Desculpa, Enola. (para Thiago) Por enquanto é só. Chega desse assunto. Eu tenho que voltar aos meus afazeres."),
    f("enola", "E a biblioteca vai fechar. Já passou da hora. Boa noite, jovem Thiago."),
], destino_auto="a_fim",
   chegada={"relacoes": {"enola": {"afeto": -6}, "jehan": {"afeto": 6}}, "barras": {"sanidade": -3}, "tempo": 45}, dados={"raiz": True}, fundo="biblioteca")

cena("a_fim", [
    "Jehan acompanha você até a porta da suíte, em silêncio, com as mãos nos bolsos.",
    f("jehan", "Toma cuidado, tá? Quando as pessoas aqui sabem demais, começam a procurar demais."),
    pens("A história tinha buracos. Mas os buracos têm formato."),
    sis("Missão concluída: <b>Os Contos de Jehan</b> (Caminho A). O Caminho B ficou fechado para você."),
], destino_auto="hub_suite14",
   chegada={"flags": {"pos_estado": "concluido", "caminho_fim": "A", "baile_mavis_a": True, "lugar": "suite14"}, "tempo": 15},
   dados={"raiz": True}, fundo="suite14")

# =====================================================================
# CAMINHO B — sozinho, à tarde: Enola, hall com Mavis e Jonathan, o curativo curado, Maya
# =====================================================================
cena("b_enola", [
    "Você chega à biblioteca com uma pergunta guardada no bolso. Enola está atrás do balcão, com a coruja no ombro e um livro aberto.",
    f("thiago", "Enola, eu queria ler sobre a história do hotel. Sobre quem o fundou."),
    "Ela te olha por cima dos óculos, demora, e por fim aponta uma prateleira baixa, atrás do mapa.",
    f("enola", "Capa cinza, sem título. Eu não vou ajudar a ler. Também não vou impedir."),
], destino_auto="b_enola2",
   chegada={"flags": {"caminho_escolhido": True, "caminho": "B"}, "relacoes": {"enola": {"afeto": -2}}, "tempo": 12,
            "tirar_marcadores_texto": [{"area": "biblioteca", "texto": "Investigar a história de Elisabeta"}, {"area": "bar", "texto": "Conversar com Jehan (à noite)"}]},
   dados={"raiz": True}, fundo="biblioteca")

cena("b_enola2", [
    "Você leva o livro cinza para uma mesa no fundo e lê por horas, até a luz amarelar nas janelas.",
    "É a crônica dos fundadores do hotel. No meio dela, uma linha curta e seca: a esposa do fundador morreu na própria casa. Os parágrafos seguintes foram riscados com tinta preta.",
    pens("Ela morreu. Então quem tocava piano naquela noite?"),
    "Você devolve o livro à prateleira e decide perguntar a quem mais deveria saber: Mavis e Jonathan, no hall.",
], destino_auto="b_hall", chegada={"barras": {"sanidade": -3}, "tempo": 90}, dados={"raiz": True}, fundo="biblioteca")

cena("b_hall", [
    "Mavis e Jonathan estão no hall, lado a lado, conferindo uma prancheta. Os dois levantam a cabeça quando você chega.",
    f("thiago", "Preciso contar uma coisa. Eu vi a mulher do piano. Ela me atacou. Foi assim que eu fui parar na clínica."),
    "Você mostra o curativo no ombro.",
    f("mavis", "Mulher do piano? Você descreveu ela?"),
    f("thiago", "Pálida, de vestido branco. O quadro aqui do hall: era ela."),
    f("mavis", "Ela é minha mãe, Thiago. E ela está morta. Você tem como provar?"),
    "Você puxa a atadura para mostrar o machucado. Debaixo dela, a pele está lisa. Sem cicatriz, sem vermelhidão, sem nada.",
    f("thiago", "Mas... estava aqui. Eu juro que estava."),
    f("jonathan", "Isso está errado. Machucado nenhum some assim."),
    f("mavis", "Se você queria chamar atenção, escolheu um assunto péssimo."),
    "Os dois trocam um olhar e se afastam, sem dizer mais nada. Você passa a ser, para o hotel, o hóspede mentiroso.",
    n("Uma sombra baixa se encosta na sua perna. É a Maya, de focinho erguido, e você faz um carinho nela. É a única que não duvida de você.", se={"flag": "maya_vista"}),
], destino_auto="b_fim",
   chegada={"relacoes": {"mavis": {"afeto": -8}, "jonathan": {"afeto": -8}}, "barras": {"sanidade": -4, "suspeita": 5},
            "flags": {"b_mentiroso": True}, "tempo": 25}, dados={"raiz": True}, fundo="hall")

cena("b_fim", [
    sis("Missão concluída: <b>Sozinho no Escuro</b> (Caminho B). O Caminho A ficou fechado para você. A relação com Mavis e Jonathan caiu."),
], destino_auto="hub_hall",
   chegada={"flags": {"pos_estado": "concluido", "caminho_fim": "B", "lugar": "hall"}, "tempo": 3}, dados={"raiz": True}, fundo="hall")

# =====================================================================
# ROUPA DO BAILE — Louise e Gabriel, à noite, no bar (depois de A ou B e do Vestido Roubado)
# =====================================================================
cena("roupa_bar", [
    n("Jehan desliza uma bebida pelo balcão. “Relaxa. Isso tudo vai passar.”", se={"flag": "caminho_fim", "valor": "A"}),
    n("Você se senta e diz a Jehan que investigou por conta própria e que o machucado sumiu. Ele fica assustado. “Cara... você devia ter conversado comigo.” E sai para servir outra mesa.", se={"flag": "caminho_fim", "valor": "B"}),
    "Na mesa ao lado, Louise e Gabriel brindam com um papel dourado na mão.",
    f("louise", "Thiago! Vem cá. Olha o que chegou: o convite do Baile!"),
    f("thiago", "A Mavis e o Jonathan comentaram comigo. Vocês já têm roupa?"),
    f("gabriel", "Claro. E você? Já tem a sua?"),
    f("thiago", "Só tenho esta aqui. Mais algumas peças."),
    f("louise", "Então venha comigo. Talvez uma roupa do Gabriel ajude."),
    f("gabriel", "Verdade. Você me ajudou com o vestido, é o mínimo."),
], destino_auto="roupa_quarto",
   chegada={"flags": {"roupa_ini": True}, "tirar_marcadores_texto": [{"area": "bar", "texto": "Louise e Gabriel no bar (convite do Baile)"}], "tempo": 15},
   dados={"raiz": True}, fundo="bar")

cena("roupa_quarto", [
    "O quarto dos Bellacourt cheira a perfume caro. Louise abre o armário de Gabriel como quem abre um cofre.",
    f("louise", "Experimente. A roupa que você veste diz para o hotel quem você quer ser."),
    sis("Cada peça muda a relação com certas pessoas. Escolha com calma."),
], opcoes=[
    op("roupa_formal", "O traje formal azul-noite", "roupa_fim",
       efeitos={"flags": {"traje_baile": "formal"}, "relacoes": {"jonathan": {"afeto": 4}, "gabriel": {"afeto": 4}, "louise": {"afeto": 2}}}),
    op("roupa_ousada", "O casaco de veludo vinho, de gola alta", "roupa_fim",
       efeitos={"flags": {"traje_baile": "ousado"}, "relacoes": {"louise": {"afeto": 6}, "nix": {"afeto": 3}, "jonathan": {"afeto": -3}}}),
    op("roupa_simples", "O terno cinza, discreto", "roupa_fim",
       efeitos={"flags": {"traje_baile": "simples"}, "relacoes": {"mavis": {"afeto": 3}, "arthur": {"afeto": 2}}}),
], dados={"raiz": True}, fundo="suite14")

cena("roupa_fim", [
    "Você se olha no espelho. A peça serve como se tivesse sido feita para você.",
    f("gabriel", "Essa. Pode ficar com ela. É um presente."),
    f("louise", "E não amasse. Amassar roupa de baile é pior do que roubar vestido."),
    sis("Você ganhou a <b>roupa do Baile</b>. Duas novas coisas surgiram: uma conversa com o <b>Jonathan</b> no hall e uma noite tranquila com a <b>Mavis</b> (à noite, no quarto)."),
], destino_auto="hub_bar",
   chegada={"flags": {"roupa_estado": "concluido", "lugar": "bar"}, "marcadores": [{"area": "hall", "texto": "Jonathan quer falar com você (a lista)"}], "tempo": 15},
   dados={"raiz": True}, fundo="suite14")

# =====================================================================
# TETO DE VIDRO — Jonathan, a lista, o Senhor Pálido, o frasco que nunca vem
# =====================================================================
cena("teto_jonathan", [
    "Jonathan está de pé no hall, com uma lista de convidados na mão. Quando você passa, ele não disfarça: a lista tem o seu nome, riscado de vermelho.",
    f("thiago", "Jonathan... por que o meu nome está riscado de vermelho?"),
    n("“Então, você já sabe: vai ter um baile.” Ele sorri de leve, sem calor.", se={"flag": "caminho_fim", "valor": "A"}),
    n("Ele não olha nos olhos. “Depois do que você falou da Mavis, eu não tenho muito motivo para te ajudar.”", se={"flag": "caminho_fim", "valor": "B"}),
    f("jonathan", "Mas atingimos a cota máxima. Você não vai poder participar."),
    f("thiago", "Como assim? Eu queria muito participar."),
    f("jonathan", "Existe uma forma. Se você me fizer um servicinho, eu consigo o seu convite."),
    f("thiago", "Que serviço?"),
    f("jonathan", "Eu preciso de um frasco com o Senhor Pálido. Um tempero especial para as bebidas do Baile. É coisa de organizador. Peça a ele, diga que fui eu que mandei."),
], destino_auto="hub_hall",
   chegada={"flags": {"teto_ini": True}, "marcadores": [{"area": "biblioteca", "texto": "Pedir o frasco ao Senhor Pálido (para o Jonathan)"}],
            "tirar_marcadores_texto": [{"area": "hall", "texto": "Jonathan quer falar com você (a lista)"}], "tempo": 6},
   dados={"raiz": True}, fundo="hall")

cena("teto_pal", [
    "O Senhor Pálido está na mesa de sempre, de abajur verde, com um livro aberto. Você se senta à frente dele.",
    f("thiago", "Boa tarde, Senhor Pálido. Está lendo o quê?"),
    f("nosferatu", "Nada que valha a pena contar. E você, rapaz, o que quer?"),
    f("thiago", "Preciso da sua ajuda. O Jonathan disse que eu podia pegar um frasco com o senhor. É para o Baile."),
    "Ele não levanta os olhos do livro.",
    f("nosferatu", "Eu não vou ajudar ele com isso. Eu já falei."),
    f("thiago", "Eu preciso disso."),
    "Então ele levanta o rosto. Os olhos estão vermelhos. A voz engrossa, e o ar da biblioteca esfria.",
    f("nosferatu", "Eu já disse que não."),
    "Você sente o corpo inteiro encolher. A coruja da Enola abre as asas, de longe.",
], opcoes=[
    op("teto_pal_a", "“Ok, obrigado.” Levantar e ir embora", "teto_volta"),
    op("teto_pal_b", "Segurar as mãos dele: “Por favor, sem isso eu não consigo ir ao Baile.”", "teto_pal_b"),
], chegada={"barras": {"sanidade": -4}, "tempo": 15}, dados={"raiz": True}, fundo="biblioteca")

cena("teto_pal_b", [
    "Você segura as mãos dele. São geladas como pedra de fonte.",
    f("nosferatu", "Eu disse NÃO."),
    "A voz dele cresce até encher a biblioteca inteira, e as lâmpadas verdes estalam. Você solta as mãos, recua, e quase derruba a cadeira.",
], destino_auto="teto_volta",
   chegada={"barras": {"sanidade": -6, "suspeita": 3}, "relacoes": {"nosferatu": {"afeto": -3}}, "flags": {"pal_assustado": True}, "tempo": 5},
   dados={"raiz": True}, fundo="biblioteca")

cena("teto_volta", [
    "Você deixa a biblioteca com as pernas moles. O frasco não veio e não vai vir.",
    pens("Eu preciso contar ao Jonathan."),
], destino_auto="hub_biblioteca",
   chegada={"flags": {"teto_pal_feito": True, "pal_assustado": True}, "tirar_marcadores_texto": [{"area": "biblioteca", "texto": "Pedir o frasco ao Senhor Pálido (para o Jonathan)"}],
            "marcadores": [{"area": "hall", "texto": "Contar ao Jonathan que não conseguiu o frasco"}], "tempo": 3},
   dados={"raiz": True}, fundo="biblioteca")

cena("teto_fim", [
    "Jonathan te espera no hall. Antes que você diga qualquer coisa, ele lê no seu rosto.",
    f("thiago", "Não consegui o frasco."),
    f("jonathan", "Sinto muito. Obrigado por tentar, mas você não vai ao Baile."),
    "Ele risca o último pedaço do seu nome na lista. Você fica parado ali por um tempo, olhando o chão quadriculado.",
    sis("Você <b>não ganhou o convite</b>. A única forma de entrar no Baile agora é de penetra."),
], destino_auto="hub_hall",
   chegada={"flags": {"teto_fim": True, "teto_estado": "falhou", "nix_r_aberta": True}, "barras": {"sanidade": -3},
            "tirar_marcadores_texto": [{"area": "hall", "texto": "Contar ao Jonathan que não conseguiu o frasco"}],
            "marcadores": [{"area": "refeitorio", "texto": "Nix está comendo (nos horários de refeição)"}], "tempo": 5},
   dados={"raiz": True}, fundo="hall")

# =====================================================================
# ROUPA DO BAILE DA NIX — refeitório, área dos funcionários, latidos e Aurora
# =====================================================================
cena("nix_r_refeitorio", [
    "A Nix está sozinha numa ponta do refeitório, comendo devagar, com o ar de quem tem um assunto na ponta da língua. Ela te vê.",
    f("nix", "E aí, Thiago. Animado para o Baile?"),
    f("thiago", "Eu não vou. O meu nome não está na lista."),
    f("nix", "Por quê? O que aconteceu?"),
    f("thiago", "A cota acabou. O Jonathan riscou o meu nome."),
    "Ela apoia o queixo na mão e sorri de lado.",
    f("nix", "Se você me ajudar com uma coisa, eu consigo te fazer entrar."),
    f("thiago", "Com o quê?"),
    f("nix", "Estou na dúvida de qual vestido eu vou. Você me ajuda?"),
], opcoes=[
    op("nix_r_sim", "“Claro. Eu te ajudo.”", "nix_r_quarto", efeitos={"relacoes": {"nix": {"afeto": 4}}}),
    op("nix_r_nao", "“Agora não consigo. Mais tarde.”", "hub_refeitorio"),
], chegada={"flags": {"nix_r_ini": False}, "tempo": 5}, dados={"raiz": True}, fundo="refeitorio")

cena("nix_r_quarto", [
    "Ela leva você por um corredor que você nunca viu, e abre uma porta marcada com uma placa discreta: “Somente funcionários”.",
    sis("Você entrou na <b>área dos funcionários</b>. Ela só abre com a permissão de alguém daqui, e vai fechar de novo quando você sair."),
    "O quarto da Nix é maior do que o seu: cama de casal com colcha vinho, um espelho de corpo inteiro, uma penteadeira cheia de frascos e um perfume doce que você não consegue nomear.",
    f("nix", "Me ajuda mesmo?"),
    f("thiago", "Ajudo."),
    "Ela estende dois vestidos sobre a cama: um preto, simples e comprido, e um vermelho, de decote fundo.",
    f("nix", "Qual?"),
], opcoes=[
    op("nix_v_preto", "Apontar o vestido preto", "nix_r_vestido", efeitos={"flags": {"nix_vestido": "preto"}}),
    op("nix_v_vermelho", "Apontar o vestido vermelho", "nix_r_vestido", efeitos={"flags": {"nix_vestido": "vermelho"}}),
], chegada={"flags": {"nix_r_ini": True}, "conhece": ["nix"], "tempo": 5}, dados={"raiz": True}, fundo="suite14")

cena("nix_r_vestido", [
    f("nix", "Boa escolha."),
    "E, sem aviso, ela começa a tirar a roupa. Você sente o rosto esquentar e vira os olhos para o teto, depois para o chão, depois para nada. Ela é uma súcubo, você lembra tarde demais.",
    "Quando olha de novo, ela está de lingerie preta, muito segura de si, e você fica paralisado.",
    "Ela se aproxima, dá um selinho rápido nos seus lábios e sorri.",
    f("nix", "Nunca viu uma mulher assim?"),
    f("thiago", "Não."),
    "Ela ri, baixinho, e veste o vestido que você escolheu.",
    n("O preto cai como uma sombra, discreto e perigoso.", se={"flag": "nix_vestido", "valor": "preto"}),
    n("O vermelho acende o quarto inteiro, como uma brasa.", se={"flag": "nix_vestido", "valor": "vermelho"}),
    f("nix", "Me ajuda com o zíper? Atrás."),
    "Você puxa o zíper devagar, com dedos que não sabem onde pousar. Ela olha para você pelo espelho.",
    f("nix", "Ficou bom mesmo?"),
    f("thiago", "Ficou."),
    "Outro selinho. Mais longo.",
    f("nix", "Esteja na porta de entrada do salão de festas às sete da noite, no dia do Baile. Você entra comigo."),
    f("thiago", "Obrigado, Nix."),
    "Ela dá mais um beijo no seu rosto, e você sai do quarto todo nervoso.",
], destino_auto="nix_r_saida", chegada={"relacoes": {"nix": {"afeto": 6}}, "barras": {"sanidade": 2}, "tempo": 20}, dados={"raiz": True}, fundo="suite14")

cena("nix_r_saida", [
    "Você está sozinho no corredor da área dos funcionários, pela primeira vez. Paredes sem quadros, portas sem número, uma luz amarela que não esquenta.",
    "De longe vêm latidos curtos. Você pensa na Maya e segue o som por alguns passos. Ao dobrar a esquina, não há nada: só o chão limpo e uma porta fechada.",
    "Os latidos param. Você vira para voltar e vê, no fim do corredor, uma gata branca de olhos azuis, sentada no meio da luz. A Aurora.",
    "Ela te olha por um segundo, entra na sombra de uma porta aberta e desaparece como se o escuro a tivesse engolido.",
    pens("A Maya não estava aqui. E a Aurora nunca esteve."),
    "Uma funcionária que você não conhece te conduz de volta ao refeitório, e a porta se tranca atrás de você com um estalo.",
    sis("A área dos funcionários <b>fechou de novo</b>. Missão concluída: <b>Roupa do Baile da Nix</b>. Na noite anterior ao Baile, o <b>bar</b> pode ter novidades. No dia do Baile, esteja no <b>salão de festas às 19h</b>."),
    sis("Para o Baile, você ainda precisa ter feito a <b>2ª missão do Arthur</b> (10 fragmentos do Homem das Faixas).", se={"flag": "inv2_estado", "diferente": "concluida"}),
], destino_auto="hub_refeitorio",
   chegada={"flags": {"nix_r_estado": "concluido", "nix_dia": "@dia", "lugar": "refeitorio"}, 
            "tirar_marcadores_texto": [{"area": "refeitorio", "texto": "Nix está comendo (nos horários de refeição)"}],
            "marcadores": [{"area": "salao_festas", "texto": "Nix espera na porta do Baile (19h, depois que o dia virar)"}, {"area": "bar", "texto": "O bar à noite (a Eugénie sumiu)"}], "tempo": 5},
   dados={"raiz": True}, fundo="refeitorio")

# =====================================================================
# NO BAR: ONDE ESTÁ A EUGÉNIE?  (a última conversa antes do Baile)
# =====================================================================
cena("eug_bar", [
    "Quase todos os hóspedes estão no bar hoje: Arthur com o caderno, Louise e Gabriel num sofá, e outros que você só conhece de vista. Jehan serve em silêncio.",
    f("louise", "Thiago! Até que enfim. Você viu a Eugénie?"),
    f("thiago", "Não vejo faz tempo. Desde o dia da cozinha."),
    f("gabriel", "Ninguém vê. Faz dias que a mesa dela no refeitório está vazia."),
    f("arthur", "Eu já anotei. Foi a última vez que alguém a viu, entrando na cozinha trancada. Não é a primeira vez que alguém some neste hotel."),
    "Um silêncio se espalha pelo bar. Todos acham isso estranho, e ninguém diz mais nada.",
], destino_auto="bar_base",
   chegada={"flags": {"eug_bar": True}, "tirar_marcadores_texto": [{"area": "bar", "texto": "O bar à noite (a Eugénie sumiu)"}],
            "relacoes": {"arthur": {"afeto": 2}}, "barras": {"sanidade": -2}, "tempo": 25}, dados={"raiz": True}, fundo="bar")

# =====================================================================
# LUA DE CRISTAL — Mavis, à noite, depois da Roupa do Baile (a conversa muda por A/B)
# =====================================================================
cena("lua_quarto", [
    "Quando você abre a porta da suíte, uma gata branca está deitada no meio da sua cama, de olhos azuis abertos. É a Aurora.",
    "Ela pula no chão, passa entre as suas pernas e sai pelo corredor, sem pressa, olhando para trás de vez em quando para ver se você vem.",
], opcoes=[
    op("lua_seguir", "Seguir a Aurora", "lua_sacada", efeitos={"tempo": 8}),
    op("lua_ficar", "Deixar a gata ir embora e ficar no quarto", "hub_suite14"),
], dados={"raiz": True}, fundo="suite14")

cena("lua_sacada", [
    "Ela leva você a uma sacada que você nunca tinha visto. A lua é enorme e redonda, quase cristal. Mavis está de costas, apoiada no parapeito. Aurora sobe no mármore e se senta.",
    f("mavis", "Aurora gosta de vir aqui. Ela tem um jeito de achar quem está precisando de companhia."),
    n("“Eu descobri algumas coisas desde aquela noite,” você diz. “Mas prefiro não falar nisso agora.” Ela te olha por um instante. “Tudo bem.”", se={"flag": "caminho_fim", "valor": "A"}),
    n("“Mavis... eu queria pedir desculpa. Este lugar está me deixando louco.” Ela suspira, ainda fria. “Eu sei o que existe aqui. Provavelmente alguém está te atormentando. Acontece com pessoas boas.” Quase sorri. “Tudo bem.”", se={"flag": "caminho_fim", "valor": "B"}),
    f("thiago", "Esse lugar é esquisito. Coisas estranhas acontecem."),
    f("mavis", "Pessoas boas acabam ficando estranhas aqui dentro."),
    "Ela muda de assunto, como quem fecha uma porta com cuidado.",
    f("mavis", "Vai ter um baile, sabia?"),
    f("thiago", "Eu ouvi falar."),
    f("mavis", "Você sabe dançar?"),
    f("thiago", "Nem um pouco."),
    f("mavis", "Eu te ensino. Vem. Põe a mão aqui. Um, dois, três..."),
    "Você pisa no pé dela na primeira volta, e na segunda.",
    f("thiago", "Desculpa!"),
    f("mavis", "Está indo bem. Devagar."),
    "Aurora observa os dois do parapeito, de olhos azuis muito abertos. Passos pesados vêm da porta da sacada.",
    f("jonathan", "Mavis. Já é tarde."),
    "Mavis dá um sorrisinho sem graça. Aurora salta, arranha a perna de Jonathan, e ele a empurra com o pé.",
    f("mavis", "Aurora, não faça isso. Jonathan, também não precisava disso."),
    f("jonathan", "Ela me arranhou."),
    f("mavis", "Eu estava ensinando o Thiago a dançar. Ele não sabe, mas acho que já está tarde. Boa noite."),
    "Mavis pega a gata e sai. Quando você faz menção de segui-la, Jonathan põe a mão aberta no seu peito.",
    f("jonathan", "Fique longe da minha noiva."),
], destino_auto="hub_suite14",
   chegada={"flags": {"lua_feito": True, "lugar": "suite14"}, "relacoes": {"mavis": {"afeto": 5}, "jonathan": {"afeto": -5}, "aurora": {"afeto": 3}},
            "barras": {"sanidade": 3}, "tempo": 40}, dados={"raiz": True}, fundo="salao_festas")

# =====================================================================
# 19h — A NIX NA PORTA DO SALÃO. O Baile continua trancado depois daqui.
# =====================================================================
cena("baile_nix_porta", [
    "Às sete em ponto você já está pronto. Vai ao quarto, se arruma com a roupa do Baile e desce até o salão.",
    n("O terno formal azul-noite cai como se tivesse nascido em você.", se={"flag": "traje_baile", "valor": "formal"}),
    n("O casaco de veludo vinho de gola alta chama atenção demais, e você sabe disso.", se={"flag": "traje_baile", "valor": "ousado"}),
    n("O terno cinza, discreto, te deixa quase invisível.", se={"flag": "traje_baile", "valor": "simples"}),
    "A Nix está encostada ao lado das portas do salão, deslumbrante.",
    n("O vestido preto escorre pelo corpo dela como tinta.", se={"flag": "nix_vestido", "valor": "preto"}),
    n("O vestido vermelho pega fogo sob os lustres.", se={"flag": "nix_vestido", "valor": "vermelho"}),
    f("nix", "Você veio."),
    "Ela puxa você pela gola, sorri, e te beija de verdade, dessa vez um beijo demorado, que te deixa sem chão.",
    f("nix", "Eu vou distrair o Jonathan. Você entra."),
    "Ela atravessa o corredor, chama Jonathan pelo nome e o puxa pelo braço para conversar. Mavis se junta aos dois, intrigada. As costas deles estão para a porta.",
    "Você respira fundo, empurra a porta com a ponta dos dedos e entra de penetra. A música já começou, e o salão inteiro brilha.",
], destino_auto="baile_nix_fim",
   chegada={"flags": {"baile_penetra": True}, "relacoes": {"nix": {"afeto": 6}}, "tempo": 5}, dados={"raiz": True}, fundo="salao_festas")

cena("baile_nix_fim", [
    "As luzes, as vozes e as risadas se misturam. Você pisa no piso quadriculado, que brilha como água escura. O Baile da Fundação começou.",
    sis("<b>FIM DA PARTE JOGÁVEL (versão 1.6.0).</b> Você entrou no Baile de penetra, mas o salão ainda está sendo preparado: o <b>Baile da Fundação</b> será o próximo capítulo. Seu progresso foi salvo e você pode continuar explorando o hotel."),
], destino_auto="hub_salao_festas", chegada={"flags": {"baile_inicio": True, "lugar": "salao_festas"}, "tempo": 5}, dados={"raiz": True}, fundo="salao_festas")

# ---------------------------------------------------------------------
# Opções nos lugares (hubs)
# ---------------------------------------------------------------------
_inserir_opcao("bar_base", op("roupa_bar_op", "Louise e Gabriel acenam: o convite do Baile chegou", "roupa_bar",
    se=[{"flag": "pos_estado", "valor": "concluido"}, {"flag": "vestido_estado", "valor": "concluido"}, {"flag": "roupa_ini", "diferente": True}, HORA_BAR]))
_inserir_opcao("hall_base", op("teto_op", "Jonathan está de pé perto da lista de convidados", "teto_jonathan",
    se=[{"flag": "roupa_estado", "valor": "concluido"}, {"flag": "teto_ini", "diferente": True}, DIA]))
_inserir_opcao("biblioteca_base", op("teto_pal_op", "Pedir o frasco ao Senhor Pálido (para o Jonathan)", "teto_pal",
    se=[{"flag": "teto_ini", "valor": True}, {"flag": "teto_pal_feito", "diferente": True}, DIA]))
_inserir_opcao("hall_base", op("teto_fim_op", "Contar ao Jonathan que não conseguiu o frasco", "teto_fim",
    se=[{"flag": "teto_pal_feito", "valor": True}, {"flag": "teto_fim", "diferente": True}, DIA]))
_inserir_opcao("hub_refeitorio", op("nix_r_op", "Falar com a Nix, que come sozinha numa ponta da sala", "nix_r_refeitorio",
    se=[{"flag": "nix_r_aberta", "valor": True}, {"flag": "nix_r_ini", "diferente": True}, {"flag": "@refeicao"}]))
_inserir_opcao("bar_base", op("eug_bar_op", "Juntar-se aos hóspedes no bar (todos conversam baixo)", "eug_bar",
    se=[{"flag": "nix_r_estado", "valor": "concluido"}, {"flag": "eug_bar", "diferente": True}, {"flag": "nix_dia", "valor": "@dia"}, HORA_BAR]))
_inserir_opcao("suite_base", op("lua_op", "Há uma gata branca deitada na sua cama", "lua_quarto",
    se=[{"flag": "roupa_estado", "valor": "concluido"}, {"flag": "lua_feito", "diferente": True}, {"flag": "@hora", "min": 21, "max": 23}]))

# o Baile: só de penetra, no dia depois da Nix, às 19h
_tirar_opcao("hub_salao_festas", "baile_op")
_inserir_opcao("hub_salao_festas", op("baile_nix_op", "Ir ao encontro da Nix, na porta do salão de festas", "baile_nix_porta",
    se=[{"flag": "nix_r_estado", "valor": "concluido"}, {"flag": "@dia_passou:nix_dia"}, {"flag": "inv2_estado", "valor": "concluida"},
        {"flag": "baile_inicio", "diferente": True}, {"flag": "@hora", "min": 19, "max": 21}]))

# o Teto de Vidro tira o livro do Pálido da biblioteca (se ainda não tinha sido feito): ele só volta depois do Baile
_cena("teto_jonathan")["chegada"]["flags"]["pal_perdido"] = True
