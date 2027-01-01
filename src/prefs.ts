import type {SharkKind} from './sea/world';
export const KINDS=['orca','classic','greathammer','hammerhead','mako','nurse','thresher','tiger','zebra'] as const satisfies readonly SharkKind[];
export interface Preferences {
  enabled:boolean; scope:'chat'|'window'|'hero'; trails:boolean; mono:boolean; freeze:boolean;
  palette:'mist'|'lagoon'|'indigo'|'amber'; kinds:SharkKind[]; random:boolean;
  placement:'both'|'sidebar'|'settings';
  density:number; speed:number; opacity:number; count:number; sharkSize:number;
}
export const defaults:Preferences={enabled:true,scope:'chat',trails:true,mono:false,freeze:false,
  placement:'sidebar',palette:'mist',kinds:['classic','orca','hammerhead'],random:false,density:100,speed:.85,opacity:90,count:3,sharkSize:75};

export function resetAppearance(p:Preferences):Preferences {
  return {...defaults,placement:p.placement,enabled:p.enabled};
}

export function entrances(placement:Preferences['placement']){
  return {sidebar:placement!=='settings',settings:placement!=='sidebar'};
}

export function parse(raw:string|null):Preferences {
  const value={...defaults};
  try {
    const data=JSON.parse(raw||'{}');
    if(!data || typeof data!=='object') return value;
    for(const k of ['enabled','trails','mono','freeze','random'] as const)
      if(typeof data[k]==='boolean') value[k]=data[k];
    if(['mist','lagoon','indigo','amber'].includes(data.palette)) value.palette=data.palette;
    if(['both','sidebar','settings'].includes(data.placement)) value.placement=data.placement;
    if(['chat','window','hero'].includes(data.scope)) value.scope=data.scope;
    else if(data.chat===false) value.scope='hero';
    if(data.school===false) value.density=0;
    const selected=Array.isArray(data.kinds)?data.kinds:[data.species==='white'?'classic':data.species];
    const kinds=Array.from(new Set<SharkKind>(selected.filter((v:SharkKind)=>KINDS.includes(v))));
    if(kinds.length) value.kinds=kinds;
    for(const [k,min,max] of [['density',0,150],['speed',.25,2],['opacity',0,100],['count',1,5],['sharkSize',40,125]] as const){
      if(!Number.isFinite(data[k])) continue;
      const n=Math.min(max,Math.max(min,data[k]));
      value[k]=k==='speed'?Math.round(n*20)/20:Math.round(n);
    }
  } catch { /* Invalid local preferences must not interrupt the conversation. */ }
  return value;
}
