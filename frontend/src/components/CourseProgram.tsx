import {lessonNames,lessonIcons,quizSchema} from './LessonModes';
import {core} from '../api/axios';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import {contentApi} from '../api/content';
import {coursesApi} from '../api/courses';
import {QueryError} from './Page';
import {ErrorMessage} from './Feedback';
import type {LessonType} from '../types/core';
function nextPosition(items: readonly {orderIndex:number|null}[] = []) {
 return items.reduce((next,item)=>Math.max(next,(item.orderIndex ?? -1)+1),0);
}
export function CourseProgram({courseId,owner}:{courseId:number;owner:boolean}){
 const cache=useQueryClient();const query=useQuery({queryKey:['courses',courseId,'modules'],queryFn:()=>contentApi.modules(courseId)});
 const [title,setTitle]=useState('');
 const add=useMutation({mutationFn:()=>coursesApi.addModule(courseId,{title:title.trim(),orderIndex:nextPosition(query.data)}),onSuccess:async ()=>{setTitle('');await cache.invalidateQueries({queryKey:['courses',courseId,'modules']});}});
 return <section className="program mt-6"><h2>Программа курса</h2>{query.isLoading ? <p>Загрузка…</p> : query.error ? <QueryError error={query.error} retry={()=>void query.refetch()}/> : <>{!query.data?.length && <p>Уроки пока не добавлены.</p>}{query.data?.map(module=><ModuleLessons key={module.id} id={module.id} title={module.title} courseId={courseId} owner={owner}/>)}</>}
 {owner && query.isSuccess && <form className="field mt-5" onSubmit={e=>{e.preventDefault();add.mutate();}}><Input aria-label="Название модуля" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Название нового модуля" maxLength={255} required/><Button type="submit" disabled={add.isPending || !title.trim()}>Добавить модуль</Button><ErrorMessage error={add.error}/></form>}</section>;
}
function ModuleLessons({id,title,courseId,owner}:{id:number;title:string;courseId:number;owner:boolean}){
 const [expanded,setExpanded]=useState(false);
 const cache=useQueryClient();const query=useQuery({enabled:expanded,queryKey:['lessons','module',id],queryFn:()=>contentApi.lessons(id)});
 const [name,setName]=useState('');const [content,setContent]=useState('');const [type,setType]=useState<LessonType>('TEXT');
 const [video,setVideo]=useState('');
 const [questions,setQuestions]=useState([{prompt:'',options:['',''],answer:0,explanation:''}]);
 const [tests,setTests]=useState<File>();
 const [language,setLanguage]=useState('python');
 const [fileError,setFileError]=useState('');
 const add=useMutation({mutationFn:async()=>{
   const lesson={title:name.trim(),content:type==='VIDEO'?JSON.stringify({version:1,url:video,notes:content}):type==='QUIZ'?JSON.stringify(quizSchema.parse(questions)):content,type,orderIndex:nextPosition(query.data)};
   if(type!=='CODE') return coursesApi.addLesson(id,lesson);
   if(!tests) throw new Error('Выберите файл тестов');
   let cases:unknown;
   try {cases=JSON.parse(await tests.text());} catch {setFileError('Проверьте синтаксис JSON.');throw new Error('Некорректный JSON');}
   return core({url:'/api/v1/practice/modules/'+id+'/lessons',method:'POST',data:{lesson,suite:{language,tests:cases}}});
 },onSuccess:()=>{setName('');setContent('');setType('TEXT');setVideo('');setQuestions([{prompt:'',options:['',''],answer:0,explanation:''}]);setTests(undefined);setFileError('');return cache.invalidateQueries({queryKey:['lessons','module',id]});}});
 return <section className="module mt-4"><h3><button type="button" className="module-toggle" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{title}<span aria-hidden="true">{expanded ? "−" : "+"}</span></button></h3>{expanded && <div>{query.isLoading && <p role="status">Загрузка уроков…</p>}{query.isSuccess && !query.data.length && <p>Уроки пока не добавлены.</p>}<ErrorMessage error={query.error}/>{query.data?.map(lesson => {
   const Icon = lessonIcons[lesson.type];
   return <Link className="action-row" key={lesson.id} to={`/courses/${courseId}/lessons/${lesson.id}`}><Icon size={18}/>{lesson.title}<span className="text-muted-foreground ml-auto">{lessonNames[lesson.type]}</span></Link>;
 })}{owner && query.isSuccess && <details className="add-lesson"><summary>Добавить урок</summary><form className={"lesson-author space-y-3 mt-4 author-"+type} onSubmit={e=>{e.preventDefault();add.mutate();}}><Input aria-label="Название урока" value={name} onChange={e=>setName(e.target.value)} maxLength={255} placeholder="Название урока" required/><Select value={type} onValueChange={v=>setType(v as LessonType)}><SelectTrigger aria-label="Тип урока"><SelectValue/></SelectTrigger><SelectContent>{(['TEXT','VIDEO','QUIZ','CODE'] as const).map(t=><SelectItem key={t} value={t}>{lessonNames[t]}</SelectItem>)}</SelectContent></Select>{type==='VIDEO' && <label>Прямая ссылка на видео<Input type="url" pattern="https?://.+" value={video} required onChange={e=>setVideo(e.target.value)}/></label>}
 {type==='QUIZ' && <fieldset>{questions.map((q,i)=>{
 const change=(patch:Partial<typeof q>)=>setQuestions(questions.map((v,j)=>j===i?{...v,...patch}:v));
 return <section className="panel" key={i}><label>Вопрос {i+1}<Input required value={q.prompt} onChange={e=>change({prompt:e.target.value})}/></label>
 {q.options.map((o,j)=><label className="quiz-choice" key={j}><input type="radio" name={'correct-'+id+'-'+i} aria-label={'Верный ответ '+(j+1)} checked={q.answer===j} onChange={()=>change({answer:j})}/><Input aria-label={'Ответ '+(j+1)} required value={o} onChange={e=>change({options:q.options.map((v,k)=>k===j?e.target.value:v)})}/></label>)}
 <Button type="button" variant="outline" onClick={()=>change({options:[...q.options,'']})}>Добавить ответ</Button>
 <label>Объяснение ответа<Input required value={q.explanation} onChange={e=>change({explanation:e.target.value})}/></label></section>})}
 <Button type="button" variant="outline" onClick={()=>setQuestions([...questions,{prompt:'',options:['',''],answer:0,explanation:''}])}>Добавить вопрос</Button></fieldset>}
 {type==='TEXT' && <small>Начинайте раздел с ## и его названия. Оглавление появится автоматически.</small>}
 {type!=='QUIZ' && <Textarea aria-label="Содержание урока" value={content} onChange={e=>setContent(e.target.value)} placeholder={type==='VIDEO'?'Конспект преподавателя. Для перехода к моменту видео начните строку с 02:14.':type==='CODE'?'Условие задания':'Содержание урока'}/>}{type==='CODE' && <fieldset className="space-y-2"><label>Язык решения<select className="management-select" value={language} onChange={e=>setLanguage(e.target.value)}><option value="python">Python</option><option value="java">Java</option><option value="cpp">C++</option></select></label><label>Скрытые тесты в JSON<Input type="file" accept=".json,application/json" required onChange={e=>{setTests(e.target.files?.[0]);setFileError('');}}/></label><pre>{'[{"stdin":"5","expected":"25"}]'}</pre>{fileError && <p role="alert">{fileError}</p>}</fieldset>}<Button type="submit" disabled={add.isPending || !name.trim() || (type==='CODE' && !tests)}>Добавить урок</Button><ErrorMessage error={add.error}/></form></details>}</div>}</section>;
}
