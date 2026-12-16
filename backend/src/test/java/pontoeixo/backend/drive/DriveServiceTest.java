package pontoeixo.backend.drive;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;

class DriveServiceTest {

    private static final Long USUARIO = 1L;
    private static final Instant AGORA = Instant.parse("2026-03-10T12:00:00Z");

    private ConexaoDriveRepository conexoes;
    private GoogleOAuthClient oauth;
    private GoogleDriveClient drive;
    private CriptografiaDeTokens criptografia;
    private DriveService servico;

    @BeforeEach
    void preparar() {
        conexoes = mock(ConexaoDriveRepository.class);
        oauth = mock(GoogleOAuthClient.class);
        drive = mock(GoogleDriveClient.class);
        criptografia = new CriptografiaDeTokens(PropriedadesDeTeste.configuradas());
        servico = novoServico(PropriedadesDeTeste.configuradas());
    }

    private DriveService novoServico(GoogleDriveProperties propriedades) {
        return new DriveService(propriedades, conexoes, oauth, drive, criptografia,
                Clock.fixed(AGORA, ZoneOffset.UTC));
    }

    @Test
    void semConfiguracaoNoServidorAvisaComClareza() {
        DriveService semConfiguracao = novoServico(PropriedadesDeTeste.semConfiguracao());
        assertThatThrownBy(() -> semConfiguracao.urlDeAutorizacao("x"))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessageContaining("não está configurada");
        assertThat(semConfiguracao.status(USUARIO).disponivel()).isFalse();
    }

    @Test
    void guardaORefreshTokenCriptografado() {
        when(oauth.trocarCodigo("codigo")).thenReturn(new GoogleOAuthClient.Tokens("acesso", "renovacao", 3600L,
                GoogleOAuthClient.ESCOPO_DRIVE_FILE));
        when(conexoes.findByUsuarioId(USUARIO)).thenReturn(Optional.empty());

        servico.concluirConexao(USUARIO, "codigo");

        ArgumentCaptor<ConexaoDrive> salva = ArgumentCaptor.forClass(ConexaoDrive.class);
        verify(conexoes).save(salva.capture());
        assertThat(salva.getValue().getRefreshTokenCriptografado()).isNotEqualTo("renovacao");
        assertThat(criptografia.descriptografar(salva.getValue().getRefreshTokenCriptografado()))
                .isEqualTo("renovacao");
        assertThat(salva.getValue().getConectadoEm()).isEqualTo(AGORA);
    }

    @Test
    void semRefreshTokenNaoConecta() {
        when(oauth.trocarCodigo("codigo")).thenReturn(new GoogleOAuthClient.Tokens("acesso", null, 3600L, null));
        assertThatThrownBy(() -> servico.concluirConexao(USUARIO, "codigo")).isInstanceOf(RegraDeNegocioException.class);
        verify(conexoes, never()).save(any());
    }

    @Test
    void recusaConexaoSemAPermissaoDoDrive() {
        when(oauth.trocarCodigo("codigo")).thenReturn(new GoogleOAuthClient.Tokens("acesso", "renovacao", 3600L,
                "openid https://www.googleapis.com/auth/userinfo.email"));

        assertThatThrownBy(() -> servico.concluirConexao(USUARIO, "codigo"))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessageContaining("permissão de acesso aos arquivos do Google Drive");
        verify(conexoes, never()).save(any());
    }

    @Test
    void enviarSemConexaoPedeParaConectar() {
        when(conexoes.findByUsuarioId(USUARIO)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> servico.enviar(USUARIO, "a.csv", "text/csv", new byte[] {1}))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessage("Conecte o Google Drive antes de enviar arquivos");
    }

    @Test
    void primeiroEnvioCriaAPasta() {
        ConexaoDrive conexao = conexaoExistente();
        when(drive.criarPasta("acesso", "PontoEixo")).thenReturn("pasta-1");
        when(drive.enviarArquivo("acesso", "pasta-1", "a.csv", "text/csv", new byte[] {1}))
                .thenReturn(new GoogleDriveClient.ArquivoCriado("arq", "a.csv", "link"));

        ArquivoDrive arquivo = servico.enviar(USUARIO, "a.csv", "text/csv", new byte[] {1});

        assertThat(arquivo).isEqualTo(new ArquivoDrive("arq", "a.csv", "link"));
        assertThat(conexao.getPastaId()).isEqualTo("pasta-1");
        verify(oauth).novoAccessToken("renovacao");
    }

    @Test
    void recriaAPastaSeOUsuarioApagouNoDrive() {
        ConexaoDrive conexao = conexaoExistente();
        conexao.usarPasta("pasta-apagada");
        when(drive.enviarArquivo(eq("acesso"), eq("pasta-apagada"), anyString(), anyString(), any()))
                .thenThrow(new GoogleDriveClient.PastaNaoEncontradaException());
        when(drive.criarPasta("acesso", "PontoEixo")).thenReturn("pasta-nova");
        when(drive.enviarArquivo(eq("acesso"), eq("pasta-nova"), anyString(), anyString(), any()))
                .thenReturn(new GoogleDriveClient.ArquivoCriado("arq", "a.csv", "link"));

        servico.enviar(USUARIO, "a.csv", "text/csv", new byte[] {1});

        assertThat(conexao.getPastaId()).isEqualTo("pasta-nova");
        verify(drive, times(1)).criarPasta("acesso", "PontoEixo");
    }

    @Test
    void desconectarRevogaNoGoogleEApagaAConexao() {
        ConexaoDrive conexao = conexaoExistente();

        servico.desconectar(USUARIO);

        verify(oauth).revogar("renovacao");
        verify(conexoes).delete(conexao);
    }

    private ConexaoDrive conexaoExistente() {
        ConexaoDrive conexao = new ConexaoDrive(USUARIO, criptografia.criptografar("renovacao"), AGORA);
        when(conexoes.findByUsuarioId(USUARIO)).thenReturn(Optional.of(conexao));
        when(oauth.novoAccessToken("renovacao")).thenReturn("acesso");
        return conexao;
    }
}
