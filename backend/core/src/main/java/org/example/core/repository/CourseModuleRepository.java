package org.example.core.repository;

import org.example.core.model.CourseModule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseModuleRepository extends JpaRepository<CourseModule, Long> {
    @Override
    @org.springframework.data.jpa.repository.Query("select m from CourseModule m where m.id = ?1 and m.archived = false")
    java.util.Optional<CourseModule> findById(Long id);

    @org.springframework.data.jpa.repository.Query("select m from CourseModule m where m.course.id = ?1 and m.archived = false order by m.orderIndex, m.id")
    List<CourseModule> findByCourseId(Long courseId);
}
