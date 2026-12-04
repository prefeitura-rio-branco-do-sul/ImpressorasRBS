import asyncio
import logging
import os

from pysnmp.error import PySnmpError
from pysnmp.hlapi.v1arch.asyncio import (
    CommunityData,
    SnmpDispatcher,
    UdpTransportTarget,
    walk_cmd,
)

from config.configuracoes import (
    OID_DESCRICAO_ENTRADA_PAPEL,
    OID_STATUS_MENSAGEM,
    OID_TABELA_ALERTAS_IMPRESSORA,
    SNMP_COMMUNITY_PADRAO,
    SNMP_PORTA,
)

from .codigos import CODIGOS_ALERTA_ENTRADA_PAPEL
from .mensagens import (
    agrupar_alertas_printer_mib,
    decodificar_texto_snmp,
    formatar_alertas_printer_mib,
    mapear_descricoes_entradas_printer_mib,
)

logger = logging.getLogger(__name__)


def _comunidade():
    return os.getenv("SNMP_COMMUNITY", SNMP_COMMUNITY_PADRAO)


async def consultar_status_mensagem(ip):
    mensagens = []
    try:
        with SnmpDispatcher() as snmp:
            transporte = await UdpTransportTarget.create(
                (ip, SNMP_PORTA),
                timeout=1.5,
                retries=0
            )

            async for erro, status, indice, dados in walk_cmd(
                snmp,
                CommunityData(_comunidade()),
                transporte,
                (OID_STATUS_MENSAGEM, None),
                lexicographicMode=False,
            ):
                if erro or status:
                    break

                fora_do_prefixo = False
                for oid, valor in dados:
                    oid_texto = str(oid)
                    if not oid_texto.startswith(OID_STATUS_MENSAGEM):
                        fora_do_prefixo = True
                        break
                    val = decodificar_texto_snmp(valor.prettyPrint())
                    if val:
                        mensagens.append(val)
                if fora_do_prefixo:
                    break
    except Exception as erro:
        logger.debug("Não foi possível consultar status da mensagem em %s: %s", ip, erro)
    return mensagens


async def consultar_varbinds_snmp(ip, oid_base):
    resultados = []
    try:
        with SnmpDispatcher() as snmp:
            transporte = await UdpTransportTarget.create(
                (ip, SNMP_PORTA),
                timeout=1.5,
                retries=0
            )

            async for erro, status, indice, dados in walk_cmd(
                snmp,
                CommunityData(_comunidade()),
                transporte,
                (oid_base, None),
                lexicographicMode=False,
            ):
                if erro:
                    logger.warning(
                        "Falha SNMP ao consultar o OID %s da impressora %s: %s",
                        oid_base,
                        ip,
                        erro,
                    )
                    return []
                if status:
                    logger.warning(
                        "Resposta SNMP inválida para o OID %s da impressora %s: %s (índice %s)",
                        oid_base,
                        ip,
                        status,
                        indice,
                    )
                    return []

                fora_do_prefixo = False
                for oid, valor in dados:
                    oid_texto = str(oid)
                    if not oid_texto.startswith(oid_base):
                        fora_do_prefixo = True
                        break
                    resultados.append(
                        (oid_texto, decodificar_texto_snmp(valor.prettyPrint()))
                    )
                if fora_do_prefixo:
                    break
    except (PySnmpError, OSError, asyncio.TimeoutError) as erro:
        logger.warning(
            "Não foi possível consultar o OID %s da impressora %s: %s",
            oid_base,
            ip,
            erro,
        )
        return []
    return resultados


async def consultar_alertas_printer_mib(ip):
    varbinds = await consultar_varbinds_snmp(ip, OID_TABELA_ALERTAS_IMPRESSORA)
    alertas = agrupar_alertas_printer_mib(varbinds)
    precisa_descricoes_entrada = any(
        alerta.get("grupo") == 8 and alerta.get("codigo") in CODIGOS_ALERTA_ENTRADA_PAPEL
        for alerta in alertas
    )
    varbinds_entradas = (
        await consultar_varbinds_snmp(ip, OID_DESCRICAO_ENTRADA_PAPEL)
        if precisa_descricoes_entrada
        else []
    )
    descricoes_entradas = mapear_descricoes_entradas_printer_mib(varbinds_entradas)
    return formatar_alertas_printer_mib(alertas, descricoes_entradas)
