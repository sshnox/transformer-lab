'use strict';
// Orthographic projection of each matrix onto a horizontal plane.
const Scene = (() => {
  const host = document.getElementById('scene');
  let angle = .62, tilt = .36, scale = 1, drag, last;
  const palette=['#52dcff','#62aafa','#9488ff','#45e5f6','#a893ff','#739aff','#5ae1bb'];
  function render(layers, active, token) {
    last=[layers,active,token];
    const c=Math.cos(angle), s=Math.sin(angle);
    const point=(x,z,y)=>[180+(x*c-z*s)*scale, y+(x*s+z*c)*tilt*scale];
    const tile=(x,z,w,d,y)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]]
      .map(([a,b])=>point(a,b,y).map(v=>v.toFixed(1)).join(',')).join(' ');
    let svg='<svg viewBox="0 0 480 460" aria-hidden="true"><defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>';
    const ys=layers.map((_,i)=>50+i*60);
    for(const x of [-74,74]) for(const z of [-38,38]){
      const [a,b]=point(x,z,50);
      svg+='<path d="M'+a+' '+b+'v360" stroke="#5895ca" opacity=".52" stroke-dasharray="2 5"/>';
    }
    layers.forEach(({name,values},i)=>{
      const color=palette[i],y=ys[i], on=i===active;
      const frame=tile(-88,-44,176,88,y);
      const cols=Math.min(12,values[0].length),rows=values.length;
      const w=162/cols,d=78/rows;
      svg+='<g data-index="'+i+'">';
      if(on)svg+='<polygon points="'+frame+'" fill="'+color+'" filter="url(#glow)" opacity=".52"/>';
      svg+='<polygon points="'+tile(-88,-44,176,88,y+5)+'" fill="#112745" stroke="'+color+'" stroke-opacity=".35"/>';
      svg+='<polygon points="'+frame+'" fill="#102442" stroke="'+color+'" stroke-width="'+(on?2:1)+'"/>';
      for(let r=0;r<rows;r++)for(let j=0;j<cols;j++){
        const v=Math.abs(values[r][j]);
        const intensity=Math.min(1,v/(1+v)*1.35);
        const opacity=(.16+intensity*.64+(r===token?.18:0))*(on?1:.74);
        svg+='<polygon points="'+tile(-81+j*w,-39+r*d,w-1.5,d-1,y)+'" fill="'+color+'" opacity="'+opacity.toFixed(2)+'"/>';
      }
      svg+='<path d="M283 '+y+'h33" stroke="'+color+'" opacity=".6"/><circle cx="316" cy="'+y+'" r="3" fill="'+color+'"/>';
      svg+='<rect x="323" y="'+(y-16)+'" width="150" height="32" rx="7" fill="'+color+'" opacity="'+(on?.16:0)+'"/>';
      svg+='<text x="332" y="'+(y+5)+'" fill="var(--text)" font-size="14" font-weight="'+(on?700:450)+'">'+name+'</text></g>';
    });
    host.innerHTML=svg+'</svg>';
  }
  function adjust(dx=0,dy=0,zoom=0){
    angle+=dx;
    tilt=Math.max(.14,Math.min(.52,tilt+dy));
    scale=Math.max(.6,Math.min(1.4,scale+zoom));
    if(last)render(...last);
  }
  function reset(){angle=.62;tilt=.36;scale=1;adjust();}
  host.onpointerdown=e=>{
    drag={x:e.clientX,y:e.clientY,start:e.target.closest('[data-index]')?.dataset.index,dist:0};
    host.setPointerCapture(e.pointerId);
  };
  host.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.dist+=Math.hypot(dx,dy);
    drag.x=e.clientX;drag.y=e.clientY;
    adjust(dx*.012,dy*.003);
  };
  host.onpointerup=()=>{
    if(drag && drag.dist<6 && drag.start!=null)document.querySelectorAll('#stages button')[Number(drag.start)].click();
    drag=null;
  };
  host.onpointercancel=host.onlostpointercapture=()=>{drag=null;};
  host.addEventListener('wheel',e=>{e.preventDefault();adjust(0,0,-Math.sign(e.deltaY)*.06);},{passive:false});
  host.onkeydown=e=>{
    const moves={ArrowLeft:[-.15],ArrowRight:[.15],ArrowUp:[0,.04],ArrowDown:[0,-.04],'+':[0,0,.08],'-':[0,0,-.08]};
    if(moves[e.key]){e.preventDefault();adjust(...moves[e.key]);}
  };
  document.getElementById('home').onclick=reset;
  document.getElementById('plus').onclick=()=>adjust(0,0,.1);
  document.getElementById('minus').onclick=()=>adjust(0,0,-.1);
  return {render,reset};
})();
