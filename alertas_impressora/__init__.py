"""Detecção de alertas e erros de impressoras via SNMP (Printer-MIB)."""

from .codigos import (
    CODIGOS_ALERTA_INFORMATIVOS,
    MENSAGENS_ALERTA_PRINTER_MIB,
)
from .mensagens import (
    agrupar_alertas_printer_mib,
    combinar_mensagens_status,
    decodificar_texto_snmp,
    eh_alerta_status_mensagem,
    formatar_alertas_printer_mib,
    mapear_descricoes_entradas_printer_mib,
)
from .snmp import (
    consultar_alertas_printer_mib,
    consultar_status_mensagem,
    consultar_varbinds_snmp,
)

__all__ = [
    "CODIGOS_ALERTA_INFORMATIVOS",
    "MENSAGENS_ALERTA_PRINTER_MIB",
    "agrupar_alertas_printer_mib",
    "combinar_mensagens_status",
    "consultar_alertas_printer_mib",
    "consultar_status_mensagem",
    "consultar_varbinds_snmp",
    "decodificar_texto_snmp",
    "eh_alerta_status_mensagem",
    "formatar_alertas_printer_mib",
    "mapear_descricoes_entradas_printer_mib",
]
