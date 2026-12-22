// A photographed garment, relit in the browser. Folds come from a depth map, warmth from a small heat field.
window.Light=function(cv){
const gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl)return null;
const V=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const F=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D tf,td,th;uniform vec2 vp,sz,ct;uniform vec3 L;uniform float cool,amb,key,sh,fade,t,glow;
float A(vec2 u,float l){vec2 q=clamp(u,0.,1.);float d=length((u-q)*sz)/min(sz.x,sz.y);return textureLod(tf,q,l).a*(1.-smoothstep(0.,.022*l*.55,d));}
void main(){vec2 px=vec2(v.x,1.-v.y)*vp;vec2 u=(px-ct)/sz+.5;vec2 e=1./vec2(textureSize(td,0));
 // soft shadow on the ground behind
 vec2 so=vec2(-L.x*.035,.030+.02*(1.-L.y));float s=A(u-so*.6,4.)*.35+A(u-so,5.)*.4+A(u-so*1.7,6.)*.35;s*=sh;
 float h=texture(th,clamp(u,0.,1.)).r;vec4 f=texture(tf,u);float a=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?0.:smoothstep(.35,.75,f.a);
 vec2 k=e*1.6;float dx=texture(td,u+vec2(k.x,0.)).r-texture(td,u-vec2(k.x,0.)).r,dy=texture(td,u+vec2(0.,k.y)).r-texture(td,u-vec2(0.,k.y)).r;
 vec2 q=1./vec2(textureSize(tf,0));vec3 lw=vec3(.3,.59,.11);float gx=dot(textureLod(tf,u+vec2(q.x*1.5,0.),1.).rgb-textureLod(tf,u-vec2(q.x*1.5,0.),1.).rgb,lw),gy=dot(textureLod(tf,u+vec2(0.,q.y*1.5),1.).rgb-textureLod(tf,u-vec2(0.,q.y*1.5),1.).rgb,lw);
 vec3 N=normalize(vec3(-dx*3.4+gx*.55,-dy*3.4+gy*.55,1.));vec2 w=(px-ct)/min(vp.x,vp.y);vec3 l=vec3(L.xy-w*vec2(1.,1.)*1.0,L.z);float dist=length(l);l/=dist;
 float D=max(dot(N,l),0.),fall=1./(1.+dist*dist*.55);vec3 c=f.rgb*f.rgb;vec3 H=normalize(l+vec3(0.,0.,1.));float sp=pow(max(dot(N,H),0.),26.)*.10;
 vec3 lit=c*(amb+key*D*fall)+sp*fall*key*.5;
 float g=dot(lit,vec3(.25,.6,.15));float fr=fract(sin(dot(floor(u*vec2(900.,1100.)),vec2(12.99,78.23)))*43758.5);vec3 cold=vec3(mix(g,.60,.42))*vec3(.90,.975,1.075)+.05;cold+=smoothstep(.985,1.,fr)*.10+smoothstep(.25,-.5,N.y)*.10;
 float m=smoothstep(.03,.60,h);lit=mix(vec3(dot(lit,vec3(.3,.59,.11))),lit,1.+.22*cool*m);vec3 col=mix(mix(lit,cold,cool),lit,m);
 float em=smoothstep(.62,1.15,h)*cool;col+=vec3(.105,.030,.008)*em;col*=fade;
 float hb=textureLod(th,clamp(u,0.,1.),0.).r;
 vec3 oc=sqrt(max(col,0.));float al=a;vec4 r=vec4(oc*al,al);float sa=clamp(s*(1.-al),0.,1.);vec3 sc=mix(vec3(.06,.07,.085),vec3(.55,.20,.08),glow*.6);r+=vec4(sc*sa,sa);o=r;}`;
const pr=gl.createProgram();for(const[y,x]of[[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,F]]){const s=gl.createShader(y);gl.shaderSource(s,x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));gl.attachShader(pr,s);}gl.linkProgram(pr);gl.useProgram(pr);const U={};for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(pr,i).name;U[a]=gl.getUniformLocation(pr,a);}
const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);gl.uniform1i(U.tf,0);gl.uniform1i(U.td,1);gl.uniform1i(U.th,2);
const tex=(mip)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t;};
const heat=tex();gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array([0]));
const C={},R=window.ROOT||'',img=s=>new Promise((y,n)=>{const i=new Image();i.onload=()=>y(i);i.onerror=n;i.src=s;});
return{C,load:id=>C[id]||(C[id]=Promise.all([img(SHOP.pic('g_'+id)),img(R+'img/d_'+id+'.png')]).then(([a,d])=>{const g={asp:a.width/a.height};g.f=tex(1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a);gl.generateMipmap(gl.TEXTURE_2D);g.d=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,d);const q=document.createElement('canvas');q.width=96;q.height=112;const x=q.getContext('2d',{willReadFrequently:true});x.drawImage(a,0,0,96,112);const p=x.getImageData(0,0,96,112).data;g.mask=new Uint8Array(96*112).map((_,k)=>p[k*4+3]>90?1:0);return C[id].g=g;})),
setHeat(a){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,heat);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,96,112,0,gl.RED,gl.UNSIGNED_BYTE,a);},
clear(){gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);},
// box: centre and size in css pixels; W,H canvas size in css pixels
draw(g,W,H,cx,cy,w,h,o){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,g.f);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,g.d);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,heat);gl.uniform2f(U.vp,W,H);gl.uniform2f(U.sz,w,h);gl.uniform2f(U.ct,cx,cy);gl.uniform3f(U.L,...o.L);gl.uniform1f(U.cool,o.cool||0);gl.uniform1f(U.amb,o.amb);gl.uniform1f(U.key,o.key);gl.uniform1f(U.sh,o.sh);gl.uniform1f(U.fade,o.fade===undefined?1:o.fade);gl.uniform1f(U.glow,o.glow||0);gl.drawArrays(gl.TRIANGLES,0,3);}};
};
