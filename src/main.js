import './styles/game.css'
import { createGame } from './core/game.js'

async function start(){
 const mount=document.querySelector('#game'),root=document.querySelector('#ui')
 if(new URLSearchParams(location.search).has('face-preview')){
  const {createFacePreview}=await import('./npc/facePreview.js')
  createFacePreview(mount,root)
 }else createGame(mount,root)
}
start().catch(error=>{
 console.error(error)
 document.querySelector('#ui').innerHTML='<div class="screen-shade"><section class="modal"><header><h2>게임을 시작할 수 없습니다</h2></header><div class="modal-body"><p>WebGL 2를 사용할 수 있는 PC 브라우저에서 하드웨어 가속을 켠 뒤 페이지를 새로고침하세요.</p></div></section></div>'
})
