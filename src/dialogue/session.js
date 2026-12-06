import { benefits,opening,discount,terms } from '../data/content.js'
import { greeting, react } from '../data/reactions.js'
import { clampMood } from '../npc/behavior.js'
const limit=n=>Math.min(100,Math.max(0,n))
const benefitKeys=Object.keys(benefits)
const unavailableGreetings={
  5:'미안해요, 방금 교대라 보고부터 해야 해요. 오늘 상담은 어려워요.',
  17:'지금은 결제할 카드를 더 늘릴 생각이 없어요. 상담은 괜찮습니다.',
  29:'오늘은 업무 외 상담을 받기 어렵습니다. 양해 부탁드려요.'
}
const questionAnswers=[
 ['명세서에서 할인액을 빼드립니다.',discount],['전월 이용 금액은 30만원입니다.',terms],['통합 월 할인 한도는 2만원입니다.',terms],
 ['연회비는 면제입니다.',terms],['요건 충족 시 월마다 적용됩니다.',terms],['청구할인은 카드 명세서에 반영됩니다.',discount],
 ['기본 현금 7만원은 이번 달 40만원을 쓰시면 받습니다.',terms],['연회비가 면제되고 자동이체는 선택입니다.',terms],
 ['자동이체는 선택이고 항목마다 동의가 필요합니다.',terms],['6개월 미사용 시 자동 해지됩니다.',terms],
 ['네, 할인 금액이 청구서에 표시됩니다.',discount]
]
export function createDialogue(npc,context){
 const state={npc,page:'intro',line:greeting(npc),player:'',seen:new Set(),notes:[],revealed:{...npc.memory?.revealed},matched:0,answered:0,conditions:false,respect:true,elapsed:0,help:false,questionAsked:false,impression:0,finished:false,consent:false,emotion:'neutral'}
 const questionIndex=context.stage>=5?(npc.type+context.stage)%questionAnswers.length:npc.type
 const answerData=questionAnswers[questionIndex]||questionAnswers[0]
 const change=(trust=0,interest=0,patience=0,willing=0,fatigue=0)=>{
  for(const [field,delta] of Object.entries({trust,interest,patience,willing,fatigue}))npc[field]=limit(npc[field]+delta)
  if(npc.temper){
   const mood=npc.temper
   mood.liking=clampMood(mood.liking+trust*.65)
   mood.guard=clampMood(mood.guard-trust*.42)
   mood.discomfort=clampMood(mood.discomfort+(trust<0?Math.abs(trust)*1.1:-interest*.14))
  }
 }
 function say(player,line,emotion='neutral'){
  state.player=player;state.line=line
  state.emotion=emotion
  if(player)state.notes.push('나 · '+player)
  if(line)state.notes.push(npc.name+' · '+line)
  context.onLine(player,line,npc,emotion)
 }
 function response(player,key){
  const cues={match:'interested',miss:'doubt',repeat:'annoyed',terms:'thinking',help:npc.type===10||npc.secondary==='사교적인 유형'?'amused':'awkward',yes:'agree',no:'reject',late:'tired',discount:'thinking'}
  say(player,react(key,npc),cues[key]||'neutral')
 }
 function finish(outcome,line){
  if(state.finished)return
  state.finished=true;state.outcome=outcome
  if(line)say('',line)
  state.page='result'
  context.finish(state)
 }
 function intro(short){
  const player=short?'안녕하세요. 국민카드 인턴입니다. 필요한 혜택만 짧게 안내해드려도 될까요?':opening
  const busyMoment=!short&&npc.temper?.busy>66&&(/식사|컴퓨터|점검|교대/.test(npc.activity)||npc.secondary==='피곤한 유형')
  if(busyMoment&&npc.type!==11&&!unavailableGreetings[npc.id]){
   say(player,'지금은 마저 해야 할 일이 있어서요. 잠시 뒤에 오시면 짧게 들을게요.','tired')
   finish('deferred')
   return
  }
  const refusal=unavailableGreetings[npc.id]||(npc.type===11?react('no',npc):!short&&npc.type===3?'죄송하지만 지금은 30초도 어렵습니다. 출동 준비 중이에요.':null)
  if(refusal){
   state.impression=short?12:8
   say(player,refusal,'reject')
   finish('refused')
   return
  }
  const fit=short===(npc.type===3||npc.type===8||npc.type===1)
  state.impression=fit?25:17
  change((fit?7:3)+Math.round(context.stats.impression/20),2,short?-2:-5,3,3)
  response(context.stats.mental<30?'아, 안녕하세요… '+player.slice(7):player,short?'brief':'intro')
  state.page='discover'
 }
 function discover(){
  Object.assign(state.revealed,{drive:npc.drive,coffee:npc.coffee,dining:npc.dining,mart:npc.mart,home:npc.home,smoke:npc.smoke,cards:npc.cards,phone:npc.phone,vehicle:npc.vehicle})
  say('출퇴근하실 때 운전하십니까? 평소 자주 쓰는 곳도 여쭤봐도 될까요?',npc.clue)
  change(5,1,-2,3,1);state.page='pitch'
 }
 function pitch(key){
  const match=npc.preference===key
  const repeated=state.seen.has(key)
  const remembered=!repeated&&npc.memory?.seen?.includes(key)
  state.seen.add(key)
  if(repeated){change(-7,-4,-18,-7,12);response(benefits[key][1],'repeat')}
  else if(match){
   state.matched++;state.revealed.preference=key
   if(remembered)say(benefits[key][1],'아, 지난번에 말씀하신 그 할인 맞죠? 이번에는 질문부터 확인해볼게요.','interested')
   else{change(11,19,-4,24,4);response(benefits[key][1],'match')}
  }
  else {change(-1,1,-9,0,7);response(benefits[key][1],'miss')}
  if(!repeated&&match&&!state.questionAsked){
   state.questionAsked=true;state.page='question'
   const followUp=react('ask',{type:questionIndex})
   state.line+=' '+followUp
   state.notes.push(npc.name+' · '+followUp)
  }else state.page='pitch'
 }
 function question(correct){
  if(correct){
   state.answered++;change(8,5,-3,9,2)
   response(answerData[0],answerData[1]===discount?'discount':'terms')
  }else {change(-16,-5,-8,-9,8);say('조건은 나중에 확인하시면 될 것 같아요.','지금 확인할 수 있으면 좋겠는데요.')}
  state.page='pitch'
 }
 function conditions(){
  state.conditions=true
  change(8+Math.floor(context.stats.product/20),4,context.tablet?-1:-4,9,3)
  const npcLines=[
   '이번 달 40만원이면 원래 쓸 금액이네요. 현금으로 7만원 받는 거면 관심 있어요.',
   '두 항목 다 연결하면 현금 11만원이요? 마침 자동이체 정리 중이라 좀 당기네요.',
   '포인트보다 현금이 좋죠. 기본 캐시백만 받아도 괜찮겠네요.',
   '도시가스도 같이 연결하면 현금 2만원이 더 들어오는군요. 이건 좀 솔깃하네요.'
  ]
  if(npc.cashbackFan){
   state.revealed.cashback=true
   change(2,10,0,15,0)
   say(terms,npcLines[Math.floor(npc.id/2)%npcLines.length],'surprised')
  }else response(terms,'terms')
  state.page='close'
 }
 function offer(){
  if(!state.conditions){state.page='close';say('발급 의향 있으세요?','조건을 먼저 알려주시면 확인해볼게요.');return}
  const total=npc.trust*.38+npc.interest*.25+npc.patience*.11+npc.willing*.26-npc.fatigue*.24+context.stats.talk*.06+state.matched*12+state.answered*5+(state.revealed.cashback?5:0)
  const threshold=69+context.stage*.78+[0,5,9,5,3,6,11,5,10,6,1,999][npc.type]+npc.cards*.83
  const missingAnswer=state.questionAsked&&!state.answered&&(npc.type===2||npc.type===5||npc.type===6)
  if(total>=threshold&&!missingAnswer){
   state.consent=true
   response('설명드린 조건으로 카드 발급에 동의하십니까?','yes')
   state.page='debit'
  }else{response('설명드린 조건으로 카드 발급에 동의하십니까?','no');finish('refused')}
 }
 const closeRespect=()=>{response('알겠습니다. 시간 내주셔서 감사합니다.','bye');finish('withdrawn')}
 const choice=(label,run)=>({label,run})
 function options(){
  switch(state.page){
   case 'intro':return [choice('30초 오프닝',()=>intro(false)),choice('짧게 방문 목적 말하기',()=>intro(true)),choice('인사하고 물러나기',closeRespect)]
   case 'discover':return [choice('운전과 소비 습관 여쭤보기',discover),choice('혜택 먼저 제안하기',()=>state.page='pitch'),choice('대화 마치기',closeRespect)]
   case 'pitch':return [choice('혜택 선택',()=>state.page='benefits0'),choice('발급 조건 확인',()=>state.page='close'),choice('청구할인 설명',()=>{
    if(state.explainedDiscount){response(discount,'repeat');change(-3,-2,-9,0,5)}
    else{state.explainedDiscount=true;response(discount,'discount');change(2,2,-5,2,3)}
   }),choice('대화 마치기',closeRespect)]
   case 'benefits0':return [...benefitKeys.slice(0,3).map(k=>choice(benefits[k][0]+' 혜택',()=>pitch(k))),choice('다음 혜택 →',()=>state.page='benefits1')]
   case 'benefits1':return [...benefitKeys.slice(3,6).map(k=>choice(benefits[k][0]+' 혜택',()=>pitch(k))),choice('첫 혜택 목록 ↶',()=>state.page='benefits0')]
   case 'question':return [choice(answerData[0],()=>question(true)),choice('조건은 나중에 확인하라고 하기',()=>question(false)),choice('지금 아는 범위만 말씀드리기',()=>{say('확실한 조건만 확인해서 안내드릴게요.','확실한 내용부터 부탁해요.');change(3,0,-3);state.page='pitch'})]
   case 'close':return [
    state.conditions?choice('동의 여부 묻기',offer):choice('가상 발급 조건 자세히 안내',conditions),
    choice('그리고 네 번째… 살려주세요.',()=>{if(!state.help){state.help=true;change(npc.type===10?11:npc.type===8?-4:4,5,-3,4,1);response('그리고 네 번째. 살려주세요.','help')}else{change(-5,-4,-8);response('살려주세요…','repeat')}}),
    choice('혜택 더 살펴보기',()=>state.page='pitch'),choice('대화 마치기',closeRespect)]
   case 'debit':return [
    choice('카드만 발급하고 마치기',()=>finish('issued')),
    ...(!state.askedRent?[choice('관리비 연결 별도 동의 묻기',()=>askDebit('rent'))]:[]),
    ...(!state.askedGas?[choice('도시가스 연결 별도 동의 묻기',()=>askDebit('gas'))]:[])
   ].map((option,index)=>index===0&&(state.askedRent||state.askedGas)?{...option,label:'동의 내역 확인 후 발급하기'}:option)
   case 'result':return [choice('상담 종료',context.close)]
   default:return []
  }
 }
 function askDebit(key){
  const eligible=key==='rent'?npc.home==='아파트':npc.home==='주택'||npc.id%2===1
  const yes=eligible&&(npc.cashbackFan||npc.trust>=90)&&npc.willing>=62
  state[key==='rent'?'askedRent':'askedGas']=true
  if(yes)state[key]=true
  say((key==='rent'?'관리비':'도시가스')+' 연결에 별도로 동의하십니까? 조건 충족 시 현금 캐시백 2만원이 한 번 추가됩니다.',yes?'네, 해당 항목 연결에 별도로 동의합니다.':'아니요. 카드는 발급하되 해당 항목은 연결하지 않을게요.')
 }
 function choose(index){
  const option=options()[index]
  if(!option)return
  option.run()
  if(!state.finished&&!state.consent&&npc.patience<=12)finish('refused',react('late',npc))
 }
 return {state,options,choose,interrupt:()=>finish(state.consent?'issued':'interrupted'),end:()=>state.consent?finish('issued'):closeRespect(),askDebit}
}
export function evaluate(s){
 const elapsed=Math.round(s.elapsed)
 const parts={
  '첫인상':Math.min(12,Math.round(s.impression/2)),
  '대화 소요 시간':elapsed<=48?12:elapsed<=90?8:4,
  '고객 맞춤 혜택':s.matched?16:0,
  '질문 대응':s.answered?13:0,
  '상품 조건 설명':s.conditions?15:0,
  '고객 만족도':Math.round(s.npc.trust*.12),
  '마무리 능력':s.outcome==='issued'?10:5,
  '고객 의사 존중':s.respect?10:0
 }
 const score=Object.values(parts).reduce((sum,n)=>sum+n,0)
 const grade=score>=94?'S':score>=82?'A':score>=68?'B':score>=52?'C':score>=36?'D':'F'
 return {elapsed,parts,score,grade,xp:Math.round(score*.4)+(s.outcome==='issued'?36:0),cash:Math.round(score*.24)+(s.outcome==='issued'?40:0)}
}
