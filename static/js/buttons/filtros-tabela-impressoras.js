(function () {
    document.addEventListener("input", function (evento) {
        if (evento.target && evento.target.id === "filtro-impressoras") {
            if (typeof window.filtrarTabelaDashboard === "function") {
                window.filtrarTabelaDashboard();
            }
        }
    });

    document.addEventListener("change", function (evento) {
        if (evento.target && evento.target.id === "filtro-setor") {
            if (typeof window.filtrarTabelaDashboard === "function") {
                window.filtrarTabelaDashboard();
            }
        }
    });

    document.addEventListener("click", function (evento) {
        const botao = evento.target.closest(".filtro-status button[data-filtro-status]");
        if (botao) {
            const status = botao.getAttribute("data-filtro-status");
            if (typeof window.definirFiltroStatus === "function") {
                window.definirFiltroStatus(status, botao);
            }
        }
    });
})();
