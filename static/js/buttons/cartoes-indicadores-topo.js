(function () {
    document.addEventListener("click", function (evento) {
        const cartaoToner = evento.target.closest("#cartao-toner-baixo-painel, .cartao-toner");
        if (cartaoToner) {
            if (typeof window.abrirListaTonerBaixoPainel === "function") {
                window.abrirListaTonerBaixoPainel();
            }
            return;
        }

        const elementoStatus = evento.target.closest("[data-status-filtro]");
        if (elementoStatus) {
            const status = elementoStatus.getAttribute("data-status-filtro");
            if (status && typeof window.abrirListaGrafico === "function") {
                window.abrirListaGrafico(null, status);
            }
            return;
        }
    });
})();
