import * as T from 'three'
export const stops=[['정문 광장',-16,36,46,0,6,0],['캠퍼스 조감도',15,151,69,-22,0,-35],['미술관',-23,22,29,-48,6,-9],['운동장',-6,56,-34,-48,0,-80]]
export function campus(scene){
let seed=49
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1),cyl=new T.CylinderGeometry(.65,1,1,7),batches=new Map(),o=new T.Object3D()
function obj(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 if(!batches.has(g))batches.set(g,[])
 o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix()
 batches.get(g).push([o.matrix.clone(),new T.Color(c)])
}
const box=(...v)=>obj(cube,...v)
const stone=0xe2ded1,slate=0x555658,steel=0xe9eae6
const metal=new T.BoxGeometry()
function gate(){
 const box=(c,...v)=>obj(metal,c,...v)
 for(let z of [-1.18,1.18]){
 for(let s of [-1,1]){
 box(steel,s*5.23,5.35,z,14.86,1.16,1.04,0,0,-s*Math.PI/4)
 for(let i=0;i<11;i++)box(0xa5a59d,s*(.2+i),10.38-i,z, .026,1.17,1.05,0,0,-s*Math.PI/4)
 }
 box(steel,10,9.6,z,1.17,19.2,1.04)
 box(steel,9.12,19.18,z,2.94,1.02,1.04)
 for(let y of [14.3,16.45])box(steel,11.12,y,z,1.7,.92,1.04)
 for(let i=1;i<19;i++)box(0xb0b1ac,10,i,z,1.18,.018,1.05)
 }
 for(let z of [-1.18,1.18])box(steel,0,10.55,z,1.16,1.16,1.04,0,0,.785);for(let x of [-10,0,10])box(0xaaa99f,x,Math.max(.42,10.5-Math.abs(x)),0,.72,.68,2.3)
 for(let y of [4,9,14.3,16.45,19.18])box(0xcbc9bf,10,y,0,.94,.87,2.5)
 for(let y of [14.3,16.45])box(steel,11.58,y,0,.76,.92,2.6)
 box(steel,8.17,19.18,0,1.04,1.02,2.5)
}
gate()
box(0x486040,0,-.64,0,500,1,500)
box(slate,9,-.1,0,16,.2,250);box(slate,-84,-.11,-48,188,.2,10)
box(stone,0,.006,1,36,.08,62)
for(let i=-22;i<24;i++)box(i%4?0x8f8c82:0x716f68,0,.052,i*1.3,36,.014,i%4?.08:.2)
for(let x of [-18,18])box(0xf8f3e9,x,.12,1,.32,.22,62)
for(let z of [-34,35])for(let i=0;i<22;i++)box(0xf9f7e8,1.5+i*.72,.07,z,.39,.02,4)
for(let z=-110;z<110;z+=5)if(Math.abs(z)>38)box(0xfff6ce,9,.04,z,.14,.03,3)
for(let z of [-26,23])for(let i=0;i<4;i++)box(0xfffcef,3+i*4,.07,z,.24,.03,3)
function canvasTexture(size,paint){
 const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'))
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
const paving=canvasTexture(512,c=>{
 c.fillStyle='#898781';c.fillRect(0,0,512,512)
 for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
 const a=188+rand()*34
 c.fillStyle='rgb('+a+','+(a-2)+','+(a-9)+')';c.fillRect(i*64+(j%2)*32,j*32,63.4,31.4)
 }
 let im=c.getImageData(0,0,512,512)
 for(let i=0;i<im.data.length;i+=4){let d=rand()*26-13;for(let j=0;j<3;j++)im.data[i+j]+=d}
 c.putImageData(im,0,0)
})
paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(5,8);paving.anisotropy=4
const plaza=new T.Mesh(new T.PlaneGeometry(36,62),new T.MeshStandardMaterial({map:paving,roughness:.68}))
plaza.rotation.x=-Math.PI/2;plaza.position.set(0,.049,1);plaza.receiveShadow=true;scene.add(plaza)
const forest=[]
function tree(x,z,h){
 if(Math.abs(x)<22&&z> -35)h*=.73
 forest.push([x,z,h])
}
function plant(){
 const plane=new T.PlaneGeometry(1,1)
 for(let v=0;v<5;v++){
 const tex=canvasTexture(512,c=>{
 c.lineCap='round'
 function branch(x,y,a,l,n){
 let X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l
 c.strokeStyle='#493d31';c.lineWidth=1.2**n*n*.66;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
 if(n>0){
 for(let i=-1;i<=1;i++)branch(X,Y,a+i*(.38+rand()*.5)+rand()*.38-.19,l*(.55+rand()*.28),n-1)
 }else{
 const base=8+rand()*22+(420-Y)*.045
 for(let j=0;j<42;j++){
 let u=rand()*6.28,r=rand()*28,dx=Math.cos(u)*r,dy=Math.sin(u)*r
 c.fillStyle='hsl('+([92,79,74,106,336][v]+rand()*20-10)+','+(v===4?25:29+rand()*27)+'%,'+(base+rand()*17-dy*.42+(v===4?36:0))+'%)'
 c.fillRect(X+dx,Y+dy,2+rand()*4,2+rand()*4)
 }
 }
 }
 c.strokeStyle="#403329";c.lineWidth=12;c.beginPath();c.moveTo(256,512);c.lineTo(256,365);c.stroke()
 for(let n=-2;n<=2;n++)branch(256,380+rand()*30,-1.57+n*.48,103,5)
 })
 const mesh=new T.InstancedMesh(plane,new T.MeshBasicMaterial({map:tex,alphaTest:.48,side:T.DoubleSide}),forest.length*3)
 let k=0
 for(let [x,z,h] of forest){
 const near=Math.abs(x)<22&&z> -33
 let kind=near?(x<0&&z<10?4:2):Math.floor(Math.abs(x*13+z*7))%4
 if(kind!==v)continue
 for(let j=0;j<(near?3:2);j++){
 o.position.set(x,h*.5,z);o.scale.set(h*(near?.84:1.1),h,1);o.rotation.set(0,j*(near?1.047:1.57)+.25,0);o.updateMatrix()
 mesh.setMatrixAt(k,o.matrix);mesh.setColorAt(k++,new T.Color().setScalar((near?.81:.36)+rand()*.25))
 }
 }
 mesh.count=k;mesh.castShadow=true;scene.add(mesh)
 }
}
for(let i=0;i<410;i++){
 let x=rand()*202-101,z=rand()*180-125
 if(x>20||x< -20&&z> -32&&z<28&&(x> -29||x< -65)||z< -58&&x< -69)tree(x,z,5+rand()*11)
}
for(let z=-105;z<45;z+=6)if(Math.abs(z+48)>6)tree(19.8,z,6+rand()*6)
for(let z=-28;z<30;z+=6)tree(-19.6,z,6+rand()*5)
for(let i=0;i<75;i++){
 let z=rand()*66-36
 tree(24+rand()*12,z,9+rand()*10)
 if(z>4||z< -18)tree(-22-rand()*8,z,6+rand()*8)
}
for(let i=0;i<14;i++)tree(-13-i*3,-41+rand()*2,5+rand()*6)
for(let x=-9;x<=0;x+=3)tree(x,-40,5+rand()*2)
for(let x=-40;x<0;x+=3)tree(x,-54,6+rand()*4)
box(0xcfcabc,-6,.01,-39,14,.07,18)
for(let z=-35;z>=-47;z-=1)box(0x989588,-6,.057,z,14,.02,.09)
for(let n=0;n<4;n++){
 const z=-19+n*9
 obj(cyl,0x7d8080,-13,.43,z,.14,.84,.14)
 box(0xd3d2cc,-13,.86,z,.35,.05,.35)
}

plant();const land=new T.PlaneGeometry(600,210,180,70);land.rotateX(-Math.PI/2)
let coords=land.attributes.position
for(let i=0;i<coords.count;i++){
 let x=coords.getX(i),z=coords.getZ(i)-214,u=-z-110
 coords.setXYZ(i,x,Math.max(0,Math.sin(u*.017))*(37+11*Math.cos(x*.043+z*.022)+7*Math.sin(x*.08-z*.039)+4*Math.cos(z*.18+x*.16)+rand()*3)-1,z)
}
land.computeVertexNormals();scene.add(new T.Mesh(land,new T.MeshStandardMaterial({color:0x688773,flatShading:true})))
for(let z=-108;z<-58;z+=6)tree(1,z,7+rand()*5)
for(let x=-64;x<1;x+=4)tree(x,-55,5+rand()*5)
function building(x,z,w,d,h){
 box(0xd6cbb6,x,h/2,z,w,h,d);box(0xfbf8f0,x,h,z,w+.4,.5,d+.4)
 for(let i=2;i<h;i+=3)box(0x556b75,x,i,z,w+.1,1.4,d+.1)
 for(let i=-w/2;i<=w/2;i+=3)box(0xeae3cf,x+i,h/2,z,.4,h,d+.2)
}
for(let i=0;i<20;i++)building(-110+22*(i%5),-107-18*Math.floor(i/5),16,12,6+rand()*16)
building(-48,-9,21,16,5);box(0xa7bec1,-48,8,-9,29,8,18,0,.32,.17)
for(let i=-12;i<=12;i++)box(0xe3e7e2,-48+i*.95,8+i*.16,-9-i*.315,.12,8.1,18.2,0,.32,.17)
function stadium(w,h,y,c){
 const s=new T.Shape(),d=h-w
 s.moveTo(w,d);s.absarc(0,d,w,0,Math.PI,false);s.lineTo(-w,-d);s.absarc(0,-d,w,Math.PI,2*Math.PI,false);s.closePath()
 const m=new T.Mesh(new T.ShapeGeometry(s,40),new T.MeshStandardMaterial({color:c}));m.rotation.x=-Math.PI/2;m.position.set(-48,y,-80);m.receiveShadow=true;scene.add(m)
}
stadium(21,24,.13,0xc97951)
for(let n=0;n<5;n++){stadium(20.5-n,23.5-n,.14+n*.02,0xffd6ae);stadium(20.38-n,23.38-n,.15+n*.02,0xc97951)}
stadium(16,19,.29,0x54956c)
for(let x of [-59,-37])box(0xffffff,x,.31,-80,.18,.02,28)
for(let z of [-94,-66,-80])box(0xffffff,-48,.31,z,22,.02,.18)
box(0x858b88,-11,.01,-75,19,.1,38)
for(let i=0;i<14;i++)box(0xffffff,-11,.07,-93+i*2.6,19,.02,.1)
for(let i=0;i<25;i++){
 let x=i%2?-17.6:-4.4,z=-92+Math.floor(i/2)*2.6
 if(i%5===0)continue
 box([0x40526a,0xdddddd,0xf6ebd7][i%3],x,.64,z,4.1,1.03,1.83)
 box(0x445263,x,1.24,z,2.5,.48,1.66)
 box(stone,x,1.53,z,2,.13,1.62)
}
for(let z=-27;z<=30;z+=12)for(let x of [-16,16]){
 obj(cyl,slate,x,2.7,z,.09,5.4,.09);box(slate,x,5.4,z,.9,.13,.45)
}
for(let z of [-22,-9,13,26]){
 const x=z>0?14:13
 box(z===13?0xfafafa:0x34383a,x,.63,z,1.86,.82,4.4)
 box(0x263038,x,1.14,z,1.74,.62,2.46)
 for(let t of [-1,1]){
 box(0x334046,x,1.18,z+t*1.38,1.69,.12,.92,t*.65)
 box(0x212526,x+t*.87,1.14,z,.06,.64,.12)
 }
 box(z===13?0xeeeeee:0x41474a,x,1.47,z,1.56,.11,2.23)
 for(let s of [-1,1]){
 box(0xb62e22,x+s*.63,.84,z+2.21,.46,.14,.04)
 for(let t of [-1,1])obj(cyl,0x181b1d,x+s*.9,.39,z+t*1.45,.35,.19,.35,0,0,1.57)
 }
}
for(let z=-34;z<34;z+=3){
 box(0x664b37,19,1,z,.09,2,.09)
 for(let y of [.7,1.22,1.7])box(0x75523f,19,y,z,.07,.09,3)
}
for(let i=0;i<69;i++){
 let x=rand()*31-15.5,z=rand()*55-28
 if(Math.abs(z)<3||x>1&&x<16)continue
 for(let s of [-1,1])box(0x283b51,x+s*.105,.41,z,.14,.75,.19,rand()*.36)
 box([0xfdf7ec,0x214369,0x313338,0xc86034][i%4],x,1.08,z,.39,.69,.27)
 obj(ball,0x49382c,x,1.59,z,.18,.22,.18);for(let s of [-1,1])box(0x484754,x+s*.29,1.07,z,.1,.61,.16,.15)
}
for(let [g,arr] of batches){
 const m=new T.InstancedMesh(g,g===metal?new T.MeshPhongMaterial({shininess:37,specular:0xdddddd}):new T.MeshLambertMaterial(),arr.length)
 arr.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)})
 m.castShadow=m.receiveShadow=true;scene.add(m)
}
}

