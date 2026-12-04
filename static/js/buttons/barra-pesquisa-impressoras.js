(function () {
    const barra = document.getElementById("barra-pesquisa");
    const campo = document.getElementById("pesquisa");
    if (!barra || !campo) return;

    function focarPesquisa() {
        if (document.body.classList.contains("menu-recolhido") && window.alternarMenu) {
            window.alternarMenu();
        }
        setTimeout(() => campo.focus(), 150);
    }

    barra.addEventListener("click", focarPesquisa);
    campo.addEventListener("keyup", () => {
        if (window.pesquisarImpressoras) window.pesquisarImpressoras();
    });
    window.focarPesquisa = focarPesquisa;
})();
