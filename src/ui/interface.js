import { achievements,benefits,discount,items,opening,ranks,stages,terms } from '../data/content.js'
const $=(root,selector)=>root.querySelector(selector)
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(command,label,extra='')=>'<button type="button" data-action="'+command+'" '+extra+'>'+label+'</button>'
const status={issued:'발급 완료',refused:'거절',withdrawn:'자진 종료',interrupted:'중단',deferred:'나중에 방문'}
const format=n=>Number(n).toLocaleString('ko-KR')
export function createUI(root,actions){
 root.innerHTML='<div class="vignette"></div><div id="hud" hidden><div class="hud-left"></div><div class="hud-right"></div><div class="hud-stats"></div><div class="hud-wallet"></div><div class="crosshair"></div><div class="prompt" hidden></div><div class="key-help"><kbd>W A S D</kbd> 이동 <kbd>E</kbd> 상호작용 <kbd>Tab</kbd> 수첩 <kbd>Esc</kbd> 일시 정지</div></div><div id="fps" hidden></div><div id="overlay"></div><div id="dialogue" hidden></div><div id="toast" aria-live="polite"></div><div id="flash"></div>'
 const hud=$(root,'#hud'), overlay=$(root,'#overlay'), dialogue=$(root,'#dialogue'),fps=$(root,'#fps')
 const toastRoot=$(root,'#toast')
 root.addEventListener('click',event=>{
  const command=event.target.closest('[data-action]')?.dataset.action
  if(command)actions.command(command)
 })
 root.addEventListener('input',event=>{
  const el=event.target
  if(el.dataset.setting)actions.setting(el.dataset.setting,el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value)
  if(el.type==='range'&&el.nextElementSibling)el.nextElementSibling.textContent=el.value
 })
 function menu(p){
  overlay.hidden=false;overlay.className='title-screen'
  overlay.innerHTML='<main class="title-content"><header class="brand"><span class="brand-icon">S</span><span>현장 영업 시뮬레이션</span></header><h1>영업사원<br><em>시뮬레이터</em></h1><p class="english-title">SALES SIMULATOR</p><div class="menu-actions">'+
   button('continue','<span>이어하기</span><span>↗</span>',p.hasGame?'class="primary"':'disabled')+
   button('new','<span>새 게임</span><span>↗</span>',p.hasGame?'':'class="primary"')+
   button('stages','스테이지 선택')+button('shop','업그레이드 상점')+button('records','영업 기록')+button('achievements','업적')+button('settings','설정')+button('help','게임 설명')+
   '</div><p><a href="?face-preview">캐릭터 미리보기</a></p><p class="disclaimer">가상의 창원 용마소방서입니다. 카드 혜택과 발급 조건은 게임 속 가상 설정이며 실제 금융상품 안내가 아닙니다.</p></main><aside class="station-tag"><i></i><span>창원 용마소방서<small>YONGMA FIRE STATION</small></span></aside>'
 }
 function modal(title,body,footer='',wide=false){
  overlay.hidden=false;overlay.className='screen-shade'
  overlay.innerHTML='<section class="modal '+(wide?'wide':'')+'"><header><h2>'+title+'</h2>'+button('back','×','class="close" aria-label="닫기"')+'</header><div class="modal-body">'+body+'</div>'+(footer?'<footer>'+footer+'</footer>':'')+'</section>'
 }
 function hide(){overlay.hidden=true}
 function updateHud(model){
  hud.hidden=!model
  if(!model)return
  const {p,day,stats,location,time,target,interact}=model
  const stage=stages[p.stage], progress=Math.round(day.sales/stage.goal*100)
  const bar=(value,max,color)=>'<div class="bar '+color+'"><i style="width:'+Math.min(100,Math.max(0,100*value/max))+'%"></i></div>'
  const fields=[['체력',stats.energy,100,'green'],['멘탈',stats.mental,p.items.mental?125:100,'gold'],['집중력',stats.focus,100,'blue']]
  const views=[
   ['.hud-left','<div class="eyebrow">스테이지 '+(p.stage+1)+' / 10</div><strong>'+stage.name+'</strong><small>'+ranks[p.rank]+' <b>·</b> '+location+'</small>'],
   ['.hud-right','<div class="eyebrow">현장 시간 <b>'+time+'</b></div><div class="sales-count"><b>'+day.sales+'</b> / '+stage.goal+'</div>'+bar(day.sales,stage.goal,'gold')+'<small>목표 달성 '+progress+'%</small>'],
   ['.hud-stats',fields.map(([title,value,max,color])=>'<div><span>'+title+' <b>'+Math.round(value)+'</b></span>'+bar(value,max,color)+'</div>').join('')],
   ['.hud-wallet','<span>보유 재화 <b>'+format(p.cash)+' G</b></span><span>경험치 <b>'+format(p.xp)+' XP</b></span><small>보유 장비 '+Object.values(p.items).filter(Boolean).length+'개</small>']
  ]
  for(const [key,html] of views){const element=$(hud,key);if(element.dataset.last!==html){element.innerHTML=html;element.dataset.last=html}}
  const prompt=$(hud,'.prompt')
  prompt.hidden=!(target||interact)
  if(!prompt.hidden)prompt.innerHTML='<kbd>E</kbd> '+escape(target?target.name+' · '+target.rank:interact.label)
 }
 function showDialogue(session,settings){
  dialogue.hidden=!session
  hud.classList.toggle('talking',!!session)
  if(!session)return
  const {state}=session,n=state.npc
  const subtitles=settings.subtitles||!settings.tts||!window.speechSynthesis?.getVoices().some(v=>v.lang.startsWith('ko'))||state.page==='result'
  const line=state.pending?'잠시 생각하는 중…':subtitles?state.line:''
  dialogue.innerHTML='<article><div class="dialogue-head"><div><strong>'+n.name+'</strong><span>'+n.rank+' · '+n.activity+'</span></div><div class="customer-status">신뢰 '+n.trust+' <b>·</b> 관심 '+n.interest+' <b>·</b> 인내 '+n.patience+'</div></div>'+
   '<blockquote aria-live="polite">'+escape(line)+'</blockquote>'+(state.player&&subtitles?'<p class="spoken">'+escape(state.player)+'</p>':'')+
   (state.evaluation&&!state.pending?'<div class="evaluation"><strong>'+state.evaluation.grade+' 등급</strong><span>'+state.evaluation.score+'점 · +'+state.evaluation.xp+' XP · +'+state.evaluation.cash+' G</span><div class="rubric">'+Object.entries(state.evaluation.parts).map(([label,value])=>'<span>'+label+' <b>'+value+'</b></span>').join('')+'</div></div>':'')+
   '<div class="choices">'+session.options().map((o,i)=>button('choice:'+i,'<kbd>'+(i+1)+'</kbd><span>'+escape(o.label)+'</span>',state.pending?'disabled':'')).join('')+'</div></article>'
 }
 function toast(title,description='',color=''){
  const element=document.createElement('div');element.className='notice '+color
  element.innerHTML='<strong>'+escape(title)+'</strong>'+(description?'<small>'+escape(description)+'</small>':'')
  toastRoot.prepend(element)
  while(toastRoot.children.length>4)toastRoot.lastChild.remove()
  setTimeout(()=>element.remove(),4100)
 }
 function flash(type){
  const el=$(root,'#flash');el.className='';void el.offsetWidth;el.className=type
 }
 const tab=(name,title,selected)=>button('tab:'+name,title,selected===name?'class="selected"':'')
 const table=(columns,rows)=>'<div class="table-wrap"><table><thead><tr>'+columns.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 const conditions=()=>'<div class="condition-card"><h3>굿데이 카드 · 게임 속 조건</h3><p>'+terms+'</p></div>'+table(['생활 혜택','가상 할인'],Object.values(benefits).map(([name],i)=>[name,i===0?'리터당 60원':'10%']))+table(['현금 캐시백 조건','일회 지급액'],[['이번 달 40만원 사용','7만원'],['관리비 연결 별도 동의','추가 2만원'],['도시가스 연결 별도 동의','추가 2만원'],['세 조건 모두 충족','총 11만원']])
 const help=()=>'<p>창원에서 온 국민카드 인턴으로 소방서에서 동의한 고객의 카드 발급 실적을 쌓으세요.</p>'+table(['조작','기능'],[['W A S D','이동'],['마우스','시점 이동'],['Shift / Space','달리기 / 점프'],['E','고객·문·가구 상호작용'],['1–4 또는 클릭','대화 선택'],['Tab / Esc','영업 수첩 / 일시 정지']])+'<p>운전이나 소비 습관을 물어본 뒤 맞춤 혜택과 조건을 설명하세요. 목표를 채우면 일시 정지 메뉴나 주차장 차량에서 조기 퇴근할 수 있습니다.</p>'
 function notebook(p,day,section){
  const tabs='<nav>'+[['terms','혜택과 조건'],['script','전체 영업 멘트'],['people','고객 기록'],['messages','팀장 연락']].map(([key,title])=>tab(key,title,section)).join('')+'</nav>'
  let content=''
  if(section==='terms')content=conditions()
  if(section==='script')content=[opening,...Object.values(benefits).map(b=>b[1]),discount,terms,'그리고 네 번째. 살려주세요.'].map(s=>'<p class="script">'+s+'</p>').join('')
  if(section==='people')content=day.logs.length?day.logs.slice().reverse().map(log=>'<details><summary>'+escape(log.name)+' · '+(status[log.outcome]||'상담 중')+' <span>'+escape([benefits[log.revealed.preference]?.[0],log.revealed.cashback?'현금 캐시백':null].filter(Boolean).join(' · ')||'?')+'</span></summary><p>운전 '+escape(log.revealed.drive||'?')+' · 커피 '+escape(log.revealed.coffee||'?')+' · 외식 '+escape(log.revealed.dining||'?')+' · 마트 '+escape(log.revealed.mart||'?')+' · 주거 '+escape(log.revealed.home||'?')+' · 기존 카드 '+escape(log.revealed.cards??'?')+'장</p><p>통신비 '+escape(log.revealed.phone??'?')+' · 흡연 '+(log.revealed.smoke===undefined?'?':log.revealed.smoke?'예':'아니오')+'</p>'+log.notes.map(note=>'<p>'+escape(note)+'</p>').join('')+'</details>').join(''):'<p>오늘 상담한 고객이 기록됩니다.</p>'
  if(section==='messages')content=day.messages.slice().reverse().map(m=>'<p class="script">'+escape(m)+'</p>').join('')
  modal('영업 수첩','<div class="summary-strip">스테이지 '+(p.stage+1)+' / 10 <b>'+day.sales+' / '+stages[p.stage].goal+'건</b></div>'+tabs+content,'',true)
 }
 function settings(p){
  const s=p.settings
  const sliders=[['volume','전체 볼륨',0,1,.05],['music','배경음악 볼륨',0,1,.05],['sfx','효과음 볼륨',0,1,.05],['voice','음성 볼륨',0,1,.05],['dialogueSpeed','대화 응답 속도',.65,2,.05],['sensitivity','마우스 감도',.25,2.5,.05],['fov','시야각 FOV',50,100,1]]
  const toggles=[['shadows','그림자'],['bob','카메라 흔들림'],['fps','FPS 표시'],['subtitles','자막 표시'],['tts','한국어 대사 음성']]
  modal('설정',sliders.map(([key,name,min,max,step])=>'<label class="setting">'+name+'<input data-setting="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[key]+'"><output>'+s[key]+'</output></label>').join('')+
   '<label class="setting">그래픽 품질<select data-setting="quality">'+[['low','저사양'],['medium','보통'],['high','높음'],['ultra','매우 높음']].map(([v,l])=>'<option value="'+v+'" '+(v===s.quality?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
   toggles.map(([key,name])=>'<label class="setting">'+name+'<input type="checkbox" data-setting="'+key+'" '+(s[key]?'checked':'')+'></label>').join(''),button('fullscreen','전체 화면 전환')+button('reset','저장 데이터 초기화','class="danger"'))
 }
 function shop(p){
  modal('업그레이드 상점','<div class="summary-strip">영업 장비와 교육 <b>'+format(p.cash)+' G</b></div><div class="shop-grid">'+items.map(([id,name,cost,description,rank])=>{
   const consumable=id==='coffee'||id==='energy'
   const bought=!consumable&&p.items[id],locked=p.rank<rank,poor=p.cash<cost
   const stock=consumable?p.items[id]||0:0
   const use=stock?button('item:'+id,stock+'개 보유 · 사용',p.day?'class="buy"':'class="buy" disabled'):''
   return '<div class="shop-card"><h3>'+name+'</h3><p>'+description+'</p>'+button('buy:'+id,bought?'보유 중':locked?ranks[rank]+'부터':format(cost)+' G 구매',(bought||locked||poor?'disabled':'')+' class="buy"')+use+'</div>'
  }).join('')+'</div>','',true)
 }
 function records(p){
  modal('영업 기록','<div class="summary-strip">'+ranks[p.rank]+' <b>누적 '+p.sales+'건</b></div>'+(p.records.length?table(['스테이지','성공 / 목표','등급','경험치','재화'],p.records.slice().reverse().map(r=>[r.stage+1+' · '+stages[r.stage].name,r.sales+' / '+r.goal,r.grade,'+'+r.xp,'+'+r.cash])):'<p>하루를 마감하면 결과가 기록됩니다.</p>'),' ',true)
 }
 function report(p,r){
  const rows=[
   ['목표 실적',r.goal+'건'],['실제 실적',r.sales+'건'],['목표 달성률',r.rate+'%'],['만난 고객',r.met+'명'],['발급 성공',r.sales+'명'],['거절 고객',r.refused+'명'],['영업 성공률',r.successRate+'%'],['평균 대화 시간',r.average+'초'],['가장 효과적인 멘트',escape(r.bestLine||'—')],['가장 관심 높은 혜택',escape(r.benefit||'—')],['오늘의 영업 평가',r.score+'점'],['획득 경험치','+'+r.xp+' XP'],['획득 재화','+'+r.cash+' G']]
  const action=r.cleared?(r.stage===9?'':button('advance','다음 스테이지','class="primary"')):button('retry','스테이지 다시 도전','class="primary"')
  modal('일일 실적 보고서','<div class="report-banner"><strong>'+r.grade+'</strong><div><h3>'+stages[r.stage].name+'</h3><p>'+escape(r.comment)+'</p></div></div>'+table(['항목','결과'],rows),action+button('shop','상점')+button('save','게임 저장')+button('menu','메인 메뉴'),true)
 }
 function show(which,p,day,section,reportData,returnTo){
  if(which==='menu')menu(p)
  else if(which==='pause')modal('일시 정지','<div class="summary-strip">'+stages[p.stage].name+' <b>'+day.sales+' / '+stages[p.stage].goal+'건</b></div><div class="pause-actions">'+button('resume','게임 계속','class="primary"')+button('notebook','영업 수첩')+button('shop','업그레이드 상점')+button('settings','설정')+button('menu','메인 메뉴')+button('finish','일일 결산',day.sales>=stages[p.stage].goal?'':'disabled')+'</div>')
  else if(which==='notebook')notebook(p,day,section)
  else if(which==='shop')shop(p)
  else if(which==='settings')settings(p)
  else if(which==='report')report(p,reportData)
  else if(which==='help')modal('게임 설명',help())
  else if(which==='records')records(p)
  else if(which==='confirmNew')modal('새 게임','<p>현재 영업 진행과 실적을 초기화하고 첫 출근부터 시작합니다.</p>',button('cancel','취소')+button('startNew','새 게임 시작','class="danger"'))
  else if(which==='confirmReset')modal('저장 데이터 초기화','<p>모든 영업 기록과 설정을 지웁니다.</p>',button('cancel','취소')+button('erase','초기화','class="danger"'))
  else if(which==='stages')modal('스테이지 선택','<div class="stage-list">'+stages.map((s,i)=>button('stage:'+i,'<kbd>'+String(i+1).padStart(2,'0')+'</kbd><span>'+s.name+'</span><small>목표 '+s.goal+'건</small>',i>p.unlocked?'disabled':'')).join('')+'</div>')
  else if(which==='achievements')modal('업적','<div class="summary-strip">달성 <b>'+p.achievements.length+' / '+achievements.length+'</b></div><div class="shop-grid">'+achievements.map(([key,name])=>'<div class="shop-card '+(p.achievements.includes(key)?'earned':'')+'"><h3>'+name+'</h3><p>'+(p.achievements.includes(key)?'✓ 달성':'미달성')+' · 30 G</p></div>').join('')+'</div>')
  else if(which==='brief')modal(stages[p.stage].name,'<div class="summary-strip">스테이지 '+(p.stage+1)+' <b>목표 '+stages[p.stage].goal+'건</b></div><p class="script">'+stages[p.stage].story+'</p><p><kbd>W A S D</kbd> 이동 <kbd>E</kbd> 대화 <kbd>Tab</kbd> 수첩</p>',button('resume','영업 시작','class="primary"'))
  else hide()
  if(returnTo==='playing'&&which==='notebook')$(overlay,'.close').setAttribute('aria-label','수첩 닫고 게임 계속')
 }
 function confirmStage(index){
  modal('스테이지 전환','<p>오늘의 영업을 마치고 '+stages[index].name+'부터 새 영업일을 시작합니다. 현재 상담으로 얻은 누적 실적, 재화와 경험치는 보관됩니다.</p>',button('cancel','취소')+button('switchStage:'+index,'스테이지 시작','class="primary"'))
 }
 return {show,hide,updateHud,showDialogue,toast,flash,fps,confirmStage}
}
