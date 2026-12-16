package pontoeixo.backend;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;
import org.springframework.modulith.docs.Documenter;

/**
 * Confere as fronteiras do monólito modular com o Spring Modulith: um módulo
 * só pode usar as classes públicas do pacote principal de outro módulo, e não
 * pode haver dependência circular entre módulos.
 */
class ModularidadeTest {

    private final ApplicationModules modulos = ApplicationModules.of(BackendApplication.class);

    @Test
    void modulosRespeitamAsFronteiras() {
        modulos.verify();
    }

    /** Gera diagramas dos módulos (PlantUML/C4) em target/spring-modulith-docs. */
    @Test
    void geraDocumentacaoDosModulos() {
        new Documenter(modulos)
                .writeModulesAsPlantUml()
                .writeIndividualModulesAsPlantUml()
                .writeModuleCanvases();
    }
}
