import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAnalytics } from '../hooks/useApi';
import { Back, PageHeading, Loading, QueryError, useRouteId, InvalidId, numberLabel } from '../components/Page';
import { Unavailable } from '../components/Feedback';

export function AnalyticsPage() {
  const id = useRouteId('courseId');
  return id ? <Analytics id={id}/> : <InvalidId/>;
}

function Analytics({id}: {id:number}) {
  const query = useAnalytics(id);
  if (query.isLoading) return <Loading/>;
  if (query.error) return <QueryError error={query.error} retry={() => void query.refetch()}/>;
  if (!query.data) return null;
  const data = query.data;
  const metrics = [
    ['Студентов', numberLabel(data.totalStudents)],
    ['Завершили курс', numberLabel(data.completedStudents)],
    ['Средний прогресс', numberLabel(data.averageProgress,'%')],
    ['Средний балл', numberLabel(data.averageExamScore)]
  ];
  return <>
    <Back to={'/courses/' + id}>{data.courseTitle || 'К курсу'}</Back>
    <PageHeading title="Аналитика курса">
      <Button variant="outline" asChild><Link to={'/reports/courses/' + id}><Users/>Результаты учеников</Link></Button>
    </PageHeading>
    <div className="stats-grid four-stats">
      {metrics.map(([label,value]) => <div className="stat-card" key={label}>
        <span>{label}</span><strong>{value}</strong>
      </div>)}
    </div>
    {!data.lessons?.length ?
      <Unavailable title="Статистики по урокам пока нет" message="Она появится после начала обучения."/> :
      <section>
        <h2>Завершение уроков</h2>
        <div className="table-scroll">
          <table className="management-table">
            <thead><tr><th>Урок</th><th>Прогресс</th><th>Завершили</th><th>Доля</th></tr></thead>
            <tbody>{data.lessons.map(lesson => <tr key={lesson.lessonId}>
              <td>{lesson.lessonTitle || 'Урок'}</td>
              <td className="w-2/5 min-w-36">{lesson.completionPercent != null &&
                <Progress aria-label={lesson.lessonTitle || 'Прогресс'} value={lesson.completionPercent}/>}</td>
              <td>{numberLabel(lesson.completedStudents)} из {numberLabel(lesson.totalStudents)}</td>
              <td><strong>{numberLabel(lesson.completionPercent,'%')}</strong></td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>}
  </>;
}
