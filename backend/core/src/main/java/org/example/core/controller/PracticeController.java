package org.example.core.controller;

import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.example.core.dto.enums.LessonType;
import org.example.core.repository.LessonRepository;
import org.example.core.service.AccessGuard;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/practice")
public class PracticeController {
    private final org.example.core.service.LessonService lessonService;
    private final LessonRepository lessons;
    private final AccessGuard access;
    private final JdbcTemplate db;
    @Value("${execution.service.url:http://code-execution-service:8082}")
    private String executionUrl;

    public record TestCase(@NotNull @Size(max=10000) String stdin, @NotNull @Size(max=65536) String expected) {}
    public record Suite(@NotNull @Pattern(regexp="python|java|cpp") String language,
                        @NotEmpty @Size(max=100) List<@NotNull @Valid TestCase> tests) {}
    public record Submission(@NotBlank @Size(max=100000) String code) {}
    public record Progress(UUID id, int checked, int passed, int total) {}
    public record Output(String status, String stdout) {}

    private void authorize(long lessonId, boolean editing) {
        var lesson = lessons.findById(lessonId).orElseThrow(EntityNotFoundException::new);
        if (lesson.getType() != LessonType.CODE) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (editing) access.owner(lesson.getModule().getCourse());
        else access.courseAccess(lesson.getModule().getCourse());
    }

    public record NewPractice(@Valid @NotNull org.example.core.dto.request.LessonRequest lesson,
                              @Valid @NotNull Suite suite) {}

    @PostMapping("/modules/{moduleId}/lessons")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    @Transactional
    public org.example.core.dto.response.LessonResponse create(@PathVariable long moduleId,
                                                               @Valid @RequestBody NewPractice request) {
        var lesson = lessonService.addLesson(moduleId, request.lesson());
        configure(lesson.id(),request.suite());
        return lesson;
    }

    @PutMapping("/{lessonId}")
    @Transactional
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public void configure(@PathVariable long lessonId, @Valid @RequestBody Suite suite) {
        authorize(lessonId, true);
        db.queryForObject("SELECT id FROM lessons WHERE id=? FOR UPDATE", Long.class, lessonId);
        db.update("DELETE FROM practice_suite WHERE lesson_id=?", lessonId);
        UUID revision = UUID.randomUUID();
        db.update("INSERT INTO practice_suite VALUES (?,?,?)", lessonId, revision, suite.language());
        int index = 0;
        for (TestCase test : suite.tests())
            db.update("INSERT INTO practice_case VALUES (?,?,?,?)", revision, index++, test.stdin(), test.expected());
    }

    @GetMapping("/{lessonId}")
    @Transactional(readOnly=true)
    public Map<String,Object> info(@PathVariable long lessonId) {
        authorize(lessonId, false);
        var rows = db.queryForList("""
            SELECT s.language, r.id, coalesce(r.checked,0) AS checked, coalesce(r.passed,0) AS passed,
                   (SELECT count(*) FROM practice_case c WHERE c.revision=s.revision) AS total
            FROM practice_suite s LEFT JOIN practice_run r ON r.revision=s.revision AND r.student_id=?
            WHERE s.lesson_id=?
            """, access.currentUser().getId(), lessonId);
        return rows.isEmpty() ? Map.of("total",0) : rows.getFirst();
    }

    @PostMapping("/{lessonId}/runs")
    @Transactional
    @PreAuthorize("hasRole('STUDENT')")
    public Progress start(@PathVariable long lessonId, @Valid @RequestBody Submission submission) {
        authorize(lessonId, false);
        UUID id = UUID.randomUUID();
        var counts = db.queryForList("""
            INSERT INTO practice_run(id,revision,student_id,code,total)
            SELECT ?,s.revision,?,?,count(c.position) FROM practice_suite s JOIN practice_case c USING(revision)
            WHERE lesson_id=? GROUP BY s.revision
            ON CONFLICT(revision,student_id) DO UPDATE SET id=excluded.id,code=excluded.code,checked=0,passed=0
            RETURNING total
            """, Integer.class,id,access.currentUser().getId(),submission.code(),lessonId);
        if (counts.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return new Progress(id,0,0,counts.getFirst());
    }

    @PostMapping("/{lessonId}/runs/{id}/steps/{index}")
    @Transactional
    @PreAuthorize("hasRole('STUDENT')")
    public Progress step(@PathVariable long lessonId,@PathVariable UUID id,@PathVariable int index,
                         @RequestHeader("Authorization") String authorization) {
        authorize(lessonId,false);
        var rows = db.queryForList("""
            SELECT r.*,s.language FROM practice_run r JOIN practice_suite s USING(revision)
            WHERE r.id=? AND s.lesson_id=? AND r.student_id=? FOR UPDATE OF r
            """, id,lessonId,access.currentUser().getId());
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var run = rows.getFirst();
        int checked=(int)run.get("checked"), passed=(int)run.get("passed"), total=(int)run.get("total");
        if (index != checked || checked == total) return new Progress(id,checked,passed,total);
        var test=db.queryForMap("SELECT stdin,expected FROM practice_case WHERE revision=? AND position=?",run.get("revision"),index);
        var output=RestClient.create(executionUrl).post().uri("/api/v1/code/execute")
            .header("Authorization",authorization)
            .body(Map.of("language",run.get("language"),"code",run.get("code"),"stdin",test.get("stdin")))
            .retrieve().body(Output.class);
        if (output==null || "INTERNAL_ERROR".equals(output.status())) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        if ("SUCCESS".equals(output.status()) && normalize(output.stdout()).equals(normalize((String)test.get("expected")))) passed++;
        db.update("UPDATE practice_run SET checked=?,passed=? WHERE id=?",++checked,passed,id);
        return new Progress(id,checked,passed,total);
    }

    private String normalize(String value) {
        return value.replace("\r\n","\n").replaceFirst("\n\\z","");
    }
}
