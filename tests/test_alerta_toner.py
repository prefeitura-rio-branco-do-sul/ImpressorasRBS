import asyncio
import json
import smtplib
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import suprimentos_snmp
from alertas_impressora import (
    agrupar_alertas_printer_mib,
    decodificar_texto_snmp,
    formatar_alertas_printer_mib,
    mapear_descricoes_entradas_printer_mib,
)
from config.configuracoes import (
    OID_DESCRICAO_ENTRADA_PAPEL,
    OID_TABELA_ALERTAS_IMPRESSORA,
)

class AlertaTonerTests(unittest.TestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        patch_dir = patch.object(suprimentos_snmp, "BASE_DIR", Path(self.pasta.name))
        patch_dir.start()
        self.addCleanup(patch_dir.stop)
        patch_alertas = patch.object(suprimentos_snmp, "toners_alertados", set())
        patch_alertas.start()
        self.addCleanup(patch_alertas.stop)
        for nome in ("consultar_status_mensagem", "consultar_alertas_printer_mib"):
            patch_consulta = patch.object(
                suprimentos_snmp,
                nome,
                new_callable=AsyncMock,
                return_value=[],
            )
            patch_consulta.start()
            self.addCleanup(patch_consulta.stop)
        patch_logger = patch.object(suprimentos_snmp, "logger")
        patch_logger.start()
        self.addCleanup(patch_logger.stop)

    def atualizar(self, nivel, cor="Preto", nao_confiaveis=frozenset()):
        suprimentos_snmp.atualizar_alerta_toner(
            "10.0.0.1", "Impressora teste", cor, nivel, "teste@example.invalid", nao_confiaveis,
        )

    @patch.object(suprimentos_snmp, "enviar_email_toner", return_value=True)
    def test_um_envio_por_ciclo_de_5_por_cento_ou_menos(self, enviar):
        for nivel in (7, 6, 5, 4, 0, 5):
            self.atualizar(nivel)
        enviar.assert_called_once_with("teste@example.invalid", "Impressora teste", "Preto", "5%")
        self.assertEqual(suprimentos_snmp.carregar_alertas_enviados(), {"10.0.0.1-Preto"})
        self.atualizar(6)
        self.assertEqual(suprimentos_snmp.carregar_alertas_enviados(), set())
        self.atualizar(4)
        self.assertEqual(enviar.call_count, 2)

    @patch.object(suprimentos_snmp, "enviar_email_toner", side_effect=[False, True])
    def test_falha_nao_marca_como_enviado_e_permite_nova_tentativa(self, enviar):
        self.atualizar(5)
        self.assertNotIn("10.0.0.1-Preto", suprimentos_snmp.toners_alertados)
        self.atualizar(5)
        self.atualizar(5)
        self.assertEqual(enviar.call_count, 2)
        self.assertIn("10.0.0.1-Preto", suprimentos_snmp.toners_alertados)

    @patch.object(suprimentos_snmp, "enviar_email_toner", return_value=True)
    def test_alertas_existentes_nao_se_repetem_e_cores_sao_independentes(self, enviar):
        suprimentos_snmp.toners_alertados.add("10.0.0.1-Preto")
        self.atualizar(5)
        self.atualizar(5, "Ciano")
        self.atualizar(5, "Amarelo", {("10.0.0.1", "Amarelo")})
        enviar.assert_called_once_with("teste@example.invalid", "Impressora teste", "Ciano", "5%")

    @patch.dict("os.environ", {"GMAIL_REMETENTE": "remetente@example.invalid", "GMAIL_SENHA_APP": "teste"})
    @patch.object(suprimentos_snmp.smtplib, "SMTP")
    def test_envio_informa_limite_e_trata_falha_smtp(self, smtp):
        servidor = smtp.return_value.__enter__.return_value
        self.assertTrue(suprimentos_snmp.enviar_email_toner(
            "teste@example.invalid", "Impressora teste", "Preto", "5%"
        ))
        mensagem = servidor.send_message.call_args.args[0]
        self.assertIn("5% ou menos", mensagem.get_content())
        servidor.send_message.side_effect = smtplib.SMTPException("erro de teste")
        self.assertFalse(suprimentos_snmp.enviar_email_toner(
            "teste@example.invalid", "Impressora teste", "Preto", "5%"
        ))

    def test_arquivo_de_alertas_invalido_nao_e_tratado_como_vazio(self):
        (Path(self.pasta.name) / "alertas_enviados.json").write_text("{", encoding="utf-8")
        with self.assertRaises(json.JSONDecodeError):
            suprimentos_snmp.carregar_alertas_enviados()
        (Path(self.pasta.name) / "alertas_enviados.json").write_text('"invalido"', encoding="utf-8")
        with self.assertRaises(ValueError):
            suprimentos_snmp.carregar_alertas_enviados()

    def test_coleta_dispara_no_limite_e_nao_repete(self):
        cadastro = [{"ip": "10.0.0.1", "excluida": False, "descricao": "Teste",
                     "patrimonio": "123", "setor": "", "modelo": "M2040"}]
        with patch.object(suprimentos_snmp, "carregar_offline", return_value={}), \
             patch.object(suprimentos_snmp, "verificar_toners_nao_confiaveis", return_value=set()), \
             patch.object(suprimentos_snmp, "carregar_planilha", return_value=cadastro), \
             patch.object(suprimentos_snmp, "consultar_suprimentos_e_presenca", new_callable=AsyncMock, return_value=(["Black"], "Modelo")), \
             patch.object(suprimentos_snmp, "consultar", new_callable=AsyncMock, side_effect=[["100"], ["6"], ["100"], ["5"], ["100"], ["4"]]), \
             patch.object(suprimentos_snmp, "registrar_nivel_toner", return_value=None), \
             patch.object(suprimentos_snmp, "registrar_toner_6"), \
             patch.object(suprimentos_snmp, "limpar_historico_toner_6"), \
             patch.object(suprimentos_snmp, "enviar_email_toner", return_value=True) as enviar:
            asyncio.run(suprimentos_snmp.main())
            enviar.assert_not_called()
            asyncio.run(suprimentos_snmp.main())
            asyncio.run(suprimentos_snmp.main())
        self.assertEqual(enviar.call_count, 1)

    def test_coleta_usa_destinatarios_fixos_por_setor(self):
        cadastro = [
            {"ip": "10.0.0.1", "excluida": False, "descricao": "Escola",
             "patrimonio": "1", "setor": "SEMED", "modelo": "M2040"},
            {"ip": "10.0.0.2", "excluida": False, "descricao": "Outro setor",
             "patrimonio": "2", "setor": "SAUDE", "modelo": "M2040"},
            {"ip": "10.0.0.3", "excluida": False, "descricao": "SEMED - Escola",
             "patrimonio": "3", "setor": "", "modelo": "M2040"},
        ]
        with patch.object(suprimentos_snmp, "EMAIL_SEMED", "semed@example.invalid"), \
             patch.object(suprimentos_snmp, "EMAIL_OUTROS", "outros@example.invalid"), \
             patch.object(suprimentos_snmp, "carregar_offline", return_value={}), \
             patch.object(suprimentos_snmp, "verificar_toners_nao_confiaveis", return_value=set()), \
             patch.object(suprimentos_snmp, "carregar_planilha", return_value=cadastro), \
             patch.object(suprimentos_snmp, "consultar_suprimentos_e_presenca", new_callable=AsyncMock, return_value=(["Black"], "Modelo")), \
             patch.object(suprimentos_snmp, "consultar", new_callable=AsyncMock, side_effect=lambda ip, oid: ["100"] if oid.endswith(".8") else ["5"]), \
             patch.object(suprimentos_snmp, "registrar_nivel_toner", return_value=None), \
             patch.object(suprimentos_snmp, "limpar_historico_toner_6"), \
             patch.object(suprimentos_snmp, "enviar_email_toner", return_value=True) as enviar:
            resultado = asyncio.run(suprimentos_snmp.main())
        emails = {item["ip"]: item["email"] for item in resultado}
        self.assertEqual(emails, {
            "10.0.0.1": "semed@example.invalid",
            "10.0.0.2": "outros@example.invalid",
            "10.0.0.3": "semed@example.invalid",
        })
        self.assertEqual(
            sorted(chamada.args[0] for chamada in enviar.call_args_list),
            ["outros@example.invalid", "semed@example.invalid", "semed@example.invalid"],
        )

    def test_decodificar_texto_snmp_hex_e_texto(self):
        self.assertEqual(decodificar_texto_snmp("Pronto."), "Pronto.")
        self.assertEqual(decodificar_texto_snmp(""), "")
        self.assertEqual(decodificar_texto_snmp(None), "")
        # Hex para 'Toner não genuíno instalado.'
        hex_msg = "0x546f6e6572206ec3a36f2067656e75c3ad6e6f20696e7374616c61646f2e"
        self.assertEqual(decodificar_texto_snmp(hex_msg), "Toner não genuíno instalado.")

    def test_eh_alerta_status_mensagem(self):
        # Estados normais não devem ser alertas
        for normal in ("Pronto.", "Pronto", "Em espera...", "Em espera", "Dormir", "Modo de suspensão", "Imprimindo..."):
            self.assertFalse(suprimentos_snmp.eh_alerta_status_mensagem(normal), f"Falha para {normal}")
        self.assertFalse(suprimentos_snmp.eh_alerta_status_mensagem(""))
        self.assertFalse(suprimentos_snmp.eh_alerta_status_mensagem(None))

        # Mensagens de alerta/erro devem retornar True
        for alerta in ("Toner não genuíno instalado.", "Papel preso no cassete 1", "Substituir caixa de toner residual", "Tampa aberta", "Erro C0180"):
            self.assertTrue(suprimentos_snmp.eh_alerta_status_mensagem(alerta), f"Falha para {alerta}")

    def test_alertas_printer_mib_ignoram_avisos_especificos_de_papel_e_cassete(self):
        prefixo_alertas = OID_TABELA_ALERTAS_IMPRESSORA
        prefixo_entradas = OID_DESCRICAO_ENTRADA_PAPEL
        varbinds_alertas = [
            (f"{prefixo_alertas}.2.1.2", "5"),
            (f"{prefixo_alertas}.3.1.2", "3"),
            (f"{prefixo_alertas}.4.1.2", "8"),
            (f"{prefixo_alertas}.5.1.2", "2"),
            (f"{prefixo_alertas}.7.1.2", "808"),
            (f"{prefixo_alertas}.8.1.2", ""),
            (f"{prefixo_alertas}.7.1.3", "503"),
            (f"{prefixo_alertas}.8.1.3", ""),
            (f"{prefixo_alertas}.7.1.4", "808"),
            (f"{prefixo_alertas}.8.1.4", ""),
            (f"{prefixo_alertas}.5.1.4", "3"),
            (f"{prefixo_alertas}.7.1.5", "801"),
            (f"{prefixo_alertas}.5.1.5", "2"),
            (f"{prefixo_alertas}.8.1.5", ""),
            (f"{prefixo_alertas}.7.1.6", "809"),
            (f"{prefixo_alertas}.5.1.6", "2"),
            (f"{prefixo_alertas}.8.1.6", ""),
        ]
        varbinds_entradas = [
            (f"{prefixo_entradas}.1.1", "MP Tray"),
            (f"{prefixo_entradas}.1.2", "Cassette 1"),
            (f"{prefixo_entradas}.1.3", "Cassette 2"),
            (f"{prefixo_entradas}.1.5", "Cassette 1"),
            (f"{prefixo_entradas}.1.6", "Cassette 1"),
        ]

        alertas = agrupar_alertas_printer_mib(varbinds_alertas)
        descricoes = mapear_descricoes_entradas_printer_mib(
            varbinds_entradas
        )
        mensagens = formatar_alertas_printer_mib(
            alertas,
            descricoes,
        )
        status = suprimentos_snmp.combinar_mensagens_status(
            mensagens,
            [
                "Pronto.",
                "Adicione papel ao cassete 1.",
                "Adicione papel ao bandeja multiuso.",
                "Cassete 1 ausente.",
                "Troca de mídia solicitada no cassete 1.",
                "Preparando para imprimir...",
                "Bx cons. energia",
            ],
        )

        self.assertEqual(mensagens, ["Adicione papel ao cassete 2."])
        self.assertEqual(status, "Adicione papel ao cassete 2.")
        self.assertEqual(
            suprimentos_snmp.combinar_mensagens_status(
                [],
                [
                    "Adicione papel ao cassete 1.",
                    "Adicione papel ao bandeja multiuso.",
                    "Cassete 1 ausente.",
                    "Troca de mídia solicitada no cassete 1.",
                    "Preparando para imprimir...",
                    "Bx cons. energia",
                ],
            ),
            "",
        )
        for mensagem in (
            "Adicione papel ao cassete 1.",
            "Adicione papel ao bandeja multiuso.",
            "Cassete 1 ausente.",
            "Troca de mídia solicitada no cassete 1.",
            "Preparando para imprimir...",
            "Bx cons. energia",
        ):
            self.assertFalse(suprimentos_snmp.eh_alerta_status_mensagem(mensagem))
        self.assertTrue(suprimentos_snmp.eh_alerta_status_mensagem(status))
        self.assertEqual(suprimentos_snmp.combinar_mensagens_status([], []), "")

    def test_alertas_printer_mib_traduz_erros_e_ignora_estados_normais(self):
        alertas = [
            {"codigo": 8, "descricao": "", "indice_dispositivo": 1, "indice_grupo": 0},
            {"codigo": 1112, "descricao": "", "indice_dispositivo": 1, "indice_grupo": 0},
            {"codigo": 9999, "descricao": "", "indice_dispositivo": 1, "indice_grupo": 0},
            {"codigo": 3, "descricao": "Tampa traseira aberta", "indice_dispositivo": 1, "indice_grupo": 0},
            {"codigo": 507, "descricao": "", "indice_dispositivo": 1, "indice_grupo": 0},
            {"codigo": 24, "descricao": "", "indice_dispositivo": 1, "indice_grupo": 0},
            {"codigo": 1001, "descricao": "", "indice_dispositivo": 1, "indice_grupo": 0},
        ]
        self.assertEqual(
            formatar_alertas_printer_mib(alertas, {}),
            [
                "Atolamento de papel.",
                "Vida útil do cilindro esgotada.",
                "Alerta ativo da impressora (código 9999).",
                "Tampa traseira aberta",
            ],
        )


if __name__ == "__main__":
    unittest.main()
