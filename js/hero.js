/* The opening scene: a cortado poured in real time.
 *
 * A small fluid simulation (velocity, pressure, milk) runs in the glass, and
 * one shader draws the glass around it. The pointer stirs the drink.
 * Without WebGL 2 the page falls back to the app's own glass drawing. */
{
  const hero = document.querySelector('.hero');
  const canvas = document.getElementById('pour');
  const labels = ['.l1', '.l2', '.l3'].map((q) => document.querySelector(q));
  const still = window.cofyStill;

  const VS = `#version 300 es
  in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
  const HEAD = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D; in vec2 v; out vec4 o;
  // Phone graphics chips differ where GLSL leaves the answer open: pow() of a
  // negative number and smoothstep() with its edges swapped can both come out
  // as "not a number", which shows as black specks. These two are exact.
  float sq(float x){ return x*x; }
  float ramp(float a, float b, float x){ float k = clamp((x-a)/(b-a),0.,1.); return k*k*(3.-2.*k); }`;

  // Velocity: moved by itself, pushed by the stream, the pointer and a slow
  // convection; still at the walls and above the surface.
  const FS_VEL = HEAD + `
  uniform sampler2D uV; uniform float dt, t, level; uniform vec2 px;
  uniform vec4 jet;            // x, y, down speed, radius
  uniform vec4 stir; uniform float stirR;
  float g(vec2 d, float r){ return exp(-dot(d,d)/(r*r)); }
  void main(){
    vec2 u = texture(uV, v - dt*texture(uV,v).xy).xy;
    float l = texture(uV,v-vec2(px.x,0.)).y, r = texture(uV,v+vec2(px.x,0.)).y;
    float b = texture(uV,v-vec2(0.,px.y)).x, a = texture(uV,v+vec2(0.,px.y)).x;
    float w = (r-l)-(a-b);
    vec2 n = vec2(abs(texture(uV,v+vec2(0.,px.y)).x)-abs(b), abs(l)-abs(r));
    u += dt*3.2*w*n/(length(n)+.02);
    u.y -= dt*jet.z*g(v-jet.xy, jet.w);
    u.x += dt*jet.z*.35*sin(t*7.)*g(v-jet.xy-vec2(0.,-.08), jet.w*1.6);
    u += stir.zw*g(v-stir.xy, stirR);
    u += dt*.10*vec2(sin(v.y*7.+t*.31)*cos(v.x*5.-t*.23), .7*cos(v.x*6.3+t*.27)*sin(v.y*4.-t*.19));
    u *= 1. - .55*dt;
    float wall = ramp(0.,.05,v.x)*ramp(1.,.95,v.x)*ramp(0.,.05,v.y)*ramp(level+.01,level-.03,v.y);
    if(!(dot(u,u)<1e4)) u = vec2(0.);
    o = vec4(clamp(u,-3.,3.)*wall,0.,1.);
  }`;
  const FS_DIV = HEAD + `
  uniform sampler2D uV; uniform vec2 px;
  void main(){ o = vec4(.5*(texture(uV,v+vec2(px.x,0.)).x-texture(uV,v-vec2(px.x,0.)).x
    +texture(uV,v+vec2(0.,px.y)).y-texture(uV,v-vec2(0.,px.y)).y),0.,0.,1.); }`;
  const FS_PRE = HEAD + `
  uniform sampler2D uP, uD; uniform vec2 px;
  void main(){ o = vec4((texture(uP,v+vec2(px.x,0.)).x+texture(uP,v-vec2(px.x,0.)).x
    +texture(uP,v+vec2(0.,px.y)).x+texture(uP,v-vec2(0.,px.y)).x-texture(uD,v).x)*.25,0.,0.,1.); }`;
  const FS_GRA = HEAD + `
  uniform sampler2D uV, uP; uniform vec2 px;
  void main(){ o = vec4(texture(uV,v).xy-.5*vec2(texture(uP,v+vec2(px.x,0.)).x-texture(uP,v-vec2(px.x,0.)).x,
    texture(uP,v+vec2(0.,px.y)).x-texture(uP,v-vec2(0.,px.y)).x),0.,1.); }`;
  // Milk: carried along, added by the stream, slowly settling into layers.
  const FS_DYE = HEAD + `
  uniform sampler2D uV, uM; uniform float dt, level, milk, settle; uniform vec4 jet;
  void main(){
    float m = texture(uM, v - dt*texture(uV,v).xy).x;
    vec2 d = v-jet.xy;
    m += dt*milk*7.*exp(-dot(d,d)/(jet.w*jet.w*.8));
    float want = .74*ramp(.12,.92,v.y/max(level,.01));
    m += (want-m)*settle*dt;
    o = vec4(m>0. ? min(m,1.) : 0.,0.,0.,1.);
  }`;

  const FS_SHOW = HEAD + `
  uniform sampler2D uM; uniform vec2 res, base; uniform float H, t, level, foam, jetOn, jetMilk, jetX, dpr, fade;
  uniform vec2 look;
  const float E = .115, B = .105, PI = 3.14159265;
  // Random numbers come from a small ready-made table. Working them out here
  // needs 32-bit whole numbers; a phone may use 16 and leave black specks.
  uniform sampler2D uN;
  float hash(vec2 p){ return texelFetch(uN, ivec2(p)&255, 0).x; }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
  float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }
  // Outer wall of a Gibraltar glass, by height.
  float R(float y){
    float r = .272 + .022*ramp(0.,.42,y) + .044*ramp(.385,.475,y) + .046*clamp((y-.45)/.55,0.,1.);
    float c = clamp(1.-y/.035,0.,1.);
    return r - .026*(1.-sqrt(1.-c*c));
  }
  float glow(vec2 q, vec2 c, float s){ vec2 d=(q-c)/s; return exp(-dot(d,d)); }
  vec3 drink(float m){
    vec3 c = mix(vec3(.082,.040,.020), vec3(.300,.140,.058), ramp(0.,.20,m));
    c = mix(c, vec3(.560,.330,.170), ramp(.14,.44,m));
    c = mix(c, vec3(.780,.595,.410), ramp(.40,.74,m));
    return mix(c, vec3(.930,.845,.725), ramp(.72,1.,m));
  }
  void main(){
    vec2 px = v*res, q = v*vec2(res.x/res.y,1.);
    float asp = res.x/res.y;
    // The app's ambient lights: copper, sand, earth and one cool.
    vec3 c = vec3(.0196,.0157,.0118);
    c += vec3(.77,.48,.23)*.30*glow(q,vec2(asp*.80+look.x*.03,.88),.52);
    c += vec3(.49,.29,.15)*.30*glow(q,vec2(asp*.02,.36),.46);
    c += vec3(.91,.71,.48)*.07*glow(q,vec2(asp*.42,.98),.40);
    c += vec3(.16,.30,.46)*.20*glow(q,vec2(asp*.98,.12),.40);

    vec2 s = (px-base)/H; s.x -= look.x*.012;
    float ax = abs(s.x), aa = 1.4/H;
    float L = B + level*(1.-B-.03);
    float mTop = texture(uM,vec2(.5,level*.9)).x;

    // Light pooled on the table, and the glass mirrored in it.
    vec3 warm = mix(vec3(.78,.40,.14), vec3(.86,.62,.38), mTop);
    c += warm*.34*exp(-s.x*s.x/.16-sq((s.y+.035)/.055));
    c += warm*.10*exp(-s.x*s.x/.9-sq((s.y+.03)/.13));
    if(s.y<0.){
      float my=-s.y*1.04, k = ramp(R(my)+.02,R(my)-.05,ax)*exp(-my*6.5);
      vec2 mu = vec2(.5+asin(clamp(s.x/R(my),-1.,1.))/PI*.96, clamp((my-B)/(1.-B),0.,1.));
      vec3 mc = my<B? vec3(.22,.13,.07) : (my<L? drink(texture(uM,mu).x) : vec3(.05));
      c = mix(c, mc*.62, k*.34);
    }

    // The falling stream, behind the front of the glass.
    float sw = (.0105+.0012*sin(s.y*17.+t*19.+2.*sin(s.y*5.+t*3.))+.0009*sin(s.y*47.+t*37.))*mix(.8,1.,jetOn);
    float sx = jetX + .004*sin(t*2.3+s.y*3.);
    float sd = (s.x-sx)/sw;
    float str = ramp(1.15,.85,abs(sd))*step(L,s.y)*jetOn;
    if(asp<1.) str *= ramp(1.13,1.0,s.y); // on a phone the words stand right above
    vec3 sc = mix(vec3(.30,.135,.050), vec3(.93,.86,.75), jetMilk);
    sc *= .55+.75*sqrt(max(0.,1.-sd*sd)); sc += .45*exp(-sq((sd+.35)*4.))*mix(vec3(1.,.72,.45),vec3(1.),jetMilk);

    float Ry = R(clamp(s.y,0.,1.));
    float side = ramp(aa,-aa,ax-Ry)*step(0.,s.y)*step(s.y,1.);
    float r0 = R(.02), r1 = R(1.);
    float under = step(s.y,0.)*ramp(1.03,.97,length(vec2(s.x/r0,s.y/(E*r0))));
    float over = step(1.,s.y)*ramp(1.+aa*3.,1.-aa*3.,length(vec2(s.x/r1,(s.y-1.)/(E*r1))));
    float body = max(side,max(under,over));

    if(body>.001){
      // Height on the front wall that this pixel looks at.
      float h = s.y + E*sqrt(max(Ry*Ry-s.x*s.x,0.));
      float Rh = R(clamp(h,0.,1.)); h = s.y + E*sqrt(max(Rh*Rh-s.x*s.x,0.)); Rh = R(clamp(h,0.,1.));
      float n = clamp(s.x/Rh,-1.,1.), nz = sqrt(max(0.,1.-n*n)), ang = asin(n);
      vec3 g = c*.78 + vec3(.020,.018,.017);
      // The far wall of the empty glass.
      g += vec3(.10,.085,.07)*(1.-nz)*.6;

      float ri = Rh-.017, inn = ramp(aa,-aa,ax-ri);
      float rL = R(L)-.017;
      vec2 top = vec2(s.x/rL,(s.y-L)/(E*rL));
      float surf = ramp(1.02,.99,length(top));
      float liq = inn*step(h,L)*ramp(B-.004,B+.004,h);
      if(liq>0. && surf<1.){
        float a = asin(clamp(s.x/ri,-1.,1.));
        vec2 uv = vec2(.5+a/PI*.97, (h-B)/(1.-B));
        float wob = .012*(fbm(vec2(a*3.2,t*.10))-.5);
        float m = texture(uM,uv).x;
        // A second look deeper into the drink gives it body.
        m = mix(m, texture(uM,vec2(.5+a/PI*.7,uv.y-.015)).x, .28);
        vec3 k = drink(m);
        float dep = L-h;
        float cre = ramp(.034+wob,.012,dep-foam*.075)*(1.-foam*.25);
        vec3 crema = mix(vec3(.50,.285,.125),vec3(.72,.46,.235),fbm(vec2(a*14.,h*70.)));
        k = mix(k, crema, cre*.88);
        float fo = ramp(.006,-.004,dep-foam*(.078+wob*1.5));
        vec3 fc = vec3(.935,.875,.785)*(.90+.16*fbm(vec2(a*26.,h*120.+t*.05)));
        k = mix(k, fc, fo*step(.02,foam));
        float lam = .42+.78*pow(max(0.,n*-.50+nz*.80),1.25);
        k *= lam;
        // Light through the thin edges: coffee glows red-brown.
        k += vec3(.56,.215,.055)*pow(abs(n),4.)*(1.-m)*.62*(n>0.?1.:.55);
        k += vec3(.95,.60,.30)*pow(max(0.,n),7.)*.30;
        k += vec3(.52,.23,.07)*exp(-(h-B)/.045)*.55*(1.-m*.6)*nz;
        g = mix(g,k,liq);
      }
      if(level>.01){
        float rr = length(top), th = atan(top.y,top.x+1e-5);
        float sp = fbm(vec2(th*1.3+rr*3.2-t*.12, rr*4.5+t*.04)+fbm(top*2.6+t*.05)*1.6);
        vec3 k = mix(vec3(.42,.225,.095),vec3(.74,.475,.250),ramp(.30,.68,sp));
        float white = ramp(.62-.55*foam,.80-.42*foam,sp+foam*.22);
        vec3 fm = vec3(.955,.885,.780)*(.93+.10*fbm(top*vec2(34.,30.)));
        fm = mix(fm, vec3(.80,.575,.350), ramp(.50,.74,sp)*.50);
        k = mix(k, fm, white*ramp(0.,.25,foam));
        vec2 jd = vec2(s.x-sx,(s.y-L)/E); float jl = length(jd);
        k += vec3(.5,.4,.3)*jetOn*sin(jl*95.-t*17.)*exp(-jl*15.)*.55;
        k *= mix(.80+.32*top.y, .93+.10*top.y, foam)+.16*(1.-.6*foam)*exp(-sq((top.x+.45)*2.5));
        k = mix(k,k*mix(.55,.86,foam),ramp(.86,1.,rr)*.7);
        k += vec3(1.,.86,.68)*ramp(.955,.985,rr)*.26*step(top.y,0.);
        g = mix(g,k,surf*inn);
      }
      g = mix(g,sc,str);

      // Thick base: it gathers the light of the drink.
      float bs = ramp(B+.004,B-.006,h);
      float fac = abs(sin(ang*7.+.4));
      vec3 bc = mix(vec3(.055,.040,.032), warm*.92, .20+.42*pow(fac,3.)*nz+.40*exp(-sq((h-.028)/.016)));
      bc += vec3(1.,.90,.78)*(.34*exp(-sq((h-B+.012)/.006))+.24*exp(-sq((h-.012)/.007)))*(.35+.65*fac);
      g = mix(g,bc,bs*.92);

      // Facets on the lower half, and the shoulder above them.
      float fe = abs(fract(ang/PI*8.+.5)-.5);
      float low = ramp(.405,.36,h)*ramp(B,B+.03,h);
      g += vec3(1.,.93,.84)*low*(.13*ramp(.045,.0,fe)+.030*ramp(.5,.1,fe))*(.4+.6*nz);
      g += vec3(1.,.90,.78)*exp(-sq((h-.430)/.013))*(.10+.20*sq(max(0.,-n))+.16*pow(max(0.,n),3.));

      // Soft boxes and bright edges.
      float win = ramp(.13,.20,h)*ramp(.985,.93,h)*(1.-.75*exp(-sq((h-.445)/.030)));
      g += vec3(1.,.96,.90)*win*.30*ramp(-.80,-.735,n)*ramp(-.565,-.625,n);
      g += vec3(1.,.96,.90)*win*.09*ramp(-.52,-.505,n)*ramp(-.46,-.48,n);
      g += vec3(1.,.78,.54)*win*.17*ramp(.80,.84,n)*ramp(.93,.88,n);
      g += vec3(1.,.92,.82)*pow(abs(n),16.)*.34;
      float edge = exp(-sq((ax-Ry+.0035)/.0030))*side;
      g += vec3(1.,.93,.84)*edge*.42;

      // Rim.
      float e1 = length(vec2(s.x/r1,(s.y-1.)/(E*r1))), e2 = length(vec2(s.x/(r1-.017),(s.y-1.)/(E*(r1-.017))));
      float ring = ramp(1.02,.995,e1)*ramp(.985,1.01,e2);
      float ra = atan((s.y-1.)/E,s.x);
      g += vec3(1.,.95,.88)*ring*(.20+.42*pow(max(0.,.5+.5*cos(ra-2.5)),5.)+.34*pow(max(0.,.5+.5*cos(ra+.75)),9.));
      c = mix(c,g,body);
    }
    c = mix(c,sc,str*(1.-body));

    // Steam.
    if(s.y>L && s.y<1.75 && ax<.62){
      float up = s.y-L;
      vec2 w = vec2(s.x*3.4+.55*sin(up*4.-t*.55)+look.x*.25, up*1.9-t*.21);
      float d = fbm(w+fbm(w*1.7+t*.06)*1.15);
      c += vec3(.96,.90,.83)*pow(ramp(.44,.82,d),1.6)*.20*ramp(0.,.22,up)*ramp(1.05,.30,up)*exp(-s.x*s.x*9.);
    }
    c *= mix(1.,ramp(0.,.16,v.y),.96);
    c += vec3(.0196,.0157,.0118)*(1.-ramp(0.,.16,v.y));
    c = pow(max(c,0.),vec3(.90));
    c += (hash(px+fract(t)*91.)-.5)/160.;
    o = vec4(c*fade+(1.-fade)*vec3(.0196,.0157,.0118),1.);
  }`;

  const start = () => {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return false;

    const shader = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const vs = shader(gl.VERTEX_SHADER, VS);
    const program = (fs) => {
      const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
        const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n);
      }
      return { p, u };
    };
    const P = { vel: program(FS_VEL), div: program(FS_DIV), pre: program(FS_PRE), gra: program(FS_GRA), dye: program(FS_DYE), show: program(FS_SHOW) };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const target = (w, h, inner, fmt, filter) => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, gl.HALF_FLOAT, null);
      for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no float targets');
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fb, w, h };
    };
    const pair = (...a) => { let x = target(...a), y = target(...a); return { get r() { return x; }, get w() { return y; }, swap() { [x, y] = [y, x]; } }; };
    const VW = 104, VH = 120, MW = 320, MH = 368;
    const vel = pair(VW, VH, gl.RG16F, gl.RG, gl.LINEAR), pre = pair(VW, VH, gl.R16F, gl.RED, gl.NEAREST);
    const div = target(VW, VH, gl.R16F, gl.RED, gl.NEAREST), milk = pair(MW, MH, gl.R16F, gl.RED, gl.LINEAR);

    const noise = gl.createTexture(), grains = new Uint8Array(256 * 256);
    for (let i = 0; i < grains.length; i++) grains[i] = Math.random() * 256;
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, grains);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);

    const pass = (prog, to, tex, set) => {
      gl.useProgram(prog.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
      gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
      Object.entries(tex).forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform1i(prog.u[name], i); });
      if (prog.u.px) gl.uniform2f(prog.u.px, 1 / VW, 1 / VH);
      set?.(prog.u); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // The pour, in seconds: espresso, then milk, then foam. Afterwards a
    // thread of milk now and then keeps the drink moving.
    const ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    const lin = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
    const scene = (t) => {
      const esp = lin(-1.6, 3.2, t), mk = lin(3.9, 8.2, t), idle = t > 12 ? (t - 12) % 11 : 99;
      const thread = ease(5, 5.4, idle) * (1 - ease(6.8, 7.2, idle));
      const level = .16 + .28 * esp + .36 * mk;
      return {
        level, foam: ease(6.9, 9.4, t), esp, mk,
        jet: Math.max((1 - ease(3.0, 3.35, t)), ease(3.75, 3.95, t) * (1 - ease(8.1, 8.4, t)), thread * .75),
        milk: t > 3.6 ? 1 : 0,
        x: .035 * Math.sin(t * .9) - .02,
      };
    };

    let base = [0, 0], H = 1, dpr = 1, look = [0, 0], lookTo = [0, 0];
    const layout = () => {
      const r = hero.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, r.width < 760 ? 1.75 : 1.4);
      if (r.width * r.height * dpr * dpr > 3.4e6) dpr = Math.sqrt(3.4e6 / (r.width * r.height));
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      const spot = document.querySelector('.glass-spot').getBoundingClientRect();
      const h = Math.min(spot.height * .90, spot.width / .84);
      base = [(spot.left - r.left + spot.width / 2) * dpr, (r.bottom - spot.bottom + spot.height * .045) * dpr]; H = h * dpr;
      hero.style.setProperty('--gx', `${spot.left - r.left + spot.width / 2}px`);
      hero.style.setProperty('--gh', `${h}px`);
      hero.style.setProperty('--gb', `${r.bottom - spot.bottom + spot.height * .045}px`);
    };

    const stir = { x: .5, y: .5, dx: 0, dy: 0, on: false };
    let last = null;
    addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      if (r.bottom < 0) return;
      lookTo = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2];
      const x = ((e.clientX - r.left) * dpr - base[0]) / H, y = ((r.bottom - e.clientY) * dpr - base[1]) / H;
      const u = .5 + x / .72, w = (y + .03 - .105) / .895;
      if (last && u > -.1 && u < 1.1 && w > -.1 && w < 1.1) {
        stir.x = u; stir.y = w;
        stir.dx += Math.max(-.6, Math.min(.6, (u - last[0]) * 5)); stir.dy += Math.max(-.6, Math.min(.6, (w - last[1]) * 5));
        if (Math.hypot(stir.dx, stir.dy) > .05) hero.classList.add('stirred');
      }
      last = [u, w];
    }, { passive: true });

    const step = (t, dt) => {
      const s = scene(t), lv = s.level * .97;
      const jet = [.5 + s.x / .72, lv - .03, s.jet * (s.milk ? 9.5 : 7), s.milk ? .055 : .05];
      pass(P.vel, vel.w, { uV: vel.r }, (u) => {
        gl.uniform1f(u.dt, dt); gl.uniform1f(u.t, t); gl.uniform1f(u.level, lv); gl.uniform4f(u.jet, ...jet);
        gl.uniform4f(u.stir, stir.x, stir.y, stir.dx, stir.dy); gl.uniform1f(u.stirR, .10);
      }); vel.swap(); stir.dx = stir.dy = 0;
      pass(P.div, div, { uV: vel.r });
      for (let i = 0; i < 14; i++) { pass(P.pre, pre.w, { uP: pre.r, uD: div }); pre.swap(); }
      pass(P.gra, vel.w, { uV: vel.r, uP: pre.r }); vel.swap();
      pass(P.dye, milk.w, { uV: vel.r, uM: milk.r }, (u) => {
        gl.uniform1f(u.dt, dt); gl.uniform1f(u.level, lv); gl.uniform1f(u.milk, s.milk * s.jet); gl.uniform4f(u.jet, ...jet);
        gl.uniform1f(u.settle, t > 9 ? .085 : 0);
      }); milk.swap();
      return s;
    };
    const draw = (s, t, fade) => pass(P.show, null, { uM: milk.r, uN: { tex: noise } }, (u) => {
      gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform2f(u.base, ...base); gl.uniform1f(u.H, H); gl.uniform1f(u.t, t);
      gl.uniform1f(u.level, s.level); gl.uniform1f(u.foam, s.foam); gl.uniform1f(u.jetOn, s.jet); gl.uniform1f(u.jetMilk, s.milk); gl.uniform1f(u.jetX, s.x);
      gl.uniform1f(u.fade, fade); gl.uniform2f(u.look, ...look);
    });
    // The three labels show what is in the glass so far.
    const say = (s) => {
      const v = [[s.esp > .02, `${Math.round(18 + 18 * s.esp)} g`], [s.mk > .03, `${Math.round(40 * s.mk)} g`], [s.foam > .35, '5 mm']];
      labels.forEach((el, i) => {
        el.classList.toggle('on', v[i][0]);
        const b = el.querySelector('b'); if (b.textContent !== v[i][1]) b.textContent = v[i][1];
      });
    };

    layout();
    new ResizeObserver(() => { layout(); if (still) draw(scene(11.5), 11.5, 1); }).observe(hero);

    if (still) {
      let s; for (let t = 0; t < 11.5; t += 1 / 40) s = step(t, 1 / 40);
      draw({ ...s, jet: 0 }, 11.5, 1); say({ ...s, esp: 1, mk: 1, foam: 1 });
      return true;
    }
    // Start with the shot already running, so there is a drink at once.
    let t = -.4, prev = 0, seen = true, raf = 0, slow = 0;
    for (; t < 0; t += 1 / 40) step(t, 1 / 40);
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(1 / 30, prev ? (now - prev) / 1000 : 1 / 60);
      // A slow graphics chip gets fewer pixels rather than fewer frames.
      if (prev && now - prev > 40 && now - prev < 400) { if (++slow > 45 && dpr > .75) { slow = -60; const k = .75; canvas.width *= k; canvas.height *= k; base = base.map((x) => x * k); H *= k; dpr *= k; } }
      prev = now; t += dt;
      look = look.map((x, i) => x + (lookTo[i] - x) * .05);
      const s = step(t, dt); draw(s, t, ease(-.1, .7, t)); say(s);
      if (seen && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && seen && !document.hidden) { prev = 0; raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(hero);
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); seen = false; document.documentElement.classList.add('no-gl'); });
    window.cofyHero = { at: () => t, step: (n) => { for (let i = 0; i < n; i++) { t += 1 / 40; step(t, 1 / 40); } const s = scene(t); draw(s, t, 1); say(s); } };
    wake();
    return true;
  };

  let ok = false;
  try { ok = start(); } catch (e) { console.warn('CofyLab scene:', e.message); }
  if (!ok) { document.documentElement.classList.add('no-gl'); labels.forEach((el) => el.classList.add('on')); }
}
