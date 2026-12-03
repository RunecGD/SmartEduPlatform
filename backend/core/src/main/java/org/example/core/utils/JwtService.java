package org.example.core.utils;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    @Value("${jwt.secret}")                       // без дефолта — нет секрета = нет старта
    private String secret;

    @Value("${jwt.access-ttl-hours:24}")
    private long accessTtlHours;

    private SecretKey key;
    private JwtParser parser;
    @jakarta.annotation.PostConstruct
    public void validateConfiguration() {
        if (accessTtlHours < 1 || accessTtlHours > 168) throw new IllegalStateException("jwt.access-ttl-hours должен быть 1..168");
        key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        parser = Jwts.parser().verifyWith(key).build();
    }

    public String generateToken(String email) {
        return Jwts.builder()
                .subject(email)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + accessTtlHours * 3_600_000L))
                .signWith(key)
                .compact();
    }

    public String extractEmail(String token) {
        return verifiedClaims(token).getSubject();
    }

    public Claims verifiedClaims(String token) {
        var claims = parser.parseSignedClaims(token).getPayload();
        if (claims.getExpiration() == null || claims.getSubject() == null || claims.getSubject().isBlank()) {
            throw new JwtException("JWT не содержит обязательных полей");
        }
        return claims;
    }

    public boolean isValid(String token) {
        try {
            verifiedClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }
}
