import {campus,stops} from './campus.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=id=>document.getElementById(id),r=new T.WebGLRenderer({antialias:false,powerPreference:"high-performance"})
$('stage').append(r.domElement)
r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.2,850),ctl=new OrbitControls(cam,r.domElement)
scene.background=new T.Color(0xd9e6eb);scene.fog=new T.FogExp2(0xdce8ec,.008)
ctl.maxPolarAngle=1.51;ctl.maxDistance=235;ctl.minDistance=6
campus(scene)
scene.add(new T.HemisphereLight(0xe3eeff,0xe4dccd,1.11))
const fill=new T.DirectionalLight(0xfff8ef,.54)
fill.position.set(-60,8,16);scene.add(fill)
const sun=new T.DirectionalLight(0xfff5e3,3.14)
sun.position.set(29,49,-40);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,far:170})
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.045;scene.add(sun)

let active=0,dirty=true
function go(i){
 active=i;const [title,x,y,z,a,b,c]=stops[i]
 ctl.target.set(a,b,c);cam.position.set(x,y,z).sub(ctl.target).multiplyScalar(Math.max(1,1/cam.aspect)).add(ctl.target)
 scene.fog.density=i===1?.001:.005;ctl.update();dirty=true
 document.querySelectorAll('nav button').forEach((btn,j)=>btn.classList.toggle('on',i===j))
 $('place').textContent=title
}
stops.forEach(([s],i)=>{let b=document.createElement('button');b.textContent=s;b.onclick=()=>go(i);$('nav').append(b)})
const labels=[['정문',0,12,0],['미술관',-48,15,-9],['정문 주차장',-11,2,-75],['운동장',-48,2,-80]].map(([s,x,y,z])=>{let el=document.createElement('span');el.textContent=s;$('labels').append(el);return [el,new T.Vector3(x,y,z)]})
function draw(){
 r.render(scene,cam);for(let [el,pos] of labels){let p=pos.clone().project(cam);el.style.display=active===1&&p.z<1?'block':'none';el.style.left=(p.x+1)*50+'%';el.style.top=(1-p.y)*50+'%'}
 dirty=false
}
function size(){let w=$('stage').clientWidth,h=$('stage').clientHeight;cam.aspect=w/h;cam.updateProjectionMatrix();r.domElement.style.cssText="width:100%;height:100%";quality(false);go(active)}
let timer,moving=false
function quality(low){
 const w=$('stage').clientWidth,h=$('stage').clientHeight
 const scale=low?Math.min(1,Math.sqrt(280000/(w*h))):Math.min(devicePixelRatio,1.5,Math.sqrt(2200000/(w*h)))
 r.setSize(Math.round(w*scale),Math.round(h*scale),false);moving=low;dirty=true
}
ctl.addEventListener('change',()=>{
 if(!moving)quality(true)
 dirty=true;clearTimeout(timer);timer=setTimeout(()=>quality(false),160)
})
window.onresize=size;size();draw()
function loop(){if(dirty)draw();requestAnimationFrame(loop)}loop()
$('reset').onclick=()=>go(active)
$('light').onclick=()=>{sun.position.x*=-1;sun.position.z*=-1;r.shadowMap.needsUpdate=true;dirty=true}
$('photo').onclick=()=>{quality(false);draw();let a=document.createElement('a');a.download='VisLab-'+stops[active][0]+'.png';a.href=r.domElement.toDataURL();a.click()}

