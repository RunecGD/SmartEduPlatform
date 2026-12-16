package org.example.core.repository;

import org.example.core.model.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LessonRepository extends JpaRepository<Lesson, Long> {
    @Override
    @org.springframework.data.jpa.repository.Query("select l from Lesson l where l.id = ?1 and l.archived = false and l.module.archived = false")
    java.util.Optional<Lesson> findById(Long id);

    @org.springframework.data.jpa.repository.Query("select count(l) from Lesson l where l.module.course.id = ?1 and l.archived = false and l.module.archived = false")
    long countByModule_Course_Id(Long courseId);   // всего уроков в курсе
    @org.springframework.data.jpa.repository.Query("select l from Lesson l where l.module.course.id = ?1 and l.archived = false and l.module.archived = false")
    List<Lesson> findByModule_Course_Id(Long courseId);
}
