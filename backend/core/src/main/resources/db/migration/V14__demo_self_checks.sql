UPDATE lessons l SET content =
 CASE WHEN l.title='Проверка знаний' THEN
 '[{"prompt":"Какой тип хранит значения true и false?","options":["int","boolean","String"],"answer":1,"explanation":"boolean хранит одно из двух логических значений."},{"prompt":"Какой тип подходит для имени пользователя?","options":["String","int"],"answer":0,"explanation":"Имя состоит из символов и хранится в строке."}]'
 ELSE
 '[{"prompt":"Чем связывают запись с записью другой таблицы?","options":["Внешним ключом","Сортировкой"],"answer":0,"explanation":"Внешний ключ ссылается на ключ в связанной таблице."}]'
 END
FROM course_modules m JOIN courses c ON c.id=m.course_id JOIN users u ON u.id=c.teacher_id
WHERE l.module_id=m.id AND l.type='QUIZ' AND
((u.email='teacher.java@demo.smartedu.local' AND c.title='Демо · Основы Java' AND l.title='Проверка знаний' AND l.content LIKE 'Объясните разницу между int и String.%')
OR (u.email='teacher.sql@demo.smartedu.local' AND c.title='Демо · SQL и базы данных' AND l.title='Связи таблиц' AND l.content='Объясните назначение внешнего ключа и приведите пример связи пользователя с записью на курс.'));
