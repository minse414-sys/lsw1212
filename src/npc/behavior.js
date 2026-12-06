export const secondaryTraits=['낯가림형','말이 많은 유형','꼼꼼한 유형','감정 표현이 적은 유형','사교적인 유형','피곤한 유형']
export const clampMood=n=>Math.max(0,Math.min(100,n))
export function makeTemper(npc){
 return {mood:57+npc.id%12,stress:19+npc.id%18,busy:23+npc.id%23,liking:44,guard:34+npc.type*2,discomfort:0,focus:74,willTalk:68}
}
const routines={
 garage:['차량 점검','무전기 확인','소방 장비 점검'],
 office:['컴퓨터 사용','서류 정리','전화 통화'],
 chief:['서류 읽기','전화 통화','컴퓨터 사용'],
 meeting:['회의 참석','서류 읽기','동료와 대화'],
 kitchen:['커피 마시기','물 마시기','동료와 대화'],
 dining:['식사','동료와 대화','물 마시기'],
 lobby:['동료와 대화','서류 정리','휴대폰 보기'],
 rest:['휴식','휴대폰 보기','커피 마시기'],
 gym:['운동','스트레칭','물 마시기']
}
export function activityFor(npc,room,cycle){
 const list=routines[room.kind]||routines.lobby
 return list[(npc.id+cycle)%list.length]
}
export function chooseRoom(npc,rooms,progress){
 const mayUseStairs=npc.id%4===1&&npc.cycle%3===2
 const available=rooms.filter(room=>mayUseStairs||room.floor===npc.room.floor)
 const preferences=progress>.29&&progress<.44?['dining','kitchen','rest']:progress>.80?['rest','lobby','office']:
  npc.job==='행정'?['office','chief','meeting','rest']:npc.job==='구조'?['garage','gym','rest','meeting']:['garage','office','rest','kitchen']
 const scored=available.map(room=>{
  const rank=preferences.indexOf(room.kind)
  const score=(rank<0?0:5-rank)+(room===npc.room?-2:0)+(room.floor!==npc.room.floor?-.65:0)+Math.random()*3
  return {room,score}
 })
 return scored.reduce((best,item)=>item.score>best.score?item:best).room
}
export function updateTemper(npc,dt,progress){
 const mood=npc.temper
 const work=/점검|업무|서류|컴퓨터|회의|출동|교대|타이핑/.test(npc.activity)
 const rest=/휴식|커피|물|식사/.test(npc.activity)
 const target=(work?61:rest?21:36)+(npc.type===3?17:0)+(progress>.78?8:0)
 mood.busy+=(target-mood.busy)*Math.min(1,dt*.29)
 mood.stress=clampMood(mood.stress+dt*(npc.dispatch?5:work?.13:rest?-.58:-.18))
 mood.mood=clampMood(mood.mood+dt*(rest?.35:work?-.10:.05))
 mood.focus=clampMood(85-npc.fatigue*.5-mood.stress*.23)
 mood.willTalk=clampMood(93-mood.busy*.56-mood.discomfort*.42)
 npc.fatigue=clampMood(npc.fatigue+dt*(rest?-.12:progress>.65?.08:.03))
}
export function replyDelay(npc,cue,speed=1){
 const base={agree:.82,doubt:1.10,reject:.56,amused:.40,interested:.65,tired:1.13,thinking:1.46,neutral:.48}[cue]??.55
 return Math.min(2.55,(base+(npc.id%7)*.082+(npc.secondary==='꼼꼼한 유형'?.31:0)+(npc.secondary==='말이 많은 유형'?-.19:0))/Math.max(.5,speed))
}
// Korean vowel cues drive the mouth when the installed speech engine supplies no timings.
export function mouthCue(text,index){
 const syllable=text[index]||''
 const code=syllable.charCodeAt(0)-0xac00
 if(!(code>=0&&code<11172))return {open:0,round:0}
 const vowel=Math.floor(code/28)%21
 return {open:[0,2,4,6,9,14].includes(vowel)?.85:[8,12,13,17,18].includes(vowel)?.43:.58,round:[8,9,10,11,12,13,14,15,16,17].includes(vowel)?.78:.12,vowel}
}
