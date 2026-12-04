import re

from config.configuracoes import (
    OID_DESCRICAO_ENTRADA_PAPEL,
    OID_TABELA_ALERTAS_IMPRESSORA,
)

from .codigos import (
    CODIGOS_ALERTA_INFORMATIVOS,
    MENSAGENS_ALERTA_PRINTER_MIB,
)


def decodificar_texto_snmp(texto):
    if not texto:
        return ""
    texto = str(texto).strip()
    if texto.startswith("0x") or texto.startswith("0X"):
        try:
            return bytes.fromhex(texto[2:]).decode("utf-8", errors="replace").strip()
        except (ValueError, UnicodeDecodeError):
            pass
    return texto


_MENSAGENS_NORMAIS_VISOR = {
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
    "ready", "sleep", "printing", "processing", "warm up", "warming up", "standby", "idle",
}

_MENSAGENS_ALERTA_IGNORADAS = {
    "adicione papel ao cassete 1",
    "adicione papel ao bandeja multiuso",
    "cassete 1 ausente",
    "troca de mídia solicitada no cassete 1",
    "preparando para imprimir",
    "bx cons. energia",
}


def _eh_mensagem_alerta_ignorada(mensagem):
    return str(mensagem).strip().lower().rstrip(".") in _MENSAGENS_ALERTA_IGNORADAS


def eh_alerta_status_mensagem(mensagem):
    if not mensagem:
        return False
    msg_limpa = mensagem.strip()
    if _eh_mensagem_alerta_ignorada(msg_limpa):
        return False
    msg_norm = msg_limpa.lower().rstrip(".")
    if msg_norm in _MENSAGENS_NORMAIS_VISOR or any(
        msg_norm.startswith(prefixo)
        for prefixo in (
            "em espera",
            "imprimindo",
            "processando",
            "pronto",
            "pronta",
            "dormir",
            "suspens",
            "repouso",
            "economia",
            "aquecendo",
            "aguardando",
        )
    ):
        return False
    return True


def agrupar_alertas_printer_mib(varbinds):
    colunas = {
        2: "severidade",
        3: "nivel_treinamento",
        4: "grupo",
        5: "indice_grupo",
        7: "codigo",
        8: "descricao",
    }
    prefixo = f"{OID_TABELA_ALERTAS_IMPRESSORA}."
    linhas = {}

    for oid, valor in varbinds:
        oid_texto = str(oid)
        if not oid_texto.startswith(prefixo):
            continue
        sufixo = oid_texto[len(prefixo):].split(".")
        if len(sufixo) != 3:
            continue
        try:
            coluna, indice_dispositivo, indice_alerta = map(int, sufixo)
        except ValueError:
            continue
        nome_coluna = colunas.get(coluna)
        if nome_coluna is None:
            continue

        linha = linhas.setdefault(
            (indice_dispositivo, indice_alerta),
            {
                "indice_dispositivo": indice_dispositivo,
                "indice_alerta": indice_alerta,
            },
        )
        valor_texto = str(valor).strip()
        if nome_coluna == "descricao":
            linha[nome_coluna] = valor_texto
        else:
            try:
                linha[nome_coluna] = int(valor_texto)
            except ValueError:
                linha[nome_coluna] = valor_texto

    return [linhas[chave] for chave in sorted(linhas)]


def mapear_descricoes_entradas_printer_mib(varbinds):
    prefixo = f"{OID_DESCRICAO_ENTRADA_PAPEL}."
    descricoes = {}
    for oid, valor in varbinds:
        oid_texto = str(oid)
        if not oid_texto.startswith(prefixo):
            continue
        sufixo = oid_texto[len(prefixo):].split(".")
        if len(sufixo) != 2:
            continue
        try:
            indice_dispositivo, indice_entrada = map(int, sufixo)
        except ValueError:
            continue
        descricao = str(valor).strip()
        if descricao:
            descricoes[(indice_dispositivo, indice_entrada)] = descricao
    return descricoes


def formatar_alertas_printer_mib(alertas, descricoes_entradas):
    mensagens = []

    for alerta in alertas:
        codigo = alerta.get("codigo")
        if not isinstance(codigo, int) or codigo in CODIGOS_ALERTA_INFORMATIVOS:
            continue

        descricao = str(alerta.get("descricao", "")).strip()
        modelo = MENSAGENS_ALERTA_PRINTER_MIB.get(codigo)
        if not descricao and modelo and "{" in modelo:
            indice_dispositivo = alerta.get("indice_dispositivo")
            indice_entrada = alerta.get("indice_grupo")
            entrada = descricoes_entradas.get(
                (indice_dispositivo, indice_entrada),
                f"entrada {indice_entrada}" if indice_entrada and indice_entrada > 0 else "entrada de papel",
            )
            if entrada.lower().startswith("cassette"):
                entrada = re.sub(r"(?i)^cassette", "cassete", entrada)
            elif entrada.lower() == "mp tray":
                entrada = "bandeja multiuso"
            descricao = modelo.format(entrada=entrada, Entrada=entrada[:1].upper() + entrada[1:])
        elif not descricao and modelo:
            descricao = modelo
        elif not descricao:
            descricao = f"Alerta ativo da impressora (código {codigo})."

        if _eh_mensagem_alerta_ignorada(descricao):
            continue
        if descricao not in mensagens:
            mensagens.append(descricao)

    return mensagens


def combinar_mensagens_status(alertas, mensagens_visor):
    mensagens_alerta = [
        str(mensagem).strip()
        for mensagem in alertas
        if str(mensagem).strip() and not _eh_mensagem_alerta_ignorada(mensagem)
    ]
    mensagens_visor = [
        str(mensagem).strip()
        for mensagem in mensagens_visor
        if str(mensagem).strip() and not _eh_mensagem_alerta_ignorada(mensagem)
    ]
    mensagens_visor_alerta = [
        mensagem for mensagem in mensagens_visor
        if eh_alerta_status_mensagem(mensagem)
    ]
    mensagens = mensagens_alerta + mensagens_visor_alerta
    if not mensagens:
        mensagens = mensagens_visor
    return " | ".join(dict.fromkeys(mensagens))
