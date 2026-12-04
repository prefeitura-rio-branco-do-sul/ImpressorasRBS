(function () {
    function abrirStatusGrafico(evento, roscaElemento) {
        const rosca = roscaElemento || (evento ? evento.currentTarget : null) || document.getElementById("grafico-rosca");
        if (!rosca) return;
        const total = Number(rosca.dataset.total || 0);
        if (!total) return;

        const limites = rosca.getBoundingClientRect();
        const x = evento.clientX - (limites.left + limites.width / 2);
        const y = evento.clientY - (limites.top + limites.height / 2);
        const raio = Math.hypot(x, y);
        if (raio < 59 || raio > Math.min(limites.width, limites.height) / 2) {
            return;
        }

        const angulo = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
        const percentual = Number(rosca.dataset.percentualOnline);
        if (typeof window.abrirListaGrafico === "function") {
            window.abrirListaGrafico(
                null,
                (angulo / (2 * Math.PI) * 100 < percentual) ? "Online" : "Offline"
            );
        }
    }

    function atualizarGraficos(impressoras, online, offline) {
        const total = impressoras.length;
        const percentual = total
            ? Math.round((online / total) * 100)
            : 0;
        const rosca = document.getElementById("grafico-rosca");
        const percentualElemento = document.getElementById("percentual-online");
        const legendaOnline = document.getElementById("legenda-online");
        const legendaOffline = document.getElementById("legenda-offline");
        const subtitulo = document.getElementById("subtitulo-visao-geral");

        if (rosca) {
            rosca.dataset.total = String(total);
            rosca.dataset.percentualOnline = String(percentual);
            rosca.style.setProperty("--percentual-online", `${percentual}%`);
            rosca.classList.toggle("sem-dados", total === 0);
            rosca.setAttribute(
                "aria-label",
                `${online} impressoras online e ${offline} offline`
            );
        }
        if (percentualElemento) {
            percentualElemento.textContent = `${percentual}%`;
        }
        if (legendaOnline) legendaOnline.textContent = online;
        if (legendaOffline) legendaOffline.textContent = offline;
        if (subtitulo) {
            subtitulo.textContent = total
                ? "Acompanhe o status e a distribuição dos equipamentos por setor."
                : "Ainda não houve coleta registrada.";
        }

        const contagemSetores = new Map();
        impressoras.forEach(impressora => {
            const grupo = impressora.grupo || "OUTRAS";
            contagemSetores.set(
                grupo,
                (contagemSetores.get(grupo) || 0) + 1
            );
        });
        const setores = [...contagemSetores.entries()]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .slice(0, 8);
        const lista = document.getElementById("grafico-setores");
        const subtituloSetores = document.getElementById("subtitulo-setores");
        if (!lista) return;

        lista.replaceChildren();
        if (!setores.length) {
            const vazio = document.createElement("p");
            vazio.className = "grafico-vazio";
            vazio.textContent = "Aguardando coleta dos equipamentos...";
            lista.appendChild(vazio);
            if (subtituloSetores) {
                subtituloSetores.textContent = "Setores com mais impressoras";
            }
            return;
        }

        const maiorContagem = setores[0][1];
        setores.forEach(([grupo, quantidade]) => {
            const linha = document.createElement("button");
            linha.type = "button";
            linha.className = "barra-setor-linha";
            linha.setAttribute("data-grupo-grafico", grupo);
            linha.setAttribute(
                "aria-label",
                `Ver ${quantidade} impressoras do setor ${grupo}`
            );
            linha.addEventListener(
                "click",
                () => {
                    if (typeof window.abrirListaGrafico === "function") {
                        window.abrirListaGrafico(grupo, null);
                    }
                }
            );

            const rotulo = document.createElement("span");
            rotulo.className = "barra-setor-rotulo";
            rotulo.textContent = grupo;
            rotulo.title = grupo;

            const trilho = document.createElement("div");
            trilho.className = "barra-setor-trilho";
            const barra = document.createElement("span");
            barra.className = "barra-setor-valor";
            barra.style.width = `${Math.max(3, (quantidade / maiorContagem) * 100)}%`;
            barra.setAttribute("aria-label", `${quantidade} impressoras`);
            trilho.appendChild(barra);

            const totalSetor = document.createElement("strong");
            totalSetor.className = "barra-setor-total";
            totalSetor.textContent = quantidade;

            linha.append(rotulo, trilho, totalSetor);
            lista.appendChild(linha);
        });
        if (subtituloSetores) {
            subtituloSetores.textContent =
                `Os ${setores.length} setores com mais impressoras`;
        }
    }

    document.addEventListener("click", function (evento) {
        const rosca = evento.target.closest("#grafico-rosca");
        if (rosca) {
            abrirStatusGrafico(evento, rosca);
        }
    });

    window.abrirStatusGrafico = abrirStatusGrafico;
    window.atualizarGraficos = atualizarGraficos;
})();
