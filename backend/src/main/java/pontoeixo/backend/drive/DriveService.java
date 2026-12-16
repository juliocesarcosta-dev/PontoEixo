package pontoeixo.backend.drive;

import java.time.Clock;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;

/** Conexão com o Google Drive do usuário e envio de arquivos para ele. */
@Service
public class DriveService {

    private final GoogleDriveProperties propriedades;
    private final ConexaoDriveRepository conexoes;
    private final GoogleOAuthClient oauth;
    private final GoogleDriveClient drive;
    private final CriptografiaDeTokens criptografia;
    private final Clock relogio;

    DriveService(GoogleDriveProperties propriedades, ConexaoDriveRepository conexoes, GoogleOAuthClient oauth,
                 GoogleDriveClient drive, CriptografiaDeTokens criptografia, Clock relogio) {
        this.propriedades = propriedades;
        this.conexoes = conexoes;
        this.oauth = oauth;
        this.drive = drive;
        this.criptografia = criptografia;
        this.relogio = relogio;
    }

    /** Monta a URL de consentimento do Google. O {@code state} protege o callback contra CSRF. */
    public String urlDeAutorizacao(String state) {
        exigirConfiguracao();
        return oauth.urlDeAutorizacao(state);
    }

    /** Recebe o código do callback, troca por tokens e guarda o refresh token criptografado. */
    @Transactional
    public void concluirConexao(Long usuarioId, String codigo) {
        exigirConfiguracao();
        GoogleOAuthClient.Tokens tokens = oauth.trocarCodigo(codigo);
        if (!tokens.permiteDriveFile()) {
            throw new RegraDeNegocioException(
                    "A permissão de acesso aos arquivos do Google Drive não foi concedida. "
                            + "Conecte de novo e marque a opção do Google Drive na tela do Google");
        }
        if (tokens.refreshToken() == null) {
            throw new RegraDeNegocioException("O Google não devolveu um refresh token. Tente conectar de novo");
        }
        String tokenCriptografado = criptografia.criptografar(tokens.refreshToken());
        ConexaoDrive conexao = conexoes.findByUsuarioId(usuarioId)
                .map(existente -> {
                    existente.renovar(tokenCriptografado, relogio.instant());
                    return existente;
                })
                .orElseGet(() -> new ConexaoDrive(usuarioId, tokenCriptografado, relogio.instant()));
        conexoes.save(conexao);
    }

    @Transactional(readOnly = true)
    public StatusConexaoDrive status(Long usuarioId) {
        return conexoes.findByUsuarioId(usuarioId)
                .map(conexao -> new StatusConexaoDrive(propriedades.configurado(), true, conexao.getConectadoEm()))
                .orElseGet(() -> new StatusConexaoDrive(propriedades.configurado(), false, null));
    }

    /** Revoga o acesso no Google e apaga a conexão. Os arquivos já enviados continuam no Drive. */
    @Transactional
    public void desconectar(Long usuarioId) {
        conexoes.findByUsuarioId(usuarioId).ifPresent(conexao -> {
            oauth.revogar(criptografia.descriptografar(conexao.getRefreshTokenCriptografado()));
            conexoes.delete(conexao);
        });
    }

    /**
     * Envia um arquivo para a pasta do sistema no Drive do usuário. A pasta é
     * criada no primeiro envio e recriada se o usuário a tiver apagado.
     */
    @Transactional
    public ArquivoDrive enviar(Long usuarioId, String nome, String tipo, byte[] conteudo) {
        exigirConfiguracao();
        ConexaoDrive conexao = conexoes.findByUsuarioId(usuarioId)
                .orElseThrow(() -> new RegraDeNegocioException("Conecte o Google Drive antes de enviar arquivos"));
        String accessToken = oauth.novoAccessToken(
                criptografia.descriptografar(conexao.getRefreshTokenCriptografado()));

        if (conexao.getPastaId() == null) {
            conexao.usarPasta(drive.criarPasta(accessToken, propriedades.nomePasta()));
        }
        GoogleDriveClient.ArquivoCriado arquivo;
        try {
            arquivo = drive.enviarArquivo(accessToken, conexao.getPastaId(), nome, tipo, conteudo);
        } catch (GoogleDriveClient.PastaNaoEncontradaException pastaApagada) {
            conexao.usarPasta(drive.criarPasta(accessToken, propriedades.nomePasta()));
            arquivo = drive.enviarArquivo(accessToken, conexao.getPastaId(), nome, tipo, conteudo);
        }
        conexoes.save(conexao);
        return new ArquivoDrive(arquivo.id(), arquivo.name(), arquivo.link());
    }

    private void exigirConfiguracao() {
        if (!propriedades.configurado()) {
            throw new RegraDeNegocioException(
                    "A integração com o Google Drive não está configurada neste servidor");
        }
    }
}
