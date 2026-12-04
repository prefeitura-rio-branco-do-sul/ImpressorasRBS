(function () {
    let historicoPrinter = [];
    let sequenciaHistoricoPrinter = 0;
    let substituicoesRelatorio = [];

    function abrirRelatorioPrinter() {
        if (typeof window.esconderAreas === "function") {
            window.esconderAreas();
        }

        const area = document.getElementById("area-relatorio-printer");
        if (!area) {
            return;
        }

        area.style.display = "block";
        carregarHistoricoPrinter();
        const cartoes = document.querySelector(".cartoes");
        if (cartoes) {
            cartoes.style.display = "none";
        }

        window.scrollTo({
            top: area.offsetTop - 20,
            behavior: "smooth"
        });
    }

    async function carregarHistoricoPrinter() {
        const status = document.getElementById("status-historico-printer");
        const sequencia = ++sequenciaHistoricoPrinter;
        try {
            const resposta = await api.buscarHistoricoPrinter();
            if (!resposta.ok) {
                throw new Error(`Não foi possível consultar o histórico (HTTP ${resposta.status}).`);
            }
            const dados = await resposta.json();
            if (sequencia !== sequenciaHistoricoPrinter) return;
            historicoPrinter = dados.relatorios;
            const meses = [...new Set(historicoPrinter.map(item => item.competencia))].sort();
            ["comparar-printer-a", "comparar-printer-b"].forEach((id, indice) => {
                const seletor = document.getElementById(id);
                if (!seletor) return;
                const anterior = seletor.value;
                seletor.replaceChildren();
                meses.forEach(mes => {
                    const opcao = document.createElement("option");
                    opcao.value = mes;
                    opcao.textContent = mes.split("-").reverse().join("/");
                    seletor.appendChild(opcao);
                });
                if (meses.includes(anterior)) {
                    seletor.value = anterior;
                } else if (meses.length) {
                    seletor.value = meses[Math.max(0, meses.length - (indice === 0 ? 2 : 1))];
                }
            });
            const lista = document.getElementById("lista-historico-printer");
            if (lista) {
                lista.replaceChildren();
                if (!historicoPrinter.length) {
                    const item = document.createElement("li");
                    item.textContent = "Nenhum relatório salvo.";
                    lista.appendChild(item);
                }
                historicoPrinter.forEach(relatorio => {
                    const item = document.createElement("li");
                    const categorias = Object.entries(relatorio.categorias)
                        .map(([nome, valor]) => `${nome}: ${valor.toLocaleString("pt-BR")}`)
                        .join("; ");
                    item.appendChild(document.createTextNode(
                        `${relatorio.setor} — ${relatorio.competencia.split("-").reverse().join("/")} — ` +
                        `${relatorio.paginas.toLocaleString("pt-BR")} páginas (${categorias})` +
                        (relatorio.pagina_metro_linear !== null
                            ? `; página/metro linear: ${relatorio.pagina_metro_linear} (não somado)`
                            : "") + " — "
                    ));
                    const link = document.createElement("a");
                    link.href = `/api/relatorio-printer/historico/${relatorio.id}/pdf`;
                    link.className = "text-blue-700 underline";
                    link.textContent = "Baixar PDF";
                    item.appendChild(link);
                    lista.appendChild(item);
                });
            }
            mostrarComparacaoPrinter();
            mostrarGraficoHistoricoPrinter();
        } catch (erro) {
            if (sequencia !== sequenciaHistoricoPrinter) return;
            const grafico = document.getElementById("grafico-inicio-printer");
            if (grafico) grafico.replaceChildren();
            const tabela = document.getElementById("tabela-grafico-inicio-printer");
            if (tabela) tabela.hidden = true;
            const vazio = document.getElementById("grafico-inicio-vazio");
            if (vazio) {
                vazio.textContent = "Não foi possível carregar os dados do gráfico.";
                vazio.hidden = false;
            }
            if (status) {
                status.textContent = erro.message || "Erro ao consultar o histórico.";
            }
        }
    }

    function mostrarGraficoHistoricoPrinter() {
        const grafico = document.getElementById("grafico-inicio-printer");
        const vazio = document.getElementById("grafico-inicio-vazio");
        const tabela = document.getElementById("tabela-grafico-inicio-printer");
        const corpo = document.getElementById("dados-grafico-inicio-printer");
        if (!grafico || !corpo) return;

        grafico.replaceChildren();
        corpo.replaceChildren();

        const meses = [...new Set(historicoPrinter.map(item => item.competencia))].sort();
        if (vazio) {
            vazio.textContent = "Salve relatórios para visualizar o gráfico.";
            vazio.hidden = meses.length > 0;
        }
        if (tabela) {
            tabela.hidden = meses.length === 0;
        }
        if (!meses.length) {
            return;
        }

        const setores = [
            { nome: "Saúde", cor: "#1d4ed8" },
            { nome: "Tesouro", cor: "#047857" },
            { nome: "Educação", cor: "#d97706" }
        ];
        const largura = Math.max(640, 90 + meses.length * 140);
        const inicioX = 80;
        const baseY = 250;
        const altura = 200;
        const espacoMes = (largura - inicioX - 20) / meses.length;
        const maximo = Math.max(1, ...historicoPrinter.map(item => item.paginas));
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", `0 0 ${largura} 300`);
        svg.setAttribute("width", largura);
        svg.setAttribute("height", "300");
        svg.style.maxWidth = "none";
        const elemento = (tipo, atributos, texto) => {
            const no = document.createElementNS("http://www.w3.org/2000/svg", tipo);
            Object.entries(atributos).forEach(([nome, valor]) => no.setAttribute(nome, valor));
            if (texto !== undefined) {
                no.textContent = texto;
            }
            svg.appendChild(no);
            return no;
        };
        for (let passo = 0; passo <= 4; passo++) {
            const y = baseY - altura * passo / 4;
            elemento("line", { x1: inicioX, x2: largura - 10, y1: y, y2: y, stroke: "#d1d5db" });
            elemento("text", {
                x: inicioX - 8, y: y + 4, "text-anchor": "end",
                fill: "#374151", "font-size": "12"
            }, Math.round(maximo * passo / 4).toLocaleString("pt-BR"));
        }
        meses.forEach((mes, indice) => {
            const inicioMes = inicioX + indice * espacoMes;
            const linha = document.createElement("tr");
            const celulaMes = document.createElement("th");
            celulaMes.scope = "row";
            celulaMes.textContent = mes.split("-").reverse().join("/");
            linha.appendChild(celulaMes);
            elemento("text", {
                x: inicioMes + espacoMes / 2, y: baseY + 25,
                "text-anchor": "middle", fill: "#374151", "font-size": "12"
            }, celulaMes.textContent);
            setores.forEach((setor, indiceSetor) => {
                const registro = historicoPrinter.find(item =>
                    item.competencia === mes && item.setor === setor.nome
                );
                const celula = document.createElement("td");
                celula.textContent = registro
                    ? `${registro.paginas.toLocaleString("pt-BR")} páginas`
                    : "Sem relatório";
                linha.appendChild(celula);
                if (!registro) {
                    return;
                }
                const barraAltura = Math.max(2, registro.paginas / maximo * altura);
                const x = inicioMes + espacoMes / 2 + (indiceSetor - 1) * 32 - 12;
                const barra = elemento("rect", {
                    x, y: baseY - barraAltura, width: 24, height: barraAltura,
                    fill: setor.cor
                });
                const titulo = document.createElementNS("http://www.w3.org/2000/svg", "title");
                titulo.textContent = `${setor.nome}, ${celulaMes.textContent}: ${celula.textContent}`;
                barra.appendChild(titulo);
                if (registro.paginas === 0) {
                    elemento("text", {
                        x: x + 12, y: baseY - 5, "text-anchor": "middle",
                        fill: "#374151", "font-size": "11"
                    }, "0");
                }
            });
            corpo.appendChild(linha);
        });
        grafico.appendChild(svg);
    }

    function mostrarComparacaoPrinter() {
        const campoA = document.getElementById("comparar-printer-a");
        const campoB = document.getElementById("comparar-printer-b");
        const corpo = document.getElementById("comparacao-printer");
        if (!campoA || !campoB || !corpo) return;

        const mesA = campoA.value;
        const mesB = campoB.value;
        corpo.replaceChildren();
        ["Saúde", "Tesouro", "Educação"].forEach(setor => {
            const a = historicoPrinter.find(item => item.setor === setor && item.competencia === mesA);
            const b = historicoPrinter.find(item => item.setor === setor && item.competencia === mesB);
            const diferenca = a && b ? b.paginas - a.paginas : null;
            const linha = document.createElement("tr");
            [
                setor,
                a ? `${a.paginas.toLocaleString("pt-BR")} páginas` : "Sem relatório",
                b ? `${b.paginas.toLocaleString("pt-BR")} páginas` : "Sem relatório",
                diferenca === null ? "—" : `${diferenca > 0 ? "+" : ""}${diferenca.toLocaleString("pt-BR")} páginas`
            ].forEach(valor => {
                const celula = document.createElement("td");
                celula.textContent = valor;
                linha.appendChild(celula);
            });
            corpo.appendChild(linha);
        });
    }

    async function salvarHistoricoPrinter(evento) {
        if (evento) evento.preventDefault();
        const formulario = evento ? evento.currentTarget || document.getElementById("form-historico-printer") : document.getElementById("form-historico-printer");
        if (!formulario) return;

        const botao = formulario.querySelector("button");
        const status = document.getElementById("status-historico-printer");
        const dados = new FormData(formulario);
        if (botao) botao.disabled = true;
        if (status) status.textContent = "Verificando relatório...";
        try {
            let resposta = await api.salvarHistoricoPrinter(dados);
            let conteudo = await resposta.json();
            if (resposta.status === 409 && conteudo.existente_sha256) {
                const info = conteudo.dados;
                if (!window.confirm(
                    `Já existe relatório de ${info.setor} para ${info.competencia}. ` +
                    `Substituir pelo novo PDF de ${info.paginas.toLocaleString("pt-BR")} páginas?`
                )) {
                    if (status) status.textContent = "Substituição cancelada; o relatório anterior foi preservado.";
                    return;
                }
                dados.set("substituir_sha256", conteudo.existente_sha256);
                resposta = await api.salvarHistoricoPrinter(dados);
                conteudo = await resposta.json();
            }
            if (!resposta.ok) {
                throw new Error(conteudo.erro || `Erro ao salvar (HTTP ${resposta.status}).`);
            }
            if (status) {
                status.textContent = `${conteudo.mensagem} ${conteudo.dados.setor}, ` +
                    `${conteudo.dados.competencia}: ${conteudo.dados.paginas.toLocaleString("pt-BR")} páginas.`;
            }
            const inputArquivo = formulario.querySelector('input[type="file"]');
            if (inputArquivo) inputArquivo.value = "";
            await carregarHistoricoPrinter();
        } catch (erro) {
            if (status) status.textContent = erro.message || "Não foi possível salvar o relatório.";
        } finally {
            if (botao) botao.disabled = false;
        }
    }

    function limparSubstituicoesRelatorio() {
        substituicoesRelatorio = [];
    }

    async function analisarRelatorioPrinter(
        mensagemStatus = "",
        substituicoes = substituicoesRelatorio
    ) {
        const entrada = document.getElementById("arquivo-relatorio-printer");
        const botao = document.getElementById("botao-analisar-relatorio");
        const erro = document.getElementById("erro-relatorio-printer");
        const status = document.getElementById("status-aprovacao-relatorio");
        const avisosArquivos = document.getElementById("avisos-arquivos-relatorio");
        const resultado = document.getElementById("resultado-relatorio-printer");
        const resumo = document.getElementById("resumo-relatorio-printer");
        const lista = document.getElementById("lista-divergencias-printer");
        const arquivos = entrada ? Array.from(entrada.files || []) : [];

        if (erro) {
            erro.hidden = true;
            erro.textContent = "";
        }
        if (avisosArquivos) {
            avisosArquivos.hidden = true;
            avisosArquivos.replaceChildren();
        }
        if (status) {
            status.hidden = true;
            status.textContent = "";
        }
        if (resultado) {
            resultado.hidden = true;
        }
        if (arquivos.length === 0) {
            if (erro) {
                erro.textContent = "Selecione pelo menos um PDF do relatório PRINTER.";
                erro.hidden = false;
            }
            return;
        }

        const dados = new FormData();
        arquivos.forEach(arquivo => dados.append("relatorios", arquivo));
        dados.append("substituicoes", JSON.stringify(substituicoes));
        if (botao) {
            botao.disabled = true;
            botao.textContent = "Analisando...";
        }

        try {
            const resposta = await api.analisarRelatorioPrinter(dados);
            const conteudo = await resposta.json();
            if (!resposta.ok) {
                const detalhes = (conteudo.arquivos_com_erro || [])
                    .map(item => `${item.arquivo}: ${item.erro}`)
                    .join(" ");
                throw new Error(
                    [conteudo.erro, detalhes]
                        .filter(Boolean)
                        .join(" ") ||
                        `Não foi possível analisar os relatórios (HTTP ${resposta.status}).`
                );
            }

            if (!resumo || !lista || !resultado) {
                throw new Error("A área de resultado do relatório não está disponível na página.");
            }

            resumo.textContent =
                `${conteudo.total_analisado} equipamento(s) analisado(s); ` +
                `${conteudo.total_divergencias} divergência(s) encontrada(s).` +
                (conteudo.total_substituicoes
                    ? ` ${conteudo.total_substituicoes} substituição(ões) confirmada(s).`
                    : "");
            lista.replaceChildren();

            if (avisosArquivos && conteudo.arquivos_com_erro.length > 0) {
                const tituloAvisos = document.createElement("strong");
                tituloAvisos.textContent =
                    "Alguns arquivos não puderam ser analisados:";
                avisosArquivos.appendChild(tituloAvisos);

                const listaAvisos = document.createElement("ul");
                conteudo.arquivos_com_erro.forEach(item => {
                    const aviso = document.createElement("li");
                    aviso.textContent = `${item.arquivo}: ${item.erro}`;
                    listaAvisos.appendChild(aviso);
                });
                avisosArquivos.appendChild(listaAvisos);
                avisosArquivos.hidden = false;
            }

            if (conteudo.divergencias.length === 0) {
                const mensagem = document.createElement("div");
                mensagem.className = "relatorio-sem-divergencias";
                mensagem.textContent = "Não foram identificadas divergências.";
                lista.appendChild(mensagem);
            } else {
                conteudo.divergencias.forEach(item => {
                    const cartao = document.createElement("article");
                    cartao.className = "divergencia-printer";

                    const titulo = document.createElement("h4");
                    titulo.textContent = item.detalhe;
                    cartao.appendChild(titulo);

                    [
                        `Identificação PRINTER: ${item.codigo}`,
                        `Número de série: ${item.serie}`,
                        `Modelo: ${item.modelo}`,
                        ...(conteudo.arquivos_analisados.length > 1
                            ? [`Arquivo: ${item.arquivo}`]
                            : []),
                        `Local no relatório: ${item.local_relatorio}`,
                        ...(item.local_cadastro
                            ? [`Local no cadastro: ${item.local_cadastro}`]
                            : [])
                    ].forEach(texto => {
                        const paragrafo = document.createElement("p");
                        paragrafo.textContent = texto;
                        cartao.appendChild(paragrafo);
                    });

                    const substituicaoConfirmada =
                        substituicoes.some(substituicao =>
                            String(substituicao.serie)
                                .replace(/[^A-Z0-9]/gi, "")
                                .toUpperCase() ===
                            String(item.serie)
                                .replace(/[^A-Z0-9]/gi, "")
                                .toUpperCase()
                        );

                    if (
                        item.tipo_divergencia === "local_divergente" &&
                        substituicaoConfirmada
                    ) {
                        const aviso = document.createElement("p");
                        aviso.textContent =
                            "Série nova confirmada como substituição. " +
                            "A diferença de local será mantida como divergência no e-mail; " +
                            "o cadastro não será alterado.";
                        cartao.appendChild(aviso);
                    } else if (
                        item.tipo_divergencia === "local_divergente" &&
                        (typeof window.painelPode === "function" && window.painelPode("report.approve"))
                    ) {
                        const aprovar = document.createElement("button");
                        aprovar.type = "button";
                        aprovar.className = "botao-aprovar-correcao";
                        aprovar.textContent = "Aprovar correção do local";
                        aprovar.addEventListener("click", () => {
                            aprovarCorrecaoRelatorio(
                                item.serie,
                                item.local_relatorio,
                                aprovar
                            );
                        });
                        cartao.appendChild(aprovar);

                        const equivalente = document.createElement("button");
                        equivalente.type = "button";
                        equivalente.className = "botao-aprovar-correcao";
                        equivalente.textContent = "Marcar como mesmo local";
                        equivalente.addEventListener("click", () => {
                            aprovarEquivalenciaLocal(item, equivalente);
                        });
                        cartao.appendChild(equivalente);
                    } else if (
                        item.tipo_divergencia === "nao_encontrado" &&
                        (typeof window.painelPode === "function" && window.painelPode("report.approve"))
                    ) {
                        const incluir = document.createElement("button");
                        incluir.type = "button";
                        incluir.className = "botao-aprovar-correcao";
                        incluir.textContent = "Cadastrar impressora";
                        incluir.addEventListener("click", () => {
                            aprovarInclusaoRelatorio(item, incluir);
                        });
                        cartao.appendChild(incluir);

                        const substituicao = document.createElement("button");
                        substituicao.type = "button";
                        substituicao.className = "botao-aprovar-correcao";
                        substituicao.textContent = "Considerar substituição (mesmo IP)";
                        substituicao.addEventListener("click", () => {
                            aprovarSubstituicaoRelatorio(
                                item,
                                substituicao
                            );
                        });
                        cartao.appendChild(substituicao);
                    }

                    lista.appendChild(cartao);
                });
            }

            const campoAssunto = document.getElementById("assunto-email-printer");
            if (campoAssunto) campoAssunto.value = conteudo.assunto_email;
            const campoCorpo = document.getElementById("corpo-email-printer");
            if (campoCorpo) campoCorpo.value = conteudo.corpo_email;
            resultado.hidden = false;
            if (status && mensagemStatus) {
                status.textContent = mensagemStatus;
                status.hidden = false;
            }
            return true;
        } catch (falha) {
            if (erro) {
                erro.textContent = falha.message || "Ocorreu um erro ao analisar o relatório.";
                erro.hidden = false;
            }
            return false;
        } finally {
            if (botao) {
                botao.disabled = false;
                botao.textContent = "Analisar relatório";
            }
        }
    }

    async function aprovarSubstituicaoRelatorio(item, botao) {
        const erro = document.getElementById("erro-relatorio-printer");
        const ip = window.prompt(
            `Informe o IP atual da impressora substituída (${item.serie}):`
        );
        if (ip === null || !ip.trim()) {
            return;
        }

        const confirmou = window.confirm(
            `Confirma que a impressora de série ${item.serie} substituiu ` +
            `a impressora cadastrada no IP ${ip.trim()}?\n\n` +
            "O cadastro não será alterado; a substituição será informada no e-mail."
        );
        if (!confirmou) {
            return;
        }

        if (botao) {
            botao.disabled = true;
            botao.textContent = "Conferindo substituição...";
        }
        if (erro) {
            erro.hidden = true;
            erro.textContent = "";
        }

        const substituicoes = [
            ...substituicoesRelatorio,
            {serie: item.serie, ip: ip.trim()}
        ];
        const sucesso = await analisarRelatorioPrinter(
            "Substituição confirmada pelo mesmo IP. O cadastro foi mantido e o e-mail foi atualizado.",
            substituicoes
        );
        if (sucesso) {
            substituicoesRelatorio = substituicoes;
        } else if (botao) {
            botao.disabled = false;
            botao.textContent = "Considerar substituição (mesmo IP)";
        }
    }

    async function aprovarCorrecaoRelatorio(serie, local, botao) {
        const erro = document.getElementById("erro-relatorio-printer");
        const confirmou = window.confirm(
            `Confirma atualizar o local da impressora ${serie} para "${local}"? ` +
            "O arquivo original será preservado."
        );
        if (!confirmou) {
            return;
        }

        if (botao) {
            botao.disabled = true;
            botao.textContent = "Atualizando...";
        }
        if (erro) {
            erro.hidden = true;
            erro.textContent = "";
        }

        try {
            const resposta = await api.aprovarCorrecaoPrinter({serie, local});
            const conteudo = await resposta.json();
            if (!resposta.ok) {
                throw new Error(
                    conteudo.erro ||
                    `Não foi possível aplicar a correção (HTTP ${resposta.status}).`
                );
            }

            const cartao = botao && botao.closest(".divergencia-printer");
            if (cartao) {
                cartao.remove();
            }

            await analisarRelatorioPrinter(
                "Correção aprovada e salva no arquivo atualizado. " +
                "A divergência e o modelo de e-mail foram recalculados."
            );
        } catch (falha) {
            if (erro) {
                erro.textContent = falha.message ||
                    "Não foi possível aplicar a correção aprovada.";
                erro.hidden = false;
            }
            if (botao) {
                botao.disabled = false;
                botao.textContent = "Aprovar correção do local";
            }
        }
    }

    async function aprovarInclusaoRelatorio(item, botao) {
        const erro = document.getElementById("erro-relatorio-printer");
        const ip = window.prompt(
            `Informe o endereço IP da impressora ${item.serie}:`
        );
        if (ip === null || !ip.trim()) {
            return;
        }

        const confirmou = window.confirm(
            `Autoriza cadastrar a impressora?\n\n` +
            `Série: ${item.serie}\nModelo: ${item.modelo}\n` +
            `Local: ${item.local_relatorio}\nIP: ${ip.trim()}`
        );
        if (!confirmou) {
            return;
        }

        if (botao) {
            botao.disabled = true;
            botao.textContent = "Cadastrando...";
        }
        if (erro) {
            erro.hidden = true;
            erro.textContent = "";
        }

        try {
            const enviarInclusao = substituirIp =>
                api.aprovarInclusaoPrinter({
                    serie: item.serie,
                    modelo: item.modelo,
                    local: item.local_relatorio,
                    ip: ip.trim(),
                    substituir_ip: substituirIp
                });
            let resposta = await enviarInclusao(false);
            let conteudo = await resposta.json();
            if (
                resposta.status === 409 &&
                conteudo.codigo === "ip_ja_cadastrado"
            ) {
                const registro = conteudo.registro_existente || {};
                const substituir = window.confirm(
                    `O IP ${ip.trim()} já está cadastrado:\n` +
                    `${registro.nome || "Nome não informado"}\n` +
                    `Série atual: ${registro.serie || "não informada"}\n\n` +
                    `Deseja substituir esse registro pela impressora do relatório?\n` +
                    `Nova série: ${item.serie}\n` +
                    `Novo local/modelo: ${item.local_relatorio} (${item.modelo})`
                );
                if (!substituir) {
                    if (botao) {
                        botao.disabled = false;
                        botao.textContent = "Cadastrar impressora";
                    }
                    return;
                }

                resposta = await enviarInclusao(true);
                conteudo = await resposta.json();
            }

            if (!resposta.ok) {
                throw new Error(
                    conteudo.erro ||
                    `Não foi possível cadastrar a impressora (HTTP ${resposta.status}).`
                );
            }

            await analisarRelatorioPrinter(
                "Impressora cadastrada após sua aprovação. " +
                "A divergência e o modelo de e-mail foram recalculados."
            );
        } catch (falha) {
            if (erro) {
                erro.textContent = falha.message ||
                    "Não foi possível cadastrar a impressora aprovada.";
                erro.hidden = false;
            }
            if (botao) {
                botao.disabled = false;
                botao.textContent = "Cadastrar impressora";
            }
        }
    }

    async function aprovarEquivalenciaLocal(item, botao) {
        const erro = document.getElementById("erro-relatorio-printer");
        const confirmou = window.confirm(
            `Confirma que estes nomes representam o mesmo local?\n\n` +
            `No relatório: ${item.local_relatorio}\n` +
            `No cadastro: ${item.local_cadastro}\n\n` +
            "A equivalência ficará salva para relatórios futuros, " +
            "sem alterar o nome principal do cadastro."
        );
        if (!confirmou) {
            return;
        }

        if (botao) {
            botao.disabled = true;
            botao.textContent = "Salvando equivalência...";
        }
        if (erro) {
            erro.hidden = true;
            erro.textContent = "";
        }

        try {
            const resposta = await api.aprovarEquivalenciaPrinter({
                serie: item.serie,
                local_relatorio: item.local_relatorio,
                local_cadastro: item.local_cadastro
            });
            const conteudo = await resposta.json();
            if (!resposta.ok) {
                throw new Error(
                    conteudo.erro ||
                    `Não foi possível salvar a equivalência (HTTP ${resposta.status}).`
                );
            }

            await analisarRelatorioPrinter(
                "Equivalência aprovada e salva para relatórios futuros. " +
                "A divergência e o modelo de e-mail foram recalculados."
            );
        } catch (falha) {
            if (erro) {
                erro.textContent = falha.message ||
                    "Não foi possível salvar a equivalência do local.";
                erro.hidden = false;
            }
            if (botao) {
                botao.disabled = false;
                botao.textContent = "Marcar como mesmo local";
            }
        }
    }

    async function copiarEmailPrinter() {
        const assunto = document.getElementById("assunto-email-printer");
        const corpo = document.getElementById("corpo-email-printer");
        const status = document.getElementById("status-copiar-email-printer");
        if (!assunto || !corpo) return;
        const texto = `Assunto: ${assunto.value}\n\n${corpo.value}`;

        try {
            await navigator.clipboard.writeText(texto);
        } catch (_falha) {
            const temporario = document.createElement("textarea");
            temporario.value = texto;
            temporario.setAttribute("readonly", "");
            temporario.style.position = "fixed";
            temporario.style.opacity = "0";
            document.body.appendChild(temporario);
            temporario.select();
            const copiado = document.execCommand("copy");
            temporario.remove();
            if (!copiado) {
                if (status) {
                    status.textContent = "Não foi possível copiar. Selecione e copie o texto manualmente.";
                }
                return;
            }
        }

        if (status) {
            status.textContent = "E-mail copiado.";
        }
    }

    document.addEventListener("click", function (evento) {
        const btnMenu = evento.target.closest('#menu-lateral [data-secao="relatorio-printer"]');
        if (btnMenu) {
            if (typeof window.alternarSecaoMenu === "function") {
                window.alternarSecaoMenu("relatorio-printer", abrirRelatorioPrinter);
            }
            return;
        }

        const btnAnalisar = evento.target.closest("#botao-analisar-relatorio");
        if (btnAnalisar) {
            analisarRelatorioPrinter();
            return;
        }

        const btnCopiarEmail = evento.target.closest("#botao-copiar-email-printer");
        if (btnCopiarEmail) {
            copiarEmailPrinter();
            return;
        }
    });

    document.addEventListener("change", function (evento) {
        if (evento.target && evento.target.id === "arquivo-relatorio-printer") {
            limparSubstituicoesRelatorio();
            return;
        }

        if (evento.target && (evento.target.id === "comparar-printer-a" || evento.target.id === "comparar-printer-b")) {
            mostrarComparacaoPrinter();
            return;
        }
    });

    document.addEventListener("submit", function (evento) {
        if (evento.target && evento.target.id === "form-historico-printer") {
            salvarHistoricoPrinter(evento);
            return;
        }
    });

    document.addEventListener("DOMContentLoaded", function () {
        if (typeof window.painelPode === "function" && window.painelPode("report.analyze")) {
            carregarHistoricoPrinter();
        }
    });

    window.abrirRelatorioPrinter = abrirRelatorioPrinter;
    window.carregarHistoricoPrinter = carregarHistoricoPrinter;
    window.mostrarGraficoHistoricoPrinter = mostrarGraficoHistoricoPrinter;
    window.mostrarComparacaoPrinter = mostrarComparacaoPrinter;
    window.salvarHistoricoPrinter = salvarHistoricoPrinter;
    window.limparSubstituicoesRelatorio = limparSubstituicoesRelatorio;
    window.analisarRelatorioPrinter = analisarRelatorioPrinter;
    window.copiarEmailPrinter = copiarEmailPrinter;
})();
