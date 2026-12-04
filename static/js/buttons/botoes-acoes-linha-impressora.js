(function () {
    function criarBotoesAcoesLinhaImpressora(impressora, setor) {
        const tpl = document.getElementById("tpl-botoes-acoes-linha-impressora");
        if (!tpl) {
            return document.createElement("td");
        }

        const fragmento = tpl.content.cloneNode(true);
        const td = fragmento.querySelector("td");
        const btnEditar = td.querySelector('[data-acao="editar-impressora"]');
        const btnExcluir = td.querySelector('[data-acao="excluir-impressora"]');

        const podeEditar = typeof window.painelPode === "function" && window.painelPode("printers.edit");
        const podeExcluir = typeof window.painelPode === "function" && window.painelPode("printers.delete");

        if (podeEditar && btnEditar) {
            btnEditar.setAttribute("aria-label", `Editar cadastro de ${setor}`);
            btnEditar.addEventListener("click", function (evento) {
                evento.stopPropagation();
                if (typeof window.abrirEdicaoImpressora === "function") {
                    window.abrirEdicaoImpressora(impressora);
                }
            });
        } else if (btnEditar) {
            btnEditar.remove();
        }

        if (podeExcluir && btnExcluir) {
            btnExcluir.setAttribute("aria-label", `Excluir ${setor} do painel`);
            btnExcluir.addEventListener("click", function (evento) {
                evento.stopPropagation();
                if (typeof window.excluirImpressoraPainel === "function") {
                    window.excluirImpressoraPainel(impressora);
                }
            });
        } else if (btnExcluir) {
            btnExcluir.remove();
        }

        return td;
    }

    window.criarBotoesAcoesLinhaImpressora = criarBotoesAcoesLinhaImpressora;
})();
