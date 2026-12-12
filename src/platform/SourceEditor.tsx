import './editors.css';
import React,{useMemo,useRef} from 'react';
import Prism from 'prismjs';

type Props = {name:string; value:string; change:(value:string)=>void; disabled?:boolean};

export function Highlight({value}:{value:string}){
 const markup=useMemo(()=>Prism.highlight(value,Prism.languages.javascript,'javascript'),[value]);
 return <code dangerouslySetInnerHTML={{__html:markup+'\n'}}/>;
}

export default function SourceEditor({name,value,change,disabled}:Props){
 const layer=useRef<HTMLPreElement>(null),gutter=useRef<HTMLDivElement>(null);
 const count=value.split('\n').length;
 return <div className="sourceBox">
  <div className="sourceHeader"><strong>{name}</strong><span>JavaScript</span></div>
  <div className="sourceBody">
   <div ref={gutter} className="lineRail" aria-hidden="true">{Array.from({length:count},(_,i)=><div key={i}>{i+1}</div>)}</div>
   <div className="sourceSurface">
    <pre ref={layer} className="highlightLayer" aria-hidden="true"><Highlight value={value}/></pre>
    <textarea className="sourceInput" aria-label={name} wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off"
      value={value} maxLength={32000} disabled={disabled} onChange={e=>change(e.target.value)}
      onScroll={e=>{const el=e.currentTarget;if(layer.current){layer.current.scrollTop=el.scrollTop;layer.current.scrollLeft=el.scrollLeft}if(gutter.current)gutter.current.scrollTop=el.scrollTop}}/>
   </div>
  </div>
  <div className="sourceFoot">{count} {count===1?'line':'lines'} · {value.length.toLocaleString()} characters</div>
 </div>;
}
