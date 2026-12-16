package org.example.core.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.core.dto.request.ExamAnswerRequest;
import org.example.core.dto.request.ExamRequest;
import org.example.core.dto.request.ExamGradeRequest;
import org.example.core.dto.response.ExamAttemptResponse;
import org.example.core.dto.response.ExamQuestionResponse;
import org.example.core.dto.response.ExamResponse;
import org.example.core.service.ExamService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RequestMapping("/api/v1/exems")
@RestController
@RequiredArgsConstructor
public class ExamController {

    private final ExamService examService;

    @PostMapping("/lessons/{lessonId}")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ExamResponse createExam(
            @PathVariable Long lessonId,
            @Valid @RequestBody ExamRequest request
    ) {
        return examService.createExam(
                lessonId,
                request
        );
    }

    @org.springframework.web.bind.annotation.PutMapping("/{examId}/questions")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public List<ExamQuestionResponse> saveQuestions(
            @PathVariable Long examId,
            @RequestBody ExamService.QuestionSet request) {
        return examService.saveQuestions(examId, request);
    }

    @PostMapping("/{examId}/generate")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public List<ExamQuestionResponse> generateQuestions(
            @PathVariable Long examId,
            @org.springframework.web.bind.annotation.RequestParam(defaultValue = "5") int count
    ) {
        return examService.generateQuestions(examId, count);
    }

    @PostMapping("/{examId}/attempts")
    @PreAuthorize("hasRole('STUDENT')")
    @ResponseStatus(HttpStatus.CREATED)
    public ExamAttemptResponse startAttempt(
            @PathVariable Long examId
    ) {
        return examService.startAttempt(examId);
    }


    @PostMapping("/attempts/{attemptId}/submit")
    @PreAuthorize("hasRole('STUDENT')")
    public ExamAttemptResponse submitAttempt(
            @PathVariable Long attemptId,
            @RequestBody(required = false)
            List<ExamAnswerRequest> answers
    ) {
        return examService.submitAttempt(
                attemptId,
                answers
        );
    }

    @PostMapping("/attempts/{attemptId}/grade-ai")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public ExamAttemptResponse gradeWithAi(@PathVariable Long attemptId) {
        return examService.gradeWithAi(attemptId);
    }

    @PostMapping("/attempts/{attemptId}/grade-manual")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public ExamAttemptResponse gradeManually(@PathVariable Long attemptId,
                                             @RequestBody List<ExamGradeRequest> grades) {
        return examService.gradeManually(attemptId, grades);
    }

    @GetMapping("/attempts/{attemptId}")
    @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'METHODIST', 'ADMIN')")
    public ExamAttemptResponse getAttemptResult(
            @PathVariable Long attemptId
    ) {
        return examService.getAttemptResult(
                attemptId
        );
    }
}
