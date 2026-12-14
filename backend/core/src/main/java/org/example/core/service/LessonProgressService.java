package org.example.core.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.example.core.dto.request.LessonProgressRequest;
import org.example.core.dto.response.LessonProgressResponse;
import org.example.core.model.*;
import org.example.core.repository.EnrollmentRepository;
import org.example.core.repository.LessonProgressRepository;
import org.example.core.repository.LessonRepository;
import org.example.core.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;


@Service
@RequiredArgsConstructor
public class LessonProgressService {
    private final jakarta.persistence.EntityManager entityManager;
    private final UserRepository userRepository;
    private final LessonRepository lessonRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Transactional
    public LessonProgressResponse completeLesson(LessonProgressRequest req) {

        User student = currentUser();
        Lesson lesson = lessonRepository.findById(req.lessonId())
                .orElseThrow(() -> new EntityNotFoundException("Урок не найден"));
        Long courseId = lesson.getModule().getCourse().getId();

        Enrollment enrollment = enrollmentRepository
                .findByUserIdAndCourseId(student.getId(), courseId)
                .orElseThrow(() -> new AccessDeniedException("Вы не записаны на этот курс"));

        entityManager.lock(enrollment, jakarta.persistence.LockModeType.PESSIMISTIC_WRITE);
        entityManager.refresh(enrollment);

        LessonProgress progress = lessonProgressRepository
                .findByEnrollment_IdAndLesson_Id(enrollment.getId(), req.lessonId())
                .orElse(LessonProgress.builder()
                        .enrollment(enrollment)
                        .lesson(lesson)
                        .build());

        if (progress.getCompletedAt() == null) {
            if (lesson.getType() == org.example.core.dto.enums.LessonType.CODE) {
                entityManager.lock(lesson, jakarta.persistence.LockModeType.PESSIMISTIC_READ);
                var passed = entityManager.createNativeQuery("""
                    SELECT r.id FROM practice_run r JOIN practice_suite s USING(revision)
                    WHERE s.lesson_id=:lesson AND r.student_id=:student AND r.passed=r.total
                    FOR SHARE OF r
                    """).setParameter("lesson",lesson.getId()).setParameter("student",student.getId()).getResultList();
                if (passed.isEmpty()) throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.CONFLICT, "Пройдите все тесты задания");
            }
            progress.setCompletedAt(Instant.now());
        }
        // Оценку назначает сервер. Клиентский score не изменяет сохраненную оценку.
        lessonProgressRepository.save(progress);

        long total = lessonRepository.countByModule_Course_Id(courseId);
        long done = lessonRepository.findByModule_Course_Id(courseId).stream()
                .filter(item -> lessonProgressRepository
                        .findByEnrollment_IdAndLesson_Id(enrollment.getId(), item.getId())
                        .map(p -> p.getCompletedAt() != null).orElse(false))
                .count();
        enrollment.setProgressPct(total == 0 ? 0 : (int) (done * 100 / total));
        enrollmentRepository.save(enrollment);

        return new LessonProgressResponse(progress.getId(), enrollment.getId(),
                req.lessonId(), lesson.getTitle(), progress.getCompletedAt(), progress.getScore());
    }

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Пользователь не найден"));
    }

    private void checkOwner(Course course) {
        if (!course.getTeacher().getId().equals(currentUser().getId())
                && !isAdmin()) {
            throw new AccessDeniedException("Недостаточно прав");
        }
    }

    private boolean isAdmin() {
        return SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}
