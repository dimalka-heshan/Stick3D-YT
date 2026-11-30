import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
/** Single absolute soundtrack. Optional frameDuration permits only the final output-frame rounding gap. */
export function finalizeAudio(video,audio,start,duration,frameDuration){
 if(!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<=0)throw new Error('Invalid soundtrack interval');
 if(frameDuration!==undefined&&(!Number.isFinite(frameDuration)||frameDuration<=0))throw new Error('Invalid output frame duration');
 const available=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',path.resolve(audio)],{encoding:'utf8'}).trim());
 const gap=Math.max(0,start+duration-available);
 if(!Number.isFinite(available)||available<=start||gap>(frameDuration??0)+(frameDuration===undefined?1e-4:1e-6))throw new Error('Soundtrack is shorter than the requested production interval');
 const tailPaddingSeconds=frameDuration===undefined?0:gap;
 const temporary=path.resolve(video+'.audio-mux.mp4');
 execFileSync('ffmpeg',['-v','error','-i',path.resolve(video),'-ss',String(start),'-i',path.resolve(audio),
  '-map','0:v:0','-map','1:a:0',...(tailPaddingSeconds>0?['-af',`apad=pad_dur=${tailPaddingSeconds}`]:[]),
  '-t',String(duration),'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-y',temporary],{stdio:'pipe'});
 fs.renameSync(temporary,path.resolve(video));
 return {availableSeconds:available,startSeconds:start,durationSeconds:duration,frameDuration:frameDuration??null,tailPaddingSeconds};
}
