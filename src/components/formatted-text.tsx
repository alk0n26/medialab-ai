import { formatLine } from '@/lib/formatting';
export function FormattedText({text}: {text: string}) {
  return <div className="generated-text">{text.split(/\r?\n/).map((source,index)=>{
    const line=formatLine(source);
    return <div key={index} className={line.heading ? 'formatted-heading' : undefined}>
      {line.runs.length ? line.runs.map((run,i)=>run.bold
        ? <strong key={i}>{run.text}</strong> : <span key={i}>{run.text}</span>) : '\u00a0'}
    </div>;
  })}</div>;
}
