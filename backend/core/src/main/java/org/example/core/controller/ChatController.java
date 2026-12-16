package org.example.core.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.core.config.AiServiceClient;
import org.example.core.dto.request.AskRequest;
import org.example.core.dto.response.AskResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ask")
@RequiredArgsConstructor
@org.springframework.transaction.annotation.Transactional
@PreAuthorize("hasAnyRole('STUDENT','TEACHER','ADMIN')")
public class ChatController {

    private final org.springframework.jdbc.core.JdbcTemplate db;
    private final AiServiceClient aiServiceClient;
    private final org.example.core.repository.LessonRepository lessonRepository;
    private final org.example.core.service.AccessGuard accessGuard;

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    @PostMapping("/{lessonId}/lesson")
    public AskResponse ask(@PathVariable Long lessonId,
                           @Valid @RequestBody AskRequest req) {
        var lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Урок не найден"));
        accessGuard.courseAccess(lesson.getModule().getCourse());
        return aiServiceClient.ask(req.question(), lessonId, accessGuard.currentUser().getId());
    }

    private Long participant(Long lessonId) {
        var lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Урок не найден"));
        accessGuard.courseAccess(lesson.getModule().getCourse());
        return accessGuard.currentUser().getId();
    }

    @GetMapping("/{lessonId}/history")
    public Object history(@PathVariable Long lessonId) {
        return db.queryForList("""
            SELECT id,question,answer,helpful FROM tutor_turn
            WHERE student_id=? AND lesson_id=? AND NOT archived ORDER BY id DESC LIMIT 10
            """,participant(lessonId),lessonId);
    }

    @PostMapping("/{lessonId}/reset")
    public void reset(@PathVariable Long lessonId) {
        db.update("UPDATE tutor_turn SET archived=true WHERE student_id=? AND lesson_id=? AND NOT archived",
                participant(lessonId), lessonId);
    }

    @PostMapping("/{lessonId}/feedback/{turnId}")
    public void feedback(@PathVariable Long lessonId,@PathVariable Long turnId,@RequestParam boolean helpful) {
        db.update("UPDATE tutor_turn SET helpful=? WHERE student_id=? AND lesson_id=? AND id=? AND NOT archived",
                helpful,participant(lessonId),lessonId,turnId);
    }

    @GetMapping("/recommendations")
    @PreAuthorize("hasRole('STUDENT')")
    public Object recommendations() {
        Long studentId = accessGuard.currentUser().getId();
        return db.queryForList("""
          SELECT m.course_id AS course,l.id,l.title,l.type,r.mastery,r.review
          FROM lessons l JOIN course_modules m ON m.id=l.module_id
          JOIN enrollments en ON en.course_id=m.course_id AND en.user_id=?
          LEFT JOIN lesson_mastery r ON r.lesson_id=l.id AND r.user_id=en.user_id
          WHERE NOT l.archived AND NOT m.archived
          ORDER BY m.course_id,m.order_index,l.order_index,l.id
          """, studentId);
    }

}
