(function () {
    function mostrarAbahistorico(tipo) {
        const tab = document.getElementById(`barra-${tipo}`);
        const painel = document.getElementById(`historico-painel-${tipo}`);
        if (!tab || !painel) return;

        document.querySelectorAll(".historico-aba").forEach(botao => {
            const selecionada = botao === tab;
            botao.classList.toggle("ativa", selecionada);
            botao.setAttribute("aria-selected", String(selecionada));
        });

        document.querySelectorAll(".historico-painel").forEach(secao => {
            secao.hidden = secao !== painel;
        });
    }

    function montarAbasHistorico(area, contagens) {
        const modelo = document.getElementById("tpl-historico-abas");
        const cabecalho = area.querySelector(".cabecalho-lista");
        if (!modelo || !cabecalho) return;

        const abas = modelo.content.cloneNode(true);
        abas.querySelectorAll("[data-contagem]").forEach(elemento => {
            elemento.textContent = contagens[elemento.dataset.contagem] ?? 0;
        });
        abas.querySelectorAll("[data-aba]").forEach(botao => {
            botao.addEventListener("click", () => mostrarAbahistorico(botao.dataset.aba));
        });
        cabecalho.after(abas);
    }

    window.mostrarAbahistorico = mostrarAbahistorico;
    window.montarAbasHistorico = montarAbasHistorico;
})();
