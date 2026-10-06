FROM node:24-alpine AS frontend-build
WORKDIR /workspace/frontend_checkfuel

COPY frontend_checkfuel/package*.json ./
RUN npm ci

COPY frontend_checkfuel ./
RUN npm run build

FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /workspace

COPY pom.xml mvnw ./
COPY .mvn .mvn
RUN chmod +x mvnw
RUN ./mvnw -B dependency:go-offline

COPY src src
COPY --from=frontend-build /workspace/frontend_checkfuel/dist/ src/main/resources/static/
RUN ./mvnw -B clean package -DskipTests

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
RUN groupadd --system checkfuel && useradd --system --gid checkfuel checkfuel

COPY --from=build /workspace/target/*.jar app.jar

USER checkfuel
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
