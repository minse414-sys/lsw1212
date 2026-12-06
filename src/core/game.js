import * as T from 'three'
import { createStation } from '../world/station.js'
import { box } from '../world/models.js'
import { createPlayer } from '../player/controller.js'
import { createCrowd } from '../npc/crowd.js'
import { newCrowdSeed } from '../npc/appearancePresets.js'
import { createDialogue,evaluate } from '../dialogue/session.js'
import { createDirector } from '../events/director.js'
import { createSound } from '../audio/sound.js'
import { achievements,benefits,items,ranks,stages } from '../data/content.js'
import { defaults,erase,load,save,statsDefaults } from '../systems/save.js'
import { createUI } from '../ui/interface.js'
import { replyDelay } from '../npc/behavior.js'

const clamp=(value,max=100)=>Math.max(0,Math.min(max,value))
const percent=(n,d)=>d?Math.round(n/d*100):0

export function createGame(mount,root){
 let p=load()
 const settings={...p.settings}
 const audio=createSound(settings)
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.14
 renderer.domElement.setAttribute('aria-label','창원 용마소방서 3D 화면')
 mount.append(renderer.domElement)
 const scene=new T.Scene(),sky=new T.Color(0xa7bbc0)
 scene.background=sky
 scene.fog=new T.FogExp2(sky,.011)
 const camera=new T.PerspectiveCamera(settings.fov,1,.055,120)
 scene.add(camera)
 const hemi=new T.HemisphereLight(0xe4f2f6,0xa3ab8e,2.0)
 const sun=new T.DirectionalLight(0xffecbf,2.45)
 sun.position.set(-15,27,18)
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:75})
 sun.shadow.bias=-.00048;sun.shadow.normalBias=.033
 const emergency=new T.PointLight(0xff352e,0,13)
 emergency.position.set(-11,2.8,-6)
 const conversationFill=new T.PointLight(0xffeedb,0,3)
 scene.add(hemi,sun,emergency,conversationFill)
 const world=createStation(scene)
 const hand=new T.Group();camera.add(hand);hand.visible=false
 box(hand,.15,-.23,-.53,.15,.17,.41,0x263232)
 box(hand,.15,-.19,-.76,.129,.103,.16,0xcf9d80)
 const player=createPlayer(camera,world,settings,running=>audio.play(running?'run':'step'))
 const crowd=createCrowd(scene,world,(name,speaker,line)=>{
  if(name==='chat')ui.toast(speaker,line)
  else audio.play(name)
 })
 const daylight=new T.Color(0xa7bbc0),evening=new T.Color(0x9b817b)
 const toward=new T.Vector3(),lookDirection=new T.Vector3()
 let view='menu',parents=[],day=p.day,stats=day?.stats||statsDefaults(),session=null,section='terms',report=null,director=null
 let target=null,interact=null,handTime=0,highlight=null,highlightAge=0,alarmTime=0,truckTravel=0,rivalTime=0
 let time=0,last=performance.now(),hudTimer=0,saveTimer=0,fpsTimer=0,frames=0,manualLook=false,lockPending=false
 const ui=createUI(root,{command,setting})
 function saveGame(show=false){
  p.settings={...settings}
  if(day&&view!=='menu'&&view!=='report'&&p.day===day){
   day.stats=stats
   day.position=player.snapshot()
   day.states=Object.fromEntries(crowd.npcs.map(n=>[n.id,{
    trust:n.trust,interest:n.interest,patience:n.patience,willing:n.willing,fatigue:n.fatigue,status:n.status,departed:n.departed,referral:n.referral,groupLead:n.groupLead,temper:n.temper,memory:n.memory
   }]))
  }
  const success=save(p)
  if(show||!success)ui.toast(success?'게임 저장 완료':'저장 공간을 사용할 수 없습니다')
 }
 function timeText(){
  const minute=540+Math.floor(Math.min(1,(day?.elapsed||0)/stages[p.stage].seconds)*540)
  return String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')
 }
 function render(){
  if(view.startsWith('confirmStage:')){
   ui.confirmStage(Number(view.split(':')[1]))
   return
  }
  ui.show(view,p,day,section,report,parents.at(-1))
  ui.showDialogue(view==='dialogue'?session:null,settings)
  if(['menu','stages','records','achievements','help','confirmNew'].includes(view)||!day)ui.updateHud(null)
 }
 function open(next,parent=view){
  parents.push(parent);view=next;player.keys.clear();unlockPointer();render()
 }
 function back(){
  if(view==='report'){goMenu();return}
  if(view==='playing'){open('pause','playing');return}
  if(view==='dialogue'){
   if(session.state.finished)closeDialogue()
   else {session.end();render()}
   return
  }
  const previous=parents.pop()||'menu'
  if(previous==='playing'){resume();return}
  view=previous;render()
 }
 function unlockPointer(){
  lockPending=false
  if(document.pointerLockElement===renderer.domElement)document.exitPointerLock()
 }
 function resume(){
  if(!day)return
  view='playing';parents=[];manualLook=false;player.keys.clear();render()
  if(document.pointerLockElement===renderer.domElement)return
  requestLock()
 }
 function requestLock(){
  if(lockPending||!renderer.domElement.requestPointerLock)return
  try {
   lockPending=true
   const promise=renderer.domElement.requestPointerLock()
   promise?.catch(()=>{lockPending=false;ui.toast('시점 이동','화면에서 마우스 오른쪽 버튼을 누른 채 드래그할 수 있습니다.')})
  }catch{lockPending=false}
 }
 function settingsApply(){
  const ratio=settings.quality==='low'?.75:settings.quality==='ultra'?Math.min(2,devicePixelRatio):settings.quality==='high'?Math.min(1.65,devicePixelRatio):Math.min(1,devicePixelRatio)
  renderer.setPixelRatio(ratio)
  renderer.shadowMap.enabled=settings.shadows&&settings.quality!=='low'
  const shadowSize=settings.quality==='ultra'?2048:1024
  if(sun.shadow.mapSize.x!==shadowSize){
   sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(shadowSize,shadowSize)
  }
  camera.fov=settings.fov
  resize()
 }
 function resize(){
  renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 function setting(key,value){
  settings[key]=value
  if(['quality','shadows','fov'].includes(key))settingsApply()
  if(key==='tts'&&!value)audio.stopVoice()
  saveGame()
 }
 function message(text){
  day.messages.push(timeText()+' · '+text)
  audio.play('phone');audio.play('message')
  ui.toast('팀장 연락',text)
 }
 function registerEvents(){
  director=createDirector(day,p.stage,{
   lunch(){crowd.gather('dining');ui.toast('점심시간','식당에 직원들이 모입니다.')},
   afternoon(){crowd.gather('rest');ui.toast('오후 근무','휴게실과 사무실에서 직원들을 만날 수 있습니다.')},
   shift(){
    day.shift=2
    const leaving=crowd.npcs.filter(n=>n.group.visible&&!n.status&&!n.dispatch&&session?.state.npc!==n).slice(-2)
    for(const npc of leaving){npc.departed=true;npc.group.visible=false}
    for(const npc of crowd.npcs.slice(-2))if(crowd.arrive(npc,player.snapshot())){npc.departed=false;npc.activity='교대 근무'}
    ui.toast('교대 근무','새 근무조 두 명이 도착했습니다.')
   },
   message,
   dispatch(){
    const leaving=crowd.dispatch()
    if(leaving.includes(session?.state.npc)&&!session.state.finished){
     audio.stopVoice();session.interrupt();session.state.pending=null
     session.state.line='출동 벨이다! 상담은 여기서 마칠게요.';render()
    }
    alarmTime=12;truckTravel=1
    const exit=world.doors.find(d=>d.label==='차량 출입구');if(exit)exit.open=true
    audio.play('alarm');audio.play('siren');ui.flash('warning')
    ui.toast('긴급 출동','차고에서 차량이 출동합니다.','warning')
   },
   rival(){
    crowd.visit();rivalTime=24
    ui.toast('경쟁 영업사원 방문','경쟁사 직원이 혜택을 안내하고 있습니다.')
   }
  })
 }
 function resetWorld(){
  for(const d of world.doors){d.open=true;d.angle=-Math.PI/2;d.updatePose()}
  world.truck.position.set(-12,0,day.marks.includes('dispatch')?-24:-8.5)
  alarmTime=0;truckTravel=0;rivalTime=0;handTime=0
  if(!Number.isInteger(day.crowdSeed))day.crowdSeed=newCrowdSeed()
  crowd.reset(stages[p.stage].count,day.states,p.stage,day.shift,day.crowdSeed,day.position)
  player.reset(day.position)
  registerEvents()
 }
 function startStage(index,existing=false){
  p.stage=index;p.hasGame=true
  report=null;session=null;highlight=null
  if(!existing||!p.day){
   day={elapsed:0,sales:0,combo:0,shift:0,logs:[],messages:['09:00 · '+stages[index].story],marks:[],eventAt:.18+Math.random()*.46,stats:statsDefaults(),states:{},position:null,startXp:p.xp,startCash:p.cash}
  }else day=p.day
  p.day=day;stats=day.stats
  stats.impression=35+(p.items.suit?12:0)+(p.items.card?9:0)
  stats.talk=p.items.talk?55:35;stats.product=p.items.product?55:35;stats.analysis=p.items.analysis?55:35
  resetWorld()
  view='brief';parents=['menu'];saveGame();render()
 }
 function achievementCheck(){
  for(const [id,title,check] of achievements){
   if(!p.achievements.includes(id)&&check(p)){
    p.achievements.push(id);p.cash+=30
    ui.toast('업적 · '+title,'보상 +30 G','promotion')
   }
  }
 }
 function finishSales(state){
  const evaluation=evaluate(state)
  state.evaluation=evaluation
  const npc=state.npc
  npc.memory={
   visits:(npc.memory?.visits||0)+1,
   seen:[...new Set([...(npc.memory?.seen||[]),...state.seen])],
   revealed:{...npc.memory?.revealed,...state.revealed},lastLine:state.line,
   questioned:state.questionAsked||!!npc.memory?.questioned,emotion:state.emotion,outcome:state.outcome,
   retryAt:state.outcome==='deferred'?day.elapsed+30:0
  }
  if(state.outcome==='deferred'){
   state.evaluation=null
   day.logs.push({id:npc.id,name:npc.name,outcome:state.outcome,notes:state.notes,revealed:state.revealed,elapsed:evaluation.elapsed,score:0,xp:0,cash:0})
   saveGame()
   return
  }
  const oldRank=p.rank
  p.xp+=evaluation.xp;p.cash+=evaluation.cash
  if(evaluation.grade==='S')p.perfect=true
  if(state.outcome==='issued'&&state.consent){
   npc.status='issued';npc.done.visible=true;npc.handshake=2
   stats.focus=clamp(stats.focus+4)
   handTime=1.75;day.sales++;day.combo++;p.sales++;p.best=Math.max(p.best,day.sales)
   if(npc.preference==='fuel')p.fuel++
   if(npc.preference==='coffee')p.coffee++
   if(npc.referral)p.referrals++
   if(state.help)p.help=true
   if(p.streakLoss>=3)p.comeback=true
   p.streakLoss=0
   const goal=day.sales===stages[p.stage].goal
   const combo={2:'DOUBLE SALES',3:'TRIPLE SALES',5:'SALES MASTER',10:'LEGENDARY SALESMAN'}[day.combo]
   ui.flash(goal?'goal':'success');audio.play(goal?'goal':'sale')
   ui.toast(goal?'목표 실적 달성 · +1':'실적 +1',combo||'+'+evaluation.xp+' XP','success')
   if(goal&&day.elapsed/stages[p.stage].seconds<2/3)p.early=true
   if(goal)message('오, 오늘 잘하는데? 목표 채웠으니 먼저 퇴근해도 된다.')
   else if(p.sales===1)message('첫 발급 축하한다. 앞으로도 방금처럼 고객 동의부터 확인해.')
   const nearby=crowd.npcs.filter(n=>n!==npc&&n.group.visible&&!n.status&&!n.departed)
   nearby.sort((a,b)=>a.group.position.distanceToSquared(npc.group.position)-b.group.position.distanceToSquared(npc.group.position))
   if(nearby[0]&&(day.sales%3===1||nearby[0].group.position.distanceToSquared(npc.group.position)<7)){
    highlight=nearby[0];highlight.referral=true;highlight.trust=clamp(highlight.trust+9);highlightAge=22
    ui.toast('소개 영업',npc.name+' 님이 '+highlight.name+' 님을 소개했습니다.')
   }
  }else if(state.outcome==='refused'){
   npc.status='refused';p.rejects++;p.streakLoss++;day.combo=0
   stats.mental=clamp(stats.mental-(stats.reflex>=50?5:8),p.items.mental?125:100)
   audio.play('reject');ui.toast('발급 거절','고객의 의사를 존중했습니다.','warning')
   if(p.rejects===1)message('첫 거절은 다 겪는다. 다음 분에게 가기 전에 한숨 돌리고 와.')
  }
  if(evaluation.score>=80)stats.reflex=clamp(stats.reflex+1)
  stats.energy=clamp(stats.energy-(p.items.bag?1:3));stats.focus=clamp(stats.focus-2)
  p.rank=Math.max(p.rank,Math.min(8,Math.floor(p.xp/310)))
  if(p.rank>oldRank){audio.play('level');audio.play('promotion');ui.toast('승진 · '+ranks[p.rank],'직급에 따라 상점 장비가 해금됩니다.','promotion')}
  day.logs.push({id:npc.id,name:npc.name,outcome:state.outcome,notes:state.notes,revealed:state.revealed,benefit:state.matched?state.revealed.preference:null,matched:state.matched,help:state.help,rent:!!state.rent,gas:!!state.gas,...evaluation})
  achievementCheck();saveGame()
 }
 function beginDialogue(npc){
  if(npc.status==='issued'){ui.toast('발급 완료',npc.name+' 님은 이미 카드 발급에 동의했습니다.');return}
  if(npc.status==='refused'){
   npc.trust=clamp(npc.trust-8);saveGame()
   ui.toast(npc.name,'“아까 말씀드렸듯 오늘은 신청하지 않을게요.”','warning')
   return
  }
  if(npc.departed||npc.dispatch)return
  if(npc.memory?.retryAt>day.elapsed){
   ui.toast(npc.name,'“죄송한데 아직 하던 일이 안 끝났어요. 조금만 뒤에 와주세요.”')
   return
  }
  view='dialogue';player.keys.clear();unlockPointer()
  session=createDialogue(npc,{
   stats:{...stats,talk:stats.talk-(stats.focus<30?10:0),product:stats.product-(stats.focus<20?10:0)},stage:p.stage,tablet:!!p.items.tablet,
   onLine(playerLine,npcLine,n,emotion){
    audio.stopVoice()
    n.speech=null
    const voice={elapsed:0,done:false}
    const spoken=audio.speak(playerLine,.96,Math.min(2,1.05*settings.dialogueSpeed),voice)
    session.state.pending={remaining:replyDelay(n,emotion,settings.dialogueSpeed),emotion,voice:spoken?voice:null,voiceLimit:Math.max(3,(playerLine?.length||0)/5)}
   },
   close:closeDialogue,finish:finishSales
  })
  if(npc.referral)session.state.line='동료에게 얘기 들었어요. 제게 맞는 혜택도 있을까요?'
  else if(npc.groupLead)session.state.line='옆에서 듣다가 궁금해졌어요. 조건을 한 번 더 설명해주실래요?'
  else if(stats.analysis>=50)session.state.line+=' '+npc.clue
  if(day.logs.length===0&&p.sales===0)ui.toast('첫 고객','운전과 소비 습관을 먼저 물어보세요.')
  const joining=crowd.npcs.find(n=>n!==npc&&!n.status&&n.group.visible&&n.group.position.distanceToSquared(npc.group.position)<5)
  if(joining&&Math.random()<.39){
   joining.groupLead=true;joining.trust=clamp(joining.trust+8)
   highlight=joining;highlightAge=20
   ui.toast('단체 영업',joining.name+' · “저도 할인 조건 듣고 상담해도 될까요?”')
  }
  render()
 }
 function closeDialogue(){
  audio.stopVoice()
  if(session){session.state.npc.speech=null;session.state.npc.expression='neutral'}
  session=null;resume()
 }
 function conclude(){
  if(session&&!session.state.finished)session.interrupt()
  session=null;unlockPointer()
  const stage=stages[p.stage]
  const {sales,logs}=day
  const cleared=sales>=stage.goal
  const evaluated=logs.filter(log=>log.outcome!=='deferred')
  const score=evaluated.length?Math.round(evaluated.reduce((sum,l)=>sum+l.score,0)/evaluated.length):0
  const grade=score>=94?'S':score>=82?'A':score>=68?'B':score>=52?'C':score>=36?'D':'F'
  const benefitCounts=new Map()
  for(const log of logs)if(log.benefit)benefitCounts.set(log.benefit,(benefitCounts.get(log.benefit)||0)+1)
  const best=[...benefitCounts].sort((a,b)=>b[1]-a[1])[0]?.[0]
  const bestTalk=logs.slice().sort((a,b)=>b.score-a.score)[0]
  const bestLine=bestTalk?.notes.filter(n=>n.startsWith('나 · ')).find(n=>bestTalk.benefit&&n.includes(benefits[bestTalk.benefit][1]))||bestTalk?.notes.find(n=>n.startsWith('나 · '))
  report={
   stage:p.stage,goal:stage.goal,sales,rate:percent(sales,stage.goal),met:new Set(logs.map(l=>l.id)).size,refused:new Set(logs.filter(l=>l.outcome==='refused').map(l=>l.id)).size,
   successRate:percent(sales,new Set(logs.map(l=>l.id)).size),average:logs.length?Math.round(logs.reduce((sum,l)=>sum+l.elapsed,0)/logs.length):0,
   bestLine:bestLine?.slice(4,124),benefit:benefits[best]?.[0],score,grade,xp:p.xp-day.startXp,
   cash:logs.reduce((sum,l)=>sum+l.cash,0),cleared,comment:cleared?(p.stage===9?'전국 실적왕이다. 첫날 떨리던 그 30초를 기억해.':p.stage===1?'인턴 평가 통과다. 30초를 부탁하던 첫날보다 훨씬 자연스럽더라.':'오늘 목표 채웠네. 고객이 먼저 묻는 영업을 계속 해보자.'):'오늘 목표는 다음 근무에 다시 도전하자. 혜택으로 들어가기 전에 지출 습관부터 들어봐.'
  }
  if(cleared){
   const desiredRank=p.stage===9?9:Math.min(8,p.stage)
   if(desiredRank>p.rank){
    p.rank=desiredRank;audio.play('promotion');ui.toast('승진 · '+ranks[p.rank],'','promotion')
   }
   p.unlocked=Math.max(p.unlocked,Math.min(9,p.stage+1))
   if(p.stage===9)p.completed=true
  }
  p.records.push(report);p.records=p.records.slice(-120)
  p.day=null;view='report';parents=[]
  audio.stopVoice();audio.play(cleared?'goal':'over')
  achievementCheck();saveGame();render()
 }
 function goMenu(){
  saveGame();session=null;view='menu';parents=[];unlockPointer();render()
 }
 function buy(id){
  const item=items.find(i=>i[0]===id)
  if(!item)return
  const [,name,cost,description,rank]=item
  const consumable=id==='coffee'||id==='energy'
  if((!consumable&&p.items[id])||p.cash<cost||p.rank<rank)return
  p.cash-=cost
  if(consumable)p.items[id]=(p.items[id]||0)+1
  else {
   p.items[id]=true
   if(id==='suit'||id==='card')stats.impression+=id==='suit'?12:9
   if(id==='mental')stats.mental=clamp(stats.mental+25,125)
   if(id==='talk')stats.talk=55
   if(id==='product')stats.product=55
   if(id==='analysis')stats.analysis=55
  }
  audio.play('message');ui.toast(name+' 구매',description);saveGame();render()
 }
 function useSupply(id){
  if(!p.day||!p.items[id]||!['coffee','energy'].includes(id))return
  const field=id==='coffee'?'focus':'energy'
  if(stats[field]>=100){ui.toast('이미 최대 수치입니다.');return}
  stats[field]=clamp(stats[field]+(id==='coffee'?35:45))
  p.items[id]--
  audio.play('coffee');ui.toast(id==='coffee'?'커피 사용':'에너지 음료 사용',id==='coffee'?'집중력을 회복했습니다.':'체력을 회복했습니다.')
  saveGame();render()
 }
 function command(action){
  audio.unlock()
  const [key,value]=action.split(':')
  if(key==='choice'&&view==='dialogue'){
   if(session.state.pending)return
   session.choose(Number(value));render();return
  }
  switch(key){
   case 'back':case 'cancel':back();break
   case 'resume':resume();break
   case 'menu':goMenu();break
   case 'continue':startStage(p.day?p.stage:p.completed?9:p.unlocked,!!p.day);break
   case 'new':if(p.hasGame)open('confirmNew');else startStage(0);break
   case 'startNew':p={...defaults(),settings:{...settings}};startStage(0);break
   case 'stage':
    if(Number(value)<=p.unlocked){
     if(p.day&&Number(value)!==p.stage){open('confirmStage:'+value);break}
     startStage(Number(value),!!p.day)
    }
    break
   case 'switchStage':
    if(view==='confirmStage:'+value&&Number(value)<=p.unlocked)startStage(Number(value))
    break
   case 'shop':case 'settings':case 'records':case 'stages':case 'achievements':case 'help':open(key);break
   case 'notebook':if(day){section='terms';open('notebook')}break
   case 'tab':section=value;render();break
   case 'buy':buy(value);break
   case 'item':useSupply(value);break
   case 'finish':if(day.sales>=stages[p.stage].goal)conclude();break
   case 'advance':if(report?.cleared&&p.stage<9)startStage(p.stage+1);break
   case 'retry':startStage(p.stage);break
   case 'save':saveGame(true);break
   case 'fullscreen':
    (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch(()=>ui.toast('전체 화면 전환을 지원하지 않습니다.'))
    break
   case 'reset':open('confirmReset');break
   case 'erase':
    erase();p=defaults();Object.assign(settings,p.settings);day=null;session=null;stats=statsDefaults();settingsApply()
    view='menu';parents=[];render();break
  }
 }
 const angleTo=(x,z)=>{
  toward.set(x-player.position.x,0,z-player.position.z)
  const distance=toward.length()
  if(distance<.05)return {distance,aim:1}
  return {distance,aim:lookDirection.dot(toward.divideScalar(distance))}
 }
 function findTargets(){
  target=null;interact=null
  camera.getWorldDirection(lookDirection);lookDirection.y=0;lookDirection.normalize()
  let nearest=Infinity
  for(const npc of crowd.npcs){
   const pos=npc.group.position
   if(!npc.group.visible||npc.dispatch||Math.abs(pos.y-player.position.y)>.65)continue
   const {distance,aim}=angleTo(pos.x,pos.z)
   if(distance<2.65&&(aim>.48||distance<.8)&&distance<nearest){
    const middleX=(pos.x+player.position.x)/2,middleZ=(pos.z+player.position.z)/2
    if(distance>.9&&world.blocked(middleX,middleZ,pos.y,.05))continue
    target=npc;nearest=distance
   }
  }
  nearest=Infinity
  for(const object of [...world.doors,...world.interactions]){
   if(Math.abs(object.y-player.position.y)>.65)continue
   const {distance,aim}=angleTo(object.x,object.z)
   if(distance<2.45&&aim>.25&&distance<nearest){interact=object;nearest=distance}
  }
 }
 function use(){
  findTargets()
  if(target){beginDialogue(target);return}
  if(!interact)return
  if(interact.pivot){
   interact.open=!interact.open;audio.play('door')
   ui.toast(interact.label,interact.open?'문 열림':'문 닫힘')
  }else if(interact.kind==='finish'){
   if(day.sales>=stages[p.stage].goal)conclude()
   else ui.toast('일일 목표','아직 '+(stages[p.stage].goal-day.sales)+'건이 남았습니다.')
  }else if(interact.kind==='manager'){
   const goal=stages[p.stage].goal
   message(day.sales>=goal?'목표 채웠네. 오늘 결산해도 좋아.':'오늘 목표는 '+goal+'건이야. 바쁜 분께는 짧게 인사하고 상담 의사부터 확인해.')
  }else if(interact.kind==='notebook')command('notebook')
  else if(interact.kind==='rest'){
   stats.energy=clamp(stats.energy+27);stats.mental=clamp(stats.mental+19,p.items.mental?125:100);stats.focus=clamp(stats.focus+12)
   day.elapsed+=11;ui.toast('휴식','체력, 멘탈과 집중력이 회복되었습니다.');saveGame()
  }else if(interact.kind==='coffee'||interact.kind==='water'){
   stats.focus=clamp(stats.focus+13);day.elapsed+=4;audio.play('coffee')
   ui.toast(interact.label,'집중력이 회복되었습니다.');saveGame()
  }
 }
 window.addEventListener('resize',resize)
 window.addEventListener('pagehide',()=>saveGame())
 window.addEventListener('blur',()=>{player.keys.clear();if(view==='playing')open('pause','playing')})
 document.addEventListener('pointerlockchange',()=>{
  lockPending=false
  if(document.pointerLockElement!==renderer.domElement&&view==='playing')open('pause','playing')
 })
 document.addEventListener('pointerlockerror',()=>{lockPending=false})
 renderer.domElement.addEventListener('click',()=>{if(view==='playing')requestLock()})
 renderer.domElement.addEventListener('contextmenu',event=>event.preventDefault())
 renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===2&&view==='playing')manualLook=true})
 window.addEventListener('pointerup',()=>{manualLook=false})
 document.addEventListener('mousemove',e=>{
  if(view==='playing'&&(document.pointerLockElement===renderer.domElement||manualLook))player.look(e.movementX,e.movementY)
 })
 window.addEventListener('keydown',e=>{
  if(e.code==='Tab'&&(view==='playing'||view==='notebook')){
   e.preventDefault();if(e.repeat)return
   if(view==='notebook')back();else command('notebook')
   return
  }
  if(e.code==='Escape'&&!e.repeat){
   if(view==='playing'&&document.pointerLockElement===renderer.domElement)return
   if(view!=='menu')back()
   return
  }
  if(view==='dialogue'&&!e.repeat&&/^(Digit|Numpad)[1-4]$/.test(e.code)){
   e.preventDefault();command('choice:'+(Number(e.code.at(-1))-1));return
  }
  if(view!=='playing')return
  if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space'].includes(e.code)){
   e.preventDefault();player.keys.add(e.code)
  }
  if(e.code==='KeyE'&&!e.repeat)use()
 })
 window.addEventListener('keyup',e=>player.keys.delete(e.code))
 function frame(now){
  const frameDelta=(now-last)/1000
  const realDelta=Math.min(.25,frameDelta)
  const dt=Math.min(.05,frameDelta)
  last=now;time+=dt
  const playing=view==='playing',talking=view==='dialogue',active=playing||talking
  conversationFill.visible=!!(talking&&session)
  const cinematic=view==='menu'||parents.includes('menu')&&!day
  if(cinematic){
   camera.position.set(14.2+Math.sin(time*.095)*3.5,5.5+Math.sin(time*.19)*.43,28.2+Math.cos(time*.1)*1.5)
   camera.lookAt(3.3,2.6,12.2)
   world.actor.head.rotation.y=Math.sin(time*.7)*.25
   hand.visible=false
  }else{
   player.update(dt,playing,stats,p.items.shoes)
   if(talking&&session){
    const npc=session.state.npc
    toward.copy(npc.group.position);toward.y+=(npc.head.position.y+npc.body.position.y)*npc.group.scale.y
    camera.lookAt(toward)
    const location=world.location(npc.group.position.x,npc.group.position.z,npc.group.position.y)
    const outdoor=location==='주차장',hall=location.includes('복도'),lounge=location.includes('휴게')
    conversationFill.color.setHex(outdoor?0xe4efff:hall?0xe6efff:lounge?0xffe2c2:0xffeedb)
    conversationFill.intensity=outdoor?.28:hall?.85:.7
    conversationFill.position.copy(camera.position)
    conversationFill.position.y+=.30
    conversationFill.position.x+=Math.cos(npc.group.rotation.y)*.34
    conversationFill.position.z-=Math.sin(npc.group.rotation.y)*.34
   }
   if(playing){findTargets();highlightAge=Math.max(0,highlightAge-dt)}
   else {target=null;interact=null}
   const pending=talking?session?.state.pending:null
   if(pending){
    if(!pending.voice||pending.voice.done||pending.voice.elapsed>=pending.voiceLimit)pending.remaining-=realDelta
    else pending.voice.elapsed+=realDelta
    if(pending.remaining<=0){
     const {npc,line}=session.state
     session.state.pending=null;npc.expression=pending.emotion
     audio.stopVoice();audio.play('dialogue',.8+npc.id%8*.07)
     const speech={text:line,elapsed:0,duration:Math.max(.35,line.length/12),boundary:-1}
     npc.speech=speech
     speech.voiced=audio.speak(line,.81+npc.id%8*.055,(.89+npc.id%7*.052)*Math.min(1.22,settings.dialogueSpeed),speech)
     render()
    }
   }
   crowd.update(dt,camera,active,talking?session?.state.npc:null,playing?(target||(highlightAge>0?highlight:null)):null,time,(day?.elapsed||0)/stages[p.stage].seconds,settings.quality,!!session?.state.pending)
   hand.visible=handTime>0&&active
   if(hand.visible){
    handTime-=dt;hand.position.y=Math.sin(handTime*19)*.032
    hand.rotation.x=Math.sin(handTime*18)*.06
   }
  }
  world.manager.head.rotation.y=Math.sin(time*.75)*.15
  world.manager.arms[0].rotation.x=Math.sin(time*1.4)*.045
  if(active){
   day.elapsed+=dt
   if(talking&&session&&!session.state.finished)session.state.elapsed+=dt
   const progress=day.elapsed/stages[p.stage].seconds
   director.update(progress)
   if(alarmTime>0){alarmTime-=dt;emergency.intensity=(.5+.5*Math.sin(time*18))*35}else emergency.intensity=0
   if(truckTravel>0){
    truckTravel+=dt
    if(truckTravel>8)world.truck.position.z=Math.max(-24,world.truck.position.z-dt*5)
    if(truckTravel>12)truckTravel=0
   }
   if(rivalTime>0){rivalTime-=dt;if(rivalTime<=0)crowd.rival.group.visible=false}
   for(const d of world.doors){
    d.angle=T.MathUtils.lerp(d.angle,d.open?-Math.PI/2:0,1-Math.exp(-12*dt))
    d.updatePose()
   }
   saveTimer+=dt
   if(saveTimer>=8){saveTimer=0;saveGame()}
   if(progress>=1)conclude()
  }
  const progress=cinematic?0:Math.min(1,(day?.elapsed||0)/stages[p.stage].seconds)
  const dusk=T.MathUtils.smoothstep(progress,.60,1)
  sky.copy(daylight).lerp(evening,dusk);scene.fog.color.copy(sky)
  sun.intensity=2.45-dusk*1.4;hemi.intensity=2-dusk*.62
  audio.music(cinematic,active||cinematic)
  hudTimer+=dt;fpsTimer+=frameDelta;frames++
  if(hudTimer>.10){
   hudTimer=0
   const showHud=day&&!cinematic&&(active||view==='pause'||view==='notebook')
   ui.updateHud(showHud?{p,day,stats,location:world.location(player.position.x,player.position.z,player.position.y),time:timeText(),target,interact}:null)
  }
  if(fpsTimer>.65){
   ui.fps.hidden=!settings.fps;ui.fps.textContent=Math.round(frames/fpsTimer)+' FPS';frames=0;fpsTimer=0
  }
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
 }
 settingsApply();player.reset();render();requestAnimationFrame(frame)
}
