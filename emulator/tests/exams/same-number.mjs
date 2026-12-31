// "four hundred" = 400, "half past four" = 4:30, "three oh six" = 306: the same number, written another way.
const S=Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w,i)=>[w,i])); S.oh=0; S.nil=0; const T={twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
const isN=(w)=>w in S||w in T||w==='hundred'||w==='thousand';
function group(ws){ // list of alternatives
  let parts=[],i=0; // small groups: "eighteen","fifty" -> [18,50]
  if(ws.includes('hundred')||ws.includes('thousand')){let tot=0,cur=0;for(const w of ws){if(w in S)cur+=S[w];else if(w in T)cur+=T[w];else if(w==='hundred')cur=(cur||1)*100;else if(w==='thousand'){tot+=(cur||1)*1000;cur=0;}}return [String(tot+cur)];}
  while(i<ws.length){if(ws[i] in T){let v=T[ws[i]];if(ws[i+1] in S&&S[ws[i+1]]>0&&S[ws[i+1]]<10){v+=S[ws[i+1]];i++;}parts.push(v);}else parts.push(S[ws[i]]);i++;}
  const j=parts.join('');const r=[j];if(parts.length===2)r.push(`${parts[0]}:${String(parts[1]).padStart(2,'0')}`,`${parts[0]}.${String(parts[1]).padStart(2,'0')}`);return r;}
export function canon(t){ t=t.replace(/\b\d(?: \d){2,}\b/g,(m)=>m.replace(/ /g,'')).replace(/\b(\S+) and a half\b/gi,'$1 point five').replace(/\b(\S+) (euros|dollars|pounds) (?=(?:ten|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|\d\d)\b)(\S+)/gi,(m,a,u,c)=>{const n=(x)=>canon(x)[0];return n(a)+'.'+n(c)+' '+u}).replace(/\b([A-Z]) (\d(?: \d)+)\b/g,(m,a,b)=>a+b.replace(/ /g,''));t=t.replace(/\bdouble (\S+)/gi,'$1 $1').replace(/\btriple (\S+)/gi,'$1 $1 $1').replace(/\b([A-Z]{1,3}) (?=\d)/g,'$1'); // all readings of a display text
  let ws=t.toLowerCase().replace(/(\w)-(\w)/g,(m,a,b)=>/[a-z]/.test(a)&&/[a-z]/.test(b)?a+' '+b:m).split(/\s+/);let outs=[[]];
  for(let i=0;i<ws.length;i++){ if(isN(ws[i])){let j=i;const g=[];while(j<ws.length&&(isN(ws[j])||(ws[j]==='and'&&/hundred|thousand/.test(ws[j-1])&&isN(ws[j+1]??'')))){if(ws[j]!=='and')g.push(ws[j]);j++;}
     let r=group(g); if(ws[j]==='point'&&isN(ws[j+1]??'')){let k=j+1,d='';while(isN(ws[k]??'')){d+=group([ws[k]])[0];k++;}r=[r[0]+'.'+d];j=k;} outs=outs.flatMap(o=>r.map(x=>[...o,x]));i=j-1;} else outs.forEach(o=>o.push(ws[i])); }
  const all=new Set();for(const o of outs){const s=o.join(' ');all.add(s);const h=s.match(/(half|quarter|(\d+)(?: minutes)?) (past|to) (\d+)/);if(h){const m=h[1]==='half'?30:h[1]==='quarter'?15:+h[2];let H=+h[4];if(h[3]==='to')H=(H+10)%12+1;all.add(s.replace(h[0],`${H}:${String(h[3]==='to'?60-m:m).padStart(2,'0')}`));}}
  return [...all];}
