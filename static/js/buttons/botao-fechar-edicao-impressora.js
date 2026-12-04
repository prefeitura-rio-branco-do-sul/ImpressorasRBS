(function () {
    function fechar() {
        if (typeof window.fecharEdicaoImpressora === "function") {
            window.fecharEdicaoImpressora();
        }
    }

    document.addEventListener("click", function (evento) {
        if (evento.target.closest("#btn-fechar-edicao-impressora, #btn-cancelar-edicao-impressora")) {
            fechar();
        }
    });
})();
