// Run with: node tests/ui-check.mjs > /tmp/mofu-ui.html
// Open the generated file in a browser. It uses an isolated copy of the game
// with no access to the player's saves, audio or vibration.
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
 .replaceAll('localStorage.','testStore.')
 .replace("'vibrate'in navigator","window.testVibrate")
 .replace('<script>', '<script>const testStore={getItem(){return null},setItem(){}};')
 .replace('navigator.vibrate?.(14)', 'void 0')
 .replace('function sound(action){','function sound(action){return;');
// This scenario uses only the isolated, in-memory save in the generated test page.
function runGameTests(){
 const assert=(ok,reason)=>{if(!ok)throw Error(reason)};
 const language=pref.lang;
 const map=(i)=>modal.querySelector('[data-level="'+i+'"]');
 const openMap=()=>$('browse').click();
 assert(onHome()&&frontier()===0&&lv===0,'first visit');
 openMap();map(1).click();assert(modal.open&&onHome(),'locked tile');map(0).click();
 enter(9);start(19);assert(lv===0,'direct locked entry');
 place(0,opts[0][0][0]);const first=at[0].id;
 for(const i of [(language+1)%3,language]){
  $('gear').click();const pick=modal.querySelector('[data-pref="lang"]');
  pick.selectedIndex=i;pick.dispatchEvent(new Event('change'));
  assert(pref.lang===i&&at[0].id===first,'switch on board');
  modal.querySelector('.close').click()
 }
 $('backHome').click();$('go').click();
 assert(at[0].id===first,'resume');
 $('undo').click();assert(!at[0],'undo after returning');
 pref.motion=false;
 for(let i=0;i<50;i++){
  if(language===2)assert(!/[\u4e00-\u9fff]/.test($('game').innerText),'untranslated gameplay');
  assert(lv===i&&frontier()===i,'wrong level '+i);
  const chapter=Math.floor(i/10);
  assert(+document.body.dataset.scene===worlds[chapter],'chapter scene '+i);
  assert(skin===1+Math.floor(i/5),'material '+i);
  $('levels').click();
  assert(map(i).classList.contains('active')&&!map(i).disabled,'current tile');
  if(i%10)assert(map(i-1).classList.contains('check')&&!map(i-1).disabled,'cleared tile');
  if(i%10<9)assert(map(i+1).classList.contains('lock')&&map(i+1).disabled,'future tile');
  map(i).click();
  assert(!!special===(i>=20)&&!$('flip').hidden===(i>=20&&i<30),'rules '+i);
  const order=parts.map((_,j)=>j);
  if(secrets[i]){
   const mark=key(secrets[i][1]),j=opts.findIndex(forms=>forms[0][0].c.some(p=>key(p)===mark));
   assert(j>=0,'unreachable star');order.unshift(...order.splice(j,1))
  }
  if(special){
   $('tip').click();assert(modal.open,'rule sheet');
   if(language===2)assert(!/[\u4e00-\u9fff]/.test(modal.innerText),'untranslated rules');
   modal.querySelector('.close').click();
   if(special.pipes){
    const canonical=opts.map(a=>a[0][0]);assert(icingOK(canonical),'broken solution');
    assert(opts.some((forms,j)=>forms.flat().some(m=>canonical.some((v,k)=>j!==k&&!(m.mask&v.mask)&&!icingOK([m,v])))),'no blocked seam')
   }
   if(special.duo)assert(special.duo.length===2,'two outlines');
   if(special.links){
    const j=special.links[0],m=opts[j][0][0];
    assert(m.shadow&&m.area.length===2*m.c.length,'shadow area');
    place(j,m);assert(board.querySelector('[data-twin]'),'shadow missing');
    take(j);assert(!at[j],'linked pickup');$('undo').click();assert(at[j]===m,'linked undo');$('undo').click()
   }
  }
  for(const j of order){
   if(turn[j]>=6){select(j);$('flip').click();assert(turn[j]<6,'flip')}
   if(turn[j]){if(sel!==j)select(j);for(let k=0;k<6&&turn[j];k++)$('rotate').click()}
   assert(!turn[j],'rotation');place(j,opts[j][0][0]);assert(at[j],'placement')
  }
  clearTimeout(winTimer);celebrate();
  if(language===2)assert(!/[\u4e00-\u9fff]/.test(win.innerText),'untranslated result');
  assert(win.open&&save.solved.length===i+1,'win '+i);
  if(secrets[i]){
   assert($('reveal')&&!save.stars[i].earned,'hidden unlock');
   $('reveal').click();assert(bonus&&parts.length===4,'extension');
   place(0,opts[0][0][0]);$('backHome').click();$('total').click();
   assert(modal.querySelectorAll('[data-secret]').length===4,'album');
   modal.querySelector('[data-secret="'+i+'"]').click();
   assert(bonus&&at[0]?.home,'saved extension');
   for(let k=0;k<10&&!at.every(Boolean);k++)$('hint').click();
   clearTimeout(winTimer);celebrate();
   assert(win.open&&save.stars[i].earned&&frontier()===i+1&&save.solved.length===i+1,'optional achievement');
  }
  if(i===0||i%10===9){
   $('winHome').click();assert(onHome(),'win to home');
   if(i<49){openMap();assert(!!map(i+1),'next chapter');map(i+1).click()}
  }else $('next').click()
 }
 assert(frontier()===-1&&levels.every((_,i)=>unlocked(i)),'complete');
 const old=build(31,false,true).moves[0][0][0];
 save.runs[31]={classic:true,turn:[0],at:[old.id]};enter(31);
 assert(classic&&!special&&at[0]?.home,'old game kept');
 start(31,true);assert(special.duo&&!classic,'new rules on replay');home();
 openMap();map(0).click();assert(lv===0&&!at.some(Boolean),'replay');
 save.solved=[0,2,24];save.lv=30;save.runs[30]={at:['saved']};
 assert(resume()===1&&unlocked(2)&&!unlocked(3)&&!unlocked(30),'old progress');
 home();assert(save.runs[30].at[0]==='saved','locked save lost');
 $('gear').click();$('reset').click();
 if(language===2)assert(!/[\u4e00-\u9fff]/.test(modal.innerText),'untranslated confirmation');
 $('yes').click();
 assert(onHome()&&lv===0&&frontier()===0&&!unlocked(1)&&!save.solved.length&&!Object.keys(save.stars).length,'reset');
}

const source=JSON.stringify(html.replace('</script>', ';window.review=n=>{save.solved=levels.map((_,i)=>i);enter(n)};'+runGameTests.toString().replace('function runGameTests','window.runGameTests=function')+'</script>')).replaceAll('<','\\u003c');
console.log(`<!doctype html><meta charset="utf-8"><title>绒绒拼图 · 布局检查</title>
<style>body{font:16px system-ui;background:#dfe6ef}iframe{border:0}pre{white-space:pre-wrap}#sample{display:flex;gap:12px}#bench{position:absolute;left:-5000px}</style>
<p id="summary">Checking…</p><pre></pre><div id="sample"></div><div id="bench"></div>
<script>const source=${source};(${run.toString()})();</script>`);
async function run(){
 const sizes=[[320,568],[360,640],[375,667],[390,844],[393,852],[430,932],[768,1024],[1024,768],[1366,900],[568,320],[844,390],[932,430]];
 const errors=[],report=document.querySelector('pre'),summary=document.querySelector('#summary');
 let checks=0,scenarios=0,context='',worst=0;
 function check(ok,label){checks++;if(!ok)errors.push(context+' '+label)}
 function near(a,b,label){check(Math.abs(a-b)<.55,label+' '+a+' vs '+b)}
 const box=e=>e.getBoundingClientRect(),x=e=>box(e).left+box(e).width/2,y=e=>box(e).top+box(e).height/2;
 async function openGame(w,h,sample=false){
  const f=document.createElement('iframe');
  f.width=w;f.height=h;
  const ready=new Promise(resolve=>f.onload=resolve);
  f.srcdoc=source;
  document.querySelector(sample?'#sample':'#bench').append(f);
  await ready;await f.contentDocument.fonts.ready;
  return f
 }
 try{
  const frame=await openGame(390,844),d=frame.contentDocument,win=frame.contentWindow;
  const find=s=>d.querySelector(s),all=s=>Array.from(d.querySelectorAll(s));
  function fit(el,name){check(el.scrollWidth<=el.clientWidth+1,name+' horizontal overflow')}
  function centered(el,child){
   worst=Math.max(worst,Math.abs(x(el)-x(child)),Math.abs(y(el)-y(child)));
   near(x(el),x(child),el.id+' icon X');near(y(el),y(child),el.id+' icon Y')
  }
  function panel(id,vib){
   find("#"+id).focus();
   find('#'+id).click();
   const modal=find('#modal'),heading=find('.modal-head h2'),close=find('.close'),body=find('.modal-content');
   check(d.activeElement===heading,'heading focus');
   const lines=all('.line');
   check(lines.length===(id==='dress'?3:vib?7:6),'row count');
   check(modal.open,id+' open');fit(body,id);fit(modal,id);
   near(x(modal),x(heading),id+' heading');near(y(heading),y(close),'close Y');centered(close,close.querySelector('svg'));
   check(box(heading).right<=box(close).left,'heading overlaps close');
   check(box(modal).top>=0&&box(modal).bottom<=win.innerHeight,'panel clipped');
   near(x(modal),x(body),'content centre');
   const area=box(find('.options')),foot=box(find('.pair,.single'));
   near(box(close).right,area.right,'close and fields right');
   near(foot.left,area.left,'actions left');near(foot.right,area.right,'actions right');
   for(const row of all('.line')){
    fit(row,'row');
    const label=row.querySelector('.label'),field=row.lastElementChild;
    near(box(label).left,area.left,'label left');near(box(field).right,area.right,'field right');
    if(box(label).bottom>box(field).top){
     near(y(label),y(field),'label / control Y');
     check(box(label).right<=box(field).left,'label collision')
    }
    if(field.classList.contains('field')){
     const a=field.querySelector('select');
     if(a.dataset.pref==='lang'){
      check(a.options.length===3,'language list');
      check(a.selectedOptions[0].text===field.querySelector('.value').textContent,'language text');
      continue;
     }
     for(let j=0;j<a.options.length;j++){
      a.selectedIndex=j;a.dispatchEvent(new win.Event('change'));
      const t=field.querySelector('.value');fit(t,'choice');near(y(t),y(field.querySelector('svg')),'select arrow');
      check(t.textContent===a.options[j].textContent,'stale choice');
      check(box(t).right<box(field.querySelector('svg')).left,'overlap')
     }
     const top=body.scrollTop;
     a.focus({preventScroll:true});
     a.selectedIndex=0;a.dispatchEvent(new win.Event('change'));check(d.activeElement===a&&body.scrollTop===top,'lost selection focus')
    }
    if(field.classList.contains('switch')){
     const track=field.querySelector('.track');centered(field,track);
     const before=field.getAttribute('aria-checked');field.click();
     check(field.getAttribute('aria-checked')!==before,'toggle');centered(field,track);field.click()
    }
   }
   for(const e of all('#modal button,#modal select,#modal input')){
    fit(e,'control');check(box(e).height>=43.5&&box(e).width>=43.5,'small control '+(e.id||e.className))
   }
   if(id==='gear'){
    for(const v of [0,9,56,100]){
     const el=find('#vol');el.value=v;el.dispatchEvent(new win.Event('input'));
     const val=find('#num');fit(val,'volume');near(y(el),y(val),'volume Y');near(box(val).right,area.right,'percent right')
    }
    const a=box(find('#guide')),b=box(find('#look'));
    near(a.width,b.width,'action widths');near(a.height,b.height,'action heights')
   }
   const r=[box(modal).width,box(modal).top,y(heading),box(close).right,foot.top,...lines.slice(-3).map(y)];
   body.scrollTop=body.scrollHeight;
   check(box(find('.notes')).bottom<=box(body).bottom+1,'unreachable footer');
   close.click();check(!modal.open,'close');check(d.activeElement===find('#'+id),'focus return');return r
  }
  for(const lang of [0,1,2]){
   find('#gear').click();
   const picker=find('[data-pref="lang"]');picker.selectedIndex=lang;picker.dispatchEvent(new win.Event('change'));
   check(d.documentElement.lang===['zh-CN','ja','en'][lang],'switch language');
   find('.close').click();
  for(const [w,h] of sizes){
   frame.width=w;frame.height=h;
   await new Promise(requestAnimationFrame);
   for(const scale of [100,125,200])for(const vib of [false,true]){
    context=[lang,w,h,scale,vib].join('/');scenarios++;
    summary.textContent='Checking '+context+' ('+errors.length+' failures)';
    d.documentElement.style.fontSize=scale+'%';win.testVibrate=vib;
    const foyer=find('#foyer'),go=find('#go'),browse=find('#browse');
    fit(d.documentElement,'home');fit(go,'play label');fit(browse,'browse');
    check(box(find('#brand')).width<=frame.width,'logo');
    check(box(find('#brand')).bottom<=box(find('#friends')).top+1,'logo overlap');
    near(x(go),x(browse),'home buttons X');near(box(go).width,box(browse).width,'home button width');
    check(box(go).bottom+8<=box(browse).top,'home buttons overlap');
    check(box(find('header')).bottom<=box(foyer).top+1,'header overlap');
    check(box(find('#total')).right<=box(find('nav')).left,'progress overlap');
    check(box(browse).bottom<=win.innerHeight+1,'browse offscreen');
    near(y(find('#total')),y(find('#gear')),'header Y');
    near(x(find('#friends')),x(find('#brand')),'title X');
    if(!vib&&scale===100){
     browse.click();
     for(let k=0;k<5;k++){
      find('[data-ch="'+k+'"]').click();
      const tiles=all('.tile'),tabs=all('[data-ch]'),map=find('.map');
      check(tiles.length===10&&tabs.length===5,'map length');
      fit(find('.modal-content'),'map body');fit(map,'map');
      near(x(map),x(find('.mapBanner strong')),'chapter heading X');
      for(const [i,el] of tiles.entries()){
       check(el.disabled===(k*10+i!==0),'lock');
       near(y(el),y(tiles[2*Math.floor(i/2)]),'tile row');
       near(x(el),x(tiles[i%2]),'tile column');
       near(x(el),x(el.querySelector('span')),'tile label X');
       for(const child of el.children)near(y(el),y(child),'tile content Y')
       fit(el,'tile');fit(el.querySelector('span'),'tile name');
       check(box(el).height>=44,'tile height')
      }
      for(const t of tabs){fit(t,'tab');check(box(t).width>=44&&box(t).height>=44,'tab target');near(x(t),x(t.querySelector('svg')),'tab X')}
      find('.modal-content').scrollTop=0;
     }
     find('.close').click()
    }
    go.click();check(!d.body.classList.contains('lobby'),'enter game');
    const buttons=all('nav .round');
    fit(d.documentElement,'game');
    for(const button of all('#actions button:not([hidden])')){
     if(box(button).width)fit(button,'action '+button.id)
    }
    check(box(find('#actions')).bottom<=box(find('#game')).bottom+1,'actions clipped');
    check(box(find('nav')).bottom<=box(find('#stage')).top||box(find('nav')).left>box(find('#stage')).right,'controls overlap board');
    for(const el of buttons){
     centered(el,el.querySelector('svg'));near(y(el),y(buttons[0]),'nav Y');
     near(box(el).height,box(el).width,'circle');check(box(el).height>=44,'small header control')
    }
    check(box(find('#backHome')).right<=box(find('nav')).left,'home button collision');
    find('#mute').click();centered(buttons[0],buttons[0].querySelector('svg'));find('#mute').click();
    const a=panel('dress',vib),b=panel('gear',vib);
    if(scale<=125)a.forEach((v,i)=>near(v,b[i],'panels '+i));
    for(const group of ['#levels','#gear']){
     find(group).click();
     if(group==='#gear')find('#guide').click();
     if(lang===2)check(!/[\u4e00-\u9fff]/.test(find('#modal').innerText),'English dialog');
     fit(find('.modal-content'),group);find('.close').click()
    }
    find('#backHome').click();check(d.body.classList.contains('lobby'),'return home');
   }
  }
  }
  context='progress';
  for(let lang=0;lang<3;lang++){
  const trial=await openGame(390,844);
  const doc=trial.contentDocument;
  doc.getElementById('gear').click();
  const pick=doc.querySelector('[data-pref="lang"]');pick.selectedIndex=lang;pick.dispatchEvent(new trial.contentWindow.Event('change'));
  doc.querySelector('.close').click();
  trial.contentWindow.runGameTests();
  for(const [w,h] of sizes){
   trial.width=w;trial.height=h;await new Promise(requestAnimationFrame);
   for(const n of [20,29,39,44,49]){
    context='mode/'+[lang,w,h,n+1].join('/');
    trial.contentWindow.review(n);
    const actions=doc.getElementById('actions'),tip=doc.getElementById('tip');
    fit(actions,'mode buttons');fit(tip,'mode tip');
    for(const b of actions.querySelectorAll('button:not([hidden])'))fit(b,'mode '+b.id);
    check(box(actions).bottom<=h+1,'actions offscreen');
    check(box(tip).bottom<=box(doc.getElementById('stage')).bottom,'rules clipped');
    check(box(tip).top>=box(doc.getElementById('board')).bottom-2,'board and tip overlap')
   }
  }
  trial.remove()}
  summary.textContent=JSON.stringify({levelsPerLanguage:50,languages:3,scenarios,checks,errors:errors.length,worstIconOffset:worst});
  report.textContent=[...new Set(errors.map(e=>e.split(' ').slice(1,3).join(' '))),...errors.slice(0,90)].join('\n');
  frame.remove();
  for(const mode of ['home','browse','go']){
   const f=await openGame(390,780,true);
   if(mode!=='home')f.contentDocument.getElementById(mode).click()
  }
 }catch(e){summary.textContent='Error '+context+' '+e.message;report.textContent=e.stack}
}
