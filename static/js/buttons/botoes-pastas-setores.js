(function () {
    const areaPastas = document.getElementById("area-pastas");
    if (!areaPastas) return;

    areaPastas.addEventListener("click", function (event) {
        const botao = event.target.closest("button[data-grupo]");
        if (!botao || !areaPastas.contains(botao)) return;

        const grupo = botao.getAttribute("data-grupo");
        if (grupo && typeof window.abrirPastas === "function") {
            window.abrirPastas(grupo);
        }
    });
})();
