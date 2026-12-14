import './monaco';
import Editor from '@monaco-editor/react';

export default function PracticeEditor({value,language,locked,onChange}:{
  value:string;language:string;locked:boolean;onChange:(value:string)=>void;
}){
 return <Editor height="320px" theme="vs-dark" language={language} value={value}
   onChange={v=>onChange(v??'')} options={{ariaLabel:'Исходный код решения',readOnly:locked,minimap:{enabled:false},fontSize:15,automaticLayout:true,scrollBeyondLastLine:false,padding:{top:14}}}/>;
}
