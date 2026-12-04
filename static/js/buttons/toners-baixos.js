(function () {
    function atualizarDescricaoTonerBaixo() {
        if (typeof window.atualizarDescricaoSecao === "function") {
            const tonersNaoConfiaveis = window.tonersNaoConfiaveis;
            const limite = window.LIMITE_TONER_BAIXO || 20;
            window.atualizarDescricaoSecao(
                tonersNaoConfiaveis === null
                    ? "Dados de toner baixo indisponíveis. Aguarde a próxima atualização."
                    : `Impressoras online com toner em ${limite}% ou menos. Leituras não confiáveis são excluídas, exceto estimativas identificadas como tal.`
            );
        }
    }

    async function mostrarTonerBaixo() {
        if (typeof window.resetarFiltrosTabela === "function") {
            window.resetarFiltrosTabela();
        }
        if (typeof window.esconderAreas === "function") {
            window.esconderAreas();
        }

        const lista = document.getElementById("area-lista");
        if (!lista) {
            console.error("ERRO: area-lista não encontrada.");
            return;
        }

        lista.style.display = "block";
        const tabela = document.getElementById("tabela-impressoras");
        if (tabela) {
            tabela.classList.add("tabela-impressoras-toner-baixo");
        }

        const titulo = document.getElementById("titulo-grupo");
        if (titulo) {
            titulo.textContent = "Toners baixos";
        }

        window.filtroTonerBaixo = true;
        atualizarDescricaoTonerBaixo();

        if (typeof window.filtrarTabelaDashboard === "function") {
            window.filtrarTabelaDashboard();
        }

        window.scrollTo({
            top: lista.offsetTop - 20,
            behavior: "smooth"
        });
    }

    function abrirListaTonerBaixoPainel() {
        if (typeof window.abrirListaGrafico === "function") {
            window.abrirListaGrafico(null, "Online");
        }
        window.filtroTonerBaixo = true;
        const titulo = document.getElementById("titulo-grupo");
        if (titulo) {
            titulo.textContent = "Toners baixos";
        }
        atualizarDescricaoTonerBaixo();
        const tabela = document.getElementById("tabela-impressoras");
        if (tabela) {
            tabela.classList.add("tabela-impressoras-toner-baixo");
        }
        if (typeof window.filtrarTabelaDashboard === "function") {
            window.filtrarTabelaDashboard();
        }
    }

    document.addEventListener("click", function (evento) {
        const btn = evento.target.closest('#btn-toners-baixos, #menu-lateral [data-secao="toners-baixos"]');
        if (btn) {
            if (typeof window.alternarSecaoMenu === "function") {
                window.alternarSecaoMenu("toners-baixos", mostrarTonerBaixo);
            }
        }
    });

    window.mostrarTonerBaixo = mostrarTonerBaixo;
    window.abrirListaTonerBaixoPainel = abrirListaTonerBaixoPainel;
    window.atualizarDescricaoTonerBaixo = atualizarDescricaoTonerBaixo;
})();
