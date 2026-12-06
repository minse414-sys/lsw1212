import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { customers } from '../data/customers.js'
import { person } from '../world/models.js'
import { customerUniform } from '../world/workwear.js'
import { load } from '../systems/save.js'
import { createSound } from '../audio/sound.js'
import { mouthCue } from './behavior.js'
import { express } from './expression.js'
import { createHeadAppearance } from './headAsset.js'
import { posePerson, walkStyles } from './locomotion.js'
import { assignAppearances } from './appearancePresets.js'

const sample='주유 할인이 어떻게 적용되는지 알려주세요.'
const presets={office:[0xe7f1fc,1.25,0xffecd9,2.2],lounge:[0xffe4c6,.95,0xffd6a3,2],hall:[0xcbdcff,.78,0xf7f1e7,2.35],outside:[0xc8e1ff,1.6,0xfff0d4,3.15]}
const manager={id:96,name:'영업팀장',age:32,uniform:0x283746}
const characters=[...customers,manager]

export function createFacePreview(mount,root){
 const looks=assignAppearances(customers.length,load().day?.crowdSeed??0)
 const renderer=new T.WebGLRenderer({antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.domElement.setAttribute('aria-label','고객 얼굴 3D 미리보기')
 mount.append(renderer.domElement)
 const scene=new T.Scene()
 scene.background=new T.Color(0x283237)
 const camera=new T.PerspectiveCamera(34,1,.025,10)
 const orbit=new OrbitControls(camera,renderer.domElement)
 orbit.enablePan=false
 orbit.minDistance=.21;orbit.maxDistance=4.3
 orbit.enableDamping=true
 const hemisphere=new T.HemisphereLight(0xffffff,0x64574e,1.2)
 const key=new T.DirectionalLight(0xffffff,2),rim=new T.DirectionalLight(0xa9c8fa,1)
 key.position.set(-2,3,3);rim.position.set(2,2,-3)
 scene.add(hemisphere,key,rim)
 const audio=createSound({tts:true,voice:1,volume:1})
 const actors=new Map()
 let actor, blink=-1

 root.innerHTML=`<section class="face-preview" aria-label="얼굴 검수 도구">
  <a href="./">← 메인 메뉴</a>
  <h1>캐릭터 미리보기</h1>
  <label>인물 <select name="customer"></select></label>
  <label>보기 <select name="frame"><option value="face">얼굴</option><option value="bust">상반신</option><option value="full">전신</option><option value="waist">허리와 다리</option><option value="hand">손</option></select></label>
  <div class="face-preview-actions">
   <button data-angle="0">정면</button><button data-angle="45">45°</button><button data-angle="90">측면</button><button data-angle="180">후면</button>
   <button data-elevation="30">위</button><button data-elevation="-25">아래</button>
   <button data-zoom=".84">확대</button><button data-zoom="1.19">축소</button>
  </div>
  <label>조명 <select name="light"><option value="office">사무실</option><option value="lounge">휴게실</option><option value="hall">복도</option><option value="outside">실외</option></select></label>
  <label>모델 품질 <select name="quality"><option value="high">높음</option><option value="medium">중간</option><option value="low">낮음</option></select></label>
  <label>재질 검사 <select name="material"><option value="lit">조명 적용</option><option value="normals">법선</option><option value="wire">와이어프레임</option></select></label>
  <label>표정 <select name="emotion"><option value="neutral">중립</option><option value="interested">관심</option><option value="doubt">의심</option><option value="thinking">고민</option><option value="tired">피로</option><option value="surprised">당황</option><option value="amused">웃음</option><option value="reject">거절</option></select></label>
  <label>동작 <select name="motion"><option value="idle">서 있기</option><option value="walk">고객 기본 보행</option></select></label>
  <label>시선 <select name="gaze"><option value="center">앞</option><option value="left">왼쪽</option><option value="right">오른쪽</option><option value="down">아래</option></select></label>
  <label>입 모양 <select name="vowel"><option value="">기본</option></select></label>
  <div class="face-preview-actions"><button data-test="blink">눈 깜빡임</button><button data-test="speech">한국어 립싱크</button></div>
  <output data-hair></output><output data-model></output><output data-fps></output>
 </section>`
 const field=name=>root.querySelector('[name="'+name+'"]')
 const modelStatus=root.querySelector('[data-model]'),fps=root.querySelector('[data-fps]'),hair=root.querySelector('[data-hair]')
 for(const record of characters)field('customer').add(new Option(record===manager?record.name:record.name+' · '+record.age+'세',record.id))
 for(const vowel of '아어오우이에으')field('vowel').add(new Option(vowel,vowel))
 for(const [index,style] of walkStyles.entries())field('motion').add(new Option(style.name,index))
 const normalMaterial=new T.MeshNormalMaterial()
 const wireMaterial=new T.MeshBasicMaterial({color:0xb5dbcd,wireframe:true})

 function angle(degrees=0,elevation=0,distance=camera.position.distanceTo(orbit.target)||.66){
  const phi=T.MathUtils.degToRad(90-elevation),theta=T.MathUtils.degToRad(degrees)
  camera.position.setFromSphericalCoords(distance,phi,theta).add(orbit.target)
  orbit.update()
 }
 function frame(){
  if(field('frame').value==='hand'){
   actor.hands[1].getWorldPosition(orbit.target)
   orbit.target.y-=.055
   angle(42,0,.37)
   return
  }
  const framing={
   face:[actor.head.position.y,.66],
   bust:[1.46,1.45],
   full:[.93,3.42],
   waist:[.779,1.23],
  }[field('frame').value]
  orbit.target.set(0,framing[0]*actor.group.scale.y,.012)
  angle(0,0,framing[1])
 }
 function select(){
  audio.stopVoice()
  if(actor){actor.group.visible=false;actor.speech=null}
  const id=Number(field('customer').value),record=characters.find(character=>character.id===id)
  if(!actors.has(id)){
   const model=person(scene,id,record.uniform??customerUniform(id),record.job,record.age)
   const preset=looks[id]
   if(preset)model.setLook(preset)
   actors.set(id,{...record,...model,appearance:createHeadAppearance(model.head.userData.look,preset?.visualId??id,id)})
  }
  actor=actors.get(id)
  actor.group.visible=true
  actor.appearance.select(field('quality').value)
  frame()
 }
 function light(){
  const [sky,ambient,color,intensity]=presets[field('light').value]
  hemisphere.color.setHex(sky);hemisphere.intensity=ambient
  key.color.setHex(color);key.intensity=intensity
 }
 root.addEventListener('change',event=>{
  if(event.target===field('customer'))select()
  if(event.target===field('frame'))frame()
  if(event.target===field('quality'))actor.appearance.select(event.target.value)
  if(event.target===field('light'))light()
 })
 root.addEventListener('click',event=>{
  const data=event.target.dataset
  if(data.angle!==undefined)angle(Number(data.angle))
  if(data.elevation!==undefined)angle(0,Number(data.elevation))
  if(data.zoom)camera.position.sub(orbit.target).multiplyScalar(Number(data.zoom)).add(orbit.target)
  if(data.test==='blink')blink=0
  if(data.test==='speech'){
   audio.stopVoice()
   field('vowel').value=''
   const speech={text:sample,elapsed:0,duration:sample.length/12,boundary:-1}
   speech.voiced=audio.speak(sample,1,1,speech)
   actor.speech=speech
   modelStatus.title=speech.voiced?'브라우저 한국어 음성':'한국어 음성 없음 · 글자 기반 재생'
  }
 })
 function resize(){
  renderer.setSize(mount.clientWidth,mount.clientHeight,false)
  camera.aspect=mount.clientWidth/Math.max(1,mount.clientHeight)
  camera.updateProjectionMatrix()
  camera.setViewOffset(mount.clientWidth,mount.clientHeight,-Math.min(150,mount.clientWidth*.14),0,mount.clientWidth,mount.clientHeight)
 }
 window.addEventListener('resize',resize)
 select();light();resize()
 let last=performance.now(),sampleStart=last,frames=0
 renderer.setAnimationLoop(now=>{
  const dt=Math.min(.06,Math.max(0,(now-last)/1000));last=now
  const gaze=field('gaze').value,vowel=field('vowel').value
  const motion=field('motion').value
  const style=walkStyles[Number(motion)]
  actor.expression=field('emotion').value
  posePerson(actor,motion==='idle'?0:style===walkStyles[2]?1.3:1.04,dt,now/1000,style)
  if(blink>=0)blink+=dt
  const debug={
   gazeX:gaze==='left'?-.29:gaze==='right'?.29:0,
   gazeY:gaze==='down'?.24:0,
   blink:blink>=0&&blink<.2?Math.sin(Math.PI*blink/.2):undefined,
   cue:vowel?mouthCue(vowel,0):undefined,
  }
  if(blink>=.2)blink=-1
  express(actor,dt,now/1000,false,false,null,debug)
  orbit.update()
  const material=field('material').value
  scene.overrideMaterial=material==='normals'?normalMaterial:material==='wire'?wireMaterial:null
  renderer.render(scene,camera)
  const hairStyle=actor.appearance.rig?'':actor.head.userData.hairStyle
  if(hair.value!==hairStyle)hair.value=hairStyle
  if(modelStatus.value!==actor.appearance.status)modelStatus.value=actor.appearance.status
  frames++
  if(now-sampleStart>=1000){
   fps.value=Math.round(frames*1000/(now-sampleStart))+' FPS · '+renderer.info.render.triangles.toLocaleString('ko-KR')+' 삼각형'
   frames=0;sampleStart=now
  }
 })
}
