/* Three continuous physical tapes. Identity belongs to a tape index, never a row. */
(function(root){
 const PITCH=128,HEIGHT=512,ORDER=[10,2,0,6,8,5,9,11,12,13,14];
 // Decorative travel only. One blue landmark per five or six symbols.
 const TRAVEL=[10,2,0,6,13,8,5,9,0,11,12,14];
 // Only diamond and Tiger retain detail in motion.
 const FOCUS=Object.freeze([0,12]);
 let filterSerial=0;
 function movingWindows(column,cells){
  const rows=[...new Set(cells.filter(i=>i%3===column).map(i=>Math.floor(i/3)))].sort((a,b)=>a-b),windows=[];
  for(const row of rows){const top=row===0?0:64+row*PITCH,bottom=row===2?HEIGHT:64+(row+1)*PITCH,last=windows[windows.length-1];
   if(last&&last[1]===top)last[1]=bottom;else windows.push([top,bottom]);}
  return windows;
 }
 function motionBlur(velocity){return Math.min(9,Math.max(0,(Math.abs(velocity)-.25)*2.55));}
 // Drive the strip lighting and frontal projection. Pitch and landing indices stay fixed.
 function bowAmount(velocity){
  const v=Math.min(1,Math.abs(velocity)/4);
  return v*v*(3-2*v);
 }
 function neighbor(symbol,direction){if(symbol<0)return -1;const i=Math.max(0,ORDER.indexOf(symbol));return ORDER[(i+direction+ORDER.length)%ORDER.length];}
 function plan({column,from,target,stop,seed=0}){
  const anchor=-Math.round(stop/PITCH),items=[];
  for(let index=anchor-4;index<=5;index++){
   let symbol=TRAVEL[((index+column*4+(seed|0))%TRAVEL.length+TRAVEL.length)%TRAVEL.length];
   if(index>=0&&index<3)symbol=from[column+index*3];
   if(index>=anchor&&index<anchor+3)symbol=target[column+(index-anchor)*3];
   if(index===-1)symbol=root.KingRicoVizinhas?.sai(column,0)??neighbor(from[column],-1);
   if(index===3)symbol=root.KingRicoVizinhas?.sai(column,1)??neighbor(from[column+6],1);
   if(index===anchor-1)symbol=root.KingRicoVizinhas?.chega(column,0,target)??neighbor(target[column],-1);
   if(index===anchor+3)symbol=root.KingRicoVizinhas?.chega(column,1,target)??neighbor(target[column+6],1);
   items.push(Object.freeze({index,symbol}));
  }
  return Object.freeze(items);
 }
 function create(container,column,cells,options){
  const host=document.createElement('div'),film=document.createElement('div'),view=document.createElement('div');
  host.className='park-physical-reel';host.dataset.column=column;host.style.left=[34.333,164.333,294.333][column]+'px';
  const regions=movingWindows(column,cells);
  if(!(regions.length===1&&regions[0][0]===0&&regions[0][1]===HEIGHT))host.style.clipPath='path("'+regions.map(([top,bottom])=>'M-30 '+(top===0?-30:top+4)+'H156V'+(bottom===HEIGHT?HEIGHT+30:bottom-4)+'H-30Z').join(' ')+'")';
  film.className='park-physical-film';view.className='park-physical-window';
  // Clip the filtered surface itself as well as its host. A partial roll must
  // never paint blur over held rows when Chrome composites the wider tapes.
  if(host.style.clipPath)view.style.clipPath=host.style.clipPath;
  // Keep the selected pair on a synchronized film inside the same clipped host.
  const detail=document.createElement('div'),tiger=document.createElement('div');
  detail.className=tiger.className='park-physical-film';
  tiger.style.transform=detail.style.transform=film.style.transform='translate3d(0,64px,0)';view.append(film);host.append(view,detail,tiger);
  // Filter only the clipped126×512 viewport, never the full long tape or cabinet.
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),filter=document.createElementNS(ns,'filter'),blur=document.createElementNS(ns,'feGaussianBlur');
  const filterId='park-reel-motion-'+(++filterSerial);filter.id=filterId;
  filter.setAttribute('x','-10%');filter.setAttribute('y','-15%');filter.setAttribute('width','120%');filter.setAttribute('height','130%');filter.setAttribute('color-interpolation-filters','sRGB');
  blur.setAttribute('stdDeviation','0 0');filter.append(blur);svg.append(filter);svg.setAttribute('aria-hidden','true');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute';host.append(svg);container.append(host);
  const bowed=!!container.closest('.park-circus-stage')?.querySelector('.kr-wheel')&&!root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(bowed)host.classList.add('kr-bowed');
  let lastBlur=-1,lastBow=0;
  const windows=cells.map(i=>container.querySelector('[data-sym="'+i+'"]')?.parentElement).filter(Boolean);
  // Keep the planned tape intact, but paint only the current window plus
  // one pitch above and below. The extra rows cover the bow, blur and bounce.
  const strip=[];
  let firstIndex=null;
  function showWindow(position){
   const first=Math.floor((-position-64)/PITCH)-1;
   if(first===firstIndex)return;
   firstIndex=first;
   const last=first+Math.ceil(HEIGHT/PITCH)+2;
   for(const {index,tile,layer} of strip){
    if(index>=first && index<=last){
     if(!tile.parentNode)layer.append(tile);
    }else if(tile.parentNode)tile.remove();
   }
  }
  let items,disposed=false;
  return {
   configure(stop){
    if(items)return;
    items=plan({...options,column,stop});
    for(const item of items){
     const tile=document.createElement('div');tile.className='park-tape-cell';tile.dataset.tapeIndex=item.index;tile.style.top=(item.index*PITCH)+'px';
     const art=document.createElement('div');art.className='park-tape-symbol';art.dataset.reelSymbol=item.symbol;art.dataset.tapeIndex=item.index;art.dataset.symbol=item.symbol;
     art.style.top='2px';
     if(item.symbol<0)art.style.visibility='hidden';
     else if(item.symbol===14)art.classList.add('is-ray');
     else if(item.symbol===13)art.classList.add('is-tucker');
     else if(item.symbol===12)art.classList.add('is-tony');
     else art.style.backgroundPositionX=(item.symbol/11*100)+'%';
     const fim=-Math.round(stop/PITCH);if(item.index===-1||item.index===fim-1)root.KingRicoVizinhas?.poe(tile,art,column,0);if(item.index===3||item.index===fim+3)root.KingRicoVizinhas?.poe(tile,art,column,1);
     tile.append(art);
     const layer=item.symbol===FOCUS[0] ? detail : item.symbol===FOCUS[1] ? tiger : film;
     if(bowed)strip.push({index:item.index,tile,layer});
     else layer.append(tile);
    }
    if(bowed)showWindow(0);
    windows.forEach(n=>n.dataset.physicalMoving='true');
   },
   draw(position,velocity=0){
    if(disposed||!items)return;
    host.dataset.phase=position.toFixed(3);tiger.style.transform=detail.style.transform=film.style.transform='translate3d(0,'+(position+64).toFixed(3)+'px,0)';
    if(bowed){
     showWindow(position);
     const bow=bowAmount(velocity);
     if(bow!==lastBow)host.style.setProperty('--bow',bow.toFixed(3));
     lastBow=bow;
    }
    const amount=Math.round(motionBlur(velocity)*2)/2;
    if(amount!==lastBlur){lastBlur=amount;
     // Keep blue facets legible. The face reads easily even with more motion blur.
     detail.style.filter=amount?'saturate(1.15) brightness(1.07)':'none';
     tiger.style.filter=amount?'blur('+(amount*.22)+'px)':'none';
     blur.setAttribute('stdDeviation',amount?'.35 '+amount:'0 0');view.style.filter=amount?'url(#'+filterId+')':'none';host.dataset.motionBlur=amount;}

   },
   dispose(fica){if(disposed)return;disposed=true;const fim=performance.now()+130,sai=()=>!fica||performance.now()>fim||windows.some(n=>n.classList.contains('kr-out'))?host.remove():requestAnimationFrame(sai);sai();windows.forEach(n=>delete n.dataset.physicalMoving);}
  };
 }
 root.KingRicoReelTape={PITCH,HEIGHT,FOCUS,movingWindows,motionBlur,bowAmount,neighbor,plan,create};
})(typeof window!=='undefined'?window:globalThis);
