// Grozdove točke u prozoru „analiziram fotografiju” (bg/grozd): svaku prođe sličicu po sličicu (600 × 1/60 s) i ispiše
// skokove položaja lika i slike. Brzi zamasi su namjerni (palac 2.3 s, rock 6.5–7.8 s, breakdance 3.6–4 s); sve ostalo
// treba popraviti. Pokretanje (~10 s): NODE_PATH=$(npm root -g) node scripts/provjere/grozd.js <od> <do>   (npr. 0 15 i 15 30 istodobno)
const ts=require('../../node_modules/typescript');
const{chromium}=require('playwright');const fs=require('fs');const[,,from=0,to=20]=process.argv;const d=__dirname+'/../../src/components/bg/grozd/';const kod=ts.transpileModule(['lik','stvari','tocke','tocke2','predstava'].map(f=>fs.readFileSync(d+f+'.ts','utf8').replace(/^import [\s\S]*?;\n/gm,'').replace(/^export /gm,'')).join('\n'),{compilerOptions:{target:'ES2020',module:'ES2020'}}).outputText.replace(/export \{\};?/g,'');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
await p.setContent('<body><canvas id=c width=100 height=100></canvas><script>'+kod+'</script>');
console.log(await p.evaluate(([a,b])=>{const c=document.getElementById('c'),g=c.getContext('2d',{willReadFrequently:true});const o=[];
for(let i=a;i<b;i++){let prev=null,pp=null;const f=[];const L=[];for(let k=0;k<600;k++){const t=k/60;const m=dance(t);const pose={...m};ACTS[i].run(pose,t);g.setTransform(1/3,0,0,1/3,0,0);g.fillStyle='#2b1a22';g.fillRect(0,0,300,300);drawAct(g,i,t,t,f);const d=g.getImageData(0,0,100,100).data;if(prev){let s=0;for(let q=0;q<d.length;q+=4)s+=Math.abs(d[q]-prev[q])+Math.abs(d[q+1]-prev[q+1]);L.push([s/20000,t])}prev=d;
if(pp&&pp.x>-40&&pp.x<340&&pp.y>-60)for(const key of ['x','y','ax','ay','bx','by','lx','rx','ll','rl','sc','sy','bs','as']){const v=Math.abs(pose[key]-pp[key])*(/s[cy]?$|^s/.test(key)?60:1);if(v>16)o.push(ACTS[i].id+' '+t.toFixed(2)+' '+key+' '+pp[key].toFixed(0)+'→'+pose[key].toFixed(0))}pp=pose}
// skok slike: sličica koja se izdvaja od susjednih
for(let k=2;k<L.length-2;k++){const n=Math.max(L[k-1][0],L[k+1][0],L[k-2][0],L[k+2][0]);if(L[k][0]>2.2&&L[k][0]>n*2.2)o.push(ACTS[i].id+' slika '+L[k][1].toFixed(2)+' '+L[k][0].toFixed(1)+' prema '+n.toFixed(1))}}
return o.join('\n')},[+from,+to]));await b.close()})()
