(function () {
    function criarTabelaHistorico(lista, tipo) {
        const idModelo = !lista || lista.length === 0
            ? "tpl-historico-vazio"
            : `tpl-historico-tabela-${tipo}`;
        const modelo = document.getElementById(idModelo);
        if (!modelo) return document.createDocumentFragment();

        const tabela = modelo.content.cloneNode(true);
        const linhaModelo = tabela.querySelector("tr[data-linha]");
        if (!linhaModelo) return tabela;

        const corpo = linhaModelo.parentNode;
        linhaModelo.remove();

        lista.forEach(item => {
            const linha = linhaModelo.cloneNode(true);
            linha.removeAttribute("data-linha");
            linha.querySelectorAll("[data-campo]").forEach(celula => {
                celula.textContent = item[celula.dataset.campo] || "-";
            });
            corpo.appendChild(linha);
        });

        return tabela;
    }

    window.criarTabelaHistorico = criarTabelaHistorico;
})();
