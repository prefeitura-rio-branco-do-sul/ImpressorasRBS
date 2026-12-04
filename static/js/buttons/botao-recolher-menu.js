(function () {
    const btnToggle = document.getElementById("btn-toggle-menu");
    if (!btnToggle) return;

    function alternarMenu() {
        const corpo = document.body;

        if (window.matchMedia("(max-width: 768px)").matches) {
            const menuAberto = corpo.classList.toggle("menu-aberto-mobile");
            const acao = menuAberto ? "Fechar" : "Abrir";

            btnToggle.setAttribute("aria-expanded", String(menuAberto));
            btnToggle.setAttribute("aria-label", `${acao} menu`);
            btnToggle.setAttribute("title", `${acao} menu`);
            const texto = btnToggle.querySelector(".texto-toggle");
            if (texto) texto.textContent = `${acao} Menu`;
            return;
        }

        corpo.classList.remove("menu-aberto-mobile");
        const estaRecolhido = corpo.classList.toggle("menu-recolhido");

        try {
            localStorage.setItem("menu_recolhido", estaRecolhido ? "1" : "0");
        } catch (erro) {
            console.error("Não foi possível salvar o estado do menu:", erro);
        }

        btnToggle.setAttribute("aria-expanded", String(!estaRecolhido));
        btnToggle.setAttribute(
            "title",
            estaRecolhido ? "Expandir menu lateral" : "Recolher menu lateral"
        );
        btnToggle.setAttribute(
            "aria-label",
            estaRecolhido ? "Expandir menu lateral" : "Recolher menu lateral"
        );
        const texto = btnToggle.querySelector(".texto-toggle");
        if (texto) {
            texto.textContent =
                estaRecolhido ? "Expandir Menu" : "Recolher Menu";
        }
    }

    btnToggle.addEventListener("click", alternarMenu);
    window.alternarMenu = alternarMenu;
})();
