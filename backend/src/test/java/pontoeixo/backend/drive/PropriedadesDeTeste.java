package pontoeixo.backend.drive;

/** Configurações falsas do Google para os testes unitários da integração. */
final class PropriedadesDeTeste {

    private PropriedadesDeTeste() {
    }

    static GoogleDriveProperties configuradas() {
        return new GoogleDriveProperties("id-do-cliente", "segredo-do-cliente",
                "http://localhost:8080/api/drive/callback", "http://localhost:3000/configuracoes", "PontoEixo",
                "chave-de-teste", "5c0744940b5c369b", urls());
    }

    static GoogleDriveProperties semConfiguracao() {
        return new GoogleDriveProperties(null, null, null, "http://localhost:3000/configuracoes", "PontoEixo",
                null, null, urls());
    }

    private static GoogleDriveProperties.Urls urls() {
        return new GoogleDriveProperties.Urls("https://accounts.google.test/auth", "https://oauth2.google.test/token",
                "https://oauth2.google.test/revoke", "https://drive.google.test/v3",
                "https://drive.google.test/upload/v3");
    }
}
