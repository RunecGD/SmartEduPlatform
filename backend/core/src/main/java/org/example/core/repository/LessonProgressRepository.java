package org.example.core.repository;

import org.example.core.model.LessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {
    boolean existsByEnrollment_IdAndLesson_Id(Long enrollmentId, Long lessonId);

    Optional<LessonProgress> findByEnrollment_IdAndLesson_Id(Long enrollmentId, Long lessonId);

    @org.springframework.data.jpa.repository.Query("select p from LessonProgress p join fetch p.lesson l where p.enrollment.id=?1 and l.archived=false and l.module.archived=false")
    List<LessonProgress> activeProgress(Long enrollmentId);

    long countByEnrollment_Id(Long enrollmentId);

    List<LessonProgress> findByLesson_Id(Long lessonId);
}
