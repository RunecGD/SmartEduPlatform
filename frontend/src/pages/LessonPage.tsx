import { TutorHistory } from '../components/TutorHistory';
import { Tabs } from 'radix-ui';
import { useRef } from 'react';
import {PracticeLesson} from '../components/PracticeLesson';
import {lessonNames,LessonNav,Reading,VideoLesson,Quiz} from '../components/LessonModes';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query';
import {Sparkles,FileText} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {toast} from 'sonner';
import {contentApi} from '../api/content';
import {materialsApi} from '../api/materials';
import {managementApi} from '../api/management';
import {useProgress,useCompleteLesson,useAsk,useCreateExam,useGenerateExam,useCourse} from '../hooks/useApi';
import {useAuth} from '../context/AuthContext';
import {PageHeading,Loading,QueryError,useRouteId,InvalidId,Back} from '../components/Page';
import {ErrorMessage} from '../components/Feedback';
export function LessonPage(){const id=useRouteId('lessonId'),courseId=useRouteId('courseId');return id && courseId ? <Lesson key={id} id={id} courseId={courseId}/> : <InvalidId/>;}
function Lesson({id,courseId}:{id:number;courseId:number}){
 const cache=useQueryClient();const {user}=useAuth();const course=useCourse(courseId);
 const lesson=useQuery({queryKey:['lessons',id],queryFn:()=>contentApi.lesson(id)});
 const materials=useQuery({queryKey:['materials',id],queryFn:()=>contentApi.materials(id)});
 const exams=useQuery({queryKey:['exams','lesson',id],queryFn:()=>contentApi.exams(id)});
 const aiStatus=useQuery({queryKey:['ai-status',id],queryFn:()=>managementApi.aiStatus(id),refetchInterval:query=>(query.state.data?.pendingCount || query.state.data?.retryingCount) ? 5000 : false});
 const progress=useProgress(user?.role==='STUDENT'?user.id:0);
 const complete=useCompleteLesson(),ask=useAsk(id),createExam=useCreateExam(id),generate=useGenerateExam();
 const upload=useMutation({mutationFn:(file:File)=>materialsApi.upload(id,file),onSuccess:()=>{void cache.invalidateQueries({queryKey:['materials',id]});void cache.invalidateQueries({queryKey:['ai-status',id]});toast.success('Материал загружен; подготовка для AI выполняется в фоне');}});
 const download=useMutation({mutationFn:materialsApi.download});
 const [maxAttempts,setAttempts]=useState(1),[passPercent,setPass]=useState(60),[retryHours,setHours]=useState(0);
 const [question,setQuestion]=useState(''),[title,setTitle]=useState(''),[minutes,setMinutes]=useState(15),[count,setCount]=useState(5);
 const player = useRef<HTMLDivElement>(null);
 const owner=user?.role==='ADMIN' || (user?.role==='TEACHER' && course.data?.teacherId===user.id);
 const canAsk=user?.role==='STUDENT' || owner;
 const ready=(aiStatus.data?.readyCount ?? 0)>0;
 useEffect(()=>{window.scrollTo(0,0);if(user && lesson.data)localStorage.setItem('smartedu.lastLesson.'+user.id, JSON.stringify({courseId,id,title:lesson.data.title}));},[courseId,id,user,lesson.data]);
 if(lesson.isLoading)return <Loading/>;if(lesson.error)return <QueryError error={lesson.error} retry={()=>void lesson.refetch()}/>;if(!lesson.data)return null;
 const {type,title:lessonTitle,content}=lesson.data;
 const completed=complete.isSuccess || !!progress.data?.find(c=>c.courseId===courseId)?.lessons?.some(l=>l.lessonId===id && l.completedAt);
 const locked=completed || complete.isPending || !progress.isSuccess;
 const finish=()=>!locked && complete.mutate({lessonId:id},{onSuccess:()=>toast.success('Урок завершён')});
 return <div className={'lesson-view mode-'+type}><Back to={`/courses/${courseId}`}>{course.data?.title||'К курсу'}</Back>
 <div className="lesson-spread"><aside>
   <LessonNav courseId={courseId} id={id} outline/>
   {(canAsk || user?.role === 'TEACHER') && <Link className="action-row" to={`/courses/${courseId}/forum`}>Обсуждения курса</Link>}
 </aside><div className="lesson-column" key={id}>
 <PageHeading title={lessonTitle}><span className="label">{lessonNames[type]}</span></PageHeading>
 <Tabs.Root defaultValue="lesson" onValueChange={() => player.current?.querySelector('video')?.pause()}>
   <Tabs.List className="tabs" aria-label="Разделы урока">
     <Tabs.Trigger value="lesson">Урок</Tabs.Trigger>
     <Tabs.Trigger value="materials">Материалы</Tabs.Trigger>
     {canAsk && <Tabs.Trigger value="assistant">AI-помощник</Tabs.Trigger>}
     <Tabs.Trigger value="exams">Экзамены</Tabs.Trigger>
   </Tabs.List>
   <Tabs.Content value="lesson" forceMount ref={player}>
 {type==='TEXT' && <Reading content={content||''} storageKey={`smartedu.read.${user?.id}.${id}`}/>}
 {type==='VIDEO' && <VideoLesson content={content||''}/>}
 {type==='QUIZ' && <Quiz content={content||''}/>}
 {type==='CODE' && <div className="practice-grid"><article className="reader"><h2>Задание</h2><p className="prose-text">{content}</p></article><PracticeLesson lessonId={id} owner={owner} student={user?.role==='STUDENT'} completed={completed} completing={locked} onComplete={finish}/></div>}
 {user?.role==='STUDENT' && type!=='CODE' && <Button className="mt-5" disabled={locked} onClick={finish}>{completed?'Урок завершён':'Завершить урок'}</Button>}
 {progress.isError && <Button variant="outline" onClick={()=>void progress.refetch()}>Повторить загрузку прогресса</Button>}
 <ErrorMessage error={complete.error}/>
 <LessonNav courseId={courseId} id={id}/>
 </Tabs.Content>
 <Tabs.Content value="materials" forceMount><section className="panel mt-5"><h2><FileText size={20}/>Материалы</h2><ErrorMessage error={materials.error || download.error || upload.error}/>
 {materials.isLoading ? <p>Загружаем материалы…</p> : materials.isSuccess && !materials.data.length && <p className="text-muted-foreground">Материалы ещё не загружены.</p>}
 {materials.data?.map(m=><div key={m.id} className="action-row"><span>{m.fileName}</span><Button variant="outline" disabled={download.isPending} onClick={()=>download.mutate(m.id)}>Получить ссылку</Button></div>)}
 {download.data && <a className="underline" href={download.data.url} target="_blank" rel="noreferrer">Открыть материал</a>}
 {owner && <label className="block mt-4 text-sm">Загрузить материал · PDF, DOCX или TXT до 25 МБ<Input className="mt-2" type="file" accept=".pdf,.docx,.txt" disabled={upload.isPending} onChange={e=>{const file=e.target.files?.[0];if(file)upload.mutate(file);e.target.value='';}}/></label>}
 </section>
 </Tabs.Content>
 {canAsk && <Tabs.Content value="assistant" forceMount><section className="panel mt-5"><h2><Sparkles size={20}/>AI-помощник по уроку</h2><p className="text-sm text-muted-foreground mb-4">Задайте вопрос по загруженным материалам. Ответ сопровождается списком источников.</p>
 <div role="status" className="ai-message mb-4">{aiStatus.isLoading ? 'Проверяем готовность материалов…' : aiStatus.error ? 'Не удалось проверить готовность материалов.' : ready ? `Готово материалов: ${aiStatus.data?.readyCount} из ${aiStatus.data?.materialCount}.` : owner ? 'Загрузите учебный материал и дождитесь его подготовки для AI.' : 'Преподаватель ещё не подготовил материалы для AI.'}
 {!!aiStatus.data?.pendingCount && <p>Подготавливаем файлов: {aiStatus.data.pendingCount}.</p>}{!!aiStatus.data?.retryingCount && <p>Подготовка {aiStatus.data.retryingCount} файлов задерживается. Сервер повторяет обработку.</p>}
 <Button className="ml-2" variant="ghost" size="sm" disabled={aiStatus.isFetching} onClick={()=>void aiStatus.refetch()}>Обновить статус</Button></div>
 {user && <TutorHistory id={id} userId={user.id} busy={ask.isPending} onReset={()=>{ask.reset();setQuestion('');}}/>}
 <form className="space-y-3" onSubmit={e=>{e.preventDefault();ask.mutate({question:question.trim()},{onSuccess:()=>{setQuestion('');void cache.invalidateQueries({queryKey:['tutor',user?.id,id]});}});}}><Textarea aria-label="Вопрос AI-помощнику" placeholder="Например: объясни тему на простом примере" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={10000} required disabled={ask.isPending}/><Button type="submit" disabled={ask.isPending || !ready || !question.trim()}><Sparkles size={16}/>{ask.isPending ? 'Готовим ответ…' : 'Спросить AI'}</Button></form><ErrorMessage error={ask.error}/>
 {ask.data && <div className="ai-message" aria-live="polite">{!!ask.data.sources?.length && <><h3 className="subheading">Источники</h3><ul className="list-disc pl-5 text-sm">{ask.data.sources.map(source=><li className="whitespace-pre-wrap break-words" key={source}>{source}</li>)}</ul></>}</div>}
 </section></Tabs.Content>}
 <Tabs.Content value="exams" forceMount><section className="panel mt-5"><h2>Экзамены</h2><ErrorMessage error={exams.error || createExam.error || generate.error}/>
 {owner && <><p className="text-sm text-muted-foreground mb-3">Создайте экзамен и откройте его по названию, чтобы написать вопросы вручную. Для генерации с ИИ загрузите материалы урока. После начала первой попытки заменить вопросы нельзя — создайте новый экзамен.</p><label className="flex items-center gap-3 text-sm mb-4">Вопросов для генерации<Input className="w-24" type="number" min={1} max={20} value={count} onChange={e=>setCount(Number(e.target.value))}/></label></>}
 {exams.isLoading ? <p>Загружаем экзамены…</p> : exams.isSuccess && !exams.data.length && <p className="text-muted-foreground">Экзаменов пока нет.</p>}
 {exams.data?.map(exam=><div key={exam.id} className="action-row flex-wrap gap-3"><Link className="text-primary underline" to={`/exams/${exam.id}`}>{exam.title}</Link><span>{exam.timeLimitMinutes} мин.</span>{owner && <Button variant="outline" asChild><Link to={`/exams/${exam.id}`}>Свои вопросы</Link></Button>}
 {owner && <Button variant="outline" disabled={generate.isPending || !ready || !Number.isInteger(count) || count<1 || count>20} onClick={()=>window.confirm("Сгенерировать вопросы заново? Текущие вопросы экзамена будут заменены.") && generate.mutate({examId:exam.id,count},{onSuccess:()=>{toast.success('Вопросы сгенерированы — откройте экзамен для просмотра');}})}><Sparkles size={16}/>{generate.isPending && generate.variables?.examId===exam.id ? 'Создаём вопросы…' : 'Создать вопросы с AI'}</Button>}</div>)}
 {owner && <form className="space-y-3 mt-4" onSubmit={e=>{e.preventDefault();createExam.mutate({title:title.trim(),timeLimitMinutes:minutes,maxAttempts,passPercent,retryHours},{onSuccess:()=>{setTitle('');}});}}><Input aria-label="Название экзамена" value={title} onChange={e=>setTitle(e.target.value)} maxLength={255} placeholder="Название нового экзамена" required/><label className="block text-sm">Время экзамена, минут<Input className="mt-2" type="number" min={1} max={1440} value={minutes} onChange={e=>setMinutes(Number(e.target.value))} required/></label><label>Попытки (0 — без ограничения)<Input type="number" min={0} max={10} value={maxAttempts} onChange={e=>setAttempts(+e.target.value)} required/></label>
 <label>Проходной балл, %<Input type="number" min={1} max={100} value={passPercent} onChange={e=>setPass(+e.target.value)} required/></label>
 <label>Интервал до пересдачи, ч<Input type="number" min={0} max={720} value={retryHours} onChange={e=>setHours(+e.target.value)} required/></label>
 <Button type="submit" disabled={createExam.isPending || !title.trim()}>Создать экзамен</Button></form>}
 </section></Tabs.Content>
 </Tabs.Root></div></div></div>;
}
