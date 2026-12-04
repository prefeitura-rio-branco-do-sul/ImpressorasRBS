(function () {
    const corpoTabela = document.getElementById("corpo-tabela-impressoras");
    if (!corpoTabela) return;

    corpoTabela.addEventListener("click", function (evento) {
        if (evento.target.closest("button, a, input, select")) return;

        const linha = evento.target.closest("tr[data-ip]");
        if (!linha || !corpoTabela.contains(linha)) return;

        if (typeof window.abrirFichaImpressora === "function") {
            window.abrirFichaImpressora(linha);
        }
    });

    corpoTabela.addEventListener("keydown", function (evento) {
        if (evento.target.closest("button, a, input, select")) return;

        const linha = evento.target.closest("tr[data-ip]");
        if (!linha || !corpoTabela.contains(linha)) return;

        if (typeof window.abrirFichaImpressoraComTeclado === "function") {
            window.abrirFichaImpressoraComTeclado(evento, linha);
        }
    });
})();
