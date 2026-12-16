package org.example.core.service;

import lombok.RequiredArgsConstructor;
import org.example.core.dto.response.LessonAnalyticsResponse;
import org.example.core.dto.response.TeacherCourseAnalyticsResponse;
import org.example.core.model.Course;
import org.example.core.model.Enrollment;
import org.example.core.model.Lesson;

import org.example.core.model.ExamAttempt;
import org.example.core.repository.CourseRepository;
import org.example.core.repository.EnrollmentRepository;
import org.example.core.repository.ExamAttemptRepository;

import org.example.core.repository.LessonRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final AccessGuard accessGuard;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonRepository lessonRepository;
    private final org.springframework.jdbc.core.JdbcTemplate db;
    private final ExamAttemptRepository examAttemptRepository;

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public TeacherCourseAnalyticsResponse getCourseAnalytics(
            Long courseId
    ) {

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Курс не найден"
                        )
                );

        accessGuard.owner(course);

        List<Enrollment> enrollments =
                enrollmentRepository.findByCourseId(courseId);

        List<Lesson> lessons =
                lessonRepository.findByModule_Course_Id(courseId);

        int totalStudents = enrollments.size();

        var byStudent = new java.util.HashMap<Long,Integer>();
        var byLesson = new java.util.HashMap<Long,Integer>();
        var mastery = new java.util.HashMap<Long,Integer>();
        db.query("""
            SELECT p.enrollment_id,p.lesson_id FROM lesson_progress p
            JOIN enrollments en ON en.id=p.enrollment_id
            JOIN lessons l ON l.id=p.lesson_id JOIN course_modules m ON m.id=l.module_id
            WHERE en.course_id=? AND m.course_id=en.course_id AND p.completed_at IS NOT NULL
              AND NOT l.archived AND NOT m.archived
            """, rs -> {
                byStudent.merge(rs.getLong(1), 1, Integer::sum);
                byLesson.merge(rs.getLong(2), 1, Integer::sum);
            }, courseId);
        db.query("""
            SELECT l.id,round(avg(r.mastery)) FROM lesson_mastery r
            JOIN lessons l ON l.id=r.lesson_id JOIN course_modules m ON m.id=l.module_id
            JOIN enrollments en ON en.course_id=m.course_id AND en.user_id=r.user_id
            WHERE m.course_id=? AND NOT l.archived AND NOT m.archived AND r.mastery IS NOT NULL
            GROUP BY l.id
            """, rs -> { mastery.put(rs.getLong(1),rs.getInt(2)); },courseId);
        List<BigDecimal> percentages = enrollments.stream().map(e -> {
            long done=byStudent.getOrDefault(e.getId(),0);
            return lessons.isEmpty() ? BigDecimal.ZERO : BigDecimal.valueOf(done*100L)
                    .divide(BigDecimal.valueOf(lessons.size()),2,RoundingMode.HALF_UP);
        }).toList();
        int completedStudents=(int)percentages.stream().filter(p->p.compareTo(BigDecimal.valueOf(100))>=0).count();
        BigDecimal averageProgress=percentages.isEmpty() ? BigDecimal.ZERO : percentages.stream()
                .reduce(BigDecimal.ZERO,BigDecimal::add).divide(BigDecimal.valueOf(percentages.size()),2,RoundingMode.HALF_UP);

        List<ExamAttempt> attempts =
                examAttemptRepository.findByExam_Lesson_Module_Course_Id(courseId);

        BigDecimal averageExamScore =
                calculateAverageExamScore(attempts);

        List<LessonAnalyticsResponse> lessonAnalytics =
                lessons.stream()
                        .map(lesson -> {
                            int done = byLesson.getOrDefault(lesson.getId(),0);
                            return new LessonAnalyticsResponse(lesson.getId(), lesson.getTitle(), done,
                                    totalStudents, totalStudents == 0 ? 0 : done*100/totalStudents,
                                    mastery.get(lesson.getId()));
                        })
                        .toList();

        return new TeacherCourseAnalyticsResponse(
                course.getId(),
                course.getTitle(),
                totalStudents,
                completedStudents,
                averageProgress,
                averageExamScore,
                lessonAnalytics
        );
    }

    private BigDecimal calculateAverageExamScore(
            List<ExamAttempt> attempts
    ) {

        List<Integer> scores = attempts.stream()
                .filter(a -> a.getStatus() == org.example.core.dto.enums.AttemptStatus.FINISHED)
                .map(ExamAttempt::getTotalScore).filter(java.util.Objects::nonNull).toList();
        if (scores.isEmpty()) return BigDecimal.ZERO;
        return scores.stream().map(BigDecimal::valueOf)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(scores.size()), 2, RoundingMode.HALF_UP);
    }
}
