import { Counter } from '../components/Counter';
import { Avatar, Cover, lastLesson } from '../components/Identity';
import { Progress } from '@/components/ui/progress';
import { useQuery } from '@tanstack/react-query';
import { learningApi } from '../api/learning';
import { Link } from 'react-router-dom';
import { BookOpen, MessageSquare, BarChart3, Check, EyeOff, Send } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useCourse, useEnrollment, usePublishCourse, useUnpublishCourse } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { PageHeading, Loading, QueryError, Back, useRouteId, InvalidId, statusLabel } from '../components/Page';
import { ErrorMessage } from '../components/Feedback';
import {CourseProgram} from '../components/CourseProgram';
export function CoursePage() {const id = useRouteId('courseId');return id ? <Course key={id} id={id}/> : <InvalidId/>;}
function Course({id}: {id:number}) {
 const {user} = useAuth(); const query = useCourse(id); const enroll = useEnrollment(); const publish = usePublishCourse();
 const unpublish = useUnpublishCourse();
 const progress=useQuery({queryKey:['progress',user?.id],queryFn:({signal})=>learningApi.progress(user!.id,signal),enabled:user?.role==='STUDENT'});
 const enrolled=enroll.isSuccess || progress.data?.some(c=>c.courseId===id)===true;
 if(query.isLoading)return <Loading/>;if(query.error)return <QueryError error={query.error} retry={() => void query.refetch()}/>;if(!query.data)return null;
 const course = query.data;const owner = user?.role === 'ADMIN' || (user?.role === 'TEACHER' && user.id === course.teacherId);const canForum = user && ['STUDENT','TEACHER','ADMIN'].includes(user.role);
 const studentCourse = progress.data?.find(c => c.courseId === id);
 const last = user && lastLesson(user.id);
 return <>
   <Back to="/courses">Каталог курсов</Back>
   <PageHeading title={course.title}>
     <span className="status-tag" data-status={course.status}>{statusLabel(course.status)}</span>
   </PageHeading>
   <div className="detail-grid">
     <div>
       {(course.category || course.teacherName?.trim()) && <div className="course-byline">
         {course.category && <span className="category-label">{course.category}</span>}
         {course.teacherName?.trim() && <div className="course-instructor">
           <Avatar name={course.teacherName}/>
           <span><span className="category-label">Преподаватель</span> <strong>{course.teacherName}</strong></span>
         </div>}
       </div>}
       <p className="prose-text">{course.description || 'Описание пока не добавлено.'}</p>
       {(owner || (user?.role === 'STUDENT' && enrolled)) && <CourseProgram courseId={id} owner={owner}/>}
     </div>
     <aside>
       <Cover id={id}/>
       <div className="course-actions">{user?.role==='STUDENT' && (enrolled ? <span className="inline-flex items-center gap-2 text-sm"><Check size={18}/>Вы записаны на курс</span> : progress.isPending ? <span className="text-sm">Проверяем запись на курс…</span> : progress.error ? <div><ErrorMessage error={progress.error}/><Button variant="outline" onClick={()=>void progress.refetch()}>Проверить запись повторно</Button></div> : course.status==='PUBLISHED' ? <Button disabled={enroll.isPending} onClick={()=>enroll.mutate(id,{onSuccess:()=>toast.success('Вы записаны на курс')})}><BookOpen/>{enroll.isPending ? 'Записываем…' : 'Записаться на курс'}</Button> : null)}
         {owner && course.status === 'DRAFT' && <Button disabled={publish.isPending} onClick={() => publish.mutate(id,{onSuccess: () => toast.success('Курс опубликован')})}><Send/>{publish.isPending ? 'Публикуем…' : 'Опубликовать'}</Button>}
         {owner && course.status === 'PUBLISHED' && <AlertDialog>
           <AlertDialogTrigger asChild>
             <Button variant="outline" disabled={unpublish.isPending}>
               <EyeOff/>{unpublish.isPending ? 'Снимаем с публикации…' : 'Снять с публикации'}
             </Button>
           </AlertDialogTrigger>
           <AlertDialogContent>
             <AlertDialogHeader>
               <AlertDialogTitle>Снять курс с публикации?</AlertDialogTitle>
               <AlertDialogDescription>
                 «{course.title}» вернётся в черновики и исчезнет из каталога.
                 До повторной публикации студенты не смогут записаться, открыть страницу курса
                 или начать экзамен. Уроки, записи студентов и прогресс сохранятся.
               </AlertDialogDescription>
             </AlertDialogHeader>
             <AlertDialogFooter>
               <AlertDialogCancel>Отмена</AlertDialogCancel>
               <AlertDialogAction onClick={() => unpublish.mutate(id, {
                 onSuccess: () => toast.success('Курс возвращён в черновики'),
               })}>Снять с публикации</AlertDialogAction>
             </AlertDialogFooter>
           </AlertDialogContent>
         </AlertDialog>}
       </div>
       <ErrorMessage error={enroll.error || (course.status === 'DRAFT' ? publish.error : unpublish.error)}/>
       {studentCourse?.progressPercent != null && <div className="course-progress">
         <div>Прогресс <strong><Counter value={studentCourse.progressPercent} displayValue={String(studentCourse.progressPercent)} suffix="%"/></strong></div>
         <Progress aria-label="Прогресс курса" value={studentCourse.progressPercent}/>
       </div>}
       {enrolled && last?.courseId === id && <Button asChild>
         <Link to={`/courses/${id}/lessons/${last.id}`}>Продолжить урок</Link>
       </Button>}
       {canForum && <Link className="action-row" to={`/courses/${id}/forum`}><MessageSquare size={19}/>Обсуждения курса</Link>}{owner && <Link className="action-row" to={`/teacher/analytics/${id}`}><BarChart3 size={19}/>Аналитика</Link>}{owner && <Link className="action-row" to={`/reports/courses/${id}`}><BarChart3 size={19}/>Результаты учеников</Link>}
     </aside>
   </div>
 </>;
}
