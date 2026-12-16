package org.example.core.dto.response;

public record ExamResponse(
        Long id,
        Long lessonId,
        String title,
        Integer timeLimitMinutes, Integer maxAttempts, Integer passPercent, Integer retryHours
) {
}
