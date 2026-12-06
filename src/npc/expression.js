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
const closed={open:0,round:0}
const spreadVowels=new Set([1,3,5,7,19,20])
function speechCue(npc,dt){
 const speech=npc.speech
 if(!speech)return closed
 if(speech.voiced&&!speech.started&&!speech.done){
  speech.wait=(speech.wait||0)+dt
  if(speech.wait<2)return closed
  speech.voiced=false
 }
 speech.elapsed+=dt
 if(speech.done||speech.elapsed>= (speech.voiced?Math.max(5,speech.duration*3):speech.duration)){
  npc.speech=null
  return closed
 }
 const index=speech.boundary>=0?speech.boundary+Math.floor((speech.elapsed-speech.boundaryAt)*10):Math.floor(speech.elapsed/speech.duration*speech.text.length)
 return mouthCue(speech.text,index)
}

function animateRig(rig,pose,blend){
 rig.weights??={}
 for(const [channel,target] of Object.entries(pose)){
  if(!rig.has(channel))continue
  const value=mix(rig.weights[channel]||0,T.MathUtils.clamp(target,0,1),blend)
  rig.weights[channel]=value
  rig.set(channel,value)
 }
}

export function express(npc,dt,phase,partner,waiting=false,target=null,debug=null){
 const face=npc.face
 const emotion=waiting?'thinking':npc.expression||'neutral'
 const weight=npc.secondary==='감정 표현이 적은 유형'?.55:1
 const [lift,eyeOpen,smile,lean]=looks[emotion]||looks.neutral
 const blend=1-Math.exp(-dt*12)
 const distracted=['tired','bored','annoyed'].includes(emotion)
 const glance=Math.sin(phase*.79+npc.id*.64)>(distracted?.35:.83)||waiting
 const glanceX=glance?Math.sin(phase*.87+npc.id)*.27:0
 const bodyYaw=npc.group.rotation.y
 const position=npc.group.position
 const offset=target&&Math.atan2(target.x-position.x,target.z-position.z)-bodyYaw
 const targetYaw=target?Math.atan2(Math.sin(offset),Math.cos(offset)):0
 const targetPitch=target?-Math.atan2(target.y-position.y-npc.head.position.y*npc.group.scale.y,Math.hypot(target.x-position.x,target.z-position.z)):0
 const gazeX=debug?.gazeX??(target?T.MathUtils.clamp(targetYaw,-.68,.68)+glanceX:Math.sin(phase*.56+npc.id)*.23)
 const gazeY=debug?.gazeY??(waiting?.26:/휴대폰|서류/.test(npc.activity)&&!partner?.20:T.MathUtils.clamp(targetPitch,-.29,.29))
 let yaw=gazeX*.78
 let pitch=gazeY*.75
 if(partner&&emotion==='reject')yaw+=Math.sin(phase*8)*.13
 if(partner&&['interested','agree','pleased'].includes(emotion))pitch+=Math.sin(phase*5)*.055
 if(partner&&emotion==='doubt')pitch-=.06
 npc.head.rotation.y=mix(npc.head.rotation.y,yaw,blend*.72)
 npc.head.rotation.x=mix(npc.head.rotation.x,pitch,blend)
 npc.head.rotation.z=mix(npc.head.rotation.z,emotion==='doubt'?.105:0,blend)
 npc.body.rotation.x+=partner?lean*weight:0
 npc.blinkClock=(npc.blinkClock??(npc.id%8)*.36)-dt
 if(npc.blinkClock<-.17)npc.blinkClock=2.8+(npc.id%9)*.24+Math.random()*2.7
 const blink=debug?.blink??(npc.blinkClock<=0?Math.sin(-npc.blinkClock/.17*Math.PI):0)
 const cue=debug?.cue??speechCue(npc,dt)
 const rig=npc.appearance?.rig
 const eyeX=T.MathUtils.clamp((gazeX-npc.head.rotation.y)*2.8,-1,1)
 const eyeY=T.MathUtils.clamp((gazeY-npc.head.rotation.x)*3,-1,1)
 if(rig){
  const effort=(1+Math.sin(phase*1.7+npc.id))*.5
  const jaw=cue.open*.47
  const pose={
   jawOpen:jaw,mouthClose:cue.open?0:waiting?.28:.08,
   mouthFunnel:cue.open*.32*cue.round,
   mouthPucker:cue.open*.55*cue.round+(distracted?.12:0),
   browInnerUp:Math.max(0,lift)*60*weight+(waiting?.08:0),
   noseSneerLeft:emotion==='doubt'?.08:0,noseSneerRight:emotion==='doubt'?.05:0,
   cheekPuff:emotion==='tired'?effort*.11:0,
  }
  for(const side of ['Left','Right']){
   pose['eyeBlink'+side]=blink
   pose['eyeWide'+side]=Math.max(0,eyeOpen-1)*weight*(1-blink)
   pose['eyeSquint'+side]=Math.max(0,1-eyeOpen)*weight*(1-blink)
   pose['browDown'+side]=Math.max(0,-lift)*68*weight
   pose['browOuterUp'+side]=Math.max(0,lift)*44*weight*(side==='Right'?.88:1)
   pose['mouthSmile'+side]=Math.max(0,smile)*weight*(1-jaw)
   pose['mouthFrown'+side]=Math.max(0,-smile)*weight
   pose['cheekSquint'+side]=Math.max(0,smile)*weight*.7
   pose['mouthStretch'+side]=spreadVowels.has(cue.vowel)?.25*cue.open:0
   pose['eyeLookUp'+side]=Math.max(0,-eyeY)
   pose['eyeLookDown'+side]=Math.max(0,eyeY)
   const outward=eyeX*(side==='Left'?1:-1)
   pose['eyeLookOut'+side]=Math.max(0,outward)
   pose['eyeLookIn'+side]=Math.max(0,-outward)
  }
  animateRig(rig,pose,blend)
  rig.set('eyeBlinkLeft',blink);rig.set('eyeBlinkRight',blink)
  return
 }
 for(const [i,{globe,brow,gaze}] of face.eyes.entries()){
  const targets=globe.morphTargetInfluences
  targets[0]=blink
  targets[1]=mix(targets[1],Math.max(0,eyeOpen-1)*weight*(1-blink),blend)
  targets[2]=mix(targets[2],Math.max(0,1-eyeOpen)*weight*(1-blink),blend)
  globe.visible=blink<.96
  brow.position.y=mix(brow.position.y,lift*weight*(i===0&&emotion==='doubt'?-1:1)*.65,blend)
  brow.position.z=.0002+Math.max(0,-brow.position.y)*.08
  gaze.x=mix(gaze.x,eyeX*.0035,blend)
  gaze.y=mix(gaze.y,-eyeY*.0016,blend)
 }
 const lipWeights=face.mouth.morphTargetInfluences
 lipWeights[0]=mix(lipWeights[0],cue.open,blend)
 lipWeights[1]=mix(lipWeights[1],cue.round*cue.open,blend)
 lipWeights[2]=mix(lipWeights[2],Math.max(0,smile)*2*weight,blend)
 lipWeights[3]=mix(lipWeights[3],Math.max(0,-smile)*2*weight,blend)
 lipWeights[4]=mix(lipWeights[4],spreadVowels.has(cue.vowel)?cue.open:0,blend)
 face.teeth.visible=lipWeights[0]>.45
}
