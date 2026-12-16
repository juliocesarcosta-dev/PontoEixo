package pontoeixo.backend.usuario;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

/**
 * Regras de segurança da API.
 * <ul>
 *   <li>Login por sessão: sem formulário HTML e sem HTTP Basic; o login é JSON
 *       em {@code POST /api/auth/login}.</li>
 *   <li>CSRF no modo SPA: o token vai no cookie {@code XSRF-TOKEN} (legível pelo
 *       JavaScript do frontend) e volta no cabeçalho {@code X-XSRF-TOKEN}.</li>
 *   <li>Sem sessão, a API devolve 401 em vez de redirecionar para uma tela de login.</li>
 * </ul>
 */
@Configuration(proxyBeanMethods = false)
class ConfiguracaoSeguranca {

    @Bean
    SecurityFilterChain filtrosDeSeguranca(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(rotas -> rotas
                        .requestMatchers(HttpMethod.POST, "/api/auth/registro", "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
                        .requestMatchers("/actuator/health/**", "/actuator/info").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .anyRequest().authenticated())
                .csrf(csrf -> csrf
                        .spa()
                        .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .exceptionHandling(erros -> erros
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)));
        return http.build();
    }

    @Bean
    PasswordEncoder codificadorDeSenha() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager authenticationManager(UserDetailsService usuarios, PasswordEncoder codificadorDeSenha) {
        DaoAuthenticationProvider provedor = new DaoAuthenticationProvider(usuarios);
        provedor.setPasswordEncoder(codificadorDeSenha);
        return new ProviderManager(provedor);
    }

    /**
     * O cookie da sessão (Spring Session). HttpOnly impede que JavaScript leia
     * o cookie; SameSite=Lax impede que outro site o envie num POST.
     */
    @Bean
    CookieSerializer cookieDeSessao(@Value("${pontoeixo.cookie-seguro:false}") boolean seguro) {
        DefaultCookieSerializer cookie = new DefaultCookieSerializer();
        cookie.setCookieName("PONTOEIXO_SESSAO");
        cookie.setUseHttpOnlyCookie(true);
        cookie.setSameSite("Lax");
        cookie.setUseSecureCookie(seguro);
        cookie.setCookiePath("/");
        return cookie;
    }

    /** Onde o login fica guardado entre as requisições: na sessão HTTP. */
    @Bean
    SecurityContextRepository repositorioDeContexto() {
        return new HttpSessionSecurityContextRepository();
    }
}
