import { Counter } from '../components/Counter';
import { ArrowRight, ArrowUpRight, BookOpen, CircleCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Tabs } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useProgress } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { PageHeading, Loading, QueryError, numberLabel, statusLabel, dateLabel } from '../components/Page';
import { Cover, lastLesson } from '../components/Identity';
import { Unavailable } from '../components/Feedback';
import type { StudentProgressResponse } from '../types/core';

export function ProgressPage() {
  const {user} = useAuth();
  return user ? <StudentProgress userId={user.id}/> : <Unavailable title="Профиль недоступен"/>;
}

function CourseRow({course}: {course: StudentProgressResponse}) {
  const path = '/courses/' + course.courseId;
  return <article className="learning-row">
    <div className="course-line">
      <Link to={path} className="course-name">
        <Cover id={course.courseId}/>
        <h2>{course.courseTitle || 'Курс'}</h2>
      </Link>
      <div className="course-progress">
        <div><span><Counter value={course.completedLessons}/> из {numberLabel(course.totalLessons)} уроков</span>
          <strong><Counter value={course.progressPercent} suffix="%"/></strong>
        </div>
        {course.progressPercent != null && <Progress aria-label="Прогресс курса" value={Math.max(0, Math.min(100, course.progressPercent))}/>}
      </div>
      <Button variant="outline" asChild><Link aria-label={'Открыть курс ' + course.courseTitle} to={path}><ArrowUpRight/></Link></Button>
    </div>
    {!!course.lessons?.length && <details className="report-list">
      <summary>Уроки курса</summary>
      {course.lessons.map(lesson => <div className="report-row" key={lesson.lessonId}>
        <Link to={path + '/lessons/' + lesson.lessonId}>{lesson.lessonTitle || 'Урок'}</Link>
        <span>{lesson.completedAt ? dateLabel(lesson.completedAt) : 'Не пройден'}</span>
        {lesson.score != null && <span>{lesson.score} баллов</span>}
      </div>)}
    </details>}
  </article>;
}

function StudentProgress({userId}: {userId:number}) {
  const query = useProgress(userId);
  if (query.isLoading) return <Loading/>;
  if (query.error) return <QueryError error={query.error} retry={() => void query.refetch()}/>;
  const courses = query.data ?? [];
  const completed = courses.reduce((sum,c) => sum + (c.completedLessons ?? 0), 0);
  const total = courses.reduce((sum,c) => sum + (c.totalLessons ?? 0), 0);
  const hasTotals = courses.every(c => c.totalLessons != null && c.completedLessons != null);
  const exams = courses.flatMap(course => (course.exams ?? []).map(exam => ({course,exam})));
  const last = lastLesson(userId);
  const current = courses.find(c => c.courseId === last?.courseId);
  const resume = current ?? courses.find(c => c.totalLessons && c.completedLessons !== c.totalLessons);

  return <>
    <PageHeading title="Моё обучение">
      {hasTotals && total > 0 && <span className="label"><CircleCheck size={18}/><span>Пройдено <Counter value={completed}/> из {total} уроков</span></span>}
    </PageHeading>
    {resume && <section className="resume-course">
      <Cover id={resume.courseId}/>
      <div>
        <Link to={'/courses/' + resume.courseId}><BookOpen size={19}/>{current ? resume.courseTitle || 'Курс' : 'Программа курса'}
          {resume.completedLessons != null && resume.totalLessons != null &&
            <span>Пройдено <Counter value={resume.completedLessons}/> из {resume.totalLessons}</span>}
        </Link>
        <h2>{current && last ? last.title : resume.courseTitle || 'Мой курс'}</h2>
        <Button asChild><Link to={current && last ? `/courses/${current.courseId}/lessons/${last.id}` : '/courses/' + resume.courseId}>
          {current ? 'Продолжить урок' : 'Открыть курс'}<ArrowRight/>
        </Link></Button>
      </div>
    </section>}
    {!courses.length ? <div className="empty-start">
      <Unavailable title="Начните с первого курса" message="После записи на курс здесь появится ваш прогресс."/>
      <Button asChild><Link to="/courses">Каталог курсов<ArrowRight/></Link></Button>
    </div> : <Tabs.Root defaultValue="courses">
      <Tabs.List className="tabs" aria-label="Моё обучение">
        <Tabs.Trigger value="courses">Курсы <small><Counter value={courses.length}/></small></Tabs.Trigger>
        <Tabs.Trigger value="exams">Экзамены <small><Counter value={exams.length}/></small></Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="courses">
        {courses.map(course => <CourseRow key={course.courseId} course={course}/>)}
      </Tabs.Content>
      <Tabs.Content value="exams">
        {!exams.length ? <p className="my-6">Попыток экзаменов пока нет.</p> :
          <div className="table-scroll exam-summary"><table className="management-table">
            <thead><tr><th>Экзамен</th><th>Курс</th><th>Статус</th><th>Баллы</th></tr></thead>
            <tbody>{exams.map(({course,exam},index) => <tr key={exam.examId + '-' + index}>
              <td><Link to={'/exams/' + exam.examId}>{exam.examTitle || 'Экзамен'}</Link></td>
              <td><Link to={'/courses/' + course.courseId}>{course.courseTitle || 'Курс'}</Link></td>
              <td>{statusLabel(exam.status)}</td><td><Counter value={exam.score}/></td>
            </tr>)}</tbody>
          </table></div>}
      </Tabs.Content>
    </Tabs.Root>}
  </>;
}
