import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

const files=import.meta.env?import.meta.glob('./heads/*.glb',{eager:true,query:'?url',import:'default'}):{}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const cache=new Map()
const tiers=['high','medium','low']
const preferences={high:['high','medium','low'],medium:['medium','low','high'],low:['low']}

function load(url){
 if(!cache.has(url)){
  cache.set(url,loader.loadAsync(url).then(({scene})=>{
   let meshes=0
   scene?.traverse(node=>{if(node.isMesh)meshes++})
   if(!meshes)throw new Error('GLB 장면에 메시가 없습니다.')
   return scene
  }).catch(error=>{
   console.warn('NPC 얼굴 에셋 로드 실패',url,error)
   return null
  }))
 }
 return cache.get(url)
}

function setUp(scene){
 const model=clone(scene)
 const channels=new Map()
 model.traverse(node=>{
  if(!node.isMesh)return
  node.castShadow=true
  node.receiveShadow=true
  for(const [name,index] of Object.entries(node.morphTargetDictionary||{})){
   if(!channels.has(name))channels.set(name,[])
   channels.get(name).push([node.morphTargetInfluences,index])
  }
 })
 const has=name=>channels.has(name)
 const set=(name,value)=>{
  const bindings=channels.get(name)
  if(bindings)for(const [weights,index] of bindings)weights[index]=value
 }
 return {model,has,set}
}

export function createHeadAppearance(head,id,fallbackId=id){
 const fallback=head.children.slice()
 const variants=new Map()
 let requested
 let current
 const modelFile=tier=>files['./heads/'+id+'-'+tier+'.glb']??files['./heads/'+fallbackId+'-'+tier+'.glb']

 function show(){
  const level=preferences[requested].find(tier=>variants.get(tier))
  current=variants.get(level)
  for(const entry of variants.values())if(entry)entry.model.visible=entry===current
  for(const child of fallback)child.visible=!current
 }

 function request(){
  const order=preferences[requested]
  const available=order.find(level=>variants.get(level)!==null&&modelFile(level))
  if(available&&!variants.has(available)){
   variants.set(available,undefined)
   load(modelFile(available)).then(scene=>{
    const entry=scene?setUp(scene):null
    if(entry)head.add(entry.model)
    variants.set(available,entry)
    show()
    if(!entry)request()
   })
  }
  show()
 }

 return {
  get rig(){return current},
  get status(){
   const level=current&&tiers.find(tier=>variants.get(tier)===current)
   if(level)return 'GLB · '+level
   return [...variants.values()].includes(undefined)?'GLB 로딩 중 · 임시 얼굴':'임시 얼굴 · 사용 가능한 GLB 없음'
  },
  select(tier){
   if(requested===tier)return
   requested=tier
   request()
  },
 }
}
