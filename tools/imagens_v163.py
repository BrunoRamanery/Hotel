# v1.6.3 — novas imagens (Mordomo, quarto da Nix, área dos funcionários, sacada)
for _id, _f in [("nix_r_quarto","quarto_nix"),("nix_r_vestido","quarto_nix"),
                ("nix_r_saida","cena_aurora_sombra"),("nix_bar_corredor","cena_mordomo_porta"),
                ("lua_sacada","cena_danca_mavis")]:
    _cena(_id)["fundo"] = _f

for _id, _f in [("teto_jonathan","cena_jonathan_lista"),("teto_pal_b","cena_palido_furioso"),
                ("ataque_golpe","cena_perseguicao"),("roupa_quarto","quarto_bellacourt")]:
    _cena(_id)["fundo"] = _f
# Pálido furioso: retrato com olhos vermelhos
for _l in _cena("teto_pal_b")["narrativa"]:
    if isinstance(_l, dict) and _l.get("quem") == "nosferatu":
        _l["quem"] = "nosferatu_vermelho"
