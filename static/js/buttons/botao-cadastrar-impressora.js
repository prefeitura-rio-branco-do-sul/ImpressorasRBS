(function () {
    const botao = document.getElementById("btn-cadastrar-impressora");
    if (!botao) return;

    botao.addEventListener("click", function () {
        if (typeof window.abrirCadastroImpressora === "function") {
            window.abrirCadastroImpressora();
        }
    });
})();
