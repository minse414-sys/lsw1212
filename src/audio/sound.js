export function createSound(settings){
 let audio,lastBeat=0,beat=0
 const patterns = {
  step:[85],run:[68],door:[160,96],typing:[420,350,510],coffee:[118,97,123],siren:[540,770,540,770,540,770],alarm:[810,810,810,490],phone:[104,104],message:[530,705],dialogue:[360],reject:[280,205,146],sale:[392,523,659,784],goal:[392,523,659,784,988,1047],level:[400,590,880],promotion:[392,494,587,784,988],over:[262,220,165,131]
 }
 function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  if(!audio)audio=new Audio()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
 }
 function note(freq,start,length,gain,wave){
  const osc=audio.createOscillator(),volume=audio.createGain()
  osc.type=wave;osc.frequency.value=freq;volume.gain.setValueAtTime(.0001,start)
  volume.gain.exponentialRampToValueAtTime(Math.max(.0001,gain),start+.015)
  volume.gain.exponentialRampToValueAtTime(.0001,start+length)
  osc.connect(volume).connect(audio.destination)
  osc.start(start);osc.stop(start+length+.02)
  osc.onended=()=>{osc.disconnect();volume.disconnect()}
 }
 function play(name,pitch=1){
  if(!audio||audio.state!=='running'||!settings.volume||!settings.sfx)return
  const slow=name==='siren'||name==='alarm'
  const beatLength=slow?.26:.073
  for(const [i,freq] of (patterns[name]||[]).entries())note(freq*pitch,audio.currentTime+i*beatLength,slow?.31:.15,settings.volume*settings.sfx*(slow?.09:.12),slow?'square':'triangle')
 }
 function music(menu,enabled){
  if(!audio||!enabled||!settings.music||!settings.volume||audio.currentTime<lastBeat)return
  lastBeat=audio.currentTime+(menu?.46:.61)
  const notes=menu?[130.81,196,261.63,329.63,146.83,220,293.66,246.94]:[110,164.81,220,196,130.81,196,261.63,164.81]
  note(notes[beat++%notes.length],audio.currentTime,.82,settings.music*settings.volume*.17,'sine')
 }
 function stopVoice(){window.speechSynthesis?.cancel()}
 function speak(text,pitch=1,rate=1.06,animation=null){
  if(!settings.tts||!settings.voice||!settings.volume||!window.speechSynthesis||!text)return false
  const synth=window.speechSynthesis,voices=synth.getVoices()
  const voice=voices.find(v=>v.lang.startsWith('ko'))
  if(!voice)return false
  const line=new SpeechSynthesisUtterance(text)
  line.lang='ko-KR';line.voice=voice;line.pitch=pitch;line.rate=rate;line.volume=settings.voice*settings.volume
  if(animation){
   line.onstart=()=>{animation.started=true;animation.elapsed=0}
   line.onboundary=event=>{animation.boundary=event.charIndex;animation.boundaryAt=animation.elapsed}
   line.onend=line.onerror=()=>{animation.duration=animation.elapsed;animation.done=true}
  }
  synth.speak(line)
  return true
 }
 return {unlock,play,music,speak,stopVoice}
}
