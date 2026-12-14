CREATE TABLE practice_suite (
    lesson_id bigint PRIMARY KEY REFERENCES lessons(id) ON DELETE CASCADE,
    revision uuid NOT NULL UNIQUE,
    language text NOT NULL
);
CREATE TABLE practice_case (
    revision uuid NOT NULL REFERENCES practice_suite(revision) ON DELETE CASCADE,
    position integer NOT NULL,
    stdin text NOT NULL,
    expected text NOT NULL,
    PRIMARY KEY (revision, position)
);
CREATE TABLE practice_run (
    id uuid PRIMARY KEY,
    revision uuid NOT NULL REFERENCES practice_suite(revision) ON DELETE CASCADE,
    student_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code text NOT NULL,
    checked integer NOT NULL DEFAULT 0,
    passed integer NOT NULL DEFAULT 0,
    total integer NOT NULL CHECK (total > 0),
    UNIQUE (revision, student_id)
);
