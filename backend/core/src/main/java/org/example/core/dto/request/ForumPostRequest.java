package org.example.core.dto.request;

import jakarta.validation.constraints.NotBlank;

import jakarta.validation.constraints.Size;

public record ForumPostRequest(
        @NotBlank
        @Size(max = 10000)
        String content
) {
}
