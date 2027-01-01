// Adapted from OG Hong's OceanSeat (MIT). DSH owns both mounting scopes.
import {useLayoutEffect,useRef,type ReactNode} from 'react';
import {createSea} from './sea';
import {tideLayers,windowCanvas} from './layers';
import type {Status,Store} from './store';

function mount(canvas:HTMLCanvasElement,store:Store,hero:boolean,dark:boolean,preview?: (failed:boolean)=>void){
  const doc=canvas.ownerDocument,win=doc.defaultView!;
  const motion=win.matchMedia('(prefers-reduced-motion: reduce)');
  const frozen=()=>motion.matches||store.current().freeze;
  const sea=createSea(canvas,{...store.current(),dark,chat:!hero});
  let sharkSize=0;
  let raf=0,last=0,visible=true,disposed=false,size=true,failed=false;
  let start=0,frames=0,fps=0,rows=0;
  function report(state:Status['state']){
    if(preview) preview(state==='error');
    else store.report(canvas,{state,fps,cols:124,rows});
  }
  function stop(){win.cancelAnimationFrame(raf);raf=last=start=frames=fps=0}
  function schedule(){
    if(!disposed && !failed && !raf && visible && !doc.hidden && canvas.isConnected) raf=win.requestAnimationFrame(draw);
  }
  function resize(){size=true;schedule()}
  function sync(){stop();if(!visible||doc.hidden) report('paused');else schedule()}
  function draw(now:number){
    raf=0;
    if(disposed || !visible || doc.hidden || !canvas.isConnected) return;
    try {
      const still=frozen();
      const initial=!last||size;
      if(size){
        const box=canvas.getBoundingClientRect();
        if(box.width<2 || box.height<2){report('paused');return}
        sea.resize(box.width,box.height,preview?Math.min(1.5,win.devicePixelRatio):win.devicePixelRatio);
        rows=Math.ceil(124*box.height/box.width/1.45);size=false;
      }
      const prefs=store.current();
      if(sharkSize!==prefs.sharkSize){
        sharkSize=prefs.sharkSize;
        sea.setSharkSize(sharkSize);
      }
      sea.frame(last&&!still?Math.min(.05,(now-last)/1000)*prefs.speed:0);
      last=now;
      if(initial) report(still?'frozen':'running');
      if(still) return;
      if(!start) start=now; else frames++;
      if(now-start>=3000){
        fps=Math.round(frames*10000/(now-start))/10;
        report('running');start=now;frames=0;
      }
      schedule();
    } catch(error){failed=true;stop();report('error');console.error('ASCII Shark: frame failed',error)}
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  const io=new IntersectionObserver(([entry])=>{if(!disposed && visible!==entry.isIntersecting){visible=entry.isIntersecting;sync()}});io.observe(canvas);
  doc.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  win.addEventListener('resize',resize);
  schedule();
  return {sync,dispose(){
    disposed=true;stop();ro.disconnect();io.disconnect();
    doc.removeEventListener('visibilitychange',sync);
    motion.removeEventListener('change',sync);
    win.removeEventListener('resize',resize);
    if(!preview) store.report(canvas);
  }};
}

type Props={store:Store;useTheme:(selector:(s:any)=>string)=>string};
// A preview uses the same world, but never contributes to the live FPS meter.
export function Aquarium({store,dark,onError}:{store:Store;dark:boolean;onError:(failed:boolean)=>void}){
  const p=store.usePrefs();
  const ref=useRef<HTMLCanvasElement>(null);
  const loop=useRef<ReturnType<typeof mount>>();
  const species=p.kinds.join(',');
  useLayoutEffect(()=>{
    const node=ref.current;
    if(!node?.getContext('2d')) {onError(true);return}
    try {loop.current=mount(node,store,true,dark,onError)} catch {onError(true);return}
    return ()=>{loop.current?.dispose();loop.current=undefined};
  },[store,dark,p.palette,p.count,p.random,p.density,p.trails,species,onError]);
  useLayoutEffect(()=>loop.current?.sync(),[p.freeze,p.sharkSize]);
  return <canvas aria-hidden="true" ref={ref} style={{display:'block',width:'100%',height:'100%',opacity:p.opacity/100}}/>;
}
function Ocean({store,useTheme,hero,wide=false}:Props & {hero:boolean;wide?:boolean}){
  const p=store.usePrefs();
  const dark=useTheme(s=>s.active.colorScheme)==='dark';
  const canvas=useRef<HTMLCanvasElement>(null);
  const marker=useRef<HTMLSpanElement>(null);
  const active=useRef<HTMLCanvasElement|null>(null);
  const controller=useRef<ReturnType<typeof mount>>();
  const species=p.kinds.join(',');
  useLayoutEffect(()=>{
    const element=wide?windowCanvas(marker.current!):canvas.current!;
    if(!element){console.warn('Tide: missing app frame');return}
    active.current=element;
    try { controller.current=mount(element,store,hero,dark) }
    catch(error){
      console.error('ASCII Shark: setup failed',error);
      store.report(element,{state:'error',cols:0,rows:0,fps:0});
    }
    return ()=>{controller.current?.dispose();controller.current=undefined;store.report(element);active.current=null;if(wide) element.remove()};
  },[hero,wide,store,dark,p.palette,p.count,p.random,p.density,p.trails,species]);
  useLayoutEffect(()=>controller.current?.sync(),[p.freeze,p.sharkSize]);
  useLayoutEffect(()=>{if(active.current) active.current.style.opacity=String(p.opacity/100)});
  return <><style>{tideLayers(p.palette,wide)}</style>
    {wide?<span hidden ref={marker}/>:<canvas ref={canvas} data-local-tide={hero?'hero':'chat'} aria-hidden="true"/>}</>;
}
export function OceanSeat({hero,children,...props}:Props & {hero:boolean;children:ReactNode}){
  const p=props.store.usePrefs();
  const active=p.enabled && p.scope!=='window' && (hero||p.scope==='chat');
  return <>{active && <Ocean {...props} hero={hero}/>}{children}</>;
}
export function WindowSeat(props:Props){
  const p=props.store.usePrefs();
  if(!p.enabled) return null;
  return <>{p.mono && <style>{`body,body :where(div,span,p,h1,h2,h3,h4,h5,h6,label,button,input,textarea,select,td,th,li,a){font-family:ui-monospace,Menlo,Consolas,monospace!important}`}</style>}
    {p.scope==='window' && <Ocean {...props} hero={false} wide/>}</>;
}
