/* Real-time refraction on the opening photograph, with a static fallback. */
(() => {
  const canvas=document.querySelector('#water'), dust=document.querySelector('#dust');
  const g=dust.getContext('2d'), stage=document.querySelector('#stage');
  let gl, draw, width=0, height=0, scale=1, grains=[], last=0;
  const hand={x:.5,y:.5,tx:.5,ty:.5,t:-10};
  const cover=document.querySelector('#seascape');
  function resize(){
    width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);
    scale=Math.min(devicePixelRatio,1.65,Math.sqrt(2350000/(width*height)));
    for(const c of [canvas,dust]){c.width=width*scale;c.height=height*scale}
    g.setTransform(scale,0,0,scale,0,0);
    grains=Array.from({length:Math.min(140,Math.ceil(width*.11))},()=>({
      x:Math.random(),y:Math.random(),z:Math.random()*.87+.13,f:Math.random()*6.28
    }));
  }
  window.addEventListener('resize',resize);resize();
  function track(e){
    hand.tx=e.clientX/width;hand.ty=e.clientY/height;
    if(e.type==='pointerdown')hand.t=performance.now()/1000;
  }
  window.addEventListener('pointermove',track,{passive:true});
  window.addEventListener('pointerdown',track,{passive:true});
  stage.onpointerleave=()=>{hand.tx=hand.ty=.5};
  function init(photo){
    gl=canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power',depth:false});
    if(!gl)return;
    const vert='attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const frag='precision highp float; varying vec2 uv; uniform vec2 size,hand;uniform sampler2D sea;uniform float sec,age;'+
    'void main(){float ar=size.x/size.y;vec2 aspect=vec2(ar,1.);vec2 fit=min(vec2(1.),vec2(ar/1.777778,1.777778/ar));'+
    'vec2 q=(uv-.5)*fit*.981+.5+(hand-.5)*.014;float t=sec;float seaLine=smoothstep(.316,.435,q.y);'+
    'vec2 d=(uv-hand)*aspect;float r=length(d);float wave=sin(r*70.-age*14.)*exp(-16.*abs(r-.26*age))*exp(-1.35*age);'+
    'float swell=sin(q.x*19.+t*1.1+sin(q.y*32.-t*.8))*.5+sin(q.x*8.+q.y*42.+t)*.5;'+
    'float chop=sin(q.y*239.+q.x*18.+sin(q.x*25.+t)+t*1.5);'+
    'float near=smoothstep(.27,.34,q.y)*(1.-smoothstep(.42,.52,q.y));'+
    'q.y+=near*(swell*.004+chop*.001)+seaLine*swell*.0019;'+
    'q.x+=sin(q.y*29.+t*.81+sin(q.x*8.-t*.7))*.0018*seaLine;'+
    'q+=fit*d/(.01+r)*wave*.012;vec3 col=texture2D(sea,q).rgb;'+
    'col+=vec3(.69,.94,1.)*pow(max(0.,swell*.6+chop*.4),5.)*.062*near;'+
    'col*=1.+seaLine*(.044*sin(q.x*33.+q.y*3.+t)+.028*swell);'+
    'gl_FragColor=vec4(col+wave*.036,1.);}';
    const prog=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog,sh);
    }
    gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('WebGL');
    gl.useProgram(prog);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const p=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,photo);
    for(const v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE);
    for(const v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.LINEAR);
    const [sz,h,t,age]=['size','hand','sec','age'].map(k=>gl.getUniformLocation(prog,k));
    draw=now=>{
      gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(sz,width,height);gl.uniform2f(h,hand.x,hand.y);
      gl.uniform1f(t,now);gl.uniform1f(age,Math.min(8,now-hand.t));gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }
  const photo=new Image();
  canvas.hidden=true;
  photo.onload=()=>{try{init(photo)}catch(e){draw=null}};
  canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;draw=null});
  if(location.protocol==='file:'){
    const s=document.createElement('script');s.src='image.js';s.onload=()=>photo.src=window.ocean;document.head.append(s);
  }else photo.src='sea.jpg';
  window.seaFrame=(ms,home,power,lit,underwater)=>{
    if(!lit){canvas.hidden=true;dust.hidden=true;return}
    if((ms-last)<30)return;
    last=ms;const t=ms/1000;
    hand.x+=(hand.tx-hand.x)*.09;hand.y+=(hand.ty-hand.y)*.09;
    if(home&&draw){canvas.hidden=false;draw(t)}
    dust.hidden=false;g.clearRect(0,0,width,height);
    g.globalCompositeOperation='lighter';
    for(let i=0;i<grains.length;i++){
      const a=grains[i];
      if(!home&&(!underwater||i>grains.length*.55))break;
      const x=width*a.x+Math.sin(a.f+t*.32)*a.z*11+(hand.x-.5)*a.z*31,
      y=((a.y-t*(.004+a.z*.013))%1+1)%1*height+(hand.y-.5)*a.z*20;
      const fade=home?Math.min(1,Math.max(0,(y/height-.34)*8)):1;
      const alpha=fade*(.23+.16*Math.cos(t*1.31+a.f)+power*.3)*a.z;
      g.fillStyle='rgba(155,242,255,'+alpha+')';g.beginPath();g.arc(x,y,a.z*1.6,0,6.29);g.fill();
      if(a.z>.86){g.fillStyle='rgba(116,214,254,'+alpha*.13+')';g.beginPath();g.arc(x,y,a.z*4.5,0,6.29);g.fill()}
    }
  };
  window.filmPointer=hand;
})();
