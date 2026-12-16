# syntax=docker/dockerfile:1

# Etapa 1: compila o projeto com Maven (pelo wrapper do próprio projeto).
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
# Baixa as dependências numa camada separada: só refaz quando o pom.xml muda.
RUN ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q package -DskipTests

# Etapa 2: imagem final só com o Java (JRE) e o .jar, sem Maven nem código-fonte.
FROM eclipse-temurin:17-jre
WORKDIR /app
RUN useradd --system --uid 1001 pontoeixo
COPY --from=build /app/target/backend-*.jar app.jar
USER pontoeixo
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
