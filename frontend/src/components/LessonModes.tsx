import { BookOpen, SquareCode, CirclePlay, ListChecks } from 'lucide-react';
import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {contentApi} from '../api/content';
import {Button} from '@/components/ui/button';
import {z} from 'zod';

export const lessonIcons = {TEXT: BookOpen, CODE: SquareCode, QUIZ: ListChecks, VIDEO: CirclePlay};
export const lessonNames={TEXT:'Теория',CODE:'Практика',QUIZ:'Самопроверка',VIDEO:'Видео'};
const videoSchema=z.object({version:z.literal(1),url:z.string().url().regex(/^https?:\/\//),notes:z.string()});
const question=z.object({prompt:z.string().min(1),options:z.array(z.string().min(1)).min(2),answer:z.number().int().nonnegative(),explanation:z.string().min(1)}).refine(q=>q.answer<q.options.length);
export const quizSchema=z.array(question).min(1);
function decoded(content:string){try{return JSON.parse(content);}catch{return null;}}

export function LessonNav({courseId,id,outline=false}:{courseId:number;id:number;outline?:boolean}){
 const [showProgram, setShowProgram] = useState(false);
 const query=useQuery({queryKey:['lesson-navigation',courseId],staleTime:0,queryFn:async()=>{
   const modules=await contentApi.modules(courseId);
   const order=(a:{orderIndex:number|null;id:number},b:{orderIndex:number|null;id:number})=>(a.orderIndex??0)-(b.orderIndex??0)||a.id-b.id;
   return (await Promise.all(modules.sort(order).map(async m=>(await contentApi.lessons(m.id)).sort(order)))).flat();
 }});
 if(query.isError)return <button onClick={()=>void query.refetch()}>Загрузить переходы между уроками</button>;
 const lessons=query.data??[],i=lessons.findIndex(l=>l.id===id);
 if(i<0)return null;
 if(outline)return <nav className="course-outline" aria-label="Программа курса"><h2>Программа курса</h2>
   <button className="mobile-program" aria-expanded={showProgram} aria-controls="lesson-links" onClick={() => setShowProgram(open => !open)}>
     Программа курса · {i+1} из {lessons.length}<span aria-hidden="true">{showProgram ? '−' : '+'}</span>
   </button>
   <small>{i+1} из {lessons.length}</small>
   <div id="lesson-links" data-open={showProgram}>
   {lessons.map(l => {
     const Icon = lessonIcons[l.type];
     return <Link key={l.id} aria-current={l.id===id?'page':undefined} to={`/courses/${courseId}/lessons/${l.id}`}>
       <Icon size={17}/><span className="sr-only">{lessonNames[l.type]}</span>{l.title}
     </Link>;
   })}</div></nav>;
 return <nav className="lesson-nav" aria-label="Уроки курса">{i>0 && <Link to={`/courses/${courseId}/lessons/${lessons[i-1].id}`}>Назад · {lessons[i-1].title}</Link>}
 {i+1<lessons.length?<Link to={`/courses/${courseId}/lessons/${lessons[i+1].id}`}>Далее · {lessons[i+1].title}</Link>:<Link to={`/courses/${courseId}`}>К программе курса</Link>}</nav>;
}

function sections(content:string){
 const parts:{title:string;text:string}[]=[];
 let title='',body='';
 function flush(){if(body.trim() || title)parts.push({title:title||('Раздел '+(parts.length+1)),text:body.trim()});body='';title='';}
 const hasHeadings=/^#{1,3}\s+/m.test(content);
 for(const line of content.split('\n')){
   if(/^#{1,3}\s+/.test(line)){flush();title=line.replace(/^#{1,3}\s+/,'');continue;}
   if(hasHeadings){body+=line+'\n';continue;}
   for(const word of line.match(/\S+\s*|^\s+/g)??[]){
     if(body.length+word.length>2400 && body.trim())flush();
     body+=word;
   }
   body+='\n';
 }
 flush();return parts;
}
function LessonText({text}: {text:string}) {
 return <>{text.split(/```(?:[a-zA-Z0-9+#-]*\n)?/).map((part,index) =>
   index % 2 ? <pre key={index}><code>{part.trimEnd()}</code></pre> :
   <p className="prose-text" key={index}>{part.split(/`([^`\n]+)`/).map((chunk,i) =>
     i % 2 ? <code key={i}>{chunk}</code> : chunk
   )}</p>
 )}</>;
}
export function Reading({content,storageKey}:{content:string;storageKey:string}){
 const parts=sections(content);
 const [saved,setSaved]=useState(()=>Number(localStorage.getItem(storageKey))||0);
 const index=Math.max(0,Math.min(saved,parts.length-1));
 function go(i:number){setSaved(i);localStorage.setItem(storageKey,String(i));window.scrollTo(0,0);}
 if(parts.length<2)return <article className="reader"><LessonText text={parts[0]?.text||content}/></article>;
 return <div className="reading-grid"><details className="reading-index"><summary>В этом уроке</summary><nav aria-label="В этом уроке">{parts.map((p,i)=><button key={i} aria-current={index===i?'step':undefined} onClick={()=>go(i)}>{i+1}. {p.title}</button>)}</nav></details><article className="reader"><small>Раздел {index+1} из {parts.length}</small><h2>{parts[index].title}</h2><LessonText text={parts[index].text}/><div className="lesson-nav">{index>0 && <Button variant="outline" onClick={()=>go(index-1)}>Назад</Button>}{index+1<parts.length && <Button onClick={()=>go(index+1)}>Далее · {parts[index+1].title}</Button>}</div></article></div>;
}
export function VideoLesson({content}:{content:string}){
 const player=useRef<HTMLVideoElement>(null);
 const result=videoSchema.safeParse(decoded(content));
 if(!result.success)return <p className="prose-text">{content||'Видео пока не добавлено.'}</p>;
 return <article className="reader"><video ref={player} controls preload="metadata" src={result.data.url}/>{result.data.notes && <section className="video-notes"><h2>Конспект преподавателя</h2>{result.data.notes.split('\n').map((line,i)=>{
   const stamp=/^(\d+):([0-5]\d)\s+(.+)/.exec(line);
   if(!stamp)return <p key={i}>{line}</p>;
   return <p key={i}><button onClick={()=>{if(player.current)player.current.currentTime=Number(stamp[1])*60+Number(stamp[2]);}}>{stamp[1]}:{stamp[2]}</button> {stamp[3]}</p>;
 })}</section>}</article>;
}
export function Quiz({content}:{content:string}){
 const data=quizSchema.safeParse(decoded(content));
 const [index,setIndex]=useState(0),[choice,setChoice]=useState<number>(),[checked,setChecked]=useState(false);
 if(!data.success)return <p className="prose-text">{content}</p>;
 const questions=data.data,q=questions[index];
 function advance(i:number){setChoice(undefined);setChecked(false);setIndex(i);}
 if(!q)return <article className="reader"><h2>Самопроверка завершена</h2><Button onClick={()=>advance(0)}>Пройти снова</Button></article>;
 return <article className="reader"><small>Вопрос {index+1} из {questions.length} · Без оценки</small><h2>{q.prompt}</h2>{q.options.map((s,i)=><label className="quiz-choice" key={i}><input type="radio" name="answer" checked={choice===i} disabled={checked} onChange={()=>setChoice(i)}/> {s}</label>)}{checked?<><p role="status">{choice===q.answer?'Верно.':'Правильный ответ: '+q.options[q.answer]+'.'} {q.explanation}</p><Button onClick={()=>advance(index+1)}>{index+1===questions.length?'Завершить самопроверку':'Следующий вопрос'}</Button></>:<Button disabled={choice===undefined} onClick={()=>setChecked(true)}>Проверить ответ</Button>}</article>;
}
