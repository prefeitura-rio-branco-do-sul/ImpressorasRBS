(function () {
    const botao = document.getElementById("btn-historico");
    if (!botao) return;

    botao.addEventListener("click", () => {
        window.alternarSecaoMenu("historico", window.mostrarhistorico);
    });
})();
