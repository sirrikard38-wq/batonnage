// WebKit: povuci klizač (događaji pokazivača) za svaku stvar; mjeri sličice i koliko traje slaganje izgleda (stil + raspored)
import fs from 'node:fs';
const IMENA = process.argv[2].split(',');
const vuci = (ime) => `(()=>{const g=[...document.querySelectorAll('.st-ime')].find(e=>e.textContent===${JSON.stringify(ime)});g.click();const k=document.querySelector('.st-kliz');const M=window.__m={f:[],st:[],id:${JSON.stringify(ime)}};
setTimeout(()=>{const r=k.getBoundingClientRect();const y=r.top+r.height/2;const e=(t,u)=>k.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',button:0,clientX:r.left+r.width*u,clientY:y,isPrimary:true}));
e('pointerdown',.12);let t0=0,z=0;const f=(t)=>{if(!t0){t0=t;z=t}else{M.f.push(t-z);z=t}const s=Math.min(1,(t-t0)/1500);e('pointermove',.12+.76*(.5-.5*Math.cos(Math.PI*s)));if(s<1)requestAnimationFrame(f);else{e('pointerup',.88);M.kraj=1}};requestAnimationFrame(f);
/* koliko traje stil i raspored nakon jedne promjene */
},450);return 'ide'})()`;
const cit = `(()=>{const M=window.__m;const s=M.f.slice(1).sort((a,b)=>a-b);return JSON.stringify({ime:M.id,slicica:s.length,sred:Math.round(s.reduce((a,b)=>a+b,0)/s.length),p90:Math.round(s[Math.floor(s.length*.9)]),max:Math.round(s[s.length-1]),gotovo:M.kraj||0,errs:window.__errs})})()`;
const k = [{ url: process.argv[3] || 'http://localhost:8795/', wait: 9, js: `document.getElementById('st').className`, max: 200 }];
for (const i of IMENA) k.push({ js: vuci(i), wait: 0.2, after: 3.2 }, { js: cit, wait: 0.1, max: 400 });
if (process.argv[4]) k.push({ js: '1', wait: 0.2, shot: process.argv[4] });
fs.writeFileSync('okvir/wk.json', JSON.stringify(k));
