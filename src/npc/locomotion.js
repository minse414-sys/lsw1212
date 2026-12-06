import { MathUtils } from 'three'

export const walkStyles=[
 {name:'편안한 보행',cadence:-.035,arms:.22,elbow:.17,grip:[.48,.40]},
 {name:'가벼운 주먹',cadence:.035,arms:.26,elbow:.27,grip:[.88,.85]},
 {name:'짧고 빠른 걸음',cadence:.14,arms:.18,elbow:.35,grip:[.72,.92]},
 {name:'느긋한 걸음',cadence:-.105,arms:.29,elbow:.12,grip:[.46,.67]},
]

function footStep(cycle,travel,stance,clearance){
 if(cycle<stance){
  const t=cycle/stance
  const pitch=-.18*Math.max(0,1-t*5)+.27*Math.max(0,(t-.69)/.31)**2
  return {z:travel*(1-2*t),lift:0,pitch}
 }
 const t=(cycle-stance)/(1-stance)
 const tangent=-2*travel*(1-stance)/stance
 const z=travel*(2*MathUtils.smoothstep(t,0,1)-1)+tangent*t*(1-t)*(1-2*t)
 const pitch=.27*(1-MathUtils.smoothstep(t,0,.48))-.18*MathUtils.smoothstep(t,.66,1)
 return {z,lift:clearance*Math.sin(Math.PI*t)**1.45,pitch}
}

function legsAt(foot,body,hipHeight,thigh,shin){
 const sin=Math.sin(foot.pitch),cos=Math.cos(foot.pitch)
 const sole=.059*cos+Math.max(.174*sin,-.081*sin)
 const y=sole+foot.lift-body.position.y
 const angle=body.rotation.x
 const localY=y*Math.cos(angle)+foot.z*Math.sin(angle)-hipHeight
 const localZ=foot.z*Math.cos(angle)-y*Math.sin(angle)
 const reach=MathUtils.clamp(Math.hypot(localY,localZ),.06,thigh+shin-.001)
 const bend=Math.PI-Math.acos(MathUtils.clamp((thigh**2+shin**2-reach**2)/(2*thigh*shin),-1,1))
 const hip=-Math.atan2(localZ,-localY)-Math.acos(MathUtils.clamp((thigh**2+reach**2-shin**2)/(2*thigh*reach),-1,1))
 return {hip,knee:bend,ankle:foot.pitch-hip-bend-angle}
}

export function posePerson(npc,pace,dt,time,style=walkStyles[npc.id%walkStyles.length]){
 const blend=1-Math.exp(-dt*15)
 npc.gaitWeight=MathUtils.lerp(npc.gaitWeight??0,Math.min(1,pace/.65),blend)
 npc.stride??=(npc.id*.618)%1
 npc.walkSpeed=MathUtils.lerp(npc.walkSpeed??0,pace,blend)
 npc.seated=MathUtils.lerp(npc.seated??0,npc.seatReady&&!npc.customer?1:0,1-Math.exp(-dt*5))
 const gait=npc.gaitWeight
 const run=MathUtils.smoothstep(npc.walkSpeed,1.55,3.15)
 const frequency=.79+style.cadence+npc.walkSpeed*.25
 const stance=MathUtils.lerp(.63,.48,run)
 const paceScale=npc.group.scale.z
 const travel=Math.min(.43,npc.walkSpeed*stance/(2*frequency*paceScale))
 if(pace>.03)npc.stride=(npc.stride+dt*frequency)%1
 const wave=npc.stride*Math.PI*2
 const breath=Math.sin(time*(1.7+npc.id%5*.07)+npc.id)
 const stepHeight=travel**2
 const rise=-.012-.52*stepHeight+(.006+.32*stepHeight)*Math.cos((npc.stride-.29)*Math.PI*4)
 npc.body.position.y=rise*gait+breath*.0024*(1-gait)-npc.seated*.414
 npc.body.position.x=-Math.sin(wave)*.014*gait
 npc.body.rotation.z=Math.sin(wave)*.016*gait+Math.sin(time*.39+npc.id)*.010*(1-gait)
 npc.body.rotation.x=(.016+run*.064)*gait
 const activity=npc.activity||''
 for(let i=0;i<2;i++){
  const side=i===0?-1:1
  const cycle=(npc.stride+i*.5)%1
  const walking=gait>.008
  const foot=footStep(cycle,travel,stance,.066+run*.065)
  const rest={hip:-.033,knee:.073,ankle:-.04}
  const step=walking?legsAt(foot,npc.body,npc.legs[i].position.y+npc.seated*.414,
   -npc.shins[i].position.y,-npc.feet[i].position.y):rest
  npc.legs[i].rotation.x=MathUtils.lerp(MathUtils.lerp(rest.hip,step.hip,gait),-1.50,npc.seated)
  npc.legs[i].rotation.y=side*(.035+.022*(1-gait))
  npc.shins[i].rotation.x=MathUtils.lerp(MathUtils.lerp(rest.knee,step.knee,gait),1.48,npc.seated)
  npc.feet[i].rotation.x=MathUtils.lerp(MathUtils.lerp(rest.ankle,step.ankle,gait),.016,npc.seated)
  const holding=pace<.2&&/휴대폰|커피|물 마시기|전화|서류|무전기/.test(activity)&&i===1&&!npc.customer
  const greeting=npc.handshake>0&&i===1
  const sip=holding&&/커피|물 마시기/.test(activity)&&Math.sin(time*.84+npc.id)>.61
  const gesturing=i===1&&(npc.chatTime>0||npc.customer&&['reject','amused','doubt'].includes(npc.expression))
  const idle=(1-gait)*Math.sin(time*.79+npc.id+i)*.034
  const typing=activity==='컴퓨터 사용'&&npc.seated>.62
  const stretch=activity==='스트레칭'&&gait<.2&&!npc.customer
  const swing=Math.cos((cycle-.05)*Math.PI*2)
  const arm=greeting?-.88+Math.sin(time*21)*.08:sip?-.72:typing?-.72:stretch?-1.5-Math.sin(time*.7)*.7:holding?-.35:gesturing?-.38+Math.sin(time*3)*.10:(swing*style.arms*(1+run*.46)+.025)*gait+idle
  const elbow=greeting?-.38:sip?-1.82:typing?-.55+Math.sin(time*15+i)*.038:holding?-1.07:gesturing?-.75:-.12-(style.elbow+Math.max(0,-swing)*.13+run*.38)*gait
  npc.arms[i].rotation.x=MathUtils.lerp(npc.arms[i].rotation.x,arm,blend)
  npc.arms[i].rotation.z=MathUtils.lerp(npc.arms[i].rotation.z,side*(.105+.022*gait-.024*run),blend)
  npc.forearms[i].rotation.x=MathUtils.lerp(npc.forearms[i].rotation.x,elbow,blend)
  npc.hands[i].rotation.x=MathUtils.lerp(npc.hands[i].rotation.x,holding?-.22:idle+swing*.07*gait,blend)
  npc.hands[i].rotation.y=MathUtils.lerp(npc.hands[i].rotation.y,-side*(holding||greeting||typing?.24:.93+gait*.10),blend)
  if(npc.hands[i].visible)for(const [index,{base,tip}] of npc.fingers[i].entries()){
   let grip=holding?.73:greeting?.24:typing?.28+.15*Math.sin(time*17+index):MathUtils.lerp(.33,style.grip[i]+run*.1,gait)
   grip=MathUtils.clamp(grip+(index-2)*.027+Math.sin(cycle*Math.PI*2)*.044*gait,0,1)
   base.rotation.x=MathUtils.lerp(base.rotation.x,-grip*(index===0?.61:1.20),blend)
   tip.rotation.x=MathUtils.lerp(tip.rotation.x,-grip*(index===0?.54:1.46),blend)
  }
 }
}
