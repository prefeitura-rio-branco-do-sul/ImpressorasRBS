(function () {
    const botao = document.getElementById("btn-toners-nao-confiaveis");
    if (!botao) return;

    botao.addEventListener("click", () => {
        window.alternarSecaoMenu(
            "toners-nao-confiaveis",
            window.mostrarTonersNaoConfiaveis
        );
    });
})();
