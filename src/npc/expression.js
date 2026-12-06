import * as T from 'three'
import { mouthCue } from './behavior.js'

const looks={
 neutral:[0,1,0,0],interested:[.005,1.07,.10,-.06],agree:[.003,.91,.18,-.035],
 doubt:[-.003,.68,-.10,.055],reject:[-.002,.79,-.09,.10],amused:[.004,.66,.28,-.05],
 thinking:[.003,.83,-.035,.025],tired:[-.002,.62,-.035,.06],surprised:[.007,1.25,.04,.06],
 awkward:[.001,.83,.08,.03],bored:[-.002,.68,-.025,.065],annoyed:[-.005,.63,-.11,.085],
 uneasy:[-.001,.78,-.055,.055],pleased:[.003,.90,.15,-.04],
}
const mix=(a,b,w)=>T.MathUtils.lerp(a,b,w)
export function express(npc,dt,phase,partner,waiting=false){
 const face=npc.face
 const emotion=waiting?'thinking':npc.expression||'neutral'
 const weight=npc.secondary==='감정 표현이 적은 유형'?.55:1
 const [lift,eyeOpen,smile,lean]=looks[emotion]||looks.neutral
 const blend=1-Math.exp(-dt*12)
 const glance = Math.sin(phase*.79+npc.id*.64)>.73 || waiting
 const glanceX=glance?Math.sin(phase*.87+npc.id)*.33:0
 let yaw=partner?glanceX:Math.sin(phase*.56+npc.id)*.23
 let pitch=waiting?.14:/휴대폰|서류/.test(npc.activity)&&!partner?.16:0
 if(partner&&emotion==='reject')yaw+=Math.sin(phase*8)*.13
 if(partner&&['interested','agree','pleased'].includes(emotion))pitch+=Math.sin(phase*5)*.055
 if(partner&&emotion==='doubt')pitch-=.06
 npc.head.rotation.y=mix(npc.head.rotation.y,yaw,blend*.72)
 npc.head.rotation.x=mix(npc.head.rotation.x,pitch,blend)
 npc.head.rotation.z=mix(npc.head.rotation.z,emotion==='doubt'?.105:0,blend)
 npc.body.rotation.x+=partner?lean*weight:0
 npc.blinkClock=(npc.blinkClock??(npc.id%8)*.36)-dt
 if(npc.blinkClock<-.17)npc.blinkClock=2.8+(npc.id%9)*.24+Math.random()*2.7
 const blink=npc.blinkClock<=0?Math.sin(-npc.blinkClock/.17*Math.PI):0
 for(let i=0;i<2;i++){
  const eye=face.eyes[i], brow=face.brows[i], iris=face.irises[i]
  const rest=brow.userData.rest??(brow.userData.rest=brow.position.y)
  eye.scale.y=mix(eye.scale.y,Math.max(.09,(1+(eyeOpen-1)*weight)*(1-blink*.96)),blend*1.6)
  brow.position.y=mix(brow.position.y,rest+lift*weight*(i===0&&emotion==='doubt'?-1:1),blend)
  iris.position.x=mix(iris.position.x,glanceX*.019,blend*1.2)
  iris.position.y=mix(iris.position.y,waiting?-.002:0,blend)
 }
 const speech=npc.speech
 if(speech)speech.elapsed+=dt
 const index=speech?.boundary>=0?speech.boundary+Math.floor((speech.elapsed-speech.boundaryAt)*10):Math.floor((speech?.elapsed||0)*12)
 const cue=speech&&speech.elapsed<speech.duration?mouthCue(speech.text,index):{open:0,round:0}
 if(speech&&speech.elapsed>=speech.duration)npc.speech=null
 face.mouth.scale.x=mix(face.mouth.scale.x,1+smile*weight-cue.round*.33,blend)
 face.mouthInside.scale.y=mix(face.mouthInside.scale.y,.003+cue.open*.009,blend)
 face.teeth.visible=cue.open>.65
 face.lowerLip.position.y=mix(face.lowerLip.position.y,-.005-cue.open*.011,blend)
 face.upperLip.rotation.z=mix(face.upperLip.rotation.z,smile*.15,blend)
}
