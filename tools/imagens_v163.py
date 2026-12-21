# v1.6.3 — novas imagens (Mordomo, quarto da Nix, área dos funcionários, sacada)
for _id, _f in [("nix_r_quarto","quarto_nix"),("nix_r_vestido","quarto_nix"),
                ("nix_r_saida","area_funcionarios"),("nix_bar_corredor","area_funcionarios"),
                ("lua_sacada","sacada")]:
    _cena(_id)["fundo"] = _f
