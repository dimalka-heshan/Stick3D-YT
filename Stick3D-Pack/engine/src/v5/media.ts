export type TimedWord={text:string;start:number;end:number};
/** Two-word groups preserve punctuation breaks and stop at the real final word end. */
export function captionAt(words:readonly TimedWord[],frame:number,fps:number){
 if(!Number.isFinite(frame)||!Number.isFinite(fps)||fps<=0)throw new Error('Invalid caption frame/fps');
 const time=frame/fps;
 for(let i=0;i<words.length;){
  const first=words[i++];let last=first,text=first.text;
  if(!/[.!?,;:]$/.test(first.text)&&i<words.length&&words[i].start-first.end<.5){last=words[i++];text+=' '+last.text;}
  if(time>=first.start&&time<last.end)return {text:text.replace(/[.,!?;:]+$/,''),start:first.start,end:last.end,elapsed:time-first.start};
 }
 return null;
}
