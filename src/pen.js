// An ink line round everything solid, for worlds that are meant to look drawn. It works from the finished picture's depth alone: across a flat surface one over the
// distance changes evenly, so wherever it does not there is an edge, either the outline of something or a crease in it. Costs the same however much is on screen.
// lens.js, which finishes the picture, puts this into its shader. `closer(uv)` there gives one over the distance.
export const PEN = `uniform vec2 nib, reach; uniform vec4 ink; uniform float fine;
  float bent(float a, float b, float c){ float p=a-c, q=b-c; return p*q>0.&&min(abs(p),abs(q))>.03*c?0.:abs(p+q)/c; } // a speck by itself, or what has been made see-through by leaving out every other dot, gets no line
  vec3 drawn(vec3 col, vec2 u){ float c=closer(u), z=1./c; if(z>reach.y*2.) return col;
    #define I(x,y) closer(u+vec2(x,y)*nib)
    float e=max(bent(I(-1.,0.),I(1.,0.),c),bent(I(0.,-1.),I(0.,1.),c)); e=max(e,.8*max(bent(I(-.75,-.75),I(.75,.75),c),bent(I(-.75,.75),I(.75,-.75),c)));
    float line=smoothstep(.012,.04,e), crease=smoothstep(.55,1.3,e/fine)*.62, k=max(line,crease)*(1.-smoothstep(reach.x,reach.y,z)*.85);
    return mix(col,min(col,vec3(1.))*.10+ink.rgb,k*ink.a); }`;
