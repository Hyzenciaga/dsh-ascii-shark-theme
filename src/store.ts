// Local visual preferences, adapted from OG Hong's external store (MIT).
import {useSyncExternalStore} from 'react';
import {defaults,parse,type Preferences} from './prefs';
export {KINDS,parse,type Preferences} from './prefs';
export type Status={state:'idle'|'running'|'paused'|'error'|'frozen';fps:number;cols:number;rows:number};
const key='local.tide.v1';
const idle:Status={state:'idle',fps:0,cols:0,rows:0};
export function createStore(){
  let disposed=false;
  let state=defaults,status=idle;
  try { state=parse(localStorage.getItem(key)) } catch {}
  const listeners=new Set<()=>void>();
  const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn)}};
  const snapshot=()=>state, readStatus=()=>status;
  const displays=new Map<HTMLCanvasElement,Status>();
  function publish(next:Preferences){state=next;listeners.forEach(fn=>fn())}
  return {
    dispose:()=>{disposed=true;displays.clear();listeners.clear()},
    subscribe,
    useStatus:()=>useSyncExternalStore(subscribe,readStatus,readStatus),
    report(canvas:HTMLCanvasElement,next?:Status){
      if(disposed) return;
      if(next) displays.set(canvas,next); else displays.delete(canvas);
      const all=[...displays.values()];
      status=all.find(x=>x.state==='error')??all.find(x=>x.state==='running'||x.state==='frozen')??all[0]??idle;
      listeners.forEach(fn=>fn());
    },
    usePrefs:()=>useSyncExternalStore(subscribe,snapshot,snapshot),
    current:snapshot,
    update(patch:Partial<Preferences>){
      publish(parse(JSON.stringify({...state,...patch})));
      try {localStorage.setItem(key,JSON.stringify(state));return true} catch {return false}
    },
    storage:(e:StorageEvent)=>{if(e.key===key || e.key===null) publish(parse(e.newValue))}
  };
}
export type Store=ReturnType<typeof createStore>;
