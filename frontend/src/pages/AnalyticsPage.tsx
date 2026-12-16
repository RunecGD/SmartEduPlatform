import { Counter } from '../components/Counter';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAnalytics } from '../hooks/useApi';
import { Back, PageHeading, Loading, QueryError, useRouteId, InvalidId, numberLabel } from '../components/Page';
import { Unavailable } from '../components/Feedback';

export function AnalyticsPage() {
  const id = useRouteId('courseId');
  return id ? <Analytics key={id} id={id}/> : <InvalidId/>;
}

function Analytics({id}: {id:number}) {
  const query = useAnalytics(id);
  if (query.isLoading) return <Loading/>;
  if (query.error) return <QueryError error={query.error} retry={() => void query.refetch()}/>;
  if (!query.data) return null;
  const data = query.data;
  const metrics = [
    ['Студентов', data.totalStudents],
    ['Завершили курс', data.completedStudents],
    ['Средний прогресс', data.averageProgress, '%'],
    ['Средний балл', data.averageExamScore]
  ] as const;
  return <>
    <Back to={'/courses/' + id}>{data.courseTitle || 'К курсу'}</Back>
    <PageHeading title="Аналитика курса">
      <Button variant="outline" asChild><Link to={'/reports/courses/' + id}><Users/>Результаты учеников</Link></Button>
    </PageHeading>
    <div className="stats-grid four-stats">
      {metrics.map(([label,value,suffix], index) => <div className="stat-card" key={label}>
        <span>{label}</span><strong><Counter value={value} suffix={suffix} rolling delay={index * 65}/></strong>
      </div>)}
    </div>
    {!data.lessons?.length ?
      <Unavailable title="Статистики по урокам пока нет" message="Она появится после начала обучения."/> :
      <section className="lesson-summary">
        <h2>Завершение и освоение уроков</h2>
        <div className="table-scroll">
          <table className="management-table">
            <thead><tr><th>Урок</th><th>Прогресс</th><th>Завершили</th><th>Доля</th><th>Освоение</th></tr></thead>
            <tbody>{data.lessons.map(lesson => <tr key={lesson.lessonId}>
              <td>{lesson.lessonTitle || 'Урок'}</td>
              <td className="w-2/5 min-w-36">{lesson.completionPercent != null &&
                <Progress aria-label={lesson.lessonTitle || 'Прогресс'} value={lesson.completionPercent}/>}</td>
              <td><Counter value={lesson.completedStudents} delay={195}/> из {numberLabel(lesson.totalStudents)}</td>
              <td><strong><Counter value={lesson.completionPercent} suffix="%" delay={195}/></strong></td>
              <td>{lesson.mastery == null ? "Нет оценок" : lesson.mastery + "%"}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>}
  </>;
}
