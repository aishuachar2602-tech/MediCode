# Stage 1: Build application with Maven
FROM maven:3.9.6-eclipse-temurin-17 AS builder
WORKDIR /workspace

# Pre-fetch dependencies for efficient Docker layer caching
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source code and build production jar
COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Minimal, secure JRE runtime
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# Run as non-privileged service user
RUN groupadd -r medicode && useradd -r -g medicode medicode
USER medicode:medicode

# Copy executable jar from builder stage
COPY --from=builder /workspace/target/medicode-backend-1.0.0.jar /app/app.jar

# Default fallback port (Render, Railway, Heroku, Cloud Run override with $PORT)
ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT} -Djava.security.egd=file:/dev/./urandom -jar /app/app.jar"]
