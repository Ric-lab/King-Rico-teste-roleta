/* Presentation only: dismiss on actual interface/account readiness, never on a fake percentage. */
(() => {
  const screen=document.getElementById('kr-boot-screen');
  if(!screen)return;
  const retry=screen.querySelector('.kr-boot-retry');
  const game=document.querySelector('meta[name="king-rico-game"]')?.content;
  const hooks={bridge:'__bridge',circus:'__fc',wheel:'__fw',neck:'__fn',fingo:'__fg',penalty:'__pen',clown:'__clown',flying:'__flying',bounce:'__bounce',twentyOne:'KingRico21',claw:'KingRicoClaw',race:'KingRicoRace'};
  let dismissed=false,paint=0,artReady=false,artFailed=false;
  const blockGame=event=>{if(!dismissed&&!screen.hidden&&!screen.contains(event.target)&&!event.target.closest?.('[data-cloud-login],[data-cloud-loading],[data-cloud-notice]')){event.preventDefault();event.stopImmediatePropagation();}};
  const blockedEvents=['pointerdown','pointerup','click','keydown'];
  blockedEvents.forEach(type=>window.addEventListener(type,blockGame,{capture:true,passive:false}));
  const message=screen.querySelector('[data-boot-message]');
  // Rico Robot, King animado ou o de antes (aba Escolhas): só as imagens do escolhido seguram a abertura. Com menos movimento ligado no aparelho, no lugar do King animado entra o de antes.
  const raiz=document.documentElement;let rei='rico',reiDesde=0;
  try{const q=localStorage.getItem('kingRico.teste.personagem');if(q==='antes'||q==='animado')rei=q;}catch{}
  if(rei==='animado'&&matchMedia('(prefers-reduced-motion: reduce)').matches)rei='antes';raiz.dataset.king=rei;
  // Esta regra entra já aqui: o estilo do jogo pode chegar depois do King, e as imagens do de antes, à vista, baixariam à toa.
  document.head.insertAdjacentHTML('beforeend','<style>:is([data-king=animado],[data-king=rico]) [data-king-player] [data-k=body]{display:none}</style>');
  const doOutro={rico:/\/king-rico\/violet-v4\/|\/roda-king\b/,animado:/\/king-rico\/violet-v4\/|\/roda-rico-/,antes:/\/roda-(king|rico)\b/}[rei],art=JSON.parse(document.getElementById('kr-essential-art')?.textContent||'[]').filter(src=>!doOutro.test(src));
  const loadImage=src=>new Promise((resolve,reject)=>{
    const img=new Image(),deadline=setTimeout(()=>reject(new Error('Image timeout')),90000);
    img.onload=async()=>{try{await img.decode();clearTimeout(deadline);resolve();}catch(e){clearTimeout(deadline);reject(e);}};
    img.onerror=()=>{clearTimeout(deadline);reject(new Error('Image missing'));};img.src=src;
  });
  const doParque=/\/roda-(circus|horse|carousel|cover-circus|sparks)/,parque=art.filter(src=>doParque.test(src));let cena=parque;
  try{cena=JSON.parse(localStorage.getItem('kingRico.teste.cena'))||parque;}catch{}
  setTimeout(()=>cena.slice(1).forEach(src=>{new Image().src=src;}));
  Promise.all([...art.filter(src=>!doParque.test(src)).map(loadImage),loadImage(cena[0]).catch(()=>loadImage(parque[0])),document.fonts.load('800 19px "Baloo 2"')]).then(()=>{artReady=true;check();}).catch(()=>{
    artFailed=true;message.textContent='Não foi possível carregar as imagens do jogo.';retry.hidden=false;if(!screen.hidden)retry.focus();check();
  });
  const shown=selector=>{
    const element=document.querySelector(selector);
    return element && !element.hidden && getComputedStyle(element).display!=='none';
  };
  function dismiss() {
    if(dismissed)return;
    dismissed=true;clearInterval(poll);clearTimeout(slow);observer.disconnect();
    blockedEvents.forEach(type=>window.removeEventListener(type,blockGame,true));
    screen.setAttribute('data-leaving','');
    setTimeout(()=>screen.remove(),200);
  }
  function check() {
    if(dismissed)return;
    // Login and recovery keep their existing controls, identity and error behavior.
    if(shown('[data-cloud-login]') || shown('[data-cloud-retry]')) {if(!screen.hidden)screen.hidden=true;return;}
    if(screen.hidden)screen.hidden=false;
    const cloud=window.KingRicoCloud;
    if(!cloud || cloud.enabled && !cloud.player)return;
    if(!artReady||artFailed)return;
    const mounted=game==='home'
      ? document.querySelector('[data-screen-label="Parque"],[data-screen-label="Home"]')
      : hooks[game] ? window[hooks[game]] : document.querySelector('[data-screen-label],#game');
    if(game==='fingo' && mounted && !mounted.state?.artReady && !mounted.state?.artError)return;
    if(game==='penalty'&&(!window.Pen3D?.kMat||window.Pen3D?.state!=='ready'))return;
    if(game==='clown'&&!window.ClownBall?.texs)return;
    if(game==='bounce'&&!window.Bounce3D?.scene)return;
    if(game==='circus'&&!mounted?.state?.ready)return;
    // O King aparece junto com a tela: o animado já ligado, ou as imagens do de antes prontas. Em internet lenta ele chegava depois dela. A tela não espera por ele mais que quatro segundos.
    const poses=game==='circus'&&!window.KingRico?.motor&&[...document.querySelectorAll('[data-king-player] [data-f]')];
    if(poses&&!(poses.length&&poses.every(n=>n.complete))&&(reiDesde||=Date.now())+4000>Date.now())return;
    if(mounted && !paint)paint=requestAnimationFrame(()=>requestAnimationFrame(dismiss));
  }
  retry.addEventListener('click',()=>location.reload());
  // A missing image cannot keep the game blocked.
  screen.querySelector('img').addEventListener('error',event=>event.currentTarget.hidden=true);
  const observer=new MutationObserver(check);
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','style']});
  const poll=setInterval(check,100);
  const slow=setTimeout(()=>{
    if(dismissed)return;
    if(!artFailed)message.textContent='Está demorando mais que o esperado.';
    retry.hidden=false;
    if(!screen.hidden)retry.focus();
  },15000);
  check();
})();
