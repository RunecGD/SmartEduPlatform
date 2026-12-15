import { Counter } from '../components/Counter';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Cover, Avatar } from '../components/Identity';
import { useAuth } from '../context/AuthContext';
import { Users, ArrowRight } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { managementApi } from '../api/management';
import { PageHeading, Loading, QueryError, useRouteId, InvalidId, Back, numberLabel, statusLabel, dateLabel } from '../components/Page';
import { Unavailable } from '../components/Feedback';
import type { StudentResults } from '../types/management';
export function GroupsPage() {
  const {user} = useAuth();
  const query = useQuery({ queryKey: ['groups'], queryFn: managementApi.groups });
  if (query.isLoading) return <Loading/>;
  if (query.error) return <QueryError error={query.error} retry={() => void query.refetch()}/>;
  return <><PageHeading title={user?.role === 'ADMIN' ? 'Учебные группы' : 'Мои группы'}/>
    {!query.data?.length ? <Unavailable title="Группы ещё не назначены" message="Администратор может назначить вас куратором и добавить учеников."/> :
      <div className="course-list group-summary">{query.data.map(group => <Link key={group.id} className="course-line" to={`/groups/${group.id}/results`}>
        <Cover id={group.id}/>
        <div><h2>{group.name}</h2><small>Куратор · {group.curatorName}</small></div>
        <span className="label"><Users size={18}/><span><Counter value={group.students.length}/> учеников</span></span>
        <span className="label">Результаты <ArrowRight size={18}/></span>
      </Link>)}</div>}</>;
}
export function ResultsPage({ group = false }: { group?: boolean }) {
  const id = useRouteId(group ? 'groupId' : 'courseId');
  return id ? <Results id={id} group={group}/> : <InvalidId/>;
}
function Results({ id, group }: { id: number; group: boolean }) {
  const [search, setSearch] = useState('');
  const query = useQuery({ queryKey: ['results', group ? 'group' : 'course', id], queryFn: () => group ? managementApi.groupResults(id) : managementApi.courseResults(id), refetchInterval:30000 });
  const groups = useQuery({ queryKey: ['groups'], queryFn: managementApi.groups, enabled: group });
  if (query.isLoading) return <Loading/>;
  if (query.error) return <QueryError error={query.error} retry={() => void query.refetch()}/>;
  const students = query.data ?? [];
  const filtered = students.filter(s => `${s.fullName} ${s.email}`.toLowerCase().includes(search.toLowerCase()));
  const pending=students.flatMap(student=>student.courses.flatMap(course=>course.attempts
    .filter(attempt=>attempt.status==='SUBMITTED')
    .map(attempt=>({student,courseTitle:course.progress.courseTitle,attempt}))))
    .sort((a,b)=>(a.attempt.finishedAt ?? '').localeCompare(b.attempt.finishedAt ?? ''));
  const title = group ? groups.data?.find(g => g.id === id)?.name : students[0]?.courses[0]?.progress.courseTitle;
  return <><Back to={group ? '/groups' : `/courses/${id}`}>{group ? 'К группам' : 'К курсу'}</Back>
    <PageHeading title={[group ? 'Результаты группы' : 'Результаты курса', title].filter(Boolean).join(' · ')}/>
    <section className="panel mb-6 pending-summary"><div className="section-heading"><h2>Ожидают проверки</h2><span className="status-tag"><Counter value={pending.length}/></span></div>
      <p className="text-sm text-muted-foreground mb-3">{group ? 'Отправленные работы учеников этой группы. Проверяет преподаватель соответствующего курса.' : 'Все отправленные, но ещё не проверенные работы этого курса.'}</p>
      {!pending.length ? <p>Непроверенных экзаменов нет.</p> : <div className="table-scroll"><table className="management-table"><thead><tr><th>Ученик</th><th>Курс</th><th>Экзамен</th><th>Отправлен</th><th>Работа</th></tr></thead><tbody>
        {pending.map(({student,courseTitle,attempt})=><tr key={attempt.attemptId}><td>{student.fullName}<div className="text-sm text-muted-foreground">{student.email}</div></td><td>{courseTitle || 'Курс'}</td><td>{attempt.examTitle || 'Экзамен'}</td><td>{dateLabel(attempt.finishedAt)}</td><td><Link className="text-primary underline" to={`/exams/attempts/${attempt.attemptId}`}>{group ? 'Открыть' : 'Проверить'}</Link></td></tr>)}
      </tbody></table></div>}
    </section>
    <Input className="max-w-lg mb-5" aria-label="Найти ученика" placeholder="Имя или email ученика" value={search} onChange={e => setSearch(e.target.value)}/>
    <p className="results-caption">Учеников: <Counter value={filtered.length}/></p>
    {!filtered.length ? <Unavailable title="Ученики не найдены" message={search ? 'Измените поисковый запрос.' : 'Здесь появятся ученики после назначения в группу или записи на курс.'}/> :
      <div className="space-y-5">{filtered.map(student => <StudentCard key={student.userId} student={student}/>)}</div>}</>;
}
function StudentCard({ student }: { student: StudentResults }) {
  return <section className="panel student-card"><div className="section-heading"><Avatar name={student.fullName}/><div><h2>{student.fullName}</h2><p className="text-sm text-muted-foreground">{student.email}</p></div></div>
    {!student.courses.length && <p className="text-muted-foreground">Пока не записан на курсы.</p>}
    {student.courses.map(({ progress, attempts }) => <div key={progress.courseId} className="result-course">
      <div className="section-heading"><h3>{progress.courseTitle}</h3><span><Counter value={progress.progressPercent} suffix="%"/></span></div>
      {progress.progressPercent != null && <Progress aria-label={`Прогресс: ${progress.courseTitle}`} value={progress.progressPercent}/>}
      <p className="text-sm text-muted-foreground mt-2">Завершено уроков: <Counter value={progress.completedLessons}/> из {numberLabel(progress.totalLessons)}</p>
      <details className="mt-4"><summary className="cursor-pointer text-primary">Попытки экзаменов · <Counter value={attempts.length}/></summary>
        {!attempts.length ? <p className="text-sm mt-3">Экзамены ещё не начаты.</p> : <div className="table-scroll"><table className="management-table"><thead><tr><th>Экзамен</th><th>Статус</th><th>Баллы</th><th>Дата</th><th>Ответы</th></tr></thead><tbody>
          {attempts.map(attempt => <tr key={attempt.attemptId}><td>{attempt.examTitle}</td><td>{statusLabel(attempt.status)}</td><td>{numberLabel(attempt.totalScore)}</td><td>{dateLabel(attempt.finishedAt)}</td><td><Link className="text-primary underline" to={`/exams/attempts/${attempt.attemptId}`}>Открыть</Link></td></tr>)}
        </tbody></table></div>}
      </details></div>)}
  </section>;
}
