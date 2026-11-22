import { PDFDocument, rgb, type PDFFont } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { tools, type Generation } from './tools';
import { formatLine, type TextRun } from './formatting';

/** The exported document is also built in tests, without browser-only APIs. */
export async function createPDF(item: Generation, fontBytes: ArrayBuffer | Uint8Array, boldFontBytes: ArrayBuffer | Uint8Array) {
  const pdf=await PDFDocument.create(); pdf.registerFontkit(fontkit);
  const regular=await pdf.embedFont(fontBytes,{subset:true});
  const bold=await pdf.embedFont(boldFontBytes,{subset:true});
  const title=tools.find(t=>t.id===item.tool)!.name;
  pdf.setTitle(`MediaLab AI — ${title}`); pdf.setCreator('MediaLab AI'); pdf.setLanguage('ru-RU');
  let page=pdf.addPage([595.28,841.89]); let y=785; let pageNumber=1;
  const sets=new Map<PDFFont,Set<number>>([[regular,new Set(regular.getCharacterSet())],[bold,new Set(bold.getCharacterSet())]]);
  const fontFor=(run: TextRun)=>run.bold ? bold : regular;
  const safe=(text: string,font: PDFFont)=>Array.from(text.replace(/\t/g,'    ')).map(c=>sets.get(font)!.has(c.codePointAt(0)!) ? c : '?').join('');
  const footer=()=>{
    const note=item.demo ? 'Демонстрационный учебный образец.' : 'Материал создан с помощью ИИ. Проверьте факты перед публикацией.';
    page.drawText(note,{x:48,y:54,size:8,font:regular,color:rgb(.4,.4,.45)});
    page.drawLine({start:{x:48,y:47},end:{x:547,y:47},thickness:.5,color:rgb(.85,.85,.89)});
    page.drawText(`MediaLab AI  ·  ${pageNumber}`,{x:48,y:28,size:9,font:regular,color:rgb(.4,.4,.45)});
  };
  function nextPage(){footer();page=pdf.addPage([595.28,841.89]);pageNumber++;y=785;}
  function drawLine(runs: TextRun[],size=11){
    if(!runs.length&&y<70)return;
    if(y<70)nextPage(); let x=48;
    for(const run of runs){
      const font=fontFor(run),text=safe(run.text,font);
      if(text)page.drawText(text,{x,y,size,font,color:rgb(.12,.13,.18)});
      x+=font.widthOfTextAtSize(text,size);
    }
    y-=size*1.6;
  }
  function plain(text: string,size=11,isBold=false){drawLine([{text,bold:isBold}],size);}
  function wrap(source: string,size=11){
    for(const paragraph of source.trimEnd().split(/\r?\n/)){
      const formatted=formatLine(paragraph),lineSize=formatted.heading ? Math.max(size,13) : size;
      const lines: TextRun[][]=[];let line: TextRun[]=[];let width=0;
      function flush(){lines.push(line);line=[];width=0;}
      function append(text: string,isBold: boolean){
        if(!text)return;
        const last=line.at(-1);
        if(last?.bold===isBold)last.text+=text;else line.push({text,bold:isBold});
        width+=fontFor({text,bold:isBold}).widthOfTextAtSize(text,lineSize);
      }
      for(const run of formatted.runs){
        const font=fontFor(run);
        for(const token of safe(run.text,font).match(/\s+|\S+/gu)??[]){
          const whitespace=/^\s+$/.test(token),tokenWidth=font.widthOfTextAtSize(token,lineSize);
          if(!line.length&&whitespace)continue;
          if(width+tokenWidth>497&&line.length)flush();
          if(!line.length&&whitespace)continue;
          if(tokenWidth<=497){append(token,run.bold);continue;}
          // Split only overlong words/URLs; ordinary words keep their boundaries.
          for(const char of token){
            if(width+font.widthOfTextAtSize(char,lineSize)>497)flush();
            append(char,run.bold);
          }
        }
      }
      flush();
      if(lines.length>1&&lines.length*lineSize*1.6<715&&y-lines.length*lineSize*1.6<70)nextPage();
      if(formatted.heading&&y<70+lineSize*4.8)nextPage();
      for(const runs of lines)drawLine(runs,lineSize);
    }
  }
  plain('MediaLab AI',22,true);plain(title,15,true);plain(new Date(item.createdAt).toLocaleString('ru-RU'),10);
  if(item.demo)plain('Демонстрационный пример. Не ответ AI API.',10);
  y-=15;wrap(item.result);
  footer();return await pdf.save();
}
export async function exportPDF(item: Generation){
  const responses=await Promise.all([fetch('/fonts/PTSerif-Regular.ttf'),fetch('/fonts/PTSerif-Bold.ttf')]);
  if(responses.some(r=>!r.ok))throw new Error('Не удалось загрузить шрифты PDF. Повторите попытку.');
  const [regular,bold]=await Promise.all(responses.map(r=>r.arrayBuffer()));
  const data=await createPDF(item,regular,bold);
  const blob=new Blob([new Uint8Array(data)],{type:'application/pdf'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=`medialab-${item.tool}-${item.id.slice(0,8)}.pdf`;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
