/* ZERO monitor only. Keep the generated CPU kernels for export parity tests,
   thumbnails, disabled accelerators and context loss. No readback on playback. */
(()=>{'use strict';
// Legacy colour and print packs use the same monitor surface. Keep the
// original preview/FFmpeg formulas and the alpha channel of the centre sample.
const extraShaders={
 'lut20':`vec4 px=atUV(x,y);
  ivec3 code=ivec3(floor(px.rgb*255.+.5));
  px.rgb=vec3(texelFetch(line20,ivec2(code.r,0),0).r,texelFetch(line20,ivec2(code.g,0),0).g,texelFetch(line20,ivec2(code.b,0),0).b);`,
 'cube20':`vec4 px=atUV(x,y);
  px.rgb=texture(cube20,(px.rgb*16.+.5)/17.).rgb;`,
 'grade20':`vec4 px=atUV(x,y);
  vec2 c20=2.*uv-1.;
  float shade=1.-style20.w*min(1.,dot(c20,c20)*.5);
  ivec2 ij=ivec2(uv*size);
  int pat=(ij.x*1327+ij.y*3929+((ij.x*ij.y)%47)*73)%257;
  float grain=style20.z*(float(pat)/128.-1.)/255.;
  vec3 col=px.rgb*shade+grain;
  if(style20.x!=0.)col+=style20.x*(px.rgb-.25*(atUV(x-1./w,y).rgb+atUV(x+1./w,y).rgb+atUV(x,y-1./h).rgb+atUV(x,y+1./h).rgb));
  if(style20.y!=0.)col+=style20.y*(px.rgb-.25*(atUV(x-3./w,y).rgb+atUV(x+3./w,y).rgb+atUV(x,y-3./h).rgb+atUV(x,y+3./h).rgb));
  px.rgb=clamp(col,0.,1.);`,
 'p04-dotpress':`vec4 px=atUV(x,y);
  float grain=sin(2.*PI*(22.*x+7.*y))*sin(2.*PI*(4.*x-17.*y))*4.;
  float l=clamp(dot(px.rgb,vec3(.2126,.7152,.0722))*10.-5.+grain,0.,1.);
  px.rgb=(vec3(20.,31.,44.)+l*vec3(214.,189.,147.))/255.;`,
 'p04-cmy':`vec4 px=atUV(x,y);
  vec3 a=vec3(21.*x+9.*y,16.*x-13.*y,25.*x+2.*y);
  vec3 b=vec3(-7.*x+14.*y,12.*x+11.*y,-2.*x+17.*y);
  px.rgb=(24.+218.*clamp(7.*px.rgb-3.+2.8*sin(2.*PI*a)*sin(2.*PI*b),0.,1.))/255.;`,
 'p04-etch':`vec4 px=atUV(x,y);
  float dx=max(1.,floor(w/220.+.5))/w,l=dot(px.rgb,vec3(.2126,.7152,.0722))*255.;
  float q=238.-2.8*255.*abs(atUV(x+dx,y).g-atUV(x-dx,y).g)-.34*(255.-l);
  if(l<138.&&fract(37.*x+23.*y)<.22)q-=58.;
  px.rgb=vec3(clamp(q,14.,246.)/255.);`,
 'p04-riso':`vec4 px=atUV(x,y);
  float dx=max(1.,floor(w/220.+.5))/w,dy=max(1.,floor(h/140.+.5))/h;
  float q=atUV(x+dx,y-dy).r;
  px.rgb=vec3(37.+201.*q,25.+140.*px.g+55.*q,79.+125.*px.g)/255.;`,
 'p04-block':`vec4 px=atUV(x,y);
  vec2 pick=(floor(uv*vec2(31.,19.))+.5)/vec2(31.,19.);
  px.rgb=atUV(pick.x,pick.y).rgb;`,
 'p04-swirl':`vec4 px=atUV(x,y);
  float r=length(vec2((x-.5)*w/h,y-.5));
  float a=1.15*power2(max(0.,1.-r/.55));
  vec2 sw=mat2(cos(a),sin(a),-sin(a),cos(a))*((uv-.5)*size)/size+.5;
  px.rgb=atUV(sw.x,sw.y).rgb;`,
 'p04-grain':`vec4 px=atUV(x,y);
  ivec2 ij=ivec2(uv*vec2(316.,197.));
  int n=(((ij.x*71+ij.y*199)%251)*((ij.x*17+ij.y*101+31)%251))%251;
  px.rgb=clamp(px.rgb+(82./255.)*(float(n)/250.-.5),0.,1.);`,
 'p04-irisglass':`vec4 px=atUV(x,y);px.rgb*=1.-.84*smoothstep(.21,.69,length(uv-.5));`,
 'p04-split':`vec4 px=atUV(x,y);
  float u=max(1.,floor(w*.012+.5))/w;
  px.r=atUV(x+u,y).r;px.b=atUV(x-u,y).b;`,
 'p04-halation':`vec4 px=atUV(x,y);
  float dx=max(1.,floor(w*.013+.5))/w,dy=max(1.,floor(h*.015+.5))/h;
  float q=max(0.,(atUV(x+dx,y).r+atUV(x-dx,y).r+atUV(x,y+dy).r+atUV(x,y-dy).r)*.25-105./255.);
  px.rgb+=vec3(.64,.27,.07)*q*(1.-px.rgb);`
};
const shaders={...window.ZeroShaders20,...extraShaders},programs=new Map(),pending=new Map(),bad=new Set(),queue=new Set();
let cv,gl,parallel20,vertex,texture,scratch,tw=0,th=0,limit=0,disabled=false,scheduled=false,frameCount=0,miss=0,note='';
const vs=`#version 300 es
void main(){
 vec2 pt=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(pt*2.-1.,0.,1.);
}`;
const head=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler3D cube20;
uniform sampler2D line20;
uniform vec4 style20;
uniform sampler2D input20;
uniform vec2 size;
uniform vec4 motion;
uniform bool fromBuffer;
out vec4 color;
const float PI=3.141592653589793;
float power2(float a){return a*a;}
float power3(float a){return a*a*a;}
float power5(float a){return a*a*a*a*a;}
float angle20(float a,float b){
 if(b==0.)return sign(a)*PI*.5;
 return atan(a,b);
}
vec4 atUV(float a,float b){
 vec2 px=clamp(floor(vec2(a,b)*size+size*1.2e-7),vec2(0.),size-1.);
 vec2 uv20=(px+.5)/size;
 if(!fromBuffer)return texture(input20,uv20);
 vec4 rgba20=texture(input20,vec2(uv20.x,1.-uv20.y));
 return vec4(rgba20.rgb/max(rgba20.a,1./255.),rgba20.a);
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 float x=uv.x,y=uv.y,w=size.x,h=size.y;
 float t=motion.x,d=motion.y,p=motion.z,k=motion.w;
`;
const tail=`
 if(k<1.)px=mix(atUV(x,y),px,k);
 color=vec4(px.rgb*px.a,px.a);
}`;
function shader(type,body){
 const sh=gl.createShader(type);gl.shaderSource(sh,body);gl.compileShader(sh);return sh
}
function init(){
 if(disabled)return false;
 if(gl)return true;
 cv=document.createElement('canvas');cv.width=2;cv.height=2;
 const opt={alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,failIfMajorPerformanceCaveat:true,preserveDrawingBuffer:false};
 gl=cv.getContext('webgl2',opt);
 if(!gl){disabled=true;note='WebGL2 unavailable';return false}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();programs.clear();pending.clear();queue.clear();tableTextures.clear();disabled=true;note='context lost'});
 cv.addEventListener('webglcontextrestored',()=>{gl=null;disabled=false;note='';bad.clear()});
 parallel20=gl.getExtension('KHR_parallel_shader_compile');
 limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 vertex=shader(gl.VERTEX_SHADER,vs);
 texture=gl.createTexture();scratch=gl.createTexture();tw=th=0;
 for(const tex of [texture,scratch]){
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 }
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 gl.disable(gl.DITHER);
 return true
}
// Let ANGLE schedule compilation on the GPU process during lookahead.
// When parallel compilation is unavailable, resolve the link on demand.
function compile(id){
 if(!Object.hasOwn(shaders,id)||bad.has(id)||pending.has(id)||programs.has(id)||!init())return;
 const f=shader(gl.FRAGMENT_SHADER,head+shaders[id]+tail),pg=gl.createProgram();
 gl.attachShader(pg,vertex);gl.attachShader(pg,f);gl.linkProgram(pg);
 if(pending.size>=16){
  const [key,stale]=pending.entries().next().value;
  gl.deleteShader(stale.f);gl.deleteProgram(stale.pg);pending.delete(key)
 }
 pending.set(id,{f,pg})
}
function get(id){
 let q=programs.get(id);
 if(q){programs.delete(id);programs.set(id,q);return q}
 compile(id);
 if(!pending.has(id))return null;
 const {f,pg}=pending.get(id);pending.delete(id);
 if(!gl.getProgramParameter(pg,gl.LINK_STATUS)){
  note=(id+': '+(gl.getShaderInfoLog(f)||gl.getProgramInfoLog(pg))).slice(0,230);
  bad.add(id);gl.deleteShader(f);gl.deleteProgram(pg);return null
 }
 gl.deleteShader(f);
 q={pg,grid:gl.getUniformLocation(pg,'cube20'),line:gl.getUniformLocation(pg,'line20'),style:gl.getUniformLocation(pg,'style20'),buffer:gl.getUniformLocation(pg,'fromBuffer'),motion:gl.getUniformLocation(pg,'motion'),size:gl.getUniformLocation(pg,'size')};
 if(programs.size>=32){const [key,old]=programs.entries().next().value;gl.deleteProgram(old.pg);programs.delete(key)}
 programs.set(id,q);return q
}
// Query only completed programs in idle time. Compilation and resolving
// uniforms then finish ahead of the first visible transition frame.
let linkTicket20=false,linked20=0;
function linkReady20(){
 if(!parallel20||linkTicket20||disabled||!pending.size)return;
 linkTicket20=true;
 setTimeout(()=>requestIdleCallback(()=>{
  linkTicket20=false;
  if(disabled||!parallel20||!pending.size)return;
  const [id,item]=pending.entries().next().value;
  try{
   if(gl.getProgramParameter(item.pg,parallel20.COMPLETION_STATUS_KHR)){
    if(get(id))linked20++
   }
  }catch(e){note=String(e);parallel20=null}
  linkReady20()
 },{timeout:130}),18)
}
function schedule(){
 if(!queue.size||scheduled||disabled)return;
 scheduled=true;
 requestIdleCallback(()=>{
  scheduled=false;
  const id=queue.values().next().value;
  if(id){queue.delete(id);try{compile(id);linkReady20()}catch(e){note=String(e);bad.add(id)}}
  schedule()
 },{timeout:170})
}
function warm(id){
 if(!id||disabled||!Object.hasOwn(shaders,id)||programs.has(id)||bad.has(id)||pending.has(id)||queue.has(id))return;
 queue.add(id);schedule()
}
function prepare(c){
 if(disabled)return;
 if(c.color05?.enabled!==false&&c.color05?.strength!==0&&c.color05){
  warm('cube20');
  const b=c.color05.base;
  if(b&&(b.grain||b.vignette||b.sharpness||b.clarity))warm('grade20');
  window.ZeroGrade?.warm?.(c.color05)
 }
 if(c.color04)warm('cube20');
 if(c.studioFX?.length)warm('lut20');
 if(Array.isArray(c.packFX04))for(const row of c.packFX04)if(row&&row.enabled!==false)warm(row.id);
 const j=c.join?.kind;
 if(j){
  if(j.startsWith('zj-')){warm(j+'-in');warm(j+'-out')}
  else warm(j.startsWith('p04-')?j:'join-'+j)
 }
 if(Array.isArray(c.fx05))for(const f of c.fx05)if(f&&f.enabled!==false)warm(f.id)
}
// Chain effects within the same GL context. No GPU -> Canvas2D -> GPU
// synchronization, readPixels, or extra decoder upload between two filters.
function upload(src,w,h){
 if(src===cv){
  gl.bindTexture(gl.TEXTURE_2D,scratch);
  if(tw!==w||th!==h){
   gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,w,h,0);tw=w;th=h
  }else gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
  return 1
 }
 gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
 return 0
}
const tableTextures=new Map();
function tables(q,data){
 if(q.style&&data?.style)gl.uniform4fv(q.style,data.style);
 if(!q.grid&&!q.line)return;
 const grid=!!q.grid,key=grid?data.grid:data.line;
 let handle=tableTextures.get(key);
 const kind=grid?gl.TEXTURE_3D:gl.TEXTURE_2D;
 gl.activeTexture(gl.TEXTURE1);
 try{
  if(!handle){
   handle=gl.createTexture();gl.bindTexture(kind,handle);
   gl.texParameteri(kind,gl.TEXTURE_MIN_FILTER,grid?gl.LINEAR:gl.NEAREST);
   gl.texParameteri(kind,gl.TEXTURE_MAG_FILTER,grid?gl.LINEAR:gl.NEAREST);
   gl.texParameteri(kind,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(kind,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   if(grid){
    gl.texParameteri(kind,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE);
    gl.texImage3D(kind,0,gl.RGBA8,17,17,17,0,gl.RGBA,gl.UNSIGNED_BYTE,key)
   }else{
    const lut=new Uint8Array(1024);
    for(let i=0;i<256;i++){const o=i*4;lut[o]=key[0][i];lut[o+1]=key[1][i];lut[o+2]=key[2][i];lut[o+3]=255}
    gl.texImage2D(kind,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,lut)
   }
   if(tableTextures.size>=18){
    const [old,tex]=tableTextures.entries().next().value;gl.deleteTexture(tex);tableTextures.delete(old)
   }
   tableTextures.set(key,handle)
  }else gl.bindTexture(kind,handle);
  gl.uniform1i(q.grid||q.line,1)
 }finally{gl.activeTexture(gl.TEXTURE0)}
}
function process(src,w,h,id,options){
 if(disabled||w*h<55000)return null;
 return render(src,w,h,[[id,1]],0,0,0,options)
}
function render(src,w,h,seq,t=0,d=0,p=0,options=null){
 if(disabled||!src||!seq?.length||w<=0||h<=0)return null;
 try{
  if(!init()||w>limit||h>limit)return null;
  const stages=seq.map(([id,k])=>[get(id),k]);
  if(stages.some(([q])=>!q))return null;
  for(const [q,k] of stages){

   const sw=src.videoWidth||src.naturalWidth||src.width,sh=src.videoHeight||src.naturalHeight||src.height;
   if(!sw||!sh||sw>limit||sh>limit||src.readyState<2)return null;
   const copied=upload(src,sw,sh);
   if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
   gl.viewport(0,0,w,h);gl.useProgram(q.pg);
   gl.uniform2f(q.size,w,h);gl.uniform4f(q.motion,t,d,p,k);
   gl.uniform1i(q.buffer,copied);if(options)tables(q,options);
   gl.drawArrays(gl.TRIANGLES,0,3);
   src=cv;frameCount++
  }
  return gl.isContextLost()?null:cv
 }catch(e){miss++;note=String(e);return null}
}
function mask(ctx,src,x,y,w,h,id,p){
 if(w*h<55000||!(p>0&&p<1))return false;
 const k=zeroRasterScale(w,h);
 const pic=render(src,Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)),[[id,1]],0,0,p);
 if(!pic)return false;
 ctx.drawImage(pic,x,y,w,h);return true
}
window.ZeroRaster20={process,owns:src=>src===cv,render,mask,prepare,stats:()=>({frameCount,miss,note,disabled,linked20,failed:[...bad],size:programs.size})};
})();
