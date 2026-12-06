const KEY='sales-simulator-save'
const VERSION=1
export const settingsDefaults={volume:.65,music:.27,sfx:.65,voice:.8,sensitivity:1,fov:68,quality:'medium',dialogueSpeed:1,shadows:true,bob:true,fps:false,subtitles:true,tts:false}
export function defaults(){
 return {version:VERSION,stage:0,unlocked:0,rank:0,xp:0,cash:0,sales:0,best:0,rejects:0,referrals:0,fuel:0,coffee:0,streakLoss:0,items:{},achievements:[],records:[],settings:{...settingsDefaults},day:null,hasGame:false}
}
function valid(data){
 if(data?.version!==VERSION||!Array.isArray(data.records)||!Array.isArray(data.achievements))return false
 if(!Number.isInteger(data.stage)||data.stage<0||data.stage>=10)return false
 if(!Number.isInteger(data.unlocked)||data.unlocked<0||data.unlocked>=10)return false
 if(!Number.isInteger(data.rank)||data.rank<0||data.rank>=10||!data.items||typeof data.items!=='object')return false
 if(![data.xp,data.cash,data.sales].every(n=>Number.isFinite(n)&&n>=0))return false
 const day=data.day
 return day===null||(Number.isFinite(day?.elapsed)&&Number.isFinite(day.sales)&&Array.isArray(day.logs)&&Array.isArray(day.messages)&&Array.isArray(day.marks)&&day.stats&&typeof day.stats==='object')
}
export function load(){
 for(const key of [KEY,KEY+'-backup']){
  try{
   const data=JSON.parse(localStorage.getItem(key))
   if(valid(data))return {...defaults(),...data,settings:{...settingsDefaults,...data.settings}}
  }catch(error){console.warn('저장 읽기 오류',error)}
 }
 return defaults()
}
export function save(data){
 try{
  const previous=localStorage.getItem(KEY)
  if(previous){
   try{if(valid(JSON.parse(previous)))localStorage.setItem(KEY+'-backup',previous)}catch{}
  }
  localStorage.setItem(KEY,JSON.stringify(data))
  return true
 }catch{return false}
}
export function erase(){
 try{localStorage.removeItem(KEY);localStorage.removeItem(KEY+'-backup')}catch{}
}
export const statsDefaults=()=>({energy:100,mental:100,focus:100,talk:35,product:35,impression:35,analysis:35,reflex:35})
