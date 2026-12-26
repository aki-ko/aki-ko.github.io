"use strict";
const scene=document.querySelector("#scene"), dialog=document.querySelector("#letter-dialog");
const openButton=document.querySelector("#open-letter"), closeButton=document.querySelector("#close-letter");
const motionButton=document.querySelector("#motion-toggle"), motionLabel=document.querySelector("#motion-label");
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
let paused=reduced.matches, width=0,height=0,dpr=1,t=0,last=0;
const svgNS="http://www.w3.org/2000/svg";
const template=document.querySelector("#sheep-template").content.querySelector("svg");
const flockBack=document.querySelector("#flock-back"), flockFront=document.querySelector("#flock-front");
const specs=[
  {layer:"back",size:.122,y:.69,mobileY:.73,x:.09,dir:1,speed:12,phase:1.1},
  {layer:"back",size:.092,y:.64,mobileY:.69,x:.79,dir:-1,speed:10,phase:3.7},
  {layer:"front",size:.18,y:.84,mobileY:.86,x:.14,dir:1,speed:22,phase:5.5},
  {layer:"front",size:.155,y:.80,mobileY:.82,x:.75,dir:-1,speed:20,phase:1.7},
  {layer:"front",size:.105,y:.91,mobileY:.92,x:.55,dir:1,speed:15,phase:2.7}
];
function addSheep(s,i){
  const button=document.createElement("button");button.type="button";button.className="sheep";button.setAttribute("aria-label","양 "+(i+1)+" 뛰어오르게 하기");
  const shadow=document.createElement("span");shadow.className="shadow";shadow.setAttribute("aria-hidden","true");button.append(shadow);
  const art=template.cloneNode(true);art.removeAttribute("width");art.removeAttribute("height");art.setAttribute("aria-hidden","true");art.setAttribute("viewBox","55 54 300 210");
  const groups=Array.from(art.children);for(const group of groups){const id=group.id;group.removeAttribute("id");group.setAttribute("data-part",id);
    if(id.includes("leg")){const pivot=({ "02_leg_rear_far":[140,189],"03_leg_front_far":[243,189],"04_leg_rear_near":[113,193],"05_leg_front_near":[215,193] })[id];
      const wrapper=document.createElementNS(svgNS,"g");wrapper.classList.add("leg-motion");wrapper.style.setProperty("--px",pivot[0]+"px");wrapper.style.setProperty("--py",pivot[1]+"px");wrapper.style.setProperty("--delay",(id.includes("far")?-.36:0)-i*.11+"s");group.replaceWith(wrapper);wrapper.append(group);
    }else if(id.includes("tail")&&!id.includes("ribbon")){const wrapper=document.createElementNS(svgNS,"g");wrapper.classList.add("tail-motion");group.replaceWith(wrapper);wrapper.append(group)}
  }
  // Group head and ribbon components in independent transform nodes.
  function wrap(parts,cl){const list=Array.from(art.children).filter(g=>parts.some(p=>g.dataset?.part?.includes(p)));if(!list.length)return;const w=document.createElementNS(svgNS,"g");w.classList.add(cl);list[0].before(w);list.forEach(g=>w.append(g));}
  wrap(["horn","head","ear","eye"],"head-motion");wrap(["ribbon_"],"ribbon-motion");
  button.append(art);(s.layer==="back"?flockBack:flockFront).append(button);
  const a={...s,button,art,boostAt:-99,phase:s.phase,distance:0};
  button.addEventListener("click",()=>{a.boostAt=t;burst(button);if(paused){button.animate([{translate:"0 0"},{translate:"0 -24px"},{translate:"0 0"}],{duration:500,easing:"ease-out"})}});return a;
}
const sheep=specs.map(addSheep);
function burst(el){if(reduced.matches)return;const box=el.getBoundingClientRect();for(let i=0;i<5;i++){let star=document.createElement("span");star.className="snowflake-burst";star.textContent=i%2?"✦":"✳";star.style.left=(box.left+box.width*.55+Math.random()*25-12)+"px";star.style.top=(box.top+box.height*.22)+"px";star.style.fontSize=(14+Math.random()*15)+"px";star.style.setProperty("--bx",(Math.random()*95-48)+"px");star.style.setProperty("--by",(-36-Math.random()*55)+"px");scene.append(star);setTimeout(()=>star.remove(),950)}}
const snowLayers=[{canvas:document.querySelector("#snow-back"),count:80,front:false,flakes:[]},{canvas:document.querySelector("#snow-front"),count:36,front:true,flakes:[]}];
function size(){
  width=scene.clientWidth;height=scene.clientHeight;dpr=Math.min(window.devicePixelRatio||1,2);
  snowLayers.forEach(l=>{l.canvas.width=Math.round(width*dpr);l.canvas.height=Math.round(height*dpr);l.ctx=l.canvas.getContext("2d");l.ctx.setTransform(dpr,0,0,dpr,0,0);l.flakes=Array.from({length:width<650?Math.round(l.count*.63):l.count},()=>({x:Math.random(),y:Math.random(),r:l.front?1.1+Math.random()*2.5:.6+Math.random()*1.5,s:(l.front?14:7)+Math.random()*19,p:Math.random()*Math.PI*2,alpha:.44+Math.random()*.47}))});
  sheep.forEach(a=>{a.w=width<650?Math.max(58,width*(a.size*1.45)):Math.min(220,Math.max(85,width*a.size));a.h=a.w*.7;a.button.style.width=a.w+"px";a.button.style.height=a.h+"px"});draw(0);
}
function draw(dt){
  if(!width)return;
  const mobile=width<650;
  sheep.forEach(a=>{
    if(!paused)a.distance+=a.speed*dt;
    const span=width+a.w*2;let x=((a.x*span+a.distance*a.dir)%span+span)%span-a.w;
    // Every sheep follows a shallow, gently undulating path instead of crashing into the envelope.
    const yBase=height*(mobile?a.mobileY:a.y),bounce=Math.max(0,Math.sin(t*2.7+a.phase))*(a.layer==="front"?12:7);
    let b=t-a.boostAt,boost=b>0&&b<.92?Math.sin(b/.92*Math.PI)*Math.min(46,a.w*.32):0;
    const grade=Math.sin(x/width*Math.PI*2+a.phase)*6;
    const y=yBase-a.h*.78-bounce-boost+grade;
    const flip=a.dir===1?1:-1,tilt=paused?0:Math.sin(t*2+a.phase)*3;
    a.button.style.transform="translate3d("+x+"px,"+y+"px,0) scaleX("+flip+") rotate("+tilt+"deg)";
    a.button.style.setProperty("--shadow-transform","translateY("+(bounce+boost)+"px) scale("+(1-(bounce+boost)*.006)+")");
  });
  snowLayers.forEach(l=>{const c=l.ctx;c.clearRect(0,0,width,height);for(const f of l.flakes){if(!paused){f.y+=f.s*dt/height;if(f.y>1.02){f.y=-.02;f.x=Math.random()}}let x=f.x*width+Math.sin(t*.4+f.p)*(l.front?18:11),y=f.y*height;c.beginPath();c.fillStyle="rgba(255,252,241,"+f.alpha+")";c.arc(x,y,f.r,0,Math.PI*2);c.fill()}});
}
function tick(now){const dt=last?Math.min(.06,(now-last)/1000):0;last=now;if(!paused)t+=dt;draw(dt);requestAnimationFrame(tick)}
function applyMotion(){scene.classList.toggle("paused",paused);motionButton.setAttribute("aria-pressed",String(paused));motionButton.setAttribute("aria-label",paused?"움직임 재생":"움직임 일시정지");motionLabel.textContent=paused?"Play":"Pause"}
motionButton.addEventListener("click",()=>{paused=!paused;applyMotion()});
reduced.addEventListener?.("change",e=>{paused=e.matches;applyMotion()});
let opening=false;
openButton.addEventListener("click",()=>{
  if(opening||dialog.open)return;opening=true;openButton.classList.add("opening");
  setTimeout(()=>{dialog.showModal();opening=false;closeButton.focus();},reduced.matches?0:325);
});
function close(){if(dialog.open)dialog.close()}
closeButton.addEventListener("click",close);
dialog.addEventListener("click",e=>{if(e.target===dialog)close()});
dialog.addEventListener("close",()=>{openButton.classList.remove("opening");openButton.focus()});
document.querySelector("#share-letter").addEventListener("click",async()=>{
  const status=document.querySelector("#share-status");const url=location.href;
  try{
    if(navigator.share){await navigator.share({title:"2027 — A Little Winter Wish",text:"좋은 일들이 당신에게 소복이 쌓이기를.",url});status.textContent="";}
    else if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(url);status.textContent="링크를 복사했어요."}
    else {const textarea=document.createElement("textarea");textarea.value=url;dialog.append(textarea);textarea.select();const ok=document.execCommand("copy");textarea.remove();status.textContent=ok?"링크를 복사했어요.":url;}
  }catch(error){if(error.name!=="AbortError")status.textContent="주소창의 링크를 복사해 공유할 수 있어요."}
});
window.addEventListener("resize",size);size();applyMotion();requestAnimationFrame(tick);
