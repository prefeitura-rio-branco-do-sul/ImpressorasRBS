(function () {
    const botao = document.getElementById("btn-menu-impressoras");
    if (!botao) return;

    botao.addEventListener("click", () => {
        window.alternarSecaoMenu("impressoras", window.abrirImpressoras);
    });
})();
