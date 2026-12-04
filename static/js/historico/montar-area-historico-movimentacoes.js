(function () {
    function montarAreaHistorico(area, dados) {
        const modelo = document.getElementById("tpl-historico-area");
        if (!modelo) return;

        const conteudo = modelo.content.cloneNode(true);
        conteudo.querySelector('[data-campo="limite"]').textContent =
            dados.paginacao.limite;

        conteudo.querySelectorAll("[data-secao]").forEach(destino => {
            destino.replaceWith(
                window.criarSecaoHistorico(
                    destino.dataset.titulo,
                    dados[destino.dataset.fonte],
                    destino.dataset.tipo
                )
            );
        });

        area.replaceChildren(conteudo);
    }

    window.montarAreaHistorico = montarAreaHistorico;
})();
