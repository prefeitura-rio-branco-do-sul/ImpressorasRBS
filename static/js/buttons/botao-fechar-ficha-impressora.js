(function () {
    document.addEventListener("click", function (evento) {
        const botao = evento.target.closest("#btn-fechar-ficha-impressora, #ficha-impressora .ficha-impressora-fechar");
        if (botao) {
            if (typeof window.fecharFichaImpressora === "function") {
                window.fecharFichaImpressora();
            }
        }
    });
})();
