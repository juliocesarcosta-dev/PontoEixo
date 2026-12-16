package pontoeixo.backend.compartilhado;

import java.time.Clock;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
class ConfiguracaoGeral {

    /** Relógio injetável: nos testes ele é trocado por um relógio fixo. */
    @Bean
    Clock relogio() {
        return Clock.systemDefaultZone();
    }

    /** Metadados da documentação OpenAPI, servida em /swagger-ui.html. */
    @Bean
    OpenAPI documentacaoDaApi() {
        String sessao = "sessao";
        return new OpenAPI()
                .info(new Info()
                        .title("PontoEixo API")
                        .version("v1")
                        .description("""
                                API de gestão de imóveis e inquilinos.

                                **Autenticação:** baseada em sessão. Faça `POST /api/auth/login` e o \
                                cookie de sessão é enviado automaticamente nas próximas requisições.

                                **CSRF:** requisições que alteram dados (POST, PUT, PATCH, DELETE) \
                                precisam do cabeçalho `X-XSRF-TOKEN` com o valor do cookie `XSRF-TOKEN`. \
                                Chame `GET /api/auth/csrf` para receber o cookie."""))
                .components(new Components().addSecuritySchemes(sessao, new SecurityScheme()
                        .type(SecurityScheme.Type.APIKEY)
                        .in(SecurityScheme.In.COOKIE)
                        .name("PONTOEIXO_SESSAO")))
                .addSecurityItem(new SecurityRequirement().addList(sessao));
    }
}
