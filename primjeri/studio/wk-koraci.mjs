// Koraci za WebKit (isti pogon kao iPhone): učitavanje, sličice u sekundi dok sve pluta i dok se vuče klizač, slike
import fs from 'node:fs';
const fps = (ms, rad) => `(()=>{const n=window.__f={k:0,t:performance.now(),max:0};let z=n.t;${rad};const f=(t)=>{const d=t-z;z=t;n.k++;if(n.k>2&&d>n.max)n.max=d;if(t-n.t<${ms})requestAnimationFrame(f);else{n.kraj=(n.k/((t-n.t)/1000)).toFixed(1)}};requestAnimationFrame(f);return 'ide'})()`;
const cit = `JSON.stringify({fps:window.__f.kraj,max:Math.round(window.__f.max),errs:window.__errs})`;
const B = 'http://localhost:8795/';
const stanje = `JSON.stringify({pluta:(()=>{let n=0;window.__studio.plutanje.stanje.forEach(s=>{if(s.vidi&&Math.hypot(s.x,s.y)>.3)n++});return n})(),traka:document.getElementById('st').className,root:Math.round(document.getElementById('root').getBoundingClientRect().height),errs:window.__errs})`;
const vuci = `let i=0;const id=setInterval(()=>{i++;window.__studio.postavi({KOJE:VR(i)});if(i>90)clearInterval(id)},33)`;
const k = [
  { url: B, wait: 9, js: stanje, max: 900, label: 'analiza', shot: 'a.png' },
  { js: fps(3000, ''), wait: 0.1, after: 3.4 }, { js: cit, wait: 0.1, label: 'miruje/pluta' },
  { js: fps(3000, vuci.replace('KOJE', 'boja').replace('VR(i)', '(36+i*3)%360')), wait: 0.1, after: 3.6 }, { js: cit, wait: 0.1, label: 'vuče boju' },
  { js: fps(3000, vuci.replace('KOJE', 'slova').replace('VR(i)', '10+Math.round(24*Math.abs(Math.sin(i/14)))')), wait: 0.1, after: 3.6 }, { js: cit, wait: 0.1, label: 'vuče veličinu slova' },
  { js: `window.__studio.postavi({boja:205,jac:62,svj:66,isp:100,nepr:100,obr:2.5,fn:13,ft:4,slova:20,vel:110,raz:140});'ok'`, wait: 0.1, after: 2.5, shot: 'a2.png' },
  { url: B + 'trazi', wait: 9, js: stanje, max: 900, label: 'trazi', shot: 't.png' },
  { js: fps(3000, vuci.replace('KOJE', 'nepr').replace('VR(i)', 'i')), wait: 0.1, after: 3.6 }, { js: cit, wait: 0.1, label: 'vuče nepravilnost' }
];
fs.writeFileSync('wk-koraci.json', JSON.stringify(k));
