import {lazy,Suspense,useState} from 'react';
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {useAuth} from '../context/AuthContext';
import {useExecuteCode} from '../hooks/useApi';
import {core} from '../api/axios';
import {Button} from '@/components/ui/button';
import {ErrorMessage} from './Feedback';

const PracticeEditor=lazy(()=>import('./PracticeEditor'));

type Progress = {id:string; checked:number; passed:number; total:number};
type Info = Partial<Progress> & {total:number; language?:string};

export function PracticeLesson({lessonId,owner,student,onComplete,completing,completed}:{
  lessonId:number; owner:boolean; student:boolean; onComplete:()=>void; completing:boolean; completed:boolean;
}) {
  const url = '/api/v1/practice/'+lessonId;
  const {user}=useAuth();
  const key = ['practice',user?.id,lessonId];
  const cache = useQueryClient();
  const info = useQuery({queryKey:key,queryFn:()=>core<Info>({url})});
  const draftKey='smartedu.practice.'+user?.id+'.'+lessonId;
  const [code,setCode] = useState(()=>sessionStorage.getItem(draftKey)||'');
  const [edited,setEdited]=useState(false);
  const [stdin,setStdin]=useState('');
  const run=useExecuteCode();
  const [language,setLanguage] = useState('python');
  const [file,setFile] = useState<File>();
  const [fileError,setFileError] = useState('');
  const save = useMutation({mutationFn:async()=>{
    if (!file) return;
    let tests:unknown;
    try { tests=JSON.parse(await file.text()); } catch {setFileError('Проверьте синтаксис JSON.');return;}
    await core({url,method:'PUT',data:{language,tests}});
    await info.refetch();
  }});
  const check = useMutation({mutationFn:async(resume:boolean)=>{
    let progress = resume ? info.data as Progress : await core<Progress>({url:url+'/runs',method:'POST',data:{code}});
    if(!resume)setEdited(false);
    const show = () => cache.setQueryData<Info>(key,old=>({...old,...progress}));
    show();
    while(progress.checked < progress.total){
      progress = await core<Progress>({url:url+'/runs/'+progress.id+'/steps/'+progress.checked,method:'POST',timeout:90000});
      show();
    }
  }});
  const state=info.data;
  const passed=!edited && !!state?.total && state.passed===state.total;
  return <section className="panel mt-5 practice-lesson"><h2>Проверка решения</h2>
    {owner && <form className="space-y-3" onSubmit={e=>{e.preventDefault();setFileError('');save.mutate();}}>
      <label>Язык задания <select className="management-select" value={language} onChange={e=>setLanguage(e.target.value)}>
        <option value="python">Python</option><option value="java">Java</option><option value="cpp">C++</option></select></label>
      <label>Скрытые тесты · JSON<input type="file" accept=".json,application/json" onChange={e=>setFile(e.target.files?.[0])}/></label>
      <pre>{'[{"stdin":"5\\n","expected":"25\\n"}]'}</pre>
      <Button disabled={!file || save.isPending}>Сохранить набор тестов</Button>
      <p role="status">{fileError || (state?.total ? 'Тестов в задании: '+state.total : '')}</p><ErrorMessage error={save.error}/>
    </form>}
    {student && state && (state.total ? <>
      <h3>Решение · {state.language}</h3>
      <Suspense fallback={<p>Загружаем редактор…</p>}><PracticeEditor language={state.language!} value={code} locked={check.isPending}
        onChange={value=>{setEdited(true);setCode(value);try{sessionStorage.setItem(draftKey,value);}catch{/* Continue editing if storage is full. */}}}/></Suspense>
      {code.length>100000 && <p role="alert">Код превышает 100 000 символов.</p>}
      <label>Входные данные для своего запуска<textarea value={stdin} maxLength={10000} onChange={e=>setStdin(e.target.value)}/></label>
      <Button variant="outline" disabled={!code.trim() || code.length>100000 || run.isPending || check.isPending} onClick={()=>run.mutate({code,language:state.language!,stdin})}>{run.isPending?'Выполняется…':'Запустить код'}</Button>
      <ErrorMessage error={run.error}/>{run.data && <pre className="run-output">{run.data.stdout || run.data.stderr || run.data.status}</pre>}
      <Button disabled={!code.trim() || code.length>100000 || check.isPending} onClick={()=>check.mutate(false)}>Проверить решение</Button>
      {state.id && <div className="practice-progress"><progress value={state.checked??0} max={state.total} aria-label="Проверено тестов"/><p role="status">{check.isPending?'Идёт проверка. ':''}Проверено {state.checked} из {state.total} · Пройдено {state.passed} из {state.total}</p></div>}
      {state.id && (state.checked??0)<state.total && !check.isPending && <Button variant="outline" onClick={()=>check.mutate(true)}>Продолжить проверку</Button>}
      <ErrorMessage error={check.error}/>
      <Button disabled={!passed || check.isPending || completing} onClick={onComplete}>{completed?'Урок завершён':'Завершить урок'}</Button>
    </> : <p>Преподаватель ещё не добавил тесты для этого задания.</p>)}
    <ErrorMessage error={info.error}/>
  </section>;
}
