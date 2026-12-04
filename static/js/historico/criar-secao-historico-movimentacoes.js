(function () {
    function criarSecaoHistorico(titulo, lista, tipo) {
        const modelo = document.getElementById("tpl-historico-secao");
        if (!modelo) return document.createDocumentFragment();

        const secao = modelo.content.cloneNode(true);
        secao.querySelector('[data-campo="titulo"]').textContent = titulo;
        secao.querySelector('[data-campo="contagem"]').textContent =
            Array.isArray(lista) ? lista.length : 0;
        secao
            .querySelector("[data-tabela]")
            .appendChild(window.criarTabelaHistorico(lista, tipo));

        return secao;
    }

    window.criarSecaoHistorico = criarSecaoHistorico;
})();
