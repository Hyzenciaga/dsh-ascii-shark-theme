import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {KINDS,type Store,type Preferences} from './store';
import {colors,drawPreview} from './sea';
import {Aquarium} from './surface';
import {resetAppearance} from './prefs';

export const dicts={
  zh:{
    background:'背景',previewError:'预览不可用，请重新启用皮肤。',
    mist:'雾海灰',placement:'入口展示位置',placementHint:'选择从哪里打开 ASCII Shark。至少保留一个入口。',both:'两边显示',sidebar:'仅侧边栏',settings:'仅设置',
    title:'ASCII Shark',note:'配色跟随界面明暗，更改自动保存在此设备。',
    preview:'海洋预览',motion:'游动与外观',display:'显示与阅读',reset:'恢复默认外观',undo:'撤销',restored:'已恢复默认外观',selected:'已选',ready:'已启用',
    status:'状态',off:'已关闭',idle:'等待会话画布',waiting:'请打开新建会话',running:'运行中',paused:'已暂停',frozen:'已定格',error:'绘制失败，请重新启用皮肤',invisible:'不透明度为 0%，画面不可见',
    enabled:'启用皮肤',enabledHint:'关闭后恢复默认外观，保留当前设置。',
    scope:'出现范围',scopeHint:'「会话区」不影响侧栏；「整个窗口」包括侧栏。',hero:'仅新建会话',chat:'会话区',window:'整个窗口',
    opacity:'不透明度',opacityHint:'同时调整水面、鱼群和鲨鱼的可见度。',density:'鱼群密度',densityHint:'按网格大小分配小鱼。设为 0 则只保留鲨鱼。',speed:'游速',speedHint:'同步调整鲨鱼、小鱼和尾迹的速度。',
    sharkSize:'鲨鱼大小',sharkSizeHint:'默认 75%，100% 为原始大小。小鱼和文字不受影响。',
    count:'鲨鱼数量',countHint:'1 至 5 只，体型依次减小。',less:'减少一只',more:'增加一只',
    species:'鲨鱼种类',speciesHint:'可多选，按选择顺序循环。开启随机后，从已选种类中抽取。',random:'随机',keep:'至少保留一种',
    orca:'虎鲸',classic:'经典鲨',greathammer:'大锤头鲨',hammerhead:'锤头鲨',mako:'灰鲭鲨',nurse:'护士鲨',thresher:'长尾鲨',tiger:'虎鲨',zebra:'斑马鲨',
    palette:'海水配色',paletteHint:'图鉴和背景使用同一套颜色。',lagoon:'浅湾青',indigo:'深海蓝',amber:'琥珀金',
    trails:'游动尾迹',trailsHint:'让鱼群游过后留下逐渐消散的水纹。',mono:'等宽界面',monoHint:'使用等宽字体显示整个界面。',freeze:'定格',freezeHint:'暂停动画，保留静止画面，方便截图。',
    reduced:'系统已开启减弱动效，海洋保持静止。',saveError:'更改已生效，但无法在此设备上保存。'
  },
  en:{
    background:'Background',previewError:'Preview unavailable. Turn the skin off and back on.',
    mist:'Sea mist',placement:'Show shortcut in',placementHint:'Choose where to open ASCII Shark. At least one shortcut stays available.',both:'Both',sidebar:'Sidebar only',settings:'Settings only',
    title:'ASCII Shark',note:'Colors follow your theme. Changes are saved on this device.',
    preview:'Ocean preview',motion:'Motion & appearance',display:'Display & reading',reset:'Reset appearance',undo:'Undo',restored:'Appearance reset',selected:'Selected',ready:'Enabled',
    status:'Status',off:'Off',idle:'Waiting for a conversation canvas',waiting:'Open a new conversation',running:'Running',paused:'Paused',frozen:'Still',error:'Drawing failed. Turn the skin off and on again.',invisible:'Opacity is 0%. The ocean is invisible.',
    enabled:'Enable skin',enabledHint:'Turning it off restores the default appearance and keeps your settings.',
    scope:'Show in',scopeHint:'Choose Window to include the sidebar.',hero:'New chats only',chat:'Conversation',window:'Window',
    opacity:'Opacity',opacityHint:'Adjust the water, fish and sharks together.',density:'Fish density',densityHint:'Scales with the grid. Set to 0 for sharks only.',speed:'Swim speed',speedHint:'Change the speed of all swimmers and wakes.',
    sharkSize:'Shark size',sharkSizeHint:'Defaults to 75%. 100% restores the original size. Fish and text stay unchanged.',
    count:'Shark count',countHint:'One to five, each smaller than the last.',less:'Remove a shark',more:'Add a shark',
    species:'Shark species',speciesHint:'Select one or more. Sharks repeat in selection order or are picked at random from your selection.',random:'Random',keep:'Keep at least one species',
    orca:'Orca',classic:'Classic shark',greathammer:'Great hammerhead',hammerhead:'Hammerhead',mako:'Mako',nurse:'Nurse shark',thresher:'Thresher',tiger:'Tiger shark',zebra:'Zebra shark',
    palette:'Water palette',paletteHint:'Applies to the previews and the ocean.',lagoon:'Lagoon',indigo:'Indigo',amber:'Amber',
    trails:'Wake trails',trailsHint:'Leave fading ripples behind swimmers.',mono:'Monospace interface',monoHint:'Use a fixed-width font throughout the interface.',freeze:'Freeze',freezeHint:'Pause animation for a still image or screenshot.',
    reduced:'System reduced motion is on. The ocean is still.',saveError:'Changes applied but could not be saved on this device.'
  }
};

const styles=`
.asciiShark {container:shark / inline-size; width:100%; max-width:940px; box-sizing:border-box; margin:0 auto; padding:8px 4px 28px; line-height:1.5; color:var(--dsw-alias-label-primary); --ink:var(--dsw-alias-brand-primary); --stroke:var(--dsw-alias-border-l2); --wash:color-mix(in srgb,var(--ink) 8%,transparent)}
.asciiShark h2 {font-size:1.35em; margin:0 0 5px; font-weight:650}
.asciiShark p {margin:3px 0 0; color:var(--dsw-alias-label-secondary); font-size:.93em}
.asciiShark .asStatus {display:flex; align-items:center; flex-wrap:wrap; gap:6px 10px; font-variant-numeric:tabular-nums; margin:12px 0 4px}
.asciiShark .asStatus b[data-state=running] {color:var(--dsw-alias-state-success-primary)}
.asciiShark [role=alert],.asciiShark .asStatus b[data-state=error] {color:var(--dsw-alias-state-error-primary)}
.asciiShark .asRow {display:flex; align-items:center; justify-content:space-between; gap:10px 16px; padding:17px 0; border-bottom:1px solid var(--dsw-alias-border-l1)}
.asciiShark .asCopy {flex:1; min-width:0; overflow-wrap:anywhere}
.asciiShark .asCopy strong {font-weight:600; font-size:1.03em}
.asciiShark .asControls {display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:6px; max-width:100%; font-variant-numeric:tabular-nums}
.asciiShark button {appearance:none; box-sizing:border-box; font:inherit; color:inherit; display:inline-flex; justify-content:center; align-items:center; gap:5px; background:transparent; border:1px solid var(--stroke); border-radius:9px; cursor:pointer; min-height:36px; padding:5px 10px; line-height:1.3}
.asciiShark button:disabled {opacity:.4; cursor:default}
.asciiShark button:hover:not(:disabled) {background:var(--wash); border-color:var(--ink)}
.asciiShark button[aria-pressed=true] {border-color:var(--ink); box-shadow:inset 0 0 0 .5px var(--ink); background:var(--wash); font-weight:600}
.asciiShark :is(button,input):focus-visible {outline:2px solid var(--ink); outline-offset:2px}
.asciiShark button.asSwitch {border:none; min-width:44px; min-height:44px; padding:0; background:transparent!important}
.asciiShark .asSwitch span {display:block; width:40px; height:23px; border-radius:20px; background:var(--dsw-alias-state-idle-primary); padding:3px; box-sizing:border-box}
.asciiShark .asSwitch span:after {content:''; display:block; width:17px; height:17px; border-radius:50%; background:var(--dsw-alias-bg-base)}
.asciiShark [aria-checked=true] span {background:var(--ink)}
.asciiShark [aria-checked=true] span:after {transform:translateX(17px)}
.asciiShark .asRange {width:min(100%,clamp(184px,32cqi,285px)); flex-wrap:nowrap}
.asciiShark input[type=range] {min-width:0; width:100%; margin:0; accent-color:var(--ink); height:36px; cursor:pointer}
.asciiShark output {min-width:4.3em; text-align:right}
.asciiShark .asCount button {width:36px; font-size:1.2em; padding:0}
.asciiShark .asCount span {min-width:2em; text-align:center}
.asciiShark :is(.asTop,.asCaption) .asCopy {flex:none;white-space:nowrap}
.asciiShark .asView {position:relative;display:grid;place-items:center}
.asciiShark .asView canvas {position:absolute;inset:0}
.asciiShark .asView p {position:relative;padding:10px;text-align:center;background:var(--dsw-alias-bg-base);border-radius:10px}
.asciiShark .asHeading {display:flex; align-items:flex-start; gap:12px; margin-bottom:12px}
.asciiShark .asGrid {display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px}
.asciiShark .asGrid button {position:relative; flex-direction:column; gap:4px; padding:12px 10px; min-width:0; border-radius:14px; overflow-wrap:anywhere; background:linear-gradient(145deg,var(--wash),transparent 75%)}
.asciiShark .asGrid canvas {display:block; width:100%; max-width:206px; height:auto; aspect-ratio:2.6}
.asciiShark .asGrid small {position:absolute; right:9px; top:9px; background:var(--ink); color:var(--dsw-alias-bg-base); border-radius:50%; min-width:20px; line-height:20px; font:600 12px/20px ui-monospace,monospace}
.asciiShark .asGrid button[aria-disabled=true]{cursor:default}
.asciiShark .asTop,.asciiShark .asFoot,.asciiShark .asCaption {display:flex;align-items:center;justify-content:space-between;gap:8px 14px;flex-wrap:wrap}
.asciiShark .asTop h2 {font-size:clamp(22px,3.5cqi,30px);letter-spacing:-.03em;line-height:1.25;margin:0}
.asciiShark .asTop .asRow {padding:0;border:none;gap:10px}
.asciiShark .asTop .asCopy p {display:none}
.asciiShark .asTank {border:1px solid var(--stroke);border-radius:18px;overflow:hidden;margin:18px 0 0;background:linear-gradient(165deg,color-mix(in srgb,var(--sea) 14%,transparent),transparent 55%,color-mix(in srgb,var(--sea) 9%,transparent))}
.asciiShark .asView {height:clamp(148px,28cqi,255px);background:radial-gradient(circle,color-mix(in srgb,var(--sea) 17%,transparent) .8px,transparent 1px) center/18px 18px}
.asciiShark .asCaption {padding:8px 16px;border-top:1px solid var(--stroke);background:var(--dsw-alias-bg-base)}
.asciiShark .asCaption .asRow {padding:0;border:none;gap:8px}
.asciiShark .asCaption .asCopy p {display:none}
.asciiShark .asStatus {margin:0;font-size:.92em}
.asciiShark .asStatus b:before {content:'';display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;background:currentColor}
.asciiShark .asPalette {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.asciiShark .asPalette button {flex-direction:column;min-width:0;padding:8px;gap:8px;border-radius:12px;overflow-wrap:anywhere}
.asciiShark .asChips {display:flex;overflow:hidden;width:100%;height:25px;border-radius:6px}
.asciiShark .asChips i {flex:1}
.asciiShark .asGroup {margin-top:28px}
.asciiShark .asGroup h3 {margin:0;font-size:1.12em;font-weight:650}
.asciiShark .asGroup .asHeading {align-items:center;flex-wrap:wrap}
.asciiShark .asGroup .asHeading .asCopy {flex-basis:200px}
.asciiShark .asBox {border-radius:14px;border:1px solid var(--stroke);padding:0 18px;margin-top:12px}
.asciiShark .asBox .asRow:last-child {border:none}
.asciiShark .asBox output {font:500 .95em ui-monospace,monospace}
.asciiShark .asFoot {margin-top:24px;color:var(--dsw-alias-label-secondary)}
.asciiShark .asFoot button {color:var(--dsw-alias-label-primary)}
.asciiShark .asGroup button,.asciiShark .asFoot button {min-height:44px}
@media(prefers-reduced-motion:no-preference){.asciiShark button,.asciiShark .asSwitch span,.asciiShark .asSwitch span:after{transition:background-color .16s,border-color .16s,transform .16s}}
@container shark (max-width:520px){.asciiShark .asPalette {grid-template-columns:repeat(2,minmax(0,1fr))}.asciiShark .asBox {padding:0 12px}.asciiShark .asCaption {padding:8px 12px}.asciiShark .asGrid small {top:4px;right:4px}}
@container shark (max-width:650px) {.asciiShark .asWide {align-items:flex-start; flex-direction:column}.asciiShark .asControls {justify-content:flex-start}}
@container shark (max-width:480px) {.asciiShark .asGrid {grid-template-columns:repeat(2,minmax(0,1fr))}.asciiShark .asSlide {align-items:flex-start; flex-direction:column}.asciiShark .asRange {width:100%}}
@container shark (max-width:220px) {.asciiShark .asGrid {grid-template-columns:1fr}.asciiShark .asRow {flex-wrap:wrap}.asciiShark .asCopy {min-width:95px}}
@media(pointer:coarse) {.asciiShark button {min-height:44px; min-width:44px}}
`;

type Kind=Preferences['kinds'][number];
type Props={store:Store;t:(key:string)=>string;useTheme:(selector:(s:any)=>string)=>string;useMediaQuery:(query:string)=>boolean};
function Preview({kind,palette,dark}:{kind:Kind;palette:Preferences['palette'];dark:boolean}){
  const ref=useRef<HTMLCanvasElement>(null);
  useLayoutEffect(()=>{
    // Keep the switches and error status usable if 2D contexts are unavailable.
    if(ref.current?.getContext('2d')) drawPreview(ref.current,kind,palette,dark);
  },[kind,palette,dark]);
  return <canvas width={624} height={240} aria-hidden="true" ref={ref}/>;
}

export function Placement({store,t}:Pick<Props,'store'|'t'>){
  const {placement}=store.usePrefs();
  const [error,setError]=useState(false);
  const id=useId();
  return <section className="asciiShark">
    <style>{styles + `
      .asciiShark .asPlacement {display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;padding:12px 0 18px;border-bottom:1px solid var(--stroke)}
      .asciiShark .asPlacement .asCopy {flex:1 1 230px}
      .asciiShark .asSegments {display:flex;max-width:100%;padding:4px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover)}
      .asciiShark .asSegments button {flex:1 1 0;min-width:0;padding:5px 8px;border:1px solid transparent;border-radius:7px;font-size:.94em;line-height:1.4;min-height:32px;overflow-wrap:anywhere}
      .asciiShark .asSegments button[aria-pressed=true] {background:var(--dsw-alias-bg-base);border-color:var(--stroke);box-shadow:0 1px 3px var(--stroke)}
      .asciiShark .asSegments {width:min(100%,280px);box-sizing:border-box}
    `}</style>
    <div className="asPlacement"><div className="asCopy"><strong id={id}>{t('placement')}</strong><p>{t('placementHint')}</p></div>
      <div className="asSegments" role="group" aria-labelledby={id}>
        {(['both','sidebar','settings'] as const).map(place=><button key={place} type="button" aria-pressed={placement===place} onClick={()=>setError(!store.update({placement:place}))}>{t(place)}</button>)}
      </div>
    </div>
    {error && <p role="alert">{t('saveError')}</p>}
  </section>;
}

export function Settings({store,t,useTheme,useMediaQuery}:Props){
  const p=store.usePrefs(), status=store.useStatus();
  const dark=useTheme(s=>s.active.colorScheme)==='dark';
  const reduced=useMediaQuery('(prefers-reduced-motion: reduce)');
  const [error,setError]=useState(false);
  const [previous,setPrevious]=useState<Preferences|null>(null);
  const [previewError,setPreviewError]=useState(false);
  const save=(patch:Partial<Preferences>)=>{setPrevious(null);setError(!store.update(patch))};
  const id=useId();
  const state=!p.enabled?'off':status.state==='error'?'error':p.opacity===0?'invisible':status.state==='idle'?(p.freeze||reduced?'frozen':'ready'):status.state;
  const copy=(k:string)=><div className="asCopy"><strong id={id+k}>{t(k)}</strong><p id={id+k+'Hint'}>{t(k+'Hint')}</p></div>;
  const row=(k:string,controls:ReactNode,layout='',extra='')=><div className={'asRow '+layout}>{copy(k)}<div className={'asControls '+extra} role="group" aria-labelledby={id+k} aria-describedby={id+k+'Hint'}>{controls}</div></div>;
  const toggle=(k:'enabled'|'trails'|'mono'|'freeze')=>row(k,
    <button type="button" role="switch" className="asSwitch" aria-checked={p[k]} aria-labelledby={id+k} onClick={()=>save({[k]:!p[k]})}><span/></button>);
  const slider=(k:'opacity'|'density'|'speed'|'sharkSize',min:number,max:number,step:number)=>{
    const text=k==='speed'?p[k].toFixed(2)+'×':p[k]+'%';
    return row(k,<><input type="range" id={id+k+'Slider'} min={min} max={max} step={step} value={p[k]} aria-labelledby={id+k} aria-valuetext={text} onChange={e=>save({[k]:e.currentTarget.valueAsNumber})}/><output htmlFor={id+k+'Slider'}>{text}</output></>,'asSlide','asRange');
  };
  const mode=dark?'dark':'light';
  return <section className="asciiShark" style={{'--sea':colors[p.palette][mode].water} as React.CSSProperties}>
    <style>{styles}</style>
    <div className="asTop"><h2>{t('title')}</h2>{toggle('enabled')}</div>
    <div className="asTank">
    {p.enabled && <div className="asView" role="group" aria-label={`${t('preview')} · ${t(p.palette)} · ${p.kinds.map(k=>t(k)).join(', ')}`}>
      {p.opacity>0?<><Aquarium store={store} dark={dark} onError={setPreviewError}/>{previewError && <p role="alert">{t('previewError')}</p>}</>:<p>{t('invisible')}</p>}
    </div>}
    <div className="asCaption"><div className="asStatus"><strong>{p.enabled?t('preview')+' · '+t(p.palette):t('off')}</strong>{p.enabled && <span>{p.speed.toFixed(2)}×</span>}</div>
    {p.enabled?toggle('freeze'):<p>{t('enabledHint')}</p>}</div></div>
    {p.enabled && p.opacity>0 && <div className="asStatus" style={{marginTop:10}}><span>{t('background')} · {t(p.scope)}</span><b role="status" data-state={state}>{t(state)}</b>
      {(state==='running'||state==='frozen') && status.cols>0 && <span>{status.cols} × {status.rows}</span>}
      {state==='running' && status.fps>0 && <span>{status.fps.toFixed(1)} FPS</span>}
    </div>}
    {p.enabled && reduced && <p>{t('reduced')}</p>}
    {error && <p role="alert">{t('saveError')}</p>}
    <div className="asGroup"><div className="asHeading"><h3 id={id+'palette'}>{t('palette')}</h3></div>
      <div className="asPalette" role="group" aria-labelledby={id+'palette'}>
        {(['mist','lagoon','indigo','amber'] as const).map(palette=>{
          const c=colors[palette][mode];
          return <button type="button" key={palette} aria-pressed={palette===p.palette} onClick={()=>save({palette})}>
            <span className="asChips" aria-hidden="true">{[c.eye,c.skin,c.water,c.ridge,c.pale].map((color,i)=><i key={i} style={{background:color}}/>)}</span>
            <span>{palette===p.palette?'✓ ':''}{t(palette)}</span>
          </button>;
        })}
      </div>
    </div>
    <div className="asGroup">
      <div className="asHeading"><div className="asCopy"><h3 id={id+'species'}>{t('species')} · {t('selected')} {p.kinds.length}/9</h3><p id={id+'speciesHint'}>{t('speciesHint')}</p></div><button type="button" aria-pressed={p.random} onClick={()=>save({random:!p.random})}>{p.random?'✓ ':''}{t('random')}</button></div>
      <div className="asGrid" role="group" aria-labelledby={id+'species'} aria-describedby={id+'speciesHint'}>
        {KINDS.map(kind=>{
          const index=p.kinds.indexOf(kind), selected=index>=0, locked=selected&&p.kinds.length===1;
          return <button type="button" key={kind} aria-pressed={selected} aria-disabled={locked} title={locked?t('keep'):t(kind)} aria-label={t(kind)+' · '+kind}
            onClick={()=>{if(!locked) save({kinds:selected?p.kinds.filter(v=>v!==kind):[...p.kinds,kind]})}}>
            <Preview kind={kind} palette={p.palette} dark={dark}/>{t(kind)}
            {selected && <small aria-hidden="true">{p.random?'✓':index+1}</small>}
          </button>;
        })}
      </div>
    </div>
    <div className="asGroup"><h3>{t('motion')}</h3><div className="asBox">
      {row('count',<><button type="button" disabled={p.count<=1} aria-label={t('less')} onClick={()=>save({count:p.count-1})}>−</button>
        <span aria-live="polite">{p.count}</span><button type="button" disabled={p.count>=5} aria-label={t('more')} onClick={()=>save({count:p.count+1})}>+</button></>,'','asCount')}
      {slider('sharkSize',40,125,5)}{slider('density',0,150,1)}{slider('speed',.25,2,.05)}{toggle('trails')}
    </div></div>
    <div className="asGroup"><h3>{t('display')}</h3><div className="asBox">
      {row('scope',(['hero','chat','window'] as const).map(scope=><button type="button" key={scope} aria-pressed={scope===p.scope} onClick={()=>save({scope})}>{t(scope)}</button>),'asWide')}
      {slider('opacity',0,100,1)}{toggle('mono')}
    </div></div>
    <div className="asFoot"><span role="status">{previous?t('restored'):t('note')}</span>
      {previous?<button type="button" onClick={()=>save({...previous,placement:p.placement,enabled:p.enabled})}>{t('undo')}</button>:
        <button type="button" onClick={()=>{save(resetAppearance(p));setPrevious(p)}}>{t('reset')}</button>}
    </div>
  </section>;
}
