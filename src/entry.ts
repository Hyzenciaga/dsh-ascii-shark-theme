// Adapted from OGHong/dsh-theme (MIT). Window mode alone uses shell.overlay.
import {createElement as h} from 'react';
import {createStore} from './store';
import {OceanSeat,WindowSeat} from './surface';
import {dicts,Settings,Placement} from './settings';
import {entrances} from './prefs';

export const inject=['slots','locale'];
function Fin({size}:{size:number}){
  return h('svg',{width:size,height:size,viewBox:'0 0 36 36','aria-hidden':true},
    h('path',{fill:'currentColor',d:'M5 21Q14 16 13 5Q23 8 27 20Q21 22 17 20T5 21'}),
    h('path',{stroke:'currentColor',strokeWidth:2.8,fill:'none',strokeLinecap:'round',d:'M5 26Q11 23 17 25.5T31 25'}));
}
export function apply(ctx:any){
  const id='local-tide';
  const store=createStore();
  ctx.effect(()=>store.dispose);
  ctx.effect(()=>ctx.locale.register(id,dicts));
  ctx.effect(()=>{
    window.addEventListener('storage',store.storage);
    return ()=>window.removeEventListener('storage',store.storage);
  });
  const t=ctx.locale.bind(id);
  const label='ASCII Shark';
  const section=(props:any)=>h(Settings,{...props,store,t});
  const panel=(props:any)=>h('div',{style:{height:'100%',width:'100%',minHeight:0,overflowY:'auto',boxSizing:'border-box',padding:'clamp(18px,4vw,54px) clamp(16px,5vw,64px)',background:'var(--dsw-alias-bg-base)'}},h(section,props));
  const attach=(name:string,options:object,component:any):(()=>void)=>ctx.slots.inject(name,()=>ctx.slots.register({name,...options},component));
  ctx.effect(()=>attach('conversation.hero.frame',{id,order:-21},(props:any)=>h(OceanSeat,{...props,store})));
  ctx.effect(()=>attach('shell.overlay',{id,order:-100},(props:any)=>h(WindowSeat,{...props,store})));
  ctx.effect(()=>attach('main',{key:id,locale:id},panel));
  ctx.effect(()=>attach('plugins.bundle.config',{key:'@local/tide',locale:id},()=>h(Placement,{store,t})));
  ctx.effect(()=>{
    let sidebar:(()=>void)|undefined,settings:(()=>void)|undefined,icon:(()=>void)|undefined;
    function sync(){
      const show=entrances(store.current().placement);
      // Add the destination before removing the old navigation entry.
      if(show.settings && !settings){
        settings=attach('settings.section',{id,order:2,label,locale:id},section);
        icon=attach('settings.section.icon',{id},Fin);
      }
      if(show.sidebar && !sidebar) sidebar=attach('sidebar.panellist',{id,order:3,label},Fin);
      if(!show.sidebar && sidebar){sidebar();sidebar=undefined}
      if(!show.settings && settings){icon?.();settings();settings=icon=undefined}
    }
    sync();
    const unsubscribe=store.subscribe(sync);
    return ()=>{unsubscribe();sidebar?.();icon?.();settings?.()};
  });
}
