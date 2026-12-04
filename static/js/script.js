  
/* ======================================================
HORÁRIO
====================================================== */

function painelPode(permissao) {
    return Boolean(
        window.PAINEL_ADMIN ||
        (window.PAINEL_PERMISSOES || []).includes(permissao)
    );
}

function atualizarHorario() {
    const elemento = document.getElementById("horario");

    if (elemento) {
        elemento.textContent = new Date().toLocaleString("pt-BR");
    }
}

atualizarHorario();

            setInterval(
                atualizarHorario,
                30000
            );


            /* ======================================================
            RESUMO
            ====================================================== */

            let impressorasRenderizadas = "";
            let filtroStatusAtual = "todos";
            let filtroTonerBaixo = false;
            let tonersNaoConfiaveis = null;
            let atualizacaoResumoSequencia = 0;
            let pesquisaImpressorasAtiva = false;

            const LIMITE_TONER_BAIXO = 7;

            Object.defineProperty(window, "filtroTonerBaixo", {
                get: () => filtroTonerBaixo,
                set: v => { filtroTonerBaixo = v; },
                configurable: true
            });
            Object.defineProperty(window, "tonersNaoConfiaveis", {
                get: () => tonersNaoConfiaveis,
                set: v => { tonersNaoConfiaveis = v; },
                configurable: true
            });
            window.LIMITE_TONER_BAIXO = LIMITE_TONER_BAIXO;
            const CORES_TONER = [
                ["ciano", "Ciano", "toner-ciano"],
                ["magenta", "Magenta", "toner-magenta"],
                ["amarelo", "Amarelo", "toner-amarelo"],
                ["preto", "Preto", "toner-preto"]
            ];
          

            function obterNivelToner(valor) {
                if (valor === null || valor === undefined) {
                    return null;
                }
                const texto = String(valor).replace("%", "").trim();
                if (!texto) return null;

                const nivel = Number(texto);
                return Number.isFinite(nivel) && nivel >= 0 && nivel <= 100
                    ? nivel
                    : null;
            }

            function impressoraComTonerBaixo(impressora, naoConfiaveis) {
                if (!naoConfiaveis) return false;
                return impressora.status === "Online" &&
                    CORES_TONER.some(([cor, nome]) => {
                        const nivel = obterNivelToner(impressora[cor]);
                        const naoConfiavel = naoConfiaveis.some(item =>
                            String(item.ip || "").trim() === String(impressora.ip || "").trim() &&
                            String(item.toner || "").trim().toLocaleLowerCase() === nome.toLocaleLowerCase()
                        );
                        const estimado = impressora.niveis_estimados &&
                            impressora.niveis_estimados[nome] &&
                            impressora.niveis_estimados[nome].nivel !== null;
                        return nivel !== null && nivel <= LIMITE_TONER_BAIXO &&
                            (!naoConfiavel || estimado);
                    });
            }

            function atualizarFiltroSetor(grupos) {
                const seletor = document.getElementById("filtro-setor");
                if (!seletor) {
                    return;
                }

                const setorSelecionado = seletor.value;
                seletor.replaceChildren(new Option("Todos os setores", ""));
                grupos.forEach(grupo => {
                    seletor.add(new Option(grupo, grupo));
                });
                seletor.value = grupos.includes(setorSelecionado)
                    ? setorSelecionado
                    : "";
            }

            function filtrarTabelaDashboard() {
                const busca = document.getElementById("filtro-impressoras");
                const setor = document.getElementById("filtro-setor");
                const normalizar = valor =>
                    String(valor || "")
                        .normalize("NFD")
                        .replace(/[\u0300-\u036f]/g, "")
                        .toLocaleLowerCase()
                        .trim();
                const termo = normalizar(busca ? busca.value : "");
                const grupoSelecionado = setor ? setor.value : "";

                document.querySelectorAll(
                    "#corpo-tabela-impressoras tr[data-ip]"
                ).forEach(linha => {
                    const correspondeTexto = [
                        linha.dataset.setor,
                        linha.dataset.grupo,
                        linha.dataset.ip,
                        linha.dataset.modelo,
                        linha.dataset.patrimonio
                    ].some(valor => normalizar(valor).includes(termo));
                    const correspondeSetor =
                        !grupoSelecionado ||
                        linha.dataset.grupo === grupoSelecionado;
                    const correspondeStatus =
                        filtroStatusAtual === "todos" ||
                        linha.dataset.status === filtroStatusAtual;
                    const correspondeToner =
                        !filtroTonerBaixo || linha.dataset.tonerBaixo === "true";

                    linha.style.display =
                        correspondeTexto &&
                        correspondeSetor &&
                        correspondeStatus &&
                        correspondeToner
                            ? ""
                            : "none";
                });
            }

            function definirFiltroStatus(status, botao) {
                filtroStatusAtual = status;
                document.querySelectorAll(
                    ".filtro-status button"
                ).forEach(item => {
                    const selecionado = item === botao;
                    item.classList.toggle("is-selected", selecionado);
                    item.setAttribute("aria-pressed", String(selecionado));
                });
                filtrarTabelaDashboard();
            }

            window.filtrarTabelaDashboard = filtrarTabelaDashboard;
            window.definirFiltroStatus = definirFiltroStatus;

            function resetarFiltrosTabela() {
                const busca = document.getElementById("filtro-impressoras");
                const setor = document.getElementById("filtro-setor");
                const botaoTodos = document.querySelector(
                    '.filtro-status button[data-filtro-status="todos"]'
                );

                if (busca) busca.value = "";
                if (setor) setor.value = "";
                filtroStatusAtual = "todos";
                filtroTonerBaixo = false;
                if (botaoTodos) definirFiltroStatus("todos", botaoTodos);
            }

            function abrirListaGrafico(grupo, status) {
                resetarFiltrosTabela();
                esconderAreas();
                secaoMenuAtiva = null;
                atualizarEstadoBotaoMenu();

                const pesquisa = document.getElementById("pesquisa");
                if (pesquisa) pesquisa.value = "";
                const lista = document.getElementById("area-lista");
                if (!lista) {
                    console.error("ERRO: area-lista não encontrada.");
                    return;
                }

                lista.style.display = "block";
                const titulo = document.getElementById("titulo-grupo");
                if (grupo) {
                    const seletor = document.getElementById("filtro-setor");
                    if (seletor) seletor.value = grupo;
                    if (titulo) titulo.textContent = grupo;
                    atualizarDescricaoSecao(
                        "Impressoras cadastradas neste setor."
                    );
                } else if (status === "todos") {
                    if (titulo) titulo.textContent = "Todas as impressoras";
                    atualizarDescricaoSecao(
                        "Impressoras cadastradas no monitoramento."
                    );
                } else {
                    if (titulo) titulo.textContent = `Impressoras ${status}`;
                    atualizarDescricaoSecao(
                        status === "Offline"
                            ? "Equipamentos que não responderam à última consulta SNMP. Isso não confirma que estão desligados."
                            : "Equipamentos que responderam à última consulta da rede."
                    );
                    const botao = document.querySelector(
                        `.filtro-status button[data-filtro-status="${status}"]`
                    );
                    definirFiltroStatus(status, botao);
                    if (status === "Offline") {
                        const tabela = document.getElementById("tabela-impressoras");
                        if (tabela) tabela.classList.add("tabela-impressoras-offline");
                    }
                }
                filtrarTabelaDashboard();
                window.scrollTo({
                    top: lista.offsetTop - 20,
                    behavior: "smooth"
                });
            }

            window.abrirListaGrafico = abrirListaGrafico;

            function renderizarImpressoras(impressoras, naoConfiaveis) {

                const dadosSerializados =
                    JSON.stringify([impressoras, naoConfiaveis]);

                if (dadosSerializados === impressorasRenderizadas) {
                    return;
                }

                const corpo =
                    document.getElementById("corpo-tabela-impressoras");

                if (!corpo) {
                    return;
                }

                const grupos = [
                    ...new Set(
                        impressoras.map(
                            impressora => impressora.grupo || "OUTRAS"
                        )
                    )
                ].sort();
                atualizarFiltroSetor(grupos);

                const pastas =
                    document.querySelector(".pastas");

                if (pastas) {
                    pastas.replaceChildren();

                    grupos.forEach(grupo => {
                        const botao = document.createElement("button");
                        botao.type = "button";
                        botao.className = "pastas";
                        botao.setAttribute("data-grupo", grupo);
                        botao.textContent = `📁\n${grupo}`;
                        pastas.appendChild(botao);
                    });
                }

                corpo.replaceChildren();

                impressoras.forEach(impressora => {
                    const linha = document.createElement("tr");
                    const grupo = impressora.grupo || "OUTRAS";
                    const setor =
                        impressora.nome_planilha ||
                        impressora.modelo ||
                        impressora.nome ||
                        "-";
                    const online = impressora.status === "Online";

                    linha.dataset.grupo = grupo;
                    linha.dataset.status = impressora.status || "Offline";
                    linha.dataset.tonerBaixo = String(
                        impressoraComTonerBaixo(impressora, naoConfiaveis)
                    );
                    linha.dataset.ip = impressora.ip || "";
                    linha.dataset.modelo =
                        impressora.modelo_cadastro || impressora.modelo || "";
                    linha.dataset.patrimonio = impressora.patrimonio || "";
                    linha.dataset.setor = setor;
                    linha.dataset.statusMensagem = impressora.status_mensagem || "";
                    linha.dataset.alertaMensagem = String(Boolean(impressora.alerta_mensagem));
                    linha.setAttribute("role", "button");
                    linha.tabIndex = 0;
                    linha.setAttribute(
                        "aria-label",
                        `Abrir ficha de ${setor}`
                    );

                    [
                        impressora.nome_planilha ||
                            impressora.modelo ||
                            impressora.nome ||
                            "-",
                        impressora.patrimonio || "-"
                    ].forEach(valor => {
                        const celula = document.createElement("td");
                        celula.textContent = valor;
                        linha.appendChild(celula);
                    });

                    const celulaIp = document.createElement("td");
                    const ip = String(impressora.ip || "").trim();
                    const octetosIp = ip.split(".");
                    const ipValido =
                        octetosIp.length === 4 &&
                        octetosIp.every(
                            octeto =>
                                /^\d{1,3}$/.test(octeto) &&
                                Number(octeto) <= 255
                        );
                    if (ipValido) {
                        const linkIp = document.createElement("a");
                        linkIp.href = `http://${ip}`;
                        linkIp.target = "_blank";
                        linkIp.rel = "noopener noreferrer";
                        linkIp.textContent = ip;
                        linkIp.title = `Abrir configuração da impressora ${ip} em nova aba`;
                        linkIp.setAttribute(
                            "aria-label",
                            `Abrir configuração da impressora ${ip} em nova aba`
                        );
                        linkIp.addEventListener(
                            "click",
                            evento => evento.stopPropagation()
                        );
                        celulaIp.appendChild(linkIp);
                    } else {
                        celulaIp.textContent = ip || "-";
                    }
                    linha.appendChild(celulaIp);

                    CORES_TONER.forEach(([cor, nome, classe]) => {
                        const celula = document.createElement("td");
                        const toner = impressora[cor];
                        const estimativa = impressora.niveis_estimados &&
                            impressora.niveis_estimados[nome];

                        if (online && toner && toner !== "-") {
                            const barra = document.createElement("div");
                            const valorToner =
                                document.createElement("div");
                            valorToner.className = "toner-valor";
                            const nivel = obterNivelToner(toner);

                            barra.className = `progress-bar ${classe}`;
                            if (nivel !== null) {
                                const percentual = nivel;
                                barra.style.width = `${percentual}%`;
                                barra.dataset.percentual = String(percentual);

                                const rotulo =
                                    document.createElement("span");
                                rotulo.className =
                                    `toner-percentual ${classe}`;
                                rotulo.textContent = `${percentual}%${estimativa ? " estimado" : ""}`;
                                rotulo.setAttribute(
                                    "aria-label",
                                    `${cor}: ${percentual}%${estimativa ? " estimado" : ""}`
                                );
                                valorToner.appendChild(rotulo);
                            } else {
                                barra.textContent = toner;
                            }

                            const progresso =
                                document.createElement("div");
                            progresso.className = "progress toner-bar";
                            progresso.dataset.toner = cor;
                            progresso.appendChild(barra);
                            valorToner.prepend(progresso);
                            celula.appendChild(valorToner);
                        } else {
                            celula.textContent = estimativa ? "Indisponível (sem chip)" : "-";
                        }

                        linha.appendChild(celula);
                    });

                    const status = document.createElement("td");
                    const seloStatus = document.createElement("span");
                    seloStatus.className = online
                        ? "badge bg-success"
                        : "badge bg-danger";
                    seloStatus.textContent = online ? "Online" : "Offline";
                    status.appendChild(seloStatus);
                    linha.appendChild(status);

                    const alerta = document.createElement("td");
                    const niveisToner = online
                        ? CORES_TONER
                            .map(([cor, nome]) => ({
                                nome,
                                nivel: obterNivelToner(impressora[cor])
                            }))
                            .filter(toner => toner.nivel !== null)
                        : [];
                    const tonersCriticos = niveisToner.filter(
                        toner => toner.nivel <= LIMITE_TONER_BAIXO
                    );
                    const tonersEmAtencao = niveisToner.filter(
                        toner =>
                            toner.nivel > LIMITE_TONER_BAIXO &&
                            toner.nivel <= 20
                    );

                    if (tonersCriticos.length) {
                        const selo = document.createElement("span");
                        selo.className = "badge bg-danger";
                        selo.textContent = `Baixo: ${tonersCriticos
                            .map(toner => `${toner.nome} ${toner.nivel}%`)
                            .join(", ")}`;
                        alerta.appendChild(selo);
                    } else if (tonersEmAtencao.length) {
                        const selo = document.createElement("span");
                        selo.className = "badge bg-warning text-dark";
                        selo.textContent = `Atenção: ${tonersEmAtencao
                            .map(toner => `${toner.nome} ${toner.nivel}%`)
                            .join(", ")}`;
                        alerta.appendChild(selo);
                    } else if (online && Object.values(impressora.niveis_estimados || {}).some(
                        estimativa => estimativa.nivel === null
                    )) {
                        const selo = document.createElement("span");
                        selo.className = "badge bg-warning text-dark";
                        selo.textContent = "Estimativa indisponível";
                        alerta.appendChild(selo);
                    } else if (online) {
                        const selo = document.createElement("span");
                        selo.className = "badge bg-success";
                        selo.textContent = "OK";
                        alerta.appendChild(selo);
                    }

                    if (impressora.alerta_mensagem && impressora.status_mensagem) {
                        const seloMsg = document.createElement("span");
                        seloMsg.className = "badge bg-danger ms-1";
                        seloMsg.textContent = `⚠️ ${impressora.status_mensagem}`;
                        seloMsg.title = `Status da mensagem: ${impressora.status_mensagem}`;
                        alerta.appendChild(seloMsg);
                    }

                    linha.appendChild(alerta);

                    const acoes = typeof window.criarBotoesAcoesLinhaImpressora === "function"
                        ? window.criarBotoesAcoesLinhaImpressora(impressora, setor)
                        : document.createElement("td");
                    linha.appendChild(acoes);
                    corpo.appendChild(linha);
                });

                impressorasRenderizadas = dadosSerializados;
                filtrarTabelaDashboard();
            }

            async function atualizarResumo() {

                const sequencia = ++atualizacaoResumoSequencia;
                try {

                    const resposta = await api.buscarDados();

                    if (!resposta.ok) {

                        throw new Error(
                            "Erro HTTP " + resposta.status
                        );

                    }


                    const impressoras =
                        await resposta.json();

                    let naoConfiaveis = null;
                    try {
                        const respostaNaoConfiaveis = await api.buscarTonersNaoConfiaveis();
                        if (!respostaNaoConfiaveis.ok) {
                            throw new Error("Erro HTTP " + respostaNaoConfiaveis.status);
                        }
                        naoConfiaveis = await respostaNaoConfiaveis.json();
                        if (!Array.isArray(naoConfiaveis)) {
                            throw new Error("Resposta inválida de toners não confiáveis.");
                        }
                    } catch (erro) {
                        console.error("Erro ao verificar toners não confiáveis:", erro);
                        naoConfiaveis = null;
                    }
                    if (sequencia !== atualizacaoResumoSequencia) return;
                    tonersNaoConfiaveis = naoConfiaveis;
                    renderizarImpressoras(impressoras, naoConfiaveis);
                    if (filtroTonerBaixo) atualizarDescricaoTonerBaixo();
                    const pesquisa =
                        document.getElementById("pesquisa");
                    if (pesquisaImpressorasAtiva && pesquisa && pesquisa.value.trim()) {
                        pesquisarImpressoras();
                    }

                    // ==================================================
                    // TOTAL DE IMPRESSORAS
                    // ==================================================

                    const total =
                        impressoras.length;


                    // ==================================================
                    // IMPRESSORAS ONLINE
                    // ==================================================

                    const online =
                        impressoras.filter(
                            impressora =>
                                impressora.status === "Online"
                        ).length;


                    // ==================================================
                    // IMPRESSORAS OFFLINE
                    // ==================================================

                    const offline =
                        impressoras.filter(
                            impressora =>
                                impressora.status !== "Online"
                        ).length;


                    // ==================================================
                    // TONER BAIXO
                    // ==================================================

                    const tonerBaixo = naoConfiaveis === null
                        ? "—"
                        : impressoras.filter(impressora =>
                            impressoraComTonerBaixo(impressora, naoConfiaveis)
                        ).length;

                    atualizarGraficos(impressoras, online, offline);

                    // ==================================================
                    // ATUALIZA OS CARTÕES DO PAINEL
                    // ==================================================

                    const totalElemento =
                        document.getElementById(
                            "total-impressoras"
                        );


                    const onlineElemento =
                        document.getElementById(
                            "online-impressoras"
                        );


                    const offlineElemento =
                        document.getElementById(
                            "offline-impressoras"
                        );


                    const tonerElemento =
                        document.getElementById(
                            "toner-baixo"
                        );


                    if (totalElemento) {

                        totalElemento.textContent =
                            total;

                    }


                    if (onlineElemento) {

                        onlineElemento.textContent =
                            online;

                    }


                    if (offlineElemento) {

                        offlineElemento.textContent =
                            offline;

                    }


                    if (tonerElemento) {

                        tonerElemento.textContent =
                            tonerBaixo;

                    }

                    ultimasImpressorasRecebidas = impressoras;
                    const totalAlertas = impressoras.filter(
                        imp => imp.alerta_mensagem || (imp.status_mensagem && ehAlertaStatusMensagemJS(imp.status_mensagem))
                    ).length;
                    const alertasElemento = document.getElementById("total-alertas-mensagem");
                    if (alertasElemento) {
                        alertasElemento.textContent = totalAlertas;
                    }
                    if (secaoMenuAtiva === "alertas") {
                        renderizarAlertasMensagem();
                    }


                } catch (erro) {

                    console.error(
                        "Erro ao atualizar resumo:",
                        erro
                    );
                    if (sequencia === atualizacaoResumoSequencia) {
                        tonersNaoConfiaveis = null;
                        impressorasRenderizadas = "";
                        document.querySelectorAll("#corpo-tabela-impressoras tr[data-ip]")
                            .forEach(linha => { linha.dataset.tonerBaixo = "false"; });
                        const tonerElemento = document.getElementById("toner-baixo");
                        if (tonerElemento) tonerElemento.textContent = "—";
                        if (filtroTonerBaixo) {
                            atualizarDescricaoTonerBaixo();
                            filtrarTabelaDashboard();
                        }
                    }

                }

            }
            if (painelPode("monitor.view")) {
                atualizarResumo();
                setInterval(atualizarResumo, 30000);
            }

           let secaoMenuAtiva = null;

           const areaPastasInicial =
                document.getElementById("area-pastas");
           const areaListaInicial =
                document.getElementById("area-lista");
           if (areaPastasInicial) areaPastasInicial.style.display = "none";
           if (areaListaInicial) areaListaInicial.style.display = "block";
           const tituloInicial =
                document.getElementById("titulo-grupo");
           if (tituloInicial) {
                tituloInicial.textContent = "Todas as impressoras";
           }
           atualizarDescricaoSecao(
                "Impressoras cadastradas no monitoramento."
           );
           const botaoImpressorasInicial =
                document.querySelector('.item-menu[data-secao="impressoras"]');
           if (botaoImpressorasInicial) {
                botaoImpressorasInicial.classList.add("is-active");
                botaoImpressorasInicial.setAttribute("aria-pressed", "true");
           }

           function atualizarEstadoBotaoMenu() {
                const botoes = document.querySelectorAll(".item-menu");
                const secaoAtual = secaoMenuAtiva;
                const graficoInicial = document.getElementById("grafico-printer-inicio");
                if (graficoInicial) {
                    graficoInicial.hidden = secaoAtual !== null || !painelPode("report.analyze");
                }

                botoes.forEach(botao => {
                    const ativo = botao.dataset.secao === secaoAtual;
                    botao.classList.toggle("is-active", ativo);
                    botao.setAttribute("aria-pressed", String(ativo));
                    botao.title = botao.title || botao.dataset.secao || "Menu";
                });
            }

           function atualizarDescricaoSecao(texto) {
                const descricao =
                    document.getElementById("descricao-grupo");

                if (descricao) {
                    descricao.textContent = texto;
                }
           }

           function alternarSecaoMenu(secao, abrir) {
                if (secaoMenuAtiva === secao) {
                    secaoMenuAtiva = null;
                    atualizarEstadoBotaoMenu();
                    esconderAreas();
                    window.scrollTo({
                        top: 0,
                        behavior: "smooth"
                    });
                    return;
                }

                secaoMenuAtiva = secao;
                atualizarEstadoBotaoMenu();
                abrir();
            }

           function esconderAreas() {
                pesquisaImpressorasAtiva = false;

                const ids = [
                    "area-pastas",
                    "area-lista",
                    "area-estoque",
                    "area-tabela-estoque",
                    "formulario-toner",
                    "formulario-saida-toner",
                    "area-historico",
                    "area-relatorio-impressoes",
                    "area-relatorio-printer",
                    "area-alertas-mensagem"
                ];

                ids.forEach(function(id) {

                    const elemento =
                        document.getElementById(id);

                    if (elemento) {
                        if (elemento instanceof HTMLDialogElement) {
                            if (elemento.open) {
                                elemento.close();
                            }
                        } else {
                            elemento.style.display = "none";
                        }
                    }

                });


                // ==================================================
                // RESTAURA A TABELA PRINCIPAL
                // ==================================================

                const tabelaImpressoras =
                    document.getElementById(
                        "tabela-impressoras"
                    );

                if (tabelaImpressoras) {

                    tabelaImpressoras.style.display =
                        "table";
                    tabelaImpressoras.classList.remove(
                        "tabela-impressoras-offline",
                        "tabela-impressoras-toner-baixo"
                    );

                }


                // ==================================================
                // ESCONDE A TABELA DE NÃO CONFIÁVEIS
                // ==================================================

                const areaNaoConfiaveis =
                    document.getElementById(
                        "area-nao-confiaveis"
                    );

                if (areaNaoConfiaveis) {

                    areaNaoConfiaveis.style.display =
                        "none";

                }


                // ==================================================
                // MOSTRA OS CARTÕES
                // ==================================================

                const cartoes =
                    document.querySelector(".cartoes");

                if (cartoes) {

                    cartoes.style.display =
                        "grid";

                }

            }
            /* ======================================================
                 BARRA DE PESQUISA  
            ====================================================== */
            function pesquisarImpressoras() {

                const campo =
                    document.getElementById("pesquisa");
                if (!campo) return;

                const normalizar = valor =>
                    String(valor || "")
                        .normalize("NFD")
                        .replace(/[\u0300-\u036f]/g, "")
                        .toLocaleLowerCase()
                        .trim();
                const termo = normalizar(campo.value);
                const lista = document.getElementById("area-lista");
                const pastas = document.getElementById("area-pastas");
                const tabela = document.getElementById("tabela-impressoras");
                const cartoes = document.querySelector(".cartoes");
                const titulo = document.getElementById("titulo-grupo");

                resetarFiltrosTabela();
                esconderAreas();
                pesquisaImpressorasAtiva = true;
                secaoMenuAtiva = null;

                if (lista) lista.style.display = "block";
                if (pastas) pastas.style.display = "none";
                if (tabela) {
                    tabela.style.display = "table";
                    tabela.classList.remove(
                        "tabela-impressoras-offline",
                        "tabela-impressoras-toner-baixo"
                    );
                }
                if (cartoes) cartoes.style.display = "none";
                if (titulo) {
                    titulo.textContent = termo
                        ? "Resultados da pesquisa"
                        : "Impressoras";
                }

                const linhas = document.querySelectorAll(
                    "#corpo-tabela-impressoras tr[data-ip]"
                );
                let resultados = 0;

                linhas.forEach(function(linha) {
                    const campos = [
                        linha.dataset.setor,
                        linha.dataset.grupo,
                        linha.dataset.ip,
                        linha.dataset.modelo,
                        linha.dataset.patrimonio,
                        linha.dataset.status
                    ];
                    const corresponde = !termo || campos.some(
                        valor => normalizar(valor).includes(termo)
                    );

                    linha.style.display = corresponde ? "" : "none";
                    if (corresponde) {
                        resultados += 1;
                    }
                });

                if (termo && resultados === 0 && titulo) {
                    titulo.textContent = "Nenhuma impressora encontrada";
                    atualizarDescricaoSecao(
                        "Tente outro termo de pesquisa ou limpe o filtro."
                    );
                } else if (!termo) {
                    atualizarDescricaoSecao("Impressoras cadastradas no monitoramento.");
                }
            }





         

            function carregar_offline() {

                resetarFiltrosTabela();
                esconderAreas();

                const lista =
                    document.getElementById("area-lista");

                if (!lista) {

                    console.error(
                        "ERRO: area-lista não encontrada."
                    );

                    return;
                }

                lista.style.display = "block";
                const tabela =
                    document.getElementById("tabela-impressoras");
                if (tabela) {
                    tabela.classList.add("tabela-impressoras-offline");
                }

                const titulo =
                    document.getElementById("titulo-grupo");

                if (titulo) {

                    titulo.textContent = "Impressoras Offline";

                }
                atualizarDescricaoSecao(
                    "Equipamentos que não responderam à última consulta SNMP. Isso não confirma que estão desligados."
                );

                const botaoOffline = document.querySelector(
                    '.filtro-status button[data-filtro-status="Offline"]'
                );
                definirFiltroStatus("Offline", botaoOffline);

                const pesquisa =
                    document.getElementById("pesquisa");

                if (pesquisa) {
                    pesquisa.value = "";
                }

                window.scrollTo({
                    top: lista.offsetTop - 20,
                    behavior: "smooth"
                });
            }
            
            function fecharOffline() {

                esconderAreas();

                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });
            }

            function atualizarResumoEstoque(lista) {
                const total = lista.length;
                const emDia = lista.filter(
                    toner => toner.ativo && toner.estoque > toner.estoque_minimo
                ).length;
                const baixo = lista.filter(
                        toner => toner.ativo && toner.estoque <= toner.estoque_minimo
                    ).length;
                    const inativos = lista.filter(toner => !toner.ativo).length;

                    const atualizarCampo = (id, valor) => {
                        const elemento = document.getElementById(id);
                        if (elemento) {
                            elemento.textContent = valor;
                        }
                    };

                    atualizarCampo("estoque-total", total);
                    atualizarCampo("estoque-ok", emDia);
                    atualizarCampo("estoque-baixo", baixo);
                    atualizarCampo("estoque-inativos", inativos);
                const contagem = document.getElementById("estoque-contagem");
                if (contagem) {
                    contagem.textContent = `${total} toner(s)`;
                }
                const contagemBaixo = document.getElementById(
                    "estoque-contagem-baixo"
                );
                if (contagemBaixo) {
                    contagemBaixo.textContent = `${baixo} com estoque baixo`;
                }
            }

            async function mostrarEstoque(rolar = true) {
                const areaEstoque = document.getElementById("area-estoque");
                const areaTabela = document.getElementById("area-tabela-estoque");
                const tabela = document.getElementById("corpo-tabela-estoque");
                if (!areaEstoque || !areaTabela || !tabela) {
                    return;
                }

                if (!document.getElementById("estoque-compatibilidade-coluna")) {
                    const coluna = document.createElement("th");
                    coluna.id = "estoque-compatibilidade-coluna";
                    coluna.textContent = "Impressoras compatíveis";
                    tabela.closest("table").querySelectorAll("thead th")[2].after(coluna);
                }
                if (!document.getElementById("estoque-compatibilidade-status")) {
                    const status = document.createElement("p");
                    status.id = "estoque-compatibilidade-status";
                    status.className = "mb-3 text-sm text-gray-600";
                    status.setAttribute("role", "status");
                    tabela.closest(".overflow-x-auto").before(status);
                }
                esconderAreas();
                areaEstoque.style.display = "block";
                areaTabela.style.display = "block";
                carregarPedidosEstoque();

                const mostrarInativos = document.getElementById(
                    "mostrar-toners-inativos"
                );
                const incluirInativos =
                    localStorage.getItem("mostrar_toners_inativos") === "1";
                if (mostrarInativos) {
                    mostrarInativos.checked = incluirInativos;
                }

                if (rolar) tabela.innerHTML = `

                    <tr>

                        <td
                            colspan="9"
                            class="text-center">

                            Carregando estoque...

                        </td>

                    </tr>

                `;


                try {

                    const resposta =
                        await api.buscarEstoque(incluirInativos);


                    if (!resposta.ok) {

                        throw new Error(
                            "Erro HTTP " +
                            resposta.status
                        );

                    }


                    const toners =
                        await resposta.json();

                    atualizarResumoEstoque(toners);

                    tabela.innerHTML = "";


                    if (!toners.length) {

                        tabela.innerHTML = `

                            <tr>

                                <td
                                    colspan="9"
                                    class="text-center">

                                    Nenhum toner cadastrado.

                                </td>

                            </tr>

                        `;


                        return;

                    }


                    toners.forEach(
                        function(toner) {

                            let situacao;

                            if (!toner.ativo) {
                                situacao = `
                                    <span class="badge bg-secondary">
                                        Inativo
                                    </span>
                                `;
                            } else if (
                                toner.estoque <=
                                toner.estoque_minimo
                            ) {

                                situacao = `

                                    <span
                                        class="badge bg-danger">

                                        Estoque baixo

                                    </span>

                                `;

                            } else {

                                situacao = `

                                    <span
                                        class="badge bg-success">

                                        OK

                                    </span>

                                `;

                            }

                            tabela.innerHTML += `

                                <tr class="${toner.ativo ? "" : "table-secondary"}" data-busca-estoque="${escaparHtml(`${toner.codigo} ${toner.modelos_compativeis || ""}`)}">

                                    <td>
                                        ${escaparHtml(toner.marca)}
                                    </td>

                                    <td>
                                        ${escaparHtml(toner.codigo)}
                                    </td>

                                    <td>
                                        <span id="modelos-toner-${toner.id}">${escaparHtml(toner.modelos_compativeis || "Não configurado")}</span>
                                        ${
                                            painelPode("toner.manage")
                                                ? `<button class="btn btn-sm btn-outline-primary ms-1" onclick="editarModelosCompativeis(${toner.id})">Editar</button>`
                                                : ""
                                        }
                                    </td>

                                    <td>
                                        <span id="compatibilidade-toner-${toner.id}">Calculando...</span>
                                    </td>

                                    <td>
                                        ${escaparHtml(toner.cor)}
                                    </td>

                                    <td>
                                        ${
                                            painelPode("stock.adjust") && toner.ativo
                                                ? `<button type="button" aria-label="Ajustar estoque de ${escaparHtml(toner.codigo)}" title="Ajustar estoque" onclick="abrirAjusteEstoque(${toner.id}, this)"><strong>${toner.estoque}</strong></button>`
                                                : `<strong>${toner.estoque}</strong>`
                                        }
                                    </td>

                                    <td>
                                        ${toner.estoque_minimo}
                                        ${
                                            painelPode("stock.adjust")
                                                ? `<button type="button" class="btn btn-sm btn-outline-primary ms-1" aria-label="Alterar estoque mínimo" title="Alterar estoque mínimo" onclick="editarEstoqueMinimo(${toner.id}, ${toner.estoque_minimo})"><svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button>`
                                                : ""
                                        }
                                    </td>

                                    <td>
                                        ${situacao}
                                    </td>
                                    <td>
                                        ${
                                            toner.ativo
                                                ? painelPode("toner.manage")
                                                    ? `<button type="button" class="btn btn-sm btn-danger" aria-label="Remover toner" title="Remover toner" onclick="removerToner(${toner.id})"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v6m4-6v6"/></svg></button>`
                                                    : ""
                                                : painelPode("toner.manage")
                                                    ? `<button class="btn btn-sm btn-success" onclick="reativarToner(${toner.id})">Reativar</button>`
                                                    : ""
                                        }
                                    </td>

                                </tr>

                            `;

                        }
                    );

                    filtrarEstoque(document.getElementById("busca-estoque").value);
                    carregarCompatibilidadeToners();

                } catch (erro) {

                    console.error(
                        "Erro ao carregar estoque:",
                        erro
                    );


                    tabela.innerHTML = `

                        <tr>

                            <td
                                colspan="9"
                                class="text-center text-danger">

                                Erro ao carregar o estoque.

                            </td>

                        </tr>

                    `;

                }


                if (rolar) window.scrollTo({

                    top:
                        document.getElementById(
                            "area-estoque"
                        ).offsetTop - 20,

                    behavior: "smooth"

                });

            }

            function escaparHtml(valor) {
                const entidades = {
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;"
                };
                return String(valor == null ? "" : valor).replace(
                    /[&<>"']/g,
                    caracter => entidades[caracter]
                );
            }

            function filtrarEstoque(valor) {
                const normalizar = texto => String(texto).normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toLocaleLowerCase().trim();
                const termo = normalizar(valor);
                const tabela = document.getElementById("corpo-tabela-estoque");
                if (!tabela) return;
                const linhas = tabela.querySelectorAll("tr[data-busca-estoque]");
                let visiveis = 0;
                linhas.forEach(linha => {
                    const corresponde = normalizar(linha.dataset.buscaEstoque).includes(termo);
                    linha.hidden = !corresponde;
                    if (corresponde) visiveis++;
                });
                let vazio = document.getElementById("estoque-sem-resultados");
                if (linhas.length && !visiveis) {
                    if (!vazio) {
                        vazio = document.createElement("tr");
                        vazio.id = "estoque-sem-resultados";
                        vazio.innerHTML = '<td colspan="9" class="text-center">Nenhum toner encontrado para esta pesquisa.</td>';
                        tabela.appendChild(vazio);
                    }
                } else if (vazio) {
                    vazio.remove();
                }
            }

            let requisicaoRelatorioImpressoes = 0;
            let relatorioImpressoesDados = null;
            let pastaAtivaRelatorio = "todas";

            function classificarPastaSetorJS(grupo) {
                const g = String(grupo || "").trim().toUpperCase();
                if (g === "SEMSA") return "Saúde";
                if (g === "SEMED") return "Educação";
                return "Tesouro";
            }

            function alterarMesRelatorioImpressoes() {
                requisicaoRelatorioImpressoes++;
                pastaAtivaRelatorio = "todas";
                document.getElementById("resultado-relatorio-impressoes").hidden = true;
                document.getElementById("baixar-relatorio-impressoes").hidden = true;
                document.getElementById("status-relatorio-impressoes").textContent =
                    "Clique em Consultar para atualizar o relatório.";
            }

            function filtrarPastaRelatorio(pasta) {
                pastaAtivaRelatorio = pasta;
                [
                    { id: "aba-relatorio-todas", chave: "todas" },
                    { id: "aba-relatorio-saude", chave: "Saúde" },
                    { id: "aba-relatorio-tesouro", chave: "Tesouro" },
                    { id: "aba-relatorio-educacao", chave: "Educação" }
                ].forEach(({ id, chave }) => {
                    const btn = document.getElementById(id);
                    if (btn) {
                        btn.setAttribute("aria-pressed", chave === pasta ? "true" : "false");
                    }
                });

                const corpo = document.getElementById("corpo-relatorio-impressoes");
                if (!corpo) return;
                const linhas = corpo.querySelectorAll("tr[data-pasta]");
                let visiveis = 0;
                linhas.forEach(linha => {
                    const exibir = pasta === "todas" || linha.dataset.pasta === pasta;
                    linha.hidden = !exibir;
                    if (exibir) visiveis++;
                });

                let avisoVazio = document.getElementById("aviso-relatorio-pasta-vazia");
                if (visiveis === 0 && linhas.length > 0) {
                    if (!avisoVazio) {
                        avisoVazio = document.createElement("tr");
                        avisoVazio.id = "aviso-relatorio-pasta-vazia";
                        avisoVazio.innerHTML = `<td colspan="11" class="text-center py-6 text-gray-500">Nenhuma impressora encontrada para a pasta ${escaparHtml(pasta)}.</td>`;
                        corpo.appendChild(avisoVazio);
                    }
                } else if (avisoVazio) {
                    avisoVazio.remove();
                }

                if (!relatorioImpressoesDados) return;
                const numero = valor => valor === null ? "—" : valor.toLocaleString("pt-BR");
                const resumo = document.getElementById("resumo-relatorio-impressoes");
                const download = document.getElementById("baixar-relatorio-impressoes");
                const campoMes = document.getElementById("mes-relatorio-impressoes");
                const mes = campoMes ? campoMes.value : "";

                if (pasta === "todas") {
                    resumo.textContent =
                        `Todas as pastas — Total calculado: ${relatorioImpressoesDados.total_calculado === null ? "sem dados" : `${numero(relatorioImpressoesDados.total_calculado)} páginas`} (${relatorioImpressoesDados.itens.length} equipamentos). Equipamentos sem total: ${relatorioImpressoesDados.sem_total}.`;
                    if (download) download.href = `/api/relatorio-impressoes/excel?mes=${encodeURIComponent(mes)}`;
                } else {
                    const info = (relatorioImpressoesDados.totais_por_pasta || {})[pasta] || {};
                    const totalCalc = info.total_calculado;
                    const semTot = info.sem_total || 0;
                    const qtd = info.quantidade_equipamentos !== undefined ? info.quantidade_equipamentos : visiveis;
                    resumo.textContent =
                        `Pasta ${pasta} — Total calculado: ${totalCalc === null || totalCalc === undefined ? "sem dados" : `${numero(totalCalc)} páginas`} (${qtd} equipamentos). Equipamentos sem total: ${semTot}.`;
                    if (download) download.href = `/api/relatorio-impressoes/excel?mes=${encodeURIComponent(mes)}&pasta=${encodeURIComponent(pasta)}`;
                }
            }

            function abrirRelatorioImpressoes() {
                esconderAreas();
                const area = document.getElementById("area-relatorio-impressoes");
                area.style.display = "block";
                const mes = document.getElementById("mes-relatorio-impressoes");
                if (!mes.value) {
                    const anterior = new Date();
                    anterior.setDate(1);
                    anterior.setMonth(anterior.getMonth() - 1);
                    mes.value = `${anterior.getFullYear()}-${String(anterior.getMonth() + 1).padStart(2, "0")}`;
                }
                carregarRelatorioImpressoes();
            }

            async function carregarRelatorioImpressoes(evento) {
                if (evento) evento.preventDefault();
                const campoMes = document.getElementById("mes-relatorio-impressoes");
                if (!campoMes.reportValidity()) return;
                const mes = campoMes.value;
                const requisicao = ++requisicaoRelatorioImpressoes;
                const status = document.getElementById("status-relatorio-impressoes");
                const resultado = document.getElementById("resultado-relatorio-impressoes");
                const download = document.getElementById("baixar-relatorio-impressoes");
                resultado.hidden = true;
                download.hidden = true;
                status.textContent = "Carregando relatório...";
                try {
                    const resposta = await api.buscarRelatorioImpressoes(mes);
                    const dados = await resposta.json();
                    if (!resposta.ok) throw new Error(dados.erro || "Não foi possível carregar o relatório.");
                    if (requisicao !== requisicaoRelatorioImpressoes || secaoMenuAtiva !== "relatorio-impressoes") return;

                    // Classifica a pasta em cada item caso o backend ainda não tenha enviado
                    dados.itens.forEach(item => {
                        item.pasta = item.pasta || classificarPastaSetorJS(item.grupo);
                    });

                    // Calcula totais por pasta caso o backend antigo não tenha retornado
                    const totaisCalculados = {
                        "Saúde": { total_calculado: 0, sem_total: 0, quantidade_equipamentos: 0 },
                        "Tesouro": { total_calculado: 0, sem_total: 0, quantidade_equipamentos: 0 },
                        "Educação": { total_calculado: 0, sem_total: 0, quantidade_equipamentos: 0 }
                    };
                    let totalGeralCalculado = 0;
                    let semTotalGeral = 0;
                    let temAlgumCalculado = false;

                    dados.itens.forEach(item => {
                        const p = item.pasta;
                        if (!totaisCalculados[p]) {
                            totaisCalculados[p] = { total_calculado: 0, sem_total: 0, quantidade_equipamentos: 0 };
                        }
                        totaisCalculados[p].quantidade_equipamentos++;
                        if (item.impressoes !== null && item.impressoes !== undefined) {
                            totaisCalculados[p].total_calculado += item.impressoes;
                            totalGeralCalculado += item.impressoes;
                            temAlgumCalculado = true;
                        } else {
                            totaisCalculados[p].sem_total++;
                            semTotalGeral++;
                        }
                    });

                    if (!dados.totais_por_pasta || !dados.totais_por_pasta["Saúde"]) {
                        dados.totais_por_pasta = totaisCalculados;
                    }
                    if (dados.total_calculado === undefined || dados.total_calculado === null) {
                        dados.total_calculado = temAlgumCalculado ? totalGeralCalculado : null;
                    }
                    if (dados.sem_total === undefined || dados.sem_total === null) {
                        dados.sem_total = semTotalGeral;
                    }

                    relatorioImpressoesDados = dados;

                    const totais = dados.totais_por_pasta || {};
                    const atualizarBadge = (id, qtd) => {
                        const el = document.getElementById(id);
                        if (el) el.textContent = qtd;
                    };
                    atualizarBadge("contagem-relatorio-todas", dados.itens.length);
                    atualizarBadge("contagem-relatorio-saude", (totais["Saúde"] && totais["Saúde"].quantidade_equipamentos) || 0);
                    atualizarBadge("contagem-relatorio-tesouro", (totais["Tesouro"] && totais["Tesouro"].quantidade_equipamentos) || 0);
                    atualizarBadge("contagem-relatorio-educacao", (totais["Educação"] && totais["Educação"].quantidade_equipamentos) || 0);

                    const numero = valor => valor === null ? "—" : valor.toLocaleString("pt-BR");
                    const leitura = (valor, data, erro) => {
                        if (valor === null) {
                            return `—<br><small>${escaparHtml(erro || "Leitura não registrada")}</small>`;
                        }
                        return `${numero(valor)}<br><small>${escaparHtml(data.replace("T", " "))}</small>`;
                    };
                    const categoria = (item, chave) => {
                        if (!item.cor_aplicavel) return "—";
                        const dado = item.categorias_cor[chave];
                        return `${numero(dado.inicial)} → ${numero(dado.final)}<br><strong>${dado.impressoes === null ? "—" : `${numero(dado.impressoes)} ${dado.impressoes === 1 ? "página" : "páginas"}`}</strong><br><small>${escaparHtml(dado.situacao)}</small>`;
                    };
                    const horariosCor = item => {
                        if (!item.cor_aplicavel) return "Não disponível para este modelo";
                        const inicial = item.cor_coletado_inicial ? item.cor_coletado_inicial.replace("T", " ") : item.cor_erro_inicial || "Não registrada";
                        const final = item.cor_coletado_final ? item.cor_coletado_final.replace("T", " ") : item.cor_erro_final || "Não registrada";
                        return `Início: ${escaparHtml(inicial)}<br>Fim: ${escaparHtml(final)}`;
                    };
                    const estiloBadgePasta = pasta => {
                        if (pasta === "Saúde") return "bg-emerald-100 text-emerald-800";
                        if (pasta === "Educação") return "bg-amber-100 text-amber-800";
                        return "bg-blue-100 text-blue-800";
                    };
                    const corpo = document.getElementById("corpo-relatorio-impressoes");
                    corpo.innerHTML = dados.itens.length ? dados.itens.map(item => `
                        <tr data-pasta="${escaparHtml(item.pasta)}">
                            <td><strong>${escaparHtml(item.nome)}</strong><br><small>${escaparHtml(item.modelo || "Modelo não informado")}</small></td>
                            <td><span class="inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${estiloBadgePasta(item.pasta)}">${escaparHtml(item.pasta)}</span> ${escaparHtml(item.grupo || "Não informado")}<br><small>Patrimônio: ${escaparHtml(item.patrimonio || "Não informado")}</small></td>
                            <td>${leitura(item.contador_inicial, item.coletado_inicial, item.erro_inicial)}</td>
                            <td>${leitura(item.contador_final, item.coletado_final, item.erro_final)}</td>
                            <td>${numero(item.impressoes)}</td>
                            <td>${escaparHtml(item.situacao)}</td>
                            <td>${categoria(item, "preto_branco")}</td>
                            <td>${categoria(item, "nivel_1")}</td>
                            <td>${categoria(item, "nivel_2")}</td>
                            <td>${categoria(item, "nivel_3")}</td>
                            <td>${horariosCor(item)}</td>
                        </tr>`).join("") : '<tr><td colspan="11">Nenhuma impressora cadastrada ou leitura encontrada.</td></tr>';

                    filtrarPastaRelatorio(pastaAtivaRelatorio);
                    download.hidden = false;
                    resultado.hidden = false;
                    status.textContent = `Comparação das leituras de ${dados.inicio} e ${dados.fim}.`;
                } catch (erro) {
                    if (requisicao !== requisicaoRelatorioImpressoes || secaoMenuAtiva !== "relatorio-impressoes") return;
                    console.error("Erro ao consultar relatório de impressões:", erro);
                    status.textContent = erro.message || "Não foi possível carregar o relatório.";
                }
            }

            let requisicaoCompatibilidadeToners = 0;

            async function carregarCompatibilidadeToners() {
                const requisicao = ++requisicaoCompatibilidadeToners;
                const status = document.getElementById("estoque-compatibilidade-status");
                const descricao = "Contagem estimada pelo modelo ou família cadastrada, incluindo impressoras offline. Um equipamento pode ser compatível com mais de um toner; a contagem não confirma o toner instalado.";
                try {
                    const resposta = await api.buscarCompatibilidadeToners();
                    if (!resposta.ok) throw new Error("HTTP " + resposta.status);
                    const dados = await resposta.json();
                    if (requisicao !== requisicaoCompatibilidadeToners) return;
                    Object.entries(dados.contagens).forEach(([id, quantidade]) => {
                        const campo = document.getElementById(`compatibilidade-toner-${id}`);
                        if (!campo) return;
                        const lista = dados.impressoras_por_toner && dados.impressoras_por_toner[id];
                        if (quantidade !== null && Array.isArray(lista) && lista.length === quantidade) {
                            const codigo = campo.closest("tr").cells[1].textContent.trim();
                            const botao = document.createElement("button");
                            botao.type = "button";
                            botao.textContent = quantidade;
                            botao.setAttribute("aria-label", `Ver ${quantidade} impressoras compatíveis com ${codigo}`);
                            botao.title = "Ver impressoras compatíveis";
                            botao.addEventListener("click", () => mostrarImpressorasCompativeis(codigo, lista));
                            campo.replaceChildren(botao);
                        } else {
                            campo.textContent = quantidade === null ? "Modelo não identificado" : quantidade;
                        }
                    });
                    status.textContent = descricao + (dados.impressoras_por_toner
                        ? " Clique na quantidade para ver as impressoras."
                        : " A lista de impressoras exige permissão de monitoramento.")
                        + (dados.modelos_nao_identificados
                        ? ` ${dados.modelos_nao_identificados} impressora(s) sem modelo identificado não entram na contagem.`
                        : "");
                } catch (erro) {
                    if (requisicao !== requisicaoCompatibilidadeToners) return;
                    console.error("Erro ao calcular impressoras compatíveis:", erro);
                    document.querySelectorAll('[id^="compatibilidade-toner-"]').forEach(campo => {
                        campo.textContent = "Indisponível";
                    });
                    status.textContent = "Não foi possível calcular as impressoras compatíveis. Atualize o estoque para tentar novamente.";
                }
            }

            function mostrarImpressorasCompativeis(codigo, impressoras) {
                const dialogo = document.getElementById("impressoras-compativeis");
                const titulo = document.getElementById("impressoras-compativeis-titulo");
                const lista = document.getElementById("impressoras-compativeis-lista");
                titulo.textContent = `Impressoras compatíveis — ${codigo}`;
                lista.innerHTML = impressoras.length
                    ? `<p class="mb-3 text-sm font-semibold">${impressoras.length} impressora(s) compatível(is)</p>
                       <ul class="grid gap-3">${impressoras.map(impressora => `
                           <li class="rounded-lg border border-gray-200 p-3 text-sm">
                               <strong>${escaparHtml(impressora.nome || "Nome não informado")}</strong>
                               <div>Modelo: ${escaparHtml(impressora.modelo || "Não informado")}</div>
                               <div>Setor: ${escaparHtml(impressora.grupo || "Não informado")}</div>
                               <div>Patrimônio: ${escaparHtml(impressora.patrimonio || "Não informado")}</div>
                               <div>IP: ${escaparHtml(impressora.ip || "Não informado")}</div>
                           </li>`).join("")}</ul>`
                    : "<p>Nenhuma impressora compatível identificada no cadastro.</p>";
                dialogo.showModal();
            }

            let requisicaoPedidosEstoque = 0;

            async function carregarPedidosEstoque() {
                const area = document.getElementById("pedidos-estoque");
                let status = document.getElementById("pedidos-estoque-status");
                if (!status) {
                    status = document.createElement("p");
                    status.id = "pedidos-estoque-status";
                    status.className = "mt-4 text-sm";
                    status.setAttribute("role", "status");
                    area.before(status);
                    area.textContent = "";
                }
                const requisicao = ++requisicaoPedidosEstoque;
                try {
                    const resposta = await api.buscarPedidosEstoque();
                    if (!resposta.ok) throw new Error("HTTP " + resposta.status);
                    const dados = await resposta.json();
                    if (requisicao !== requisicaoPedidosEstoque) return;
                    const podeAlterar = painelPode("stock.adjust");
                    const ultimaSugestao = dados.sugestoes[0];
                    const sugestaoAtual = ultimaSugestao && ultimaSugestao.status === "ABERTA"
                        ? ultimaSugestao
                        : null;
                    const sugestoesAnteriores = dados.sugestoes.filter(sugestao =>
                        !ultimaSugestao || sugestao.semana !== ultimaSugestao.semana
                    );
                    const dataSugestaoFormatada = sugestaoAtual
                        ? sugestaoAtual.semana.split("-").reverse().join("/")
                        : "";
                    const amanha = new Date();
                    amanha.setDate(amanha.getDate() + 1);
                    const dataMinimaAdiamento = [
                        amanha.getFullYear(),
                        String(amanha.getMonth() + 1).padStart(2, "0"),
                        String(amanha.getDate()).padStart(2, "0"),
                    ].join("-");
                    const itensSugeridos = sugestaoAtual
                        ? sugestaoAtual.itens.filter(item => item.ativo && item.quantidade_sugerida > 0)
                        : [];
                    const itensOpcionais = sugestaoAtual
                        ? sugestaoAtual.itens.filter(item => item.ativo && item.quantidade_sugerida === 0)
                        : [];
                    const itensInativos = sugestaoAtual
                        ? sugestaoAtual.itens.filter(item => !item.ativo && item.quantidade_sugerida > 0)
                        : [];
                    const mensagemSemItens = sugestaoAtual && !sugestaoAtual.itens.length
                        ? "Nenhum toner estava abaixo do estoque mínimo quando esta sugestão foi gerada."
                        : itensInativos.length
                            ? `${itensInativos.length} toner(s) inativo(s) precisam ser reativados antes de entrar em um pedido.`
                            : "O estoque atual e os pedidos pendentes já cobrem o mínimo dos itens sugeridos.";
                    const renderizarItemSugestao = (item, quantidade) => {
                        const nome = escaparHtml(`${item.marca} ${item.codigo} (${item.cor})`);
                        const entrada = podeAlterar
                            ? `<label class="flex items-center gap-2 text-sm font-semibold text-gray-700"><span class="whitespace-nowrap">Qtd. a pedir</span><input type="number" min="0" max="1000000" step="1" value="${quantidade}" data-toner-id="${item.toner_id}" aria-label="Quantidade para ${nome}" class="w-20 rounded border border-gray-300 p-2"></label>`
                            : `<span class="text-sm font-semibold text-gray-700">${quantidade} ${quantidade === 1 ? "unidade" : "unidades"}</span>`;
                        return `<li class="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 py-3">
                            <div>
                                <p class="font-semibold text-gray-900">${nome}</p>
                                <p class="mt-1 text-xs text-gray-600">Estoque atual: ${item.estoque_atual} · Mínimo: ${item.minimo_atual} · Em pedidos pendentes: ${item.quantidade_pendente}</p>
                            </div>
                            ${entrada}
                        </li>`;
                    };
                    const itensDaSugestao = itensSugeridos
                        .map(item => renderizarItemSugestao(item, item.quantidade_sugerida))
                        .join("");
                    const itensOpcionaisHtml = itensOpcionais
                        .map(item => renderizarItemSugestao(item, 0))
                        .join("");
                    const sugestao = sugestaoAtual
                        ? `<form class="rounded-lg border border-gray-200 bg-white p-4" data-semana="${escaparHtml(sugestaoAtual.semana)}" onsubmit="confirmarSugestaoEstoque(event)">
                            <h5 class="font-semibold text-gray-900">Sugestão de ${escaparHtml(dataSugestaoFormatada)}</h5>
                            <p class="mt-1 text-sm text-gray-600">A quantidade sugerida completa o estoque mínimo, descontando o saldo atual e o que ainda está pendente em outros pedidos. Você pode ajustar antes de registrar.</p>
                            ${itensSugeridos.length
                                ? `<ul class="mt-3">${itensDaSugestao}</ul>`
                                : `<p class="mt-3 rounded-lg ${itensInativos.length ? "bg-amber-50 text-amber-800" : "bg-green-50 text-green-800"} p-3 text-sm">${mensagemSemItens}</p>`}
                            ${itensOpcionais.length
                                ? `<details class="mt-3 rounded-lg border border-gray-200 p-3">
                                    <summary class="cursor-pointer text-sm font-semibold text-gray-700">Adicionar outros toners (${itensOpcionais.length})</summary>
                                    <p class="mt-2 text-sm text-gray-600">Estes itens já estão no mínimo ou cobertos por pedidos pendentes. Se precisar de uma quantidade adicional, informe-a aqui.</p>
                                    <ul class="mt-2">${itensOpcionaisHtml}</ul>
                                </details>`
                                : ""}
                            ${podeAlterar && (itensSugeridos.length || itensOpcionais.length) ? '<button type="submit" class="mt-4 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Enviar e-mail ao responsável</button>' : ""}
                            ${podeAlterar ? `<div class="mt-4 flex flex-wrap items-end gap-3 border-t border-gray-200 pt-4">
                                <label class="text-sm font-semibold text-gray-700">Data para nova verificação
                                    <input type="date" min="${dataMinimaAdiamento}" data-data-verificacao class="mt-1 block rounded border border-gray-300 p-2">
                                </label>
                                <button type="button" onclick="adiarSugestaoEstoque(event)" class="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Adiar pedido</button>
                            </div>` : ""}
                        </form>`
                        : `<p class="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">${!ultimaSugestao
                            ? "Ainda não há uma sugestão semanal disponível."
                            : ultimaSugestao.status === "ENVIANDO"
                                ? "O e-mail da solicitação está sendo enviado."
                                : ultimaSugestao.status === "AGUARDANDO_ACEITE"
                                    ? "A solicitação foi enviada e aguarda resposta do responsável."
                                    : ultimaSugestao.status === "ACEITA"
                                        ? "A solicitação foi aceita. O pedido está na seção de recebimento."
                                        : ultimaSugestao.status === "ADIADA"
                                            ? `Sugestão adiada. Uma nova será calculada em ${escaparHtml(ultimaSugestao.verificar_em.split("-").reverse().join("/"))}, usando o estoque atualizado; até lá, nenhum e-mail será enviado.`
                                            : ultimaSugestao.status === "ARQUIVADA"
                                                ? "Esta sugestão foi arquivada após uma nova verificação."
                                                : "A solicitação foi recusada. Uma nova sugestão será gerada na próxima segunda-feira."}</p>`;
                    const sugestoesAnterioresHtml = sugestoesAnteriores.length
                        ? `<details class="mt-3 rounded-lg border border-gray-200 p-3">
                            <summary class="cursor-pointer text-sm font-semibold text-gray-700">Sugestões anteriores (${sugestoesAnteriores.length})</summary>
                            <p class="mt-2 text-sm text-gray-600">Estas sugestões antigas ficam arquivadas para consulta. Registre a reposição usando a sugestão mais recente.</p>
                            <ul class="mt-2 list-inside list-disc text-sm text-gray-600">${sugestoesAnteriores.map(item => `<li>${escaparHtml(item.semana.split("-").reverse().join("/"))} — ${item.status === "ARQUIVADA" ? "arquivada" : escaparHtml(item.status.toLowerCase())}${item.verificar_em ? `; nova verificação em ${escaparHtml(item.verificar_em.split("-").reverse().join("/"))}` : ""}</li>`).join("")}</ul>
                        </details>`
                        : "";
                    const renderizarPedido = pedido => {
                        const pendente = pedido.itens.some(item =>
                            item.recebida + (item.cancelada || 0) < item.quantidade
                        );
                        const recebidoParcialmente = pendente && pedido.itens.some(item => item.recebida > 0);
                        const possuiCancelamento = pedido.itens.some(item => item.cancelada > 0);
                        const statusPedido = !pendente
                            ? possuiCancelamento ? "Encerrado com cancelamento" : "Recebido"
                            : recebidoParcialmente
                                ? "Parcialmente recebido"
                                : "Aguardando recebimento";
                        const itens = pedido.itens.map(item => {
                            const cancelada = item.cancelada || 0;
                            const restante = item.quantidade - item.recebida - cancelada;
                            const nome = escaparHtml(`${item.marca} — ${item.codigo} — ${item.cor}`);
                            const entrada = podeAlterar && restante && item.ativo
                                ? `<label>Recebido agora <input type="number" min="0" max="${restante}" step="1" value="0" data-toner-id="${item.toner_id}" class="w-24 rounded border border-gray-300 p-1"></label>`
                                : (!item.ativo && restante ? "<span>Reative o toner para receber</span>" : "");
                            const resumoCancelamento = cancelada
                                ? `, cancelado ${cancelada}`
                                : "";
                            return `<li class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 py-2"><span>${nome} — pedido ${item.quantidade}, recebido ${item.recebida}${resumoCancelamento}, pendente ${restante}</span>${entrada}</li>`;
                        }).join("");
                        return `<form class="mb-4 rounded-lg border border-gray-200 bg-white p-3" data-pedido-id="${pedido.id}" onsubmit="receberPedidoEstoque(event)">
                            <h4 class="font-semibold">Pedido #${pedido.id} — ${statusPedido}</h4>
                            <p class="text-xs text-gray-500">Criado em ${escaparHtml(pedido.criado_em)} por ${escaparHtml(pedido.responsavel)}</p>
                            <ul class="mt-2 text-sm">${itens}</ul>
                            ${podeAlterar && pendente ? `<div class="mt-3 flex flex-wrap gap-2">
                                <button type="submit" class="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">Adicionar recebimento ao estoque</button>
                                <button type="button" onclick="cancelarPendenciasPedidoEstoque(event, ${pedido.id})" class="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700">Cancelar saldo pendente</button>
                            </div>` : ""}
                        </form>`;
                    };
                    const renderizarSolicitacao = solicitacao => {
                        const itens = solicitacao.itens.map(item => {
                            const nome = escaparHtml(`${item.marca} — ${item.codigo} — ${item.cor}`);
                            return `<li class="border-t border-gray-200 py-2">${nome} — ${item.quantidade} ${item.quantidade === 1 ? "unidade" : "unidades"}</li>`;
                        }).join("");
                        const decisoes = podeAlterar && solicitacao.status === "AGUARDANDO_ACEITE"
                            ? `<div class="mt-3 flex flex-wrap gap-2">
                                <button type="button" onclick="decidirSolicitacaoEstoque(event, ${solicitacao.id}, 'aceitar')" class="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">Registrar aceite</button>
                                <button type="button" onclick="decidirSolicitacaoEstoque(event, ${solicitacao.id}, 'recusar')" class="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700">Recusar e excluir</button>
                            </div>`
                            : "";
                        return `<article class="mb-3 rounded-lg border border-gray-200 bg-white p-3">
                            <h5 class="font-semibold text-gray-900">Solicitação #${solicitacao.id} — ${solicitacao.status === "ENVIANDO" ? "Enviando e-mail" : "Aguardando resposta"}</h5>
                            <p class="mt-1 text-xs text-gray-500">Semana de ${escaparHtml(solicitacao.semana.split("-").reverse().join("/"))} · enviada por ${escaparHtml(solicitacao.responsavel)} para ${escaparHtml(solicitacao.destinatario)}</p>
                            <ul class="mt-2 text-sm text-gray-700">${itens}</ul>
                            ${decisoes}
                        </article>`;
                    };
                    const solicitacoes = dados.solicitacoes || [];
                    const pedidosEmAndamento = dados.pedidos.filter(pedido =>
                        pedido.itens.some(item =>
                            item.recebida + (item.cancelada || 0) < item.quantidade
                        )
                    );
                    const pedidosEncerrados = dados.pedidos.filter(pedido =>
                        pedido.itens.every(item =>
                            item.recebida + (item.cancelada || 0) >= item.quantidade
                        )
                    );
                    const rascunhos = new Map();
                    area.querySelectorAll("form").forEach(formulario => {
                        const chave = formulario.dataset.semana
                            ? `semana:${formulario.dataset.semana}`
                            : `pedido:${formulario.dataset.pedidoId}`;
                        const valores = new Map();
                        formulario.querySelectorAll("input[data-toner-id]").forEach(input => {
                            if (input.value !== input.defaultValue) {
                                valores.set(input.dataset.tonerId, input.value);
                            }
                        });
                        rascunhos.set(chave, valores);
                    });
                    area.innerHTML = `<section aria-labelledby="sugestao-toner-titulo">
                            <h4 id="sugestao-toner-titulo" class="mb-2 font-semibold text-gray-900">Sugestão de reposição</h4>
                            ${sugestao}
                            ${sugestoesAnterioresHtml}
                        </section>
                        <section class="mt-6" aria-labelledby="pedidos-pendentes-titulo">
                            <h4 id="pedidos-pendentes-titulo" class="mb-2 font-semibold text-gray-900">Solicitações enviadas — aguardando resposta (${solicitacoes.length})</h4>
                            ${solicitacoes.length
                                ? solicitacoes.map(renderizarSolicitacao).join("")
                                : '<p class="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">Nenhuma solicitação aguardando resposta.</p>'}
                        </section>
                        <section class="mt-6" aria-labelledby="pedidos-recebimento-titulo">
                            <h4 id="pedidos-recebimento-titulo" class="mb-2 font-semibold text-gray-900">Pedidos aceitos — aguardando recebimento (${pedidosEmAndamento.length})</h4>
                            ${pedidosEmAndamento.length
                                ? pedidosEmAndamento.map(renderizarPedido).join("")
                                : '<p class="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">Nenhum pedido aceito aguardando recebimento.</p>'}
                        </section>
                        ${pedidosEncerrados.length
                            ? `<details class="mt-4 rounded-lg border border-gray-200 p-3">
                                <summary class="cursor-pointer text-sm font-semibold text-gray-700">Pedidos encerrados — recebidos ou cancelados (${pedidosEncerrados.length})</summary>
                                <div class="mt-3">${pedidosEncerrados.map(renderizarPedido).join("")}</div>
                            </details>`
                            : ""}`;
                    area.querySelectorAll("form").forEach(formulario => {
                        const chave = formulario.dataset.semana
                            ? `semana:${formulario.dataset.semana}`
                            : `pedido:${formulario.dataset.pedidoId}`;
                        const valores = rascunhos.get(chave);
                        if (!valores) return;
                        formulario.querySelectorAll("input[data-toner-id]").forEach(input => {
                            if (valores.has(input.dataset.tonerId)) {
                                input.value = valores.get(input.dataset.tonerId);
                            }
                        });
                    });
                    status.textContent = "";
                } catch (erro) {
                    if (requisicao !== requisicaoPedidosEstoque) return;
                    console.error("Erro ao carregar pedidos:", erro);
                    status.textContent = "Não foi possível atualizar sugestões e pedidos. Se houver valores não confirmados, eles permanecem na tela.";
                }
            }

            async function enviarFormularioPedido(evento, url, mensagem, mensagemSucesso = "Operação registrada com sucesso.") {
                evento.preventDefault();
                const formulario = evento.currentTarget;
                if (!formulario.reportValidity()) return;
                const itens = Array.from(formulario.querySelectorAll("input[data-toner-id]"))
                    .filter(input => Number(input.value) > 0)
                    .map(input => ({toner_id: Number(input.dataset.tonerId), quantidade: Number(input.value)}));
                if (!itens.length) {
                    alert("Informe ao menos uma quantidade maior que zero.");
                    return;
                }
                if (!confirm(mensagem)) return;
                const botao = formulario.querySelector('button[type="submit"]');
                botao.disabled = true;
                try {
                    const resposta = await api.enviarPedidoEstoque(url, {semana: formulario.dataset.semana, itens});
                    const resultado = await resposta.json();
                    if (!resposta.ok) throw new Error(resultado.erro || "Operação não concluída.");
                    document.querySelectorAll("#pedidos-estoque form").forEach(atual => {
                        if ((formulario.dataset.semana && atual.dataset.semana === formulario.dataset.semana) ||
                            (formulario.dataset.pedidoId && atual.dataset.pedidoId === formulario.dataset.pedidoId)) {
                            atual.reset();
                        }
                    });
                    alert(mensagemSucesso);
                    await mostrarEstoque();
                } catch (erro) {
                    console.error("Erro ao registrar pedido:", erro);
                    alert(erro.message || "Erro de comunicação com o servidor.");
                } finally {
                    botao.disabled = false;
                }
            }

            function confirmarSugestaoEstoque(evento) {
                return enviarFormularioPedido(
                    evento,
                    "/api/pedidos-estoque",
                    "Enviar a solicitação de aceite por e-mail ao responsável? O pedido só ficará disponível para recebimento depois que você registrar o aceite.",
                    "E-mail enviado; solicitação aguardando resposta do responsável."
                );
            }

            async function adiarSugestaoEstoque(evento) {
                const botao = evento.currentTarget;
                const formulario = botao.closest("form");
                const dataVerificacao = formulario.querySelector("[data-data-verificacao]").value;
                if (!dataVerificacao) {
                    alert("Selecione uma data futura para a nova verificação.");
                    return;
                }
                if (!confirm(`A sugestão atual será arquivada e uma nova será calculada em ${dataVerificacao}. Nenhum e-mail será enviado automaticamente.`)) return;
                botao.disabled = true;
                try {
                    const resposta = await api.enviarPedidoEstoque(
                        `/api/pedidos-estoque/sugestoes/${formulario.dataset.semana}/adiar`,
                        {data_verificacao: dataVerificacao}
                    );
                    const resultado = await resposta.json();
                    if (!resposta.ok) throw new Error(resultado.erro || "Adiamento não concluído.");
                    alert("Sugestão adiada. Ela será recalculada na data escolhida.");
                    await mostrarEstoque();
                } catch (erro) {
                    console.error("Erro ao adiar sugestão de estoque:", erro);
                    alert(erro.message || "Erro de comunicação com o servidor.");
                } finally {
                    botao.disabled = false;
                }
            }

            async function decidirSolicitacaoEstoque(evento, pedidoId, decisao) {
                const botao = evento.currentTarget;
                const mensagem = decisao === "aceitar"
                    ? "Confirmar que o responsável aceitou? O pedido ficará disponível para registrar o recebimento."
                    : "Recusar e excluir esta solicitação? Ela será removida e não poderá ser recuperada.";
                if (!confirm(mensagem)) return;
                botao.disabled = true;
                try {
                    const resposta = await api.enviarPedidoEstoque(
                        `/api/pedidos-estoque/${pedidoId}/decisao`,
                        {decisao}
                    );
                    const resultado = await resposta.json();
                    if (!resposta.ok) throw new Error(resultado.erro || "Decisão não concluída.");
                    alert(decisao === "aceitar"
                        ? "Aceite registrado. O pedido está disponível para recebimento."
                        : "Solicitação recusada e excluída.");
                    await mostrarEstoque();
                } catch (erro) {
                    console.error("Erro ao registrar a decisão da solicitação:", erro);
                    alert(erro.message || "Erro de comunicação com o servidor.");
                } finally {
                    botao.disabled = false;
                }
            }

            function receberPedidoEstoque(evento) {
                return enviarFormularioPedido(evento, `/api/pedidos-estoque/${evento.currentTarget.dataset.pedidoId}/receber`, "Adicionar as quantidades informadas ao estoque?");
            }

            async function cancelarPendenciasPedidoEstoque(evento, pedidoId) {
                const botao = evento.currentTarget;
                if (!confirm("Cancelar todo o saldo ainda não recebido deste pedido? O estoque não será alterado.")) return;
                botao.disabled = true;
                try {
                    const resposta = await api.enviarPedidoEstoque(
                        `/api/pedidos-estoque/${pedidoId}/cancelar-pendentes`,
                        {}
                    );
                    const resultado = await resposta.json();
                    if (!resposta.ok) throw new Error(resultado.erro || "Cancelamento não concluído.");
                    alert("Saldo pendente cancelado sem alterar o estoque.");
                    await mostrarEstoque();
                } catch (erro) {
                    console.error("Erro ao cancelar saldo pendente do pedido:", erro);
                    alert(erro.message || "Erro de comunicação com o servidor.");
                } finally {
                    botao.disabled = false;
                }
            }

            function definirTonersInativos(exibir, botao) {
                localStorage.setItem(
                    "mostrar_toners_inativos",
                    exibir ? "1" : "0"
                );
                const grupo = botao && botao.closest('[role="group"]');
                if (grupo) {
                    grupo.querySelectorAll("button").forEach(function(item) {
                        item.setAttribute(
                            "aria-pressed",
                            item === botao ? "true" : "false"
                        );
                    });
                }
                mostrarEstoque();
            }

            function filtrarInativos(exibir, botao) {
                definirTonersInativos(exibir, botao);
            }

            async function editarModelosCompativeis(tonerId) {
                const elemento = document.getElementById(
                    "modelos-toner-" + tonerId
                );
                const atuais =
                    elemento.textContent === "Não configurado"
                        ? ""
                        : elemento.textContent;
                const modelos = prompt(
                    "Informe os modelos compatíveis separados por vírgula:",
                    atuais
                );
                if (modelos === null) {
                    return;
                }

                try {
                    const resposta = await api.atualizarModelosCompativeis(tonerId, modelos);
                    const resultado = await resposta.json();
                    if (!resposta.ok) {
                        alert(resultado.erro || "Não foi possível atualizar os modelos.");
                        return;
                    }
                    mostrarEstoque();
                } catch (erro) {
                    console.error("Erro ao atualizar modelos compatíveis:", erro);
                    alert("Erro de comunicação com o servidor.");
                }
            }

            async function editarEstoqueMinimo(tonerId, estoqueMinimoAtual) {
                const valor = prompt(
                    "Informe a nova quantidade mínima:",
                    estoqueMinimoAtual
                );
                if (valor === null) {
                    return;
                }

                const quantidade = valor.trim();
                if (!/^\d+$/.test(quantidade)) {
                    alert("Informe um número inteiro igual ou maior que zero.");
                    return;
                }

                try {
                    const resposta = await api.atualizarEstoqueMinimo(tonerId, Number(quantidade));
                    const resultado = await resposta.json();
                    if (!resposta.ok) {
                        alert(resultado.erro || "Não foi possível atualizar o estoque mínimo.");
                        return;
                    }
                    mostrarEstoque();
                } catch (erro) {
                    console.error("Erro ao atualizar estoque mínimo:", erro);
                    alert("Erro de comunicação com o servidor.");
                }
            }
 
            async function reativarToner(tonerId) {
                try {
                    const resposta = await api.reativarToner(tonerId);
                    const resultado = await resposta.json();
                    if (!resposta.ok) {
                        alert(resultado.erro || "Não foi possível reativar o toner.");
                        return;
                    }
                    mostrarEstoque();
                } catch (erro) {
                    console.error("Erro ao reativar toner:", erro);
                    alert("Erro de comunicação com o servidor.");
                }
            }


            async function mostrarTonersNaoConfiaveis() {

                esconderAreas();

                const lista =
                    document.getElementById("area-lista");

                if (!lista) {
                    return;
                }

                lista.style.display = "block";

                const titulo =
                    document.getElementById("titulo-grupo");

                if (titulo) {
                    titulo.textContent = "Toners não confiáveis";
                }
                atualizarDescricaoSecao(
                    "Leituras não confiáveis incluem toners sem chip. Os níveis por páginas são estimativas, não medições do toner."
                );


                // ==================================================
                // ESCONDE A TABELA PRINCIPAL
                // ==================================================

                const tabelaImpressoras =
                    document.getElementById(
                        "tabela-impressoras"
                    );

                if (tabelaImpressoras) {
                    tabelaImpressoras.style.display = "none";
                }


                // ==================================================
                // MOSTRA A TABELA DE NÃO CONFIÁVEIS
                // ==================================================

                const areaNaoConfiaveis =
                    document.getElementById(
                        "area-nao-confiaveis"
                    );

                if (!areaNaoConfiaveis) {
                    console.error(
                        "ERRO: area-nao-confiaveis não encontrada."
                    );
                    return;
                }

                areaNaoConfiaveis.style.display = "block";


                const tabela =
                    document.getElementById(
                        "corpo-nao-confiaveis"
                    );

                if (!tabela) {
                    console.error(
                        "ERRO: corpo-nao-confiaveis não encontrado."
                    );
                    return;
                }


                try {

                    const resposta =
                        await api.buscarTonersNaoConfiaveis();


                    if (!resposta.ok) {

                        throw new Error(
                            "Erro HTTP " +
                            resposta.status
                        );

                    }


                    const toners =
                        await resposta.json();


                    // Limpa SOMENTE a tabela
                    // de toners não confiáveis

                    tabela.innerHTML = "";


                    if (!toners.length) {

                        tabela.innerHTML = `
                            <tr>
                                <td colspan="5"
                                    class="text-center">

                                    Nenhum toner não confiável encontrado.

                                </td>
                            </tr>
                        `;

                        return;
                    }


                    toners.forEach(function(toner) {
                        const linha = document.createElement("tr");
                        const dados = toner.estimativa;
                        let consumo = "-";
                        if (dados) {
                            const paginas = dados.paginas === null ? "indisponível" : `${dados.paginas} páginas`;
                            const media = dados.media_paginas === null ? "aguardando ciclo completo" : `${dados.media_paginas} páginas`;
                            consumo = `${paginas} / ${media}`;
                        }
                        [toner.impressora || "-", toner.ip || "-", toner.toner || "-", consumo, toner.status || "Não confiável"]
                            .forEach(valor => {
                                const celula = document.createElement("td");
                                celula.textContent = valor;
                                linha.appendChild(celula);
                            });
                        tabela.appendChild(linha);
                    });


                } catch (erro) {

                    console.error(
                        "Erro ao carregar toners não confiáveis:",
                        erro
                    );

                }


                window.scrollTo({
                    top: lista.offsetTop - 20,
                    behavior: "smooth"
                });

            }

            /* ======================================================
            ALERTAS DO VISOR (STATUS DA MENSAGEM)
            ====================================================== */

            let ultimasImpressorasRecebidas = [];

            const MENSAGENS_NORMAIS_VISOR_JS = new Set([
                "pronto", "pronto.", "pronta", "pronta.",
                "em espera", "em espera...", "em espera.",
                "imprimindo", "imprimindo...", "imprimindo.",
                "processando", "processando...", "processando.",
                "dormir", "modo de suspensao", "suspensao", "modo de suspensão", "suspensão", "repouso",
                "economia de energia", "modo economia de energia",
                "aquecendo", "aquecendo...", "aquecendo.",
                "aguardando", "aguarde...", "aguarde.", "aguarde",
                "conectando", "conectando...",
                "pronto para imprimir", "pronto a imprimir",
                "ready", "sleep", "printing", "processing", "warm up", "warming up", "standby", "idle"
            ]);

            function ehAlertaStatusMensagemJS(mensagem) {
                if (!mensagem) return false;
                const limpa = String(mensagem).trim();
                const normalizada = limpa.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\.+$/, "");
                if (MENSAGENS_NORMAIS_VISOR_JS.has(normalizada)) return false;
                if (["em espera", "imprimindo", "processando", "pronto", "pronta", "dormir", "suspens", "repouso", "economia", "aquecendo", "aguardando"].some(p => normalizada.startsWith(p))) {
                    return false;
                }
                return true;
            }

            function mostrarAlertasMensagem() {
                esconderAreas();
                const area = document.getElementById("area-alertas-mensagem");
                if (!area) return;
                area.style.display = "block";
                renderizarAlertasMensagem();
                window.scrollTo({
                    top: area.offsetTop - 20,
                    behavior: "smooth"
                });
            }

            function renderizarAlertasMensagem() {
                const corpo = document.getElementById("corpo-tabela-alertas-mensagem");
                const badge = document.getElementById("badge-resumo-alertas-mensagem");
                if (!corpo) return;

                const impressorasComAlerta = (ultimasImpressorasRecebidas || []).filter(
                    imp => imp.alerta_mensagem || (imp.status_mensagem && ehAlertaStatusMensagemJS(imp.status_mensagem))
                );

                if (badge) {
                    if (impressorasComAlerta.length > 0) {
                        badge.className = "inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20";
                        badge.textContent = `${impressorasComAlerta.length} alerta(s) ativo(s)`;
                    } else {
                        badge.className = "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20";
                        badge.textContent = "Nenhum alerta ativo";
                    }
                }

                if (!impressorasComAlerta.length) {
                    corpo.innerHTML = `
                        <tr>
                            <td colspan="6" class="text-center py-8 text-gray-500">
                                <div class="text-base font-semibold text-gray-700">Nenhum alerta ou erro detectado no momento</div>
                                <p class="mt-1 text-sm text-gray-500">Todas as impressoras online estão operando normalmente (Pronto / Em espera).</p>
                            </td>
                        </tr>
                    `;
                    return;
                }

                corpo.innerHTML = impressorasComAlerta.map(imp => {
                    const nome = escaparHtml(imp.nome || "Não informado");
                    const setor = escaparHtml(imp.grupo || imp.setor || "Não informado");
                    const modelo = escaparHtml(imp.modelo || "Não informado");
                    const ip = escaparHtml(imp.ip || "");
                    const msg = escaparHtml(imp.status_mensagem || "Alerta de status");

                    return `
                        <tr data-busca-alerta="${escaparHtml(`${imp.nome} ${imp.grupo} ${imp.ip} ${imp.status_mensagem}`)}">
                            <td>
                                <strong>${nome}</strong>
                                ${imp.patrimonio ? `<br><small class="text-gray-500">Patrimônio: ${escaparHtml(imp.patrimonio)}</small>` : ""}
                            </td>
                            <td>${setor}</td>
                            <td>${modelo}</td>
                            <td>
                                <code class="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">${ip}</code>
                            </td>
                            <td>
                                <span class="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/10">
                                    ⚠️ ${msg}
                                </span>
                            </td>
                            <td class="text-right">
                                <a href="http://${ip}" target="_blank" rel="noopener noreferrer"
                                   class="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0b5cab] shadow-sm transition hover:bg-gray-50 hover:text-[#094c8e]">
                                    Abrir página web ↗
                                </a>
                            </td>
                        </tr>
                    `;
                }).join("");

                const busca = document.getElementById("busca-alertas-mensagem");
                if (busca && busca.value.trim()) {
                    filtrarAlertasMensagem(busca.value);
                }
            }

            function filtrarAlertasMensagem(valor) {
                const normalizar = texto => String(texto || "").normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toLocaleLowerCase().trim();
                const termo = normalizar(valor);
                const corpo = document.getElementById("corpo-tabela-alertas-mensagem");
                if (!corpo) return;
                const linhas = corpo.querySelectorAll("tr[data-busca-alerta]");
                linhas.forEach(linha => {
                    const texto = normalizar(linha.dataset.buscaAlerta);
                    linha.hidden = !texto.includes(termo);
                });
            }

            /* ======================================================
            FECHAR CADASTRO
            ====================================================== */

            function abrirCadastroToner() {
                const formulario = document.getElementById("formulario-toner");
                if (formulario && !formulario.open) {
                    formulario.showModal();
                }
            }

            function fecharCadastroToner() {
                const formulario = document.getElementById("formulario-toner");
                if (formulario && formulario.open) {
                    formulario.close();
                }
            }


          

            /* ======================================================
            CADASTRAR TONER
            ====================================================== */

            async function cadastrarToner() {

                const marca =
                    document.getElementById(
                        "toner-marca"
                    ).value.trim();


                const codigo =
                    document.getElementById(
                        "toner-codigo"
                    ).value.trim();


                const cor =
                    document.getElementById(
                        "toner-cor"
                    ).value;

                const modelosCompativeis =
                    document.getElementById(
                        "toner-modelos"
                    ).value.trim();


                const estoque =
                    document.getElementById(
                        "toner-estoque"
                    ).valueAsNumber;


                const estoqueMinimo =
                    document.getElementById(
                        "toner-minimo"
                    ).valueAsNumber;


                if (
                    !marca ||
                    !codigo ||
                    !cor
                ) {

                    alert(
                        "Preencha marca, código e cor."
                    );

                    return;

                }


                if (
                    !Number.isInteger(estoque) ||
                    !Number.isInteger(estoqueMinimo) ||
                    estoque < 0 ||
                    estoqueMinimo < 0
                ) {

                    alert(
                        "Informe quantidades inteiras e não negativas."
                    );

                    return;

                }


                try {

                    const resposta =
                        await api.cadastrarToner({
                            marca: marca,
                            codigo: codigo,
                            cor: cor,
                            modelos_compativeis: modelosCompativeis,
                            estoque: estoque,
                            estoque_minimo: estoqueMinimo
                        });


                    const resultado =
                        await resposta.json();


                    if (!resposta.ok) {

                        alert(
                            resultado.erro ||
                            "Não foi possível cadastrar."
                        );

                        return;

                    }


                    alert(
                        "Toner cadastrado com sucesso!"
                    );


                    document.getElementById(
                        "toner-marca"
                    ).value = "";


                    document.getElementById(
                        "toner-codigo"
                    ).value = "";


                    document.getElementById(
                        "toner-cor"
                    ).value = "";

                    document.getElementById(
                        "toner-modelos"
                    ).value = "";


                    document.getElementById(
                        "toner-estoque"
                    ).value = "0";


                    document.getElementById(
                        "toner-minimo"
                    ).value = "1";


                    fecharCadastroToner();


                    mostrarEstoque();


                } catch (erro) {

                    console.error(erro);


                    alert(
                        "Erro de comunicação com o servidor."
                    );

                }

            }
            
            async function mostrarhistorico() {

                esconderAreas();

                 try {

                    const resposta = await api.buscarHistorico();

                    const texto = await resposta.text();

                    if (!resposta.ok) {
                        throw new Error(
                            "Erro HTTP " +
                            resposta.status +
                            ": " +
                            texto
                        );
                    }

                    const dados = JSON.parse(texto);

                    if (secaoMenuAtiva !== "historico") {
                        return;
                    }

                    let areahistorico =
                        document.getElementById("area-historico");

                    if (!areahistorico) {

                        areahistorico =
                            document.createElement("div");

                        areahistorico.id =
                            "area-historico";

                        areahistorico.className =
                            "mb-4";

                        document
                            .querySelector(".container-fluid")
                            .appendChild(areahistorico);
                    }

                    window.montarAreaHistorico(areahistorico, dados);

                    window.montarAbasHistorico(areahistorico, {
                        entradas: dados.entradas.length,
                        saidas: dados.saidas.length + dados.saidas_automaticas.length,
                        geral:
                            dados.entradas.length +
                            dados.saidas.length +
                            dados.saidas_automaticas.length +
                            dados.offline.length
                    });


                    areahistorico.style.display =
                        "block";


                    window.scrollTo({

                        top:
                            areahistorico.offsetTop - 20,

                        behavior:
                            "smooth"

                    });


                } catch (erro) {

                    console.error(
                        "Erro ao carregar histórico:",
                        erro
                    );

                    if (secaoMenuAtiva === "historico") {
                        alert(
                            "Não foi possível carregar o Histórico."
                        );
                    }
                }
            }

            /* ======================================================
            REMOVER TONER
            ====================================================== */

            async function removerToner(tonerId) {

                const confirmar = confirm(
                    "Tem certeza que deseja remover este toner do estoque?"
                );

                if (!confirmar) {

                    return;

                }


                try {

                    const resposta = await api.removerToner(tonerId);


                    const resultado =
                        await resposta.json();


                    if (!resposta.ok) {

                        alert(
                            resultado.erro ||
                            "Não foi possível remover o toner."
                        );

                        return;

                    }


                    alert(
                        "Toner removido com sucesso!"
                    );


                    mostrarEstoque();


                } catch (erro) {

                    console.error(
                        "Erro ao remover toner:",
                        erro
                    );


                    alert(
                        "Erro de comunicação com o servidor."
                    );

                }

            }
            /* ======================================================
            ABRIR SAÍDA DE TONER
            ====================================================== */

            async function abrirSaidaToner() {

                const formularioCadastro = document.getElementById(
                    "formulario-toner"
                );
                if (formularioCadastro && formularioCadastro.open) {
                    formularioCadastro.close();
                }

                const formularioSaida = document.getElementById(
                    "formulario-saida-toner"
                );
                if (!formularioSaida) {
                    return;
                }
                if (!formularioSaida.open) {
                    formularioSaida.showModal();
                }


                const select =
                    document.getElementById(
                        "saida-toner"
                    );


                select.innerHTML = `
                    <option value="">
                        Carregando toners...
                    </option>
                `;


                try {

                    const resposta =
                        await api.buscarEstoque();


                    const toners =
                        await resposta.json();


                    select.innerHTML = `
                        <option value="">
                            Selecione o toner
                        </option>
                    `;


                    toners.forEach(function(toner) {

                        select.innerHTML += `

                            <option
                                value="${toner.id}"
                                data-estoque="${toner.estoque}">

                                ${toner.marca}
                                -
                                ${toner.codigo}
                                -
                                ${toner.cor}

                                (Estoque:
                                ${toner.estoque})

                            </option>

                        `;

                    });


                } catch (erro) {

                    console.error(erro);


                    select.innerHTML = `
                        <option value="">
                            Erro ao carregar toners
                        </option>
                    `;

                }

            }


            /* ======================================================
            FECHAR SAÍDA DE TONER
            ====================================================== */

            function fecharSaidaToner() {

                const formulario = document.getElementById(
                    "formulario-saida-toner"
                );
                if (formulario && formulario.open) {
                    formulario.close();
                }

            }

            /* ======================================================
            REGISTRAR SAÍDA DE TONER
            ====================================================== */

            async function salvarSaidaToner() {

                const tonerId =
                    document.getElementById(
                        "saida-toner"
                    ).value;


                const quantidade =
                    parseInt(
                        document.getElementById(
                            "saida-quantidade"
                        ).value
                    );


                const ip =
                    document.getElementById(
                        "saida-ip"
                    ).value.trim();


                const patrimonio =
                    document.getElementById(
                        "saida-patrimonio"
                    ).value.trim();


                const responsavel =
                    document.getElementById(
                        "saida-responsavel"
                    ).value.trim();


                const observacao =
                    document.getElementById(
                        "saida-observacao"
                    ).value.trim();
                const campoTrocaSemChip = document.getElementById("saida-troca-sem-chip");
                const trocaSemChip = campoTrocaSemChip ? campoTrocaSemChip.checked : false;


                if (!tonerId) {

                    alert(
                        "Selecione o toner."
                    );

                    return;

                }


                if (
                    isNaN(quantidade) ||
                    quantidade <= 0
                ) 
                {

                    alert(
                        "Informe uma quantidade válida."
                    );

                    return;

                }


                if (!ip) {

                    alert(
                        "Informe o IP da impressora."
                    );

                    return;

                }


                if (!responsavel) {

                    alert(
                        "Informe o responsável."
                    );

                    return;

                }


                const confirmar = confirm(
                    "Confirmar saída de " +
                    quantidade +
                    " unidade(s) deste toner?" +
                    (trocaSemChip ? "\nA troca será registrada com o contador atual da impressora." : "")
                );


                if (!confirmar) {

                    return;

                }


                const botaoSalvar = document.getElementById("botao-salvar-saida");
                botaoSalvar.disabled = true;
                try {

                    const resposta =
                        await api.registrarSaidaToner({
                            toner_id: tonerId,
                            quantidade: quantidade,
                            ip_impressora: ip,
                            patrimonio: patrimonio,
                            responsavel: responsavel,
                            observacao: observacao,
                            troca_sem_chip: trocaSemChip
                        });


                    const resultado =
                        await resposta.json();


                    if (!resposta.ok) {

                        alert(
                            resultado.erro ||
                            "Não foi possível registrar a saída."
                        );

                        return;

                    }


                    alert(
                        resultado.mensagem + "\n\n" +
                        "Novo estoque: " +
                        resultado.novo_estoque +
                        (resultado.aviso ? "\n\n" + resultado.aviso : "")
                    );


                    document.getElementById(
                        "saida-toner"
                    ).value = "";


                    document.getElementById(
                        "saida-quantidade"
                    ).value = "1";


                    document.getElementById(
                        "saida-ip"
                    ).value = "";


                    document.getElementById(
                        "saida-patrimonio"
                    ).value = "";


                    document.getElementById(
                        "saida-responsavel"
                    ).value = "";


                    document.getElementById(
                        "saida-observacao"
                    ).value = "";
                    if (campoTrocaSemChip) campoTrocaSemChip.checked = false;


                    fecharSaidaToner();


                    mostrarEstoque();


                } catch (erro) {

                    console.error(
                        "Erro ao registrar saída:",
                        erro
                    );


                    alert(
                        "Erro de comunicação com o servidor."
                    );
                } finally {
                    botaoSalvar.disabled = false;
                }
            }


            /* ======================================================
            BUSCAR IMPRESSORA PELO IP
            ====================================================== */

            async function buscarImpressoraSaida() {

                const ip =
                    document.getElementById(
                        "saida-busca-ip"
                    ).value.trim();


                const resultado =
                    document.getElementById(
                        "resultado-impressora-saida"
                    );


                const dados =
                    document.getElementById(
                        "dados-impressora-saida"
                    );


                if (!ip) {

                    alert(
                        "Digite o IP da impressora."
                    );

                    return;

                }


                resultado.style.display = "block";


                dados.className =
                    "alert alert-info mb-0";


                dados.textContent =
                    "Procurando impressora...";


                try {

                    const resposta =
                        await api.buscarDados();


                    if (!resposta.ok) {

                        throw new Error(
                            "Não foi possível consultar as impressoras."
                        );

                    }


                    const impressoras =
                        await resposta.json();


                    const impressora =
                        impressoras.find(
                            item =>
                                String(item.ip).trim() === ip
                        );


                    if (!impressora) {

                        dados.className =
                            "alert alert-danger mb-0";


                        dados.textContent =
                            "Nenhuma impressora encontrada com o IP " +
                            ip;


                        return;

                    }


                    dados.className =
                        "alert alert-success mb-0";


                    dados.innerHTML = `

                        <strong>
                            Impressora encontrada
                        </strong>

                        <br>

                        Modelo/Local:
                        ${impressora.modelo || "-"}

                        <br>

                        Patrimônio:
                        ${impressora.patrimonio || "-"}

                        <br>

                        IP:
                        ${impressora.ip}

                    `;


                    document.getElementById(
                        "saida-ip"
                    ).value =
                        impressora.ip;


                    document.getElementById(
                        "saida-patrimonio"
                    ).value =
                        impressora.patrimonio || "";

                } catch (erro) {

                    console.error(erro);


                    dados.className =
                        "alert alert-danger mb-0";


                    dados.textContent =
                        "Erro ao consultar as impressoras.";

                }

            }
            /* ======================================================
            MOSTRAR ESTOQUE DISPONÍVEL
            ====================================================== */

            function atualizarEstoqueSaida() {

                const select =
                    document.getElementById(
                        "saida-toner"
                    );

                const opcao =
                    select.options[
                        select.selectedIndex
                    ];


                const quantidade =
                    document.getElementById(
                        "saida-quantidade"
                    );


                const aviso =
                    document.getElementById(
                        "saida-estoque-disponivel"
                    );


                if (
                    !opcao ||
                    !opcao.value
                ) 
                {

                    aviso.textContent =
                        "Estoque disponível: -";

                    quantidade.max = "";

                    return;

                }


                const estoque = Number(opcao.dataset.estoque);
                if (!Number.isInteger(estoque)) {

                    aviso.textContent =
                        "Estoque disponível: não informado";

                    quantidade.max = "";

                    return;

                }


                aviso.textContent =
                    "Estoque disponível: " +
                    estoque +
                    " (a baixa pode deixar o estoque negativo)";
                quantidade.removeAttribute("max");

            }

            function abrirAjusteEstoque(tonerId, botao) {
                const linha = botao && botao.closest("tr");
                if (!linha) {
                    console.error("Não foi possível identificar o toner para ajuste.");
                    alert("Não foi possível identificar o toner.");
                    return;
                }
                const dialogo = document.getElementById("ajuste-estoque");
                const formulario = dialogo.querySelector("form");
                formulario.reset();
                formulario.dataset.tonerId = tonerId;
                document.getElementById("ajuste-estoque-titulo").textContent =
                    [linha.cells[0], linha.cells[1], linha.cells[4]]
                        .map(celula => celula.textContent.trim()).join(" — ");
                document.getElementById("ajuste-estoque-saldo").textContent =
                    "Saldo atual: " + linha.cells[5].querySelector("strong").textContent.trim();
                document.getElementById("ajuste-estoque-erro").textContent = "";
                dialogo.showModal();
            }

            async function salvarAjusteEstoque(evento) {
                evento.preventDefault();
                const formulario = evento.currentTarget;
                if (!formulario.reportValidity()) return;
                const dialogo = document.getElementById("ajuste-estoque");
                const acao = document.getElementById("ajuste-estoque-acao").value;
                const quantidade = Number(document.getElementById("ajuste-estoque-quantidade").value);
                const titulo = document.getElementById("ajuste-estoque-titulo").textContent;
                const mensagem = acao === "entrada"
                    ? `Adicionar ${quantidade} unidade(s) ao estoque de ${titulo}?`
                    : `Retirar ${quantidade} unidade(s) do estoque de ${titulo}?`;
                if (!confirm(mensagem)) return;
                const controles = formulario.querySelectorAll("button, input, select");
                const mensagemErro = document.getElementById("ajuste-estoque-erro");
                controles.forEach(controle => { controle.disabled = true; });
                mensagemErro.textContent = "";
                try {
                    const resposta = await api.ajustarEstoque(formulario.dataset.tonerId, {acao, quantidade});
                    const resultado = await resposta.json();
                    if (!resposta.ok) throw new Error(resultado.erro || "Erro ao alterar estoque.");
                    dialogo.close();
                    await mostrarEstoque(false);
                    alert(`Ajuste registrado com sucesso. Novo saldo: ${resultado.novo_estoque}.`);
                } catch (erro) {
                    console.error("Erro ao alterar estoque:", erro);
                    const mensagem = erro.message || "Não foi possível registrar o ajuste.";
                    if (dialogo.open) mensagemErro.textContent = mensagem;
                    else alert(mensagem);
                } finally {
                    controles.forEach(controle => { controle.disabled = false; });
                }
            }

      


/* ======================================================
BARRA LATERAL RECOLHÍVEL
====================================================== */

window.filtrarPastaRelatorio = filtrarPastaRelatorio;
window.mostrarAlertasMensagem = mostrarAlertasMensagem;
window.filtrarAlertasMensagem = filtrarAlertasMensagem;



