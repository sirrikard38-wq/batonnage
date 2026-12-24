import { createRequire } from 'node:module';
const require = createRequire('/tmp/claude-0/s/678813038723/scratchpad/esb/package.json');
const esbuild = require('esbuild');
const T = '/home/user/batonnage/src/';
const stubs = {
  'react-native': `export const Platform={OS:'web'};export const StyleSheet={flatten:x=>x};`,
  store: `const s={myReviews:[],reviews:[],textScale:0};export const useApp=Object.assign(f=>f(s),{getState:()=>s,subscribe:()=>()=>{}});`,
  textScale: `export const getK=()=>1;`,
  tilt: `const t=()=>performance.now()/1000;const sw=()=>Math.sin(t()*0.42)*0.55+Math.sin(t()*0.97+1)*0.3;
export const readTilt=()=>sw()*0.35;export const readRoll=()=>sw()*0.3;export const readFullRoll=()=>sw()*5;export const readFullRollRaw=()=>sw()*5;export const readRollRate=()=>Math.cos(t()*0.42)*2;export const readAccel=()=>({x:0,y:0,z:0});export const tiltWorks=()=>true;export const startTilt=()=>{};`,
  idle: `export const userBusy=()=>false;export const whenIdle=(f)=>{const i=setTimeout(f,0);return()=>clearTimeout(i)};`,
  money: `export const priceRangeLabel=(x)=>String(x);`,
};
await esbuild.build({
  entryPoints: [new URL('./baza.ts', import.meta.url).pathname], bundle: true, format: 'iife', target: 'safari15', outfile: process.argv[2], legalComments: 'none', define: { 'process.env.NODE_ENV': '"production"', 'process.env.EXPO_PUBLIC_STRESS': '""', 'process.env': '{}', __DEV__: 'false' },
  plugins: [{ name: 'zamjene', setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => {
      const p = a.path; const k = p === 'react-native' ? 'react-native' : /\/store$/.test(p) ? 'store' : /\/textScale$/.test(p) ? 'textScale' : /logic\/tilt$|^\.\/tilt$/.test(p) ? 'tilt' : /\/idle$/.test(p) ? 'idle' : /\/money$/.test(p) ? 'money' : null;
      return k ? { path: k, namespace: 'zamjena' } : undefined;
    });
    b.onLoad({ filter: /.*/, namespace: 'zamjena' }, (a) => ({ contents: stubs[a.path], loader: 'js' }));
  } }],
});
