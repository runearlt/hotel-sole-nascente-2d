// A shared diorama for the illustrated 2D overview and the optional real WebGL 3D view.
export const DISTRICTS = Object.freeze({
 garda:{name:'Lake Garda',eyebrow:'ITALIAN QUARTER',description:'Terracotta roofs, lakeside promenades and Hotel Sole Nascente.',task:'Hotel pricing · Main case',x:-12,z:-11,place:'hotel',color:'#af654d'},
 market:{name:'Market Quarter',eyebrow:'CRAFT & COMMERCE',description:'Shopfronts, delivery streets and Marta’s neighbourhood bakery.',task:'Production · Optional',x:-12,z:11,place:'bakery',color:'#b68b49'},
 vineyard:{name:'Vineyard Hills',eyebrow:'WINE COUNTRY',description:'Vine rows, cypress trees and the Sole Vineyard tasting house.',task:'Wine purchasing · Optional',x:12,z:-11,place:'winery',color:'#71876b'},
 gardens:{name:'Civic Gardens',eyebrow:'CITY LIFE',description:'A green square among offices, apartments and everyday decisions.',task:'Utility exercises · Optional',x:12,z:11,place:null,color:'#577e87'}
});
const palette={grass:'#9fae81',stone:'#ddd3be',road:'#888b85',water:'#79aab5',roof:'#b76f50',cream:'#e9d8b8'};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const shade=(c,k)=>'#'+hex(c).map(n=>Math.round(Math.min(1,n*k)*255).toString(16).padStart(2,'0')).join('');
export function cityObjects(){
 const a=[];const box=(x,y,z,w,h,d,c,kind='box')=>a.push({x,y,z,w,h,d,c,kind});
 box(0,-1.15,0,49,1.8,49,'#a89175');box(0,-.2,0,49,.3,49,palette.grass);
 box(0,.01,0,4,.12,49,palette.water);box(-22,.02,-12,5,.15,23,palette.water);
 // Paved quays, roads, crosswalks, and four connected neighbourhoods.
 for(const x of [-4,4]){box(x,.08,0,3,.12,48,palette.stone);box(x,.15,0,1.9,.05,47,palette.road);}
 for(const z of [-20,0,20]){box(0,.1,z,47,.15,2.7,palette.stone);box(0,.2,z,47,.06,1.8,palette.road);for(let x=-21;x<=21;x+=2)box(x,.24,z,.8,.02,.08,'#f5edd9');}
 for(const x of [-4,4])for(const z of [-20,0,20])for(let n=0;n<5;n++)box(x-.65+n*.3,.26,z+.95,.14,.02,.55,'#f5edd9');
 const tree=(x,z,c='#63825b')=>{box(x,.7,z,.2,1.4,.2,'#766245');box(x,2,z,1.4,1.8,1.4,c,'tree');};
 const lamp=(x,z)=>{box(x,1,z,.1,2,.1,'#455851');box(x,2.05,z,.32,.25,.32,'#eee0ae');};
 const house=(x,z,w,d,h,c,roof=true)=>{box(x,h/2+.18,z,w,h,d,c);if(roof)box(x,h+.5,z,w+.2,.9,d+.2,palette.roof,'roof');else box(x,h+.25,z,w+.2,.2,d+.2,shade(c,.85));
  for(let yy=1;yy<h-.2;yy+=1.15)for(let xx=-w/2+.55;xx<w/2-.2;xx+=.85){box(x+xx,yy,z+d/2+.025,.35,.55,.035,'#5e7b80');}
  for(let yy=1;yy<h-.2;yy+=1.15)for(let zz=-d/2+.55;zz<d/2-.2;zz+=.85)box(x+w/2+.025,yy,z+zz,.035,.55,.35,'#69858a');
  box(x,h+.6,z-.6,.3,1,.3,'#9b715a');};
 // Italy: hotel courtyard, bell tower, villas, olive trees and lakeside pier.
 house(-13,-12,6,4,4.7,'#e6d3ad');house(-18,-16,3,3,3.8,'#d7ad81');house(-9,-17,3,3,3.1,'#d9b891');house(-17,-6,3,3,3.3,'#efe0c2');house(-9,-6,2.4,3,3.6,'#cf9b7f');
 box(-13,.25,-7.7,5,.2,2.7,'#d3c3a3');for(let x=-15;x<=-11;x+=2){box(x,.8,-7.5,1.2,.12,1,'#79694e');box(x,1.8,-7.5,1.7,.1,1.5,'#e7d9bb','roof');}
 house(-7,-12,1.4,1.4,7,'#d6c6a3');box(-7,6,-11.27,.65,.65,.04,'#f5efdc');box(-22,.2,-12,4,.15,1.3,'#ac9473');
 // Market: dense, varied shopfronts and a long covered market hall.
 for(let i=0;i<4;i++){house(-18+i*3.1,7,2.6,3,3.6+(i%2)*.7,['#c98e71','#e1bf80','#a4b8aa','#d6ab97'][i]);box(-18+i*3.1,1.4,8.7,2.7,.18,1,'#e3cf9f','roof');}
 house(-14,14,7,4,3.4,'#c7b397');box(-14,3.7,14,7.2,.4,4.3,'#657c80','roof');house(-19,16,2.8,3,4,'#c0a08a');house(-8,15,2.4,3,4.4,'#d6b77c');
 for(let i=0;i<4;i++)box(-16+i*1.6,.7,10.5,1.2,1,.8,['#b88061','#729681','#bb9b54','#a16e64'][i]);
 // Vineyard: slopes, parallel rows of vines, tasting house, cypresses.
 box(12,.1,-11,15,.5,14,'#a9b084');house(10,-6,5,3.5,3.5,'#e0cba3');house(16,-7,3,2.5,2.8,'#ceb28c');
 for(let z=-17;z<=-10;z+=1.4)for(let x=6;x<19;x+=1.3){box(x,.7,z,.1,1,.1,'#897453');box(x,1.1,z,.9,.6,.5,'#748a58');}
 for(const x of [6,18])for(const z of [-6,-19]){box(x,1.5,z,.2,3,.2,'#7c7350');box(x,2.7,z,.7,3,.7,'#4e7057','tree');}
 // Civic district: a planted square, stepped offices and residential façades.
 house(17,7,4,4,9,'#a2b3af',false);house(18,15,4,4,6.5,'#d4c9b4',false);house(11,17,4,3.5,4.8,'#b7b7a3',false);
 house(7,7,2.4,3,4.5,'#d2b69a');box(10,.2,11,6,.15,5,'#d9cdb4');box(10,.6,11,1.8,.7,1.8,'#8baeb0');box(10,1.3,11,.3,1,.3,'#cebea0');
 for(const [x,z]of [[7,10],[13,10],[7,13],[13,13]])tree(x,z);
 // Bridge with towers and a visible railing over the central canal.
 box(0,.6,0,8,.35,2.6,'#bca98b');for(const x of [-2.2,2.2]){box(x,2.2,-1.3,.35,4,.35,'#a8634f');box(x,2.2,1.3,.35,4,.35,'#a8634f');box(x,4.15,0,.4,.3,3,'#a8634f');}
 for(const z of [-1.25,1.25])for(let x=-4;x<4;x+=.5)box(x,1.15,z,.07,.8,.07,'#8e7358');
 for(const [x,z]of [[-20,-3],[-7,-3],[-20,3],[-8,3],[7,3],[20,3],[7,20],[-19,20],[-20,-20],[19,-20],[-19,-10]])tree(x,z);
 for(const x of [-5.7,5.7])for(let z=-18;z<=18;z+=6)lamp(x,z);
 for(const [x,z,c]of [[-14,0,'#bf7857'],[10,20,'#b89a56'],[-4,12,'#657e8d'],[4,-14,'#e1d8c0']]){box(x,.5,z,1.2,.6,.65,c);box(x,.9,z,.65,.35,.6,'#73868a');}
 // Street furniture and residents give scale without introducing a player avatar.
 for(const [x,z]of [[-18,-3],[-10,-3],[-20,10],[-8,10],[8,15],[15,11]]){box(x,.55,z,1.3,.14,.45,'#92785a');box(x,.85,z-.2,1.3,.5,.1,'#92785a');}
 for(const [x,z]of [[-5,-8],[-6,10],[5,7],[8,19],[-18,2],[-9,-19]]){box(x,.6,z,.25,.7,.25,'#776b57');box(x,1.1,z,.25,.25,.25,'#cfb397');}
 for(const [x,z]of [[-19,-18],[-18,-9],[-8,-9],[-9,18],[15,18],[20,10],[9,4],[19,4]])tree(x,z,'#799067');
 return a;
}
const objects=cityObjects();
const iso=(x,y,z)=>[600+(x-z)*10.2,395+(x+z)*4.8-y*11];
const points=vertices=>vertices.map(v=>iso(...v).map(n=>n.toFixed(1)).join(',')).join(' ');
function svgObject(o){const{x,y,z,w,h,d,c,kind}=o,l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,lo=y-h/2,hi=y+h/2;
 if(kind==='tree')return `<path d="M${iso(x,hi,z)} L${iso(r,lo,z)} L${iso(x,lo,f)} L${iso(l,lo,z)} Z" fill="${c}"/><ellipse cx="${iso(x,y,z)[0]}" cy="${iso(x,y,z)[1]}" rx="${w*8}" ry="${h*5}" fill="${c}" stroke="${shade(c,.88)}" stroke-width="1"/>`;
 const top=kind==='roof'?[[l,hi-.4,f],[x,hi+.3,f],[r,hi-.4,f],[r,hi-.4,b],[x,hi+.3,b],[l,hi-.4,b]]:[[l,hi,b],[r,hi,b],[r,hi,f],[l,hi,f]];
 return `<g stroke="${shade(c,.78)}" stroke-width=".45" stroke-linejoin="round"><polygon points="${points([[l,hi,f],[r,hi,f],[r,lo,f],[l,lo,f]])}" fill="${shade(c,.89)}"/><polygon points="${points([[r,hi,b],[r,hi,f],[r,lo,f],[r,lo,b]])}" fill="${shade(c,.74)}"/><polygon points="${points(top)}" fill="${c}"/></g>`;
}
export function cityIllustration(focus=null){return `<svg class="city-illustration" viewBox="0 0 1200 800" aria-hidden="true"><defs><filter id="city-shadow"><feGaussianBlur stdDeviation="17"/></filter></defs><ellipse cx="600" cy="640" rx="465" ry="90" fill="#465949" opacity=".1" filter="url(#city-shadow)"/><g class="city-geometry" ${focus?`style="transform-origin:${iso(focus.x,0,focus.z).join('px ')}px;transform:translate(${600-iso(focus.x,0,focus.z)[0]}px,${425-iso(focus.x,0,focus.z)[1]}px) scale(1.7)"`:''}>${[...objects].sort((a,b)=>(a.y-a.h/2<.15?0:1)-(b.y-b.h/2<.15?0:1)||(a.x+a.z)-(b.x+b.z)).map(svgObject).join('')}</g></svg>`;}
export function cityView(state){const is3d=state.cityRenderer==='3d';return `<section class="city-page"><div class="city-heading"><div><p class="city-kicker">A WORLD OF BUSINESS DECISIONS</p><h1>Managerial City<span>Explore. Investigate. Decide.</span></h1></div><div class="city-mode" aria-label="City view"><button data-city-mode="2d" aria-pressed="${!is3d}">2D illustrated</button><button data-city-mode="3d" aria-pressed="${is3d}">3D explorer <small>Preview</small></button></div></div><div class="city-layout"><aside class="city-guide"><p class="city-kicker">CHOOSE A DISTRICT</p><h2>One city.<br>Different perspectives.</h2><p>Enter a neighbourhood to meet its businesses. Return to this map whenever you want to explore somewhere new.</p><div class="city-district-list">${Object.entries(DISTRICTS).map(([id,d],i)=>`<button data-district="${id}"><b>0${i+1}</b><span><strong>${d.name}</strong><small>${d.task}</small></span><i>↗</i></button>`).join('')}</div><p class="city-note">Start at Lake Garda for the main hotel investigation. Your evidence and workbook travel with you.</p></aside><div class="city-map" data-city-map data-renderer="${is3d?'3d':'2d'}">${cityIllustration()}<div class="city-map-labels">${Object.entries(DISTRICTS).map(([id,d])=>{const [x,y]=iso(d.x,3,d.z);return `<button class="city-pin" data-district="${id}" style="left:${x/12}%;top:${y/8}%"><span>${id==='garda'?'MAIN CASE':'OPTIONAL'}</span><strong>${d.name}</strong><em>Enter district ↗</em></button>`;}).join('')}</div><div class="city-map-caption"><span>MANAGERIAL CITY</span><span>${is3d?'Drag to orbit · Scroll to zoom':'Select a district to zoom in'}</span></div>${is3d?'<div class="city-camera"><button data-camera="left" aria-label="Rotate city left">↶</button><button data-camera="reset">Reset view</button><button data-camera="right" aria-label="Rotate city right">↷</button></div><p class="city-render-status" role="status">Preparing the 3D city…</p>':''}</div></div><footer class="city-footer"><span>04 DISTRICTS · 03 BUSINESS INVESTIGATIONS</span><span>Italy is one chapter of a larger city.</span></footer></section>`;}
export function districtView(id,state){const d=DISTRICTS[id]||DISTRICTS.garda;return `<section class="district-page"><div class="district-heading"><div><p class="city-kicker">MANAGERIAL CITY / ${d.eyebrow}</p><h1>${d.name}</h1><p>${d.description}</p></div><button class="city-back" data-action="city-out">↖ Zoom out to city</button></div><div class="district-diorama" data-city-map data-renderer="${state.cityRenderer==='3d'?'3d':'2d'}">${cityIllustration(d)}<div class="district-arrival"><span>${d.task}</span><h2>${id==='garda'?'Your investigation starts at Sole Nascente.':id==='market'?'Meet the people behind the morning rush.':id==='vineyard'?'From the vineyard to the dinner table.':'Everyday choices. Limited resources.'}</h2><p>${id==='garda'?'Meet Lucia, Marco and Elena. Gather the evidence, then make the calculations yourself.':'An optional chapter of your investigation. Your hotel work is saved.'}</p>${d.place?`<button data-visit="${d.place}">Enter ${id==='garda'?'Hotel Sole Nascente':id==='market'?'Marta’s Bakery':'Sole Vineyard'} ↗</button>`:'<button data-street="ana">Speak to Ana ↗</button><button data-street="enzo">Speak to Enzo ↗</button>'}${id==='garda'?'<button class="district-secondary" data-action="italy-town">Explore the Italian town →</button>':''}</div>${state.cityRenderer==='3d'?'<p class="city-render-status" role="status">Preparing the 3D district…</p><div class="city-camera"><button data-camera="left" aria-label="Rotate district left">↶</button><button data-camera="reset">Reset view</button><button data-camera="right" aria-label="Rotate district right">↷</button></div>':''}</div></section>`;}
// Native WebGL, one shared geometry buffer. No CDN or network dependency.
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;};
const norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);};const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
function matrix(angle,distance,target,aspect){const eye=[target[0]+Math.sin(angle)*distance,target[1]+distance*.8,target[2]+Math.cos(angle)*distance],z=norm(eye.map((v,i)=>v-target[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);const v=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);const f=1/Math.tan(Math.PI/7),near=.1,far=220;const p=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);return mul(p,v);}
export function mountCity3D(host,focus=null){
 const canvas=document.createElement('canvas');canvas.className='city-webgl';canvas.setAttribute('aria-label','Interactive 3D city diorama');const gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL unavailable');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader compilation failed');return s;};
 const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 c;uniform mat4 m;varying vec3 color;void main(){color=c;gl_Position=m*vec4(p,1.);}');const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}');const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Program link failed');gl.useProgram(program);
 const verts=[];function face(v,c,k){for(const i of [0,1,2,0,2,3])verts.push(...v[i],...hex(c).map(n=>n*k));}
 for(const o of objects){const{x,y,z,w,h,d,c}=o,l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,lo=y-h/2,hi=y+h/2;if(o.kind==='roof'){face([[l,lo,f],[x,hi,f],[x,hi,b],[l,lo,b]],c,.85);face([[x,hi,f],[r,lo,f],[r,lo,b],[x,hi,b]],c,.7);face([[l,lo,f],[r,lo,f],[x,hi,f],[x,hi,f]],c,.9);face([[r,lo,b],[l,lo,b],[x,hi,b],[x,hi,b]],c,.7);continue;}face([[l,lo,f],[r,lo,f],[r,hi,f],[l,hi,f]],c,.86);face([[r,lo,b],[l,lo,b],[l,hi,b],[r,hi,b]],c,.75);face([[l,lo,b],[l,lo,f],[l,hi,f],[l,hi,b]],c,.75);face([[r,lo,f],[r,lo,b],[r,hi,b],[r,hi,f]],c,.68);face([[l,hi,f],[r,hi,f],[r,hi,b],[l,hi,b]],c,1.0);}
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);for(const [name,offset]of [['p',0],['c',12]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);}gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);host.prepend(canvas);
 let angle=Math.PI/4,distance=focus?30:63,drag=null,dead=false;const target=focus?[focus.x,0,focus.z]:[0,0,0],uniform=gl.getUniformLocation(program,'m');
 const draw=()=>{if(dead)return;const rect=host.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.max(1,Math.round(rect.width*ratio));canvas.height=Math.max(1,Math.round(rect.height*ratio));gl.viewport(0,0,canvas.width,canvas.height);const m=matrix(angle,distance,target,rect.width/rect.height);gl.uniformMatrix4fv(uniform,false,m);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,verts.length/6);
  for(const pin of host.querySelectorAll('.city-pin')){const d=DISTRICTS[pin.dataset.district],p=[d.x,5,d.z,1],q=[0,0,0,0];for(let r=0;r<4;r++)for(let c=0;c<4;c++)q[r]+=m[c*4+r]*p[c];pin.style.left=(q[0]/q[3]+1)*50+'%';pin.style.top=(1-q[1]/q[3])*50+'%';}
 };
 const down=e=>{drag={x:e.clientX,angle};canvas.setPointerCapture(e.pointerId);};const move=e=>{if(drag){angle=drag.angle+(e.clientX-drag.x)*.008;draw();}};const up=()=>{drag=null;};const wheel=e=>{e.preventDefault();distance=Math.min(92,Math.max(focus?19:42,distance+e.deltaY*.035));draw();};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});const controls=e=>{const b=e.target.closest('[data-camera]');if(!b)return;if(b.dataset.camera==='reset'){angle=Math.PI/4;distance=focus?30:63;}else angle+=(b.dataset.camera==='left'?-1:1)*.3;draw();};host.addEventListener('click',controls);
 const resize=new ResizeObserver(draw);resize.observe(host);host.dataset.webgl='ready';host.querySelector('.city-render-status')?.remove();draw();
 return{destroy(){dead=true;resize.disconnect();host.removeEventListener('click',controls);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('wheel',wheel);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);gl.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove();}};
}
