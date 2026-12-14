package com.example.notificationservice.dto;

public record ExamSubmittedEvent(Long userId, Long attemptId, String studentName,
                                 String examTitle, String courseTitle) {}
