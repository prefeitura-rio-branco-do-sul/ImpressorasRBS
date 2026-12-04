(function () {
    document.addEventListener("submit", function (evento) {
        if (evento.target && (evento.target.id === "form-edicao-impressora" || evento.target.matches("#editar-impressora form"))) {
            if (typeof window.salvarEdicaoImpressora === "function") {
                window.salvarEdicaoImpressora(evento);
            }
        }
    });
})();
