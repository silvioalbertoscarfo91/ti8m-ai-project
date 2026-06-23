# --- Build stage: compile and package the Spring Boot jar ---
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app

# Prime the dependency cache from the POM + wrapper first (better layer caching).
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw -B -q dependency:go-offline

COPY src ./src
RUN ./mvnw -B -q -DskipTests clean package

# --- Runtime stage: run the jar on a slim JRE ---
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
