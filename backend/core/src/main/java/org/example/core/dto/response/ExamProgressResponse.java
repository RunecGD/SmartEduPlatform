package org.example.core.dto.response;

public record ExamProgressResponse(
        Long examId,
        Long attemptId,
        String examTitle,
        Integer score,
        String status
) {
}
