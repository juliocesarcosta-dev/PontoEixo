package pontoeixo.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * Ponto de entrada do backend do PontoEixo.
 * <p>
 * O sistema é um monólito modular: cada subpacote direto deste pacote é um
 * módulo (usuario, imovel, inquilino, documento, drive, compartilhado). As
 * fronteiras entre eles são conferidas pelo teste {@code ModularidadeTest}.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class BackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(BackendApplication.class, args);
    }

}
