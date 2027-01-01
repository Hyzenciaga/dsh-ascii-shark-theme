import type {Preferences} from './prefs';

const hues = {
  mist:['#83949e','#789ba5','#8296a1'],
  lagoon:['#5179bc','#16aaa0','#6274bd'],
  indigo:['#8461cc','#478ccc','#369caa'],
  amber:['#b85d48','#d29337','#b76380'],
};

// The overlay slot is itself above the conversation. Put the window canvas
// directly in the frame, never inside that stacking context. Only this canvas
// is imperatively owned; React owns the slot marker and the local canvases.
export function windowCanvas(marker:HTMLElement){
  const frame=marker.closest('[data-shell-overlay]')?.parentElement;
  if(!frame?.querySelector(':scope > [data-rightbar-col]')) return null;
  const canvas=marker.ownerDocument.createElement('canvas');
  canvas.dataset.localTide='window';
  canvas.setAttribute('aria-hidden','true');
  frame.appendChild(canvas);
  return canvas;
}

export function tideLayers(palette:Preferences['palette'],wide:boolean){
  const [rail,header,card]=hues[palette];
  const frame=':has(> canvas[data-local-tide="window"])';
  const chat=wide?`${frame} [data-phase]:has([data-conversation-content])`:
    '[data-phase]:has([data-local-tide="chat"])';
  const base='var(--dsw-alias-bg-base)';
  const glass=(color:string,amount:number,cover:number)=>
    `color-mix(in srgb, color-mix(in srgb, ${base}, ${color} ${amount}%) ${cover}%, transparent)`;
  return `
    canvas[data-local-tide] {position:absolute; inset:0; width:100%; height:100%; display:block; z-index:-1; pointer-events:none}
    ${wide?`
    ${frame} {isolation:isolate; background:${base} !important}
    ${frame} > :has(+ [data-rightbar-col]):has([data-conversation-content]) {background:transparent !important}
    ${chat} {background:color-mix(in srgb, ${base} 24%, transparent) !important}
    ${frame}:not([data-sidebar-drawer]) > :has(+ * + [data-rightbar-col]),
    ${frame} > [data-rightbar-col] {background:${glass(rail,9,79)} !important}
    ${frame}:not([data-sidebar-drawer]) > :has(+ * + [data-rightbar-col]) > :has([data-sidebar-scrollport]) {background:transparent !important}
    `:`${chat} {isolation:isolate}`}
    ${chat} > header[data-window-drag] {background-color:${glass(header,5,64)} !important}
    ${chat} [data-chat-aside] {background-color:${glass(rail,5,76)}; border-radius:14px}
    /* DSH's sticky seat paints an opaque, full-width gradient after 36px.
       Leave takeover panels alone and keep the input and stats legible. */
    ${chat} [data-conversation-content][data-content-phase="active"] [data-composer-seat]:has([data-composer-card]) {background:transparent !important}
    ${chat} [data-composer-card] {background-color:${glass(card,4,96)} !important}
    ${chat} [data-content-phase="active"] [data-composer-dock]:not(:empty) {
      background-color:${glass(card,2,96)} !important; border-radius:12px;
    }
    ${chat} [data-message-bubble] {background:linear-gradient(var(--dsw-specific-bubble),var(--dsw-specific-bubble)), ${base} !important}
  `;
}
