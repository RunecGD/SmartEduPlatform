WITH new_suite AS (
 INSERT INTO practice_suite(lesson_id,revision,language)
 SELECT l.id,gen_random_uuid(),'java' FROM lessons l JOIN course_modules m ON m.id=l.module_id
 JOIN courses c ON c.id=m.course_id JOIN users u ON u.id=c.teacher_id
 WHERE u.email='teacher.java@demo.smartedu.local' AND c.title='Демо · Основы Java'
 AND m.title='Первые шаги' AND l.type='CODE' AND l.title='Первая программа'
 AND l.content LIKE 'Откройте редактор кода, выберите Java и выведите Hello, SmartEdu!%'
 ON CONFLICT DO NOTHING RETURNING revision
)
INSERT INTO practice_case(revision,position,stdin,expected)
SELECT revision,idx,n::text,'Hello, SmartEdu!' || chr(10) || (n*n)::text
FROM new_suite CROSS JOIN (VALUES (0,5),(1,-3),(2,0)) AS cases(idx,n);
