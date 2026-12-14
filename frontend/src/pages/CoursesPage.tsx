import { Avatar, Cover, lastLesson } from '../components/Identity';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search, RefreshCw, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useCourses, useMyCourses, useSearchCourses } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { ErrorMessage, Unavailable } from '../components/Feedback';
import { PageHeading, statusLabel } from '../components/Page';
export function CoursesPage({teacher = false}: {teacher?:boolean}) {
  const {user} = useAuth(); const [search,setSearch] = useState('');const [debounced,setDebounced] = useState(''); const [category,setCategory] = useState('all');
  useEffect(() => {const timer = setTimeout(() => setDebounced(search.trim()),300);return () => clearTimeout(timer);},[search]);
  const catalog = useCourses(!teacher);const mine=useMyCourses(teacher);const searched = useSearchCourses(debounced,!!debounced && !teacher);
  const query = teacher ? mine : debounced ? searched : catalog;
  const courses = (query.data ?? []).filter(c => (!teacher || c.teacherId === user?.id) && (category === 'all' || c.category === category) && (!teacher || c.title.toLowerCase().includes(debounced.toLowerCase())));
  const [page,setPage] = useState(1);
  const pageSize = 12;
  const pages = Math.ceil(courses.length / pageSize);
  const currentPage = Math.min(page, pages);
  const visibleCourses = courses.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const categories = [...new Set(((teacher ? mine : catalog).data ?? []).flatMap(c => c.category ? [c.category] : []))].sort();
  const last = !teacher && user?.role === 'STUDENT' ? lastLesson(user.id) : null;
  return <>
    <PageHeading title={teacher ? 'Мои курсы' : 'Каталог курсов'}>
      {teacher ? <Button asChild><Link to="/teacher/courses/create"><Plus/>Создать курс</Link></Button> :
        <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
          <RefreshCw className={query.isFetching ? 'animate-spin' : ''}/>Обновить
        </Button>}
    </PageHeading>
    <div className="catalog-toolbar"><div className="search-field"><Search size={18}/><Input value={search} onChange={e => {setSearch(e.target.value);setPage(1);}} placeholder="Найти курс" aria-label="Поиск курсов"/></div><Select value={category} onValueChange={value=>{setCategory(value);setPage(1);}}><SelectTrigger className="w-52 h-11"><SelectValue placeholder="Категория"/></SelectTrigger><SelectContent><SelectItem value="all">Все категории</SelectItem>{categories.map(c => <SelectItem value={c} key={c}>{c}</SelectItem>)}</SelectContent></Select></div>
    {query.isFetching && <p role="status" className="text-sm text-muted-foreground mb-3">Обновляем каталог…</p>}
    {query.isLoading ? <div className="course-grid">{[0,1,2].map(i => <Skeleton key={i} className="h-72"/>)}</div> : query.isError ? <><ErrorMessage error={query.error}/><Unavailable title="Не удалось загрузить курсы" message="Попробуйте обновить каталог позже."/></> : !courses.length ? <Unavailable title={debounced || category !== 'all' ? 'Курсы не найдены' : 'Курсов пока нет'} message={debounced || category !== 'all' ? 'Измените запрос или выберите другую категорию.' : 'Опубликованные курсы появятся здесь.'}/> : <>
      <div className={teacher ? 'course-list' : 'course-grid'}>
        {visibleCourses.map(course => <Link className={teacher ? 'course-line' : 'course-card'} key={course.id} to={'/courses/' + course.id}>
          <Cover id={course.id}/>
          {teacher ? <>
            <div><h2>{course.title}</h2><small>{course.category || 'Без категории'}</small></div>
            <span className="status-tag" data-status={course.status}>{statusLabel(course.status)}</span>
            <ArrowUpRight size={20}/>
          </> : <>
            <span className="category-label">{course.category || 'Без категории'}</span>
            <h2>{course.title}<ArrowUpRight size={21}/></h2>
            <p>{course.description || 'Описание пока не добавлено.'}</p>
            {'teacherName' in course && course.teacherName && <span className="teacher">
              <Avatar name={course.teacherName}/>{course.teacherName}
            </span>}
          </>}
        </Link>)}
      </div>
      <div className="catalog-footer">
        <p className="results-caption">Найдено курсов: {courses.length}</p>
        {last && <Link to={`/courses/${last.courseId}/lessons/${last.id}`}>Продолжить обучение · {last.title}</Link>}
        {pages > 1 && <nav className="catalog-pages" aria-label="Страницы каталога">
      <Button variant="outline" disabled={currentPage <= 1} onClick={()=>setPage(currentPage-1)}>Назад</Button>
      <span aria-live="polite">{currentPage} / {pages}</span>
      <Button variant="outline" disabled={currentPage >= pages} onClick={()=>setPage(currentPage+1)}>Далее</Button>
    </nav>}</div></>}
  </>;
}
