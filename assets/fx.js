'use strict';

/* =========================================================
   Quantum Duels – visual effects
   Everything here is presentation only. The game in script.js runs the same
   with or without it: script.js calls QuantumFX.* and never waits for an answer.

   1. Field  – a WebGL shader with one arena per level; the arena floor is an interference pattern made by
               waves from the player's pod (cyan) and the opponent's pod (magenta).
   2. Sparks – a 2D canvas for particles, shards and slashes. Sleeps when empty.
   3. Moments – what each game event looks like (pick, reveal, clash, streak ...).
   ========================================================= */
const QuantumFX = (() => {
    const CYAN = [79, 227, 240];
    const MAGENTA = [255, 92, 200];
    const WHITE = [236, 233, 255];
    const MOVE_COLOURS = {
        quantumRock: [160, 112, 255],
        photonPaper: [255, 201, 77],
        superpositionScissors: [255, 138, 76],
        entangledLizard: [92, 240, 150],
        spockWaveFunction: [92, 150, 255]
    };
    const FORM_MS = 2200;   // opening: the floor spreads out from the two sources
    const LOGO_AT_MS = 1950; // opening: the logo is complete, on the chord
    const IMPACT_MS = 240; // from the reveal landing to the hit

    const $ = (id) => document.getElementById(id);
    const calm = () => Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
    const random = (low, high) => low + Math.random() * (high - low);

    /* ---------- 1. Field ---------- */
    const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    /* Three arenas, one per level. They share the floor made of the two players' waves:
       0 Easy   – the still lake: northern lights over calm water
       1 Normal – the collapse chamber: electron orbits in a violet haze
       2 Hard   – the event horizon: a black hole that pulls the floor in
       What keeps them alive:
       uSeed   – every duel has its own layout
       traits  – four strengths per duel (t.x to t.w) that also drift slowly while you play
       uFlow   – two clocks with their own changing speed: x for the sky, y for water, pulses and particles
       uEvent  – now and then something happens: age 0 to 1, side, strength */
    const FRAGMENT = `
precision highp float;
uniform vec2 uRes; uniform float uTime, uPhase, uFocus, uForm, uSwap, uLift; uniform vec2 uA, uB, uAmp, uWorld, uSeed, uFlow;
uniform vec4 uOldTraits, uTraits; uniform vec3 uEvent;
uniform vec4 uPulse[5]; uniform vec3 uPulseCol[5];
const vec3 CY = vec3(.20,.86,.94), MG = vec3(1.,.26,.72), VI = vec3(.42,.30,1.);
const float H = .60;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .55*noise(p)+.28*noise(p*2.1+7.)+.17*noise(p*4.3+3.); }
vec2 ground(vec2 uv){ float z = .30/max(H-uv.y,.004); return vec2((uv.x-.5)*uRes.x/uRes.y*z*2.1, z); }
mat2 turn(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }

// Curtains of light: q.x across, q.y height above the horizon
// t: x how far it sways, y mist, z ripples, w colour and fineness of the rays
vec3 aurora(vec2 q, float s, vec4 t){
  vec3 c = vec3(0.);
  // Event: a surge of light runs along the curtains
  float surge = 1.+2.2*uEvent.z*exp(-pow((q.x-uEvent.y*(uEvent.x*2.6-1.3))*3.6,2.));
  for (int i=0;i<3;i++) { float n = float(i);
    float sway = noise(vec2(q.x*1.7+n*4.7+s*9., uFlow.x*.07+n*3.));
    float foot = .02+n*.055+sway*mix(.07,.25,t.x);
    float up = q.y-foot;
    float rays = .45+.75*noise(vec2(q.x*mix(9.,24.,t.w)+sway*7.+n*9.+s*5., uFlow.x*.22+n));
    float light = smoothstep(-.012,.02,up)*exp(-max(up,0.)*(8.-n*1.4))*rays;
    light *= smoothstep(.12,.62,noise(vec2(q.x*1.3-n*2.3+s*3., uFlow.x*.05+n*5.)));
    c += mix(vec3(.10,.95,.62), mix(vec3(.12,.55,.95),vec3(.52,.28,.95),t.w), clamp(up*5.+n*.16,0.,1.))*light;
  }
  return c*.62*surge;
}
// Three orbits around an unseen nucleus
// t: x brightness, y how flat the orbits are, z haze, w how different the speeds are
vec3 orbits(vec2 q, float s, float size, vec4 t){
  vec3 c = vec3(0.); float flat3 = mix(2.1,3.9,t.y);
  // Event: the nucleus sends out a pulse and lights each orbit as it passes
  float r = length(q)/size, wave = exp(-pow((r-uEvent.x*2.6)*5.,2.))*uEvent.z;
  for (int i=0;i<3;i++) { float n = float(i);
    float spin = s*6.28+n*1.047+uFlow.x*.035;
    vec2 e = turn(spin)*q; e.y *= flat3;
    float d = (length(e)-size)/size;
    float pace = mix(.32+n*.11, .16+.62*fract(s*7.3+n*.618), t.w), way = fract(s*5.1+n*.37)<.5 ? -1. : 1.;
    float a = way*uFlow.x*pace+n*2.1+s*9.;
    float gap = way*(atan(e.y,e.x)-a); gap = mod(gap,6.2832)/6.2832;
    vec3 tint = i==0 ? CY : (i==1 ? MG : VI*1.5);
    c += tint*exp(-d*d*2600.)*(.10+.55*pow(gap,mix(7.,3.,t.x))+1.3*wave)*mix(.75,1.5,t.x);
    vec2 el = e-vec2(cos(a),sin(a))*size; el.y /= flat3;
    c += (tint+.35)*exp(-dot(el,el)*2600./(size*size*9.))*.9;
  }
  c += mix(VI,vec3(.75,.65,1.),.4)*wave*.42*exp(-r*.55);
  return c+VI*(mix(.10,.24,t.z)+.35*uEvent.z*pow(1.-uEvent.x,3.))*exp(-r*r*1.5);
}
// The black hole: shadow, bent light around it, and the disc passing in front
// t: x how hot the disc burns, y gravity, z embers, w width of the disc
vec3 hole(vec2 q, float s, float R, vec4 t){
  q = turn((s-.5)*.7)*q;
  float r = length(q)/R;
  vec2 e = vec2(q.x,q.y*5.2)/R; float d = length(e);
  vec2 dir = turn(d*mix(1.0,2.0,t.y)-uFlow.x*.55)*(e/max(d,.001)); // a turning spiral, without a seam
  float swirl = .30+1.0*fbm(dir*2.6+vec2(d*2.2)+s*20.);
  float disc = smoothstep(1.25,1.7,d)*smoothstep(mix(3.4,5.6,t.w),1.9,d)*swirl*mix(.70,1.30,t.x)*(1.-.42*clamp(e.x*.35,-1.,1.));
  // Event: a clump of matter flares up and circles the hole
  vec2 spot = vec2(cos(uEvent.y*2.+uEvent.x*5.),sin(uEvent.y*2.+uEvent.x*5.))*2.3;
  float flare = uEvent.z*exp(-dot(e-spot,e-spot)*.9);
  disc += .8*flare;
  vec3 fire = mix(vec3(1.,.20,.07),vec3(1.,.80,.50),clamp(disc*1.1-.15,0.,1.));
  float halo = exp(-max(r-1.,0.)*3.2)*(.55+.45*smoothstep(-.6,1.,q.y/R));
  float ring = exp(-pow((r-1.05)*13.,2.));
  vec3 c = (vec3(1.,.34,.12)*halo*.62 + vec3(1.,.78,.52)*ring*1.05)*smoothstep(.93,1.02,r);
  float front = max(step(1.,r), smoothstep(.02,-.10,q.y/R));
  c += vec3(1.,.86,.66)*flare*1.5*front + vec3(1.,.40,.14)*uEvent.z*.38*exp(-abs(r-1.-uEvent.x*4.5)*2.2)*step(1.,r);
  return c+fire*disc*1.25*front+vec3(.55,.06,.07)*exp(-r*.32)*.30*smoothstep(.9,1.4,r);
}
vec3 scene(vec2 uv, float world, float s, vec4 t){
  float asp = uRes.x/uRes.y, wide = min(asp,1.35); vec3 col;
  vec2 q = vec2((uv.x-.5)*asp, uv.y-H);
  float easy = step(world,.5), hard = step(1.5,world);
  float haze = fbm(vec2(uv.x*asp*1.4+uTime*.012+s*30., uv.y*1.7-uTime*.016));
  col = easy>.5 ? mix(vec3(.010,.030,.066),vec3(.022,.085,.150),haze*haze*1.5)
      : hard>.5 ? mix(vec3(.028,.012,.026),vec3(.150,.030,.050),haze*haze*1.5)
      : mix(vec3(.030,.022,.070),vec3(.075,.050,.170),haze*haze*1.5);
  vec3 side = mix(CY*uAmp.x, MG*uAmp.y, smoothstep(.12,.88,uv.x));
  col += side*(hard>.5?.06:.11)*exp(-abs(q.y)*7.)*(.65+.6*haze);
  if (uv.y > H-.02) {
    // stars; over the event horizon they are embers falling towards the hole
    vec2 look = uv*vec2(asp,1.);
    if (hard>.5) { // gravity bends the sky around the hole
      vec2 away = q-vec2((s-.5)*.10*wide,.185+uLift); float far = length(away)/(.070*wide);
      look -= normalize(away+1e-4)*.070*wide*(mix(.6,2.6,t.y)+uEvent.z*sin(far*2.5-uEvent.x*16.)*.35)/max(far,1.);
    }
    vec2 g = look*46.+s*50.; g.y += hard*uFlow.y*mix(.35,.9,t.z); vec2 c = floor(g); float h = hash(c);
    float tw = .55+.45*sin(uTime*(.6+h*1.6)+h*40.);
    col += mix(vec3(.75,.78,1.),vec3(1.,.45,.20),hard)*step(hard>.5?mix(.978,.925,t.z):.965,h)*smoothstep(.13,.0,length(fract(g)-.5+(h-.98)*8.))*tw*.6*smoothstep(H-.02,H+.25,uv.y);
    if (easy>.5) col += aurora(q,s,t);
    else if (hard>.5) { vec3 b = hole(q-vec2((s-.5)*.10*wide,.185+uLift), s, .070*wide, t);
      float r = length(q-vec2((s-.5)*.10*wide,.185+uLift))/(.070*wide); col = col*smoothstep(.85,1.05,r)+b; }
    else col += orbits(q-vec2(0.,.17+uLift), s, .25*wide*mix(.88,1.12,fract(s*3.3)), t);
  }
  float below = smoothstep(H,H-.03,uv.y);
  if (below > 0.) {
    vec2 P = ground(uv), A = ground(uA), B = ground(uB);
    if (easy>.5) P.x += mix(.02,.11,t.z)*sin(P.y*mix(3.5,7.,fract(s*4.1))+uFlow.y*.7+s*9.);
    if (hard>.5) { float far = smoothstep(.6,3.,P.y); P.x *= 1.+far*mix(.12,.55,t.y)*sin(P.y*1.6-uFlow.y*.8); }
    float k = easy>.5 ? 9. : hard>.5 ? 21. : 15.;
    float da = length(P-A), db = length(P-B);
    float a = .5+.5*sin(da*k-uPhase), b = .5+.5*sin(db*k-uPhase);
    float freq = k*(P.y*P.y/.30)/uRes.y; float aa = clamp(1.25-freq*1.1,0.,1.);
    // While the arena forms, each side's waves only exist behind their spreading front
    float reach = uForm*6., born = smoothstep(0.,.08,uForm);
    float fa = exp(-da*1.15)*uAmp.x*smoothstep(reach,reach-.45,da)*born, fb = exp(-db*1.15)*uAmp.y*smoothstep(reach,reach-.45,db)*born;
    float sharp = easy>.5 ? 2. : hard>.5 ? 5. : 3.;
    float a3 = pow(a,sharp), b3 = pow(b,sharp);
    vec3 f = CY*(a3*aa+.10)*fa*.95 + MG*(b3*aa+.10)*fb*.95;
    f += vec3(.80,.74,1.)*pow(a*b,3.)*sqrt(fa*fb)*1.25*aa;
    f += (easy>.5 ? vec3(.05,.45,.50) : hard>.5 ? vec3(.80,.12,.06) : VI)*.10*exp(-P.y*.35)*uForm;
    f += (CY*.55*exp(-da*da*26.)*uAmp.x + MG*.55*exp(-db*db*26.)*uAmp.y)*born;
    f += (CY*exp(-pow((da-reach)*5.,2.)) + MG*exp(-pow((db-reach)*5.,2.)))*born*(1.-uForm)*1.3;
    if (easy>.5) { // the lake mirrors the lights, broken by small ripples
      float rip = noise(vec2(P.x*mix(4.,11.,t.z),P.y*mix(14.,28.,fract(s*6.7))-uFlow.y*.8))*.6+noise(vec2(P.x*13.+uFlow.y*.5,P.y*37.-uFlow.y*1.1))*.4-.5;
      rip *= smoothstep(5.,1.5,P.y); // far water is too fine to show single ripples
      f += aurora(vec2(q.x+rip*mix(.02,.09,t.z),-q.y*1.05+rip*mix(.015,.05,t.z)),s,t)*mix(.72,.50,t.z)*uForm;
      float drop = length(P-vec2(uEvent.y*.55,1.15)); // Event: a ring on the water
      f += vec3(.35,.95,.85)*uEvent.z*exp(-pow((drop-uEvent.x*1.5)*9.,2.))*.30;
    }
    if (hard>.5) { // glowing matter streams towards the hole
      float lane = P.x*5.5/(1.+P.y*.25)+s*20.;
      float flow = noise(vec2(lane*2.2, P.y*1.3-uFlow.y*1.5+noise(vec2(lane*1.7,3.))*9.));
      f += vec3(1.,.30,.08)*pow(flow,5.)*(.35+.9*smoothstep(.5,3.,P.y))*exp(-P.y*.12)*uForm*mix(.60,1.25,t.z);
      f += vec3(1.,.34,.12)*(.24*mix(.7,1.4,t.x)+.4*uEvent.z)*exp(-pow((uv.x-.5-(s-.5)*.05)*asp/wide*5.,2.))*smoothstep(H-.24,H,uv.y)*uForm;
    }
    col = mix(col, (easy>.5 ? vec3(.008,.026,.048) : hard>.5 ? vec3(.030,.008,.016) : vec3(.022,.016,.055))+f, below);
  }
  if (easy>.5) { // mist drifting over the far water
    float mist = noise(vec2(q.x*2.6-uFlow.y*.10+s*9., q.y*9.+uFlow.y*.03))*.65+noise(vec2(q.x*6.+uFlow.y*.07,q.y*20.+s*7.))*.35;
    col += vec3(.16,.34,.38)*smoothstep(.25,.85,mist)*exp(-pow((q.y+.015)*mix(16.,8.,t.y),2.))*mix(.12,1.05,t.y)*smoothstep(0.,.8,uForm);
  }
  if (world>.5 && hard<.5) col += VI*.22*uEvent.z*exp(-pow((q.y+uEvent.x*.7-.1)*7.,2.))*below; // the pulse crosses the floor
  return col;
}
void main(){
  vec2 uv = gl_FragCoord.xy/uRes; float asp = uRes.x/uRes.y; vec3 col;
  if (uSwap >= 1.) col = scene(uv,uWorld.y,uSeed.y,uTraits);
  else { // a wave from the horizon turns the old arena into the new one
    vec2 out2 = (uv-vec2(.5,H))*vec2(asp,1.); float d = length(out2)/length(vec2(asp*.5,.6));
    float front = uSwap*1.3, edge = exp(-pow((d-front+.08)*11.,2.));
    vec2 bent = uv-normalize(out2+1e-4)*edge*.035/vec2(asp,1.);
    float fresh = smoothstep(front,front-.16,d);
    col = vec3(0.);
    if (fresh < 1.) col += scene(bent,uWorld.x,uSeed.x,uOldTraits)*(1.-fresh);
    if (fresh > 0.) col += scene(bent,uWorld.y,uSeed.y,uTraits)*fresh;
    vec3 tint = uWorld.y<.5 ? vec3(.25,1.,.75) : uWorld.y>1.5 ? vec3(1.,.42,.18) : vec3(.62,.50,1.);
    col += tint*edge*.38*smoothstep(0.,.12,uSwap)*(1.-uSwap*.7);
  }
  float below = smoothstep(H,H-.03,uv.y);
  if (below > 0.) { vec2 P = ground(uv);
    for (int i=0;i<5;i++) { if (uPulse[i].w > .001) {
      float d = length(P-ground(uPulse[i].xy)), r = uPulse[i].z*3.4;
      col += below*uPulseCol[i]*uPulse[i].w*exp(-pow((d-r)*(7.-uPulse[i].z*3.),2.))*1.5; } }
  }
  col *= mix(1., .55, uFocus)*mix(.25, 1., smoothstep(0.,.7,uForm));
  col *= 1.-.42*pow(length((uv-vec2(.5,.5))*vec2(.95,1.)),2.4)*2.;
  col += (hash(gl_FragCoord.xy+fract(uTime))-.5)*.014;
  gl_FragColor = vec4(max(col,0.),1.);
}`;


    const field = {
        gl: null, canvas: null, uniforms: {}, scale: 0.7, last: 0, slow: 0,
        a: [0.25, 0.3], b: [0.75, 0.3], amp: [0.8, 0.8], ampTarget: [0.8, 0.8],
        warp: 0, focus: 0, focusTarget: 0, formStart: null, pulses: [], lift: 0,
        phase: 0, arena: null, seed: 0.5, oldArena: 1, oldSeed: 0.5, swapStart: null, nextArena: null,
        traits: [0.5, 0.5, 0.5, 0.5], oldTraits: [0.5, 0.5, 0.5, 0.5],
        flow: [random(0, 90), random(0, 90)], pace: [1, 1], paceTarget: [1, 1],
        drift: Array.from({ length: 6 }, () => random(0, 6.28)),
        event: null, nextEvent: 0
    };
    const EVENT_MS = 4200;           // how long a surge, pulse or flare lasts
    const EVENT_GAP_MS = [5000, 14000]; // the quiet time before the next one is random
    const ARENAS = { easy: 0, normal: 1, hard: 2 };
    const WAVE_SPEED = [1.3, 2.2, 3.4]; // calm on Easy, restless on Hard
    const SWAP_MS = 1500;

    function compile(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        return shader;
    }

    function startField() {
        field.canvas = $('field');
        const gl = field.canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
        if (!gl) throw new Error('WebGL unavailable');
        const program = gl.createProgram();
        gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
        gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
        gl.linkProgram(program);
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const position = gl.getAttribLocation(program, 'p');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        ['uRes', 'uTime', 'uPhase', 'uFocus', 'uForm', 'uSwap', 'uLift', 'uWorld', 'uSeed', 'uFlow', 'uOldTraits', 'uTraits', 'uEvent', 'uA', 'uB', 'uAmp', 'uPulse', 'uPulseCol'].forEach((name) => {
            field.uniforms[name] = gl.getUniformLocation(program, name);
        });
        field.gl = gl;
        // If the browser drops the graphics context, the CSS background shows instead
        field.canvas.addEventListener('webglcontextlost', () => {
            field.gl = null;
            document.body.classList.remove('has-field');
        });
        document.body.classList.add('has-field');
    }

    function sizeField() {
        if (!field.gl) return;
        const width = Math.max(1, Math.round(innerWidth * field.scale));
        const height = Math.max(1, Math.round(innerHeight * field.scale));
        if (field.canvas.width !== width || field.canvas.height !== height) {
            field.canvas.width = width;
            field.canvas.height = height;
            field.gl.viewport(0, 0, width, height);
        }
    }

    // The title screen of upright phones has buttons right on top of the floor, so it is quieter there
    function restingLevel() {
        return document.body.dataset.scene === 'title' && innerHeight > innerWidth ? 0.45 : 0.8;
    }

    // The waves start exactly under the two pods, wherever the layout puts them
    function placeSources() {
        const spot = (pad, fallback) => {
            const box = pad && pad.getBoundingClientRect();
            if (!box || !box.width) return fallback;
            return [
                clamp((box.left + box.width / 2) / innerWidth, 0, 1),
                clamp(1 - (box.top + box.height / 2) / innerHeight, 0.04, 0.56)
            ];
        };
        if (document.body.dataset.scene === 'duel') {
            field.a = spot(document.querySelector('.fighter-you .pad'), field.a);
            field.b = spot(document.querySelector('.fighter-rival .pad'), field.b);
        } else {
            field.a = [0.2, 0.2];
            field.b = [0.8, 0.2];
            field.ampTarget = [restingLevel(), restingLevel()];
        }
    }

    function drawField(now) {
        const { gl, uniforms: u } = field;
        if (!gl) return;
        const step = Math.min((now - field.last) / 1000, 0.1);
        field.last = now;
        const ease = 1 - Math.exp(-step * 4);
        field.amp = field.amp.map((v, i) => v + (field.ampTarget[i] - v) * ease);
        field.focus += (field.focusTarget - field.focus) * ease * 1.4;
        field.warp *= Math.exp(-step * 2.2);
        // On the title screen of upright phones the sky moves up behind the logo, clear of the small text
        const lift = restingLevel() < 0.8 ? 0.082 : 0;
        field.lift += (lift - field.lift) * (calm() ? 1 : ease);

        const pulse = new Float32Array(20);
        const colours = new Float32Array(15);
        field.pulses = field.pulses.filter((p) => now - p.start < 1400);
        field.pulses.slice(-5).forEach((p, i) => {
            const age = Math.max(0, (now - p.start) / 1400);
            pulse.set([p.x, p.y, age, p.power * (1 - age) * (1 - age)], i * 4);
            colours.set(p.colour.map((c) => c / 255), i * 3);
        });
        gl.uniform2f(u.uRes, field.canvas.width, field.canvas.height);
        gl.uniform1f(u.uTime, calm() ? 12 : now / 1000);
        // Added up frame by frame, so a change of speed never makes the waves jump
        field.phase = (field.phase + step * (WAVE_SPEED[field.arena || 0] + field.warp * 9)) % (Math.PI * 2000);
        gl.uniform1f(u.uPhase, calm() ? 26 : field.phase);
        let swap = field.swapStart === null ? 1 : clamp((now - field.swapStart) / SWAP_MS, 0, 1);
        if (swap === 1 && field.swapStart !== null) {
            field.swapStart = null;
            const next = field.nextArena;
            field.nextArena = null;
            if (next !== null && next !== field.arena) {
                changeArena(next, now);
                swap = 0;
            }
        }
        gl.uniform1f(u.uSwap, swap);
        gl.uniform1f(u.uLift, field.lift);
        gl.uniform2f(u.uWorld, field.oldArena, field.arena);
        gl.uniform2f(u.uSeed, field.oldSeed, field.seed);
        drawWeather(now, step);
        gl.uniform1f(u.uFocus, field.focus);
        const formed = field.formStart === null ? 1 : clamp((now - field.formStart) / FORM_MS, 0, 1);
        gl.uniform1f(u.uForm, formed * formed * (3 - 2 * formed));
        gl.uniform2fv(u.uA, field.a);
        gl.uniform2fv(u.uB, field.b);
        gl.uniform2fv(u.uAmp, field.amp);
        gl.uniform4fv(u.uPulse, pulse);
        gl.uniform3fv(u.uPulseCol, colours);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // The slow, never repeating part of a world. The six rhythms share no common beat.
    function drawWeather(now, step) {
        const { gl, uniforms: u, drift } = field;
        const still = calm();
        const t = now / 1000;
        const sway = (i, rate) => (still ? 0 : Math.sin(t * rate + drift[i]) * Math.sin(t * rate * 0.618 + drift[(i + 3) % 6]));
        field.pace = field.pace.map((v, i) => v + (field.paceTarget[i] - v) * Math.min(1, step * 0.8));
        if (!still) field.flow = field.flow.map((v, i) => v + step * field.pace[i] * (1 + 0.35 * sway(i + 4, 0.13 + i * 0.05)));
        const live = (traits) => traits.map((v, i) => clamp(v + 0.2 * sway(i, 0.09 + i * 0.023), 0, 1));

        if (!field.nextEvent) field.nextEvent = now + random(...EVENT_GAP_MS);
        if (!still && !field.event && now > field.nextEvent && field.swapStart === null) {
            field.event = { start: now, side: random(0.45, 1) * (Math.random() < 0.5 ? -1 : 1), power: random(0.55, 1) };
        }
        let age = 0;
        let power = 0;
        if (field.event) {
            age = (now - field.event.start) / EVENT_MS;
            if (age >= 1) {
                field.event = null;
                field.nextEvent = now + random(...EVENT_GAP_MS);
                age = 0;
            } else {
                // Softer behind the logo on upright phones
                power = Math.sin(Math.PI * age) * field.event.power * (restingLevel() < 0.8 ? 0.4 : 1);
            }
        }
        gl.uniform2fv(u.uFlow, field.flow);
        gl.uniform4fv(u.uOldTraits, live(field.oldTraits));
        gl.uniform4fv(u.uTraits, live(field.traits));
        gl.uniform3f(u.uEvent, age, field.event ? field.event.side : 1, power);
    }

    // A new duel moves every strength at least a quarter of its range away from the last one
    const reroll = (value) => (value + random(0.25, 0.75)) % 1;

    function changeArena(number, now) {
        field.oldTraits = field.traits;
        field.traits = field.traits.map(reroll);
        field.paceTarget = [random(0.6, 1.6), random(0.65, 1.5)];
        field.oldArena = field.arena;
        field.oldSeed = field.seed;
        field.arena = number;
        // At least a quarter away from the last one, so two duels in a row never look the same
        field.seed = reroll(field.oldSeed);
        field.swapStart = now;
    }

    // Shows the arena of a level. Every call also gives it a new sky.
    function arena(level) {
        const number = ARENAS[level];
        document.body.dataset.arena = level; // colours of the still background without WebGL
        if (field.arena === null || !field.gl || calm()) {
            field.arena = number;
            field.seed = Math.random();
            field.traits = field.traits.map(reroll);
            field.swapStart = null;
            if (field.gl) requestAnimationFrame(drawField);
        } else if (field.swapStart !== null) {
            field.nextArena = number; // let the running change finish first
        } else {
            changeArena(number, performance.now());
        }
    }

    function pulseAt(x, y, colour, power = 1) {
        field.pulses.push({
            x: x / innerWidth, y: clamp(1 - y / innerHeight, 0.03, 0.57), colour, power, start: performance.now()
        });
    }

    /* ---------- 2. Sparks ---------- */
    const sparks = { canvas: null, ctx: null, ratio: 1, items: [], glows: new Map() };

    function sizeSparks() {
        sparks.ratio = Math.min(window.devicePixelRatio || 1, 1.75);
        sparks.canvas.width = Math.round(innerWidth * sparks.ratio);
        sparks.canvas.height = Math.round(innerHeight * sparks.ratio);
    }

    // One soft dot per colour, drawn once and stamped many times
    function glowSprite(colour) {
        const key = colour.join();
        if (!sparks.glows.has(key)) {
            const sprite = document.createElement('canvas');
            sprite.width = sprite.height = 64;
            const ctx = sprite.getContext('2d');
            const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
            gradient.addColorStop(0, 'rgba(255,255,255,1)');
            gradient.addColorStop(0.18, `rgba(${key},.95)`);
            gradient.addColorStop(0.45, `rgba(${key},.28)`);
            gradient.addColorStop(1, `rgba(${key},0)`);
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 64, 64);
            sparks.glows.set(key, sprite);
        }
        return sparks.glows.get(key);
    }

    // Every item: { born, life, draw(ctx, t 0..1, seconds) }
    function addItem(life, draw, delay = 0) {
        sparks.items.push({ born: performance.now() + delay, life, draw });
        wake();
    }

    function burst(x, y, colour, count, {
        speed = 260, size = 9, life = 700, gravity = 160, angle = 0, spread = Math.PI * 2, delay = 0
    } = {}) {
        const sprite = glowSprite(colour);
        for (let i = 0; i < count; i++) {
            const direction = angle + (Math.random() - 0.5) * spread;
            const velocity = speed * random(0.25, 1);
            const vx = Math.cos(direction) * velocity;
            const vy = Math.sin(direction) * velocity;
            const radius = size * random(0.5, 1.4);
            addItem(life * random(0.55, 1), (ctx, t, s) => {
                const drag = (1 - Math.exp(-3.2 * s)) / 3.2;
                const r = radius * (1 - t * 0.7);
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = 1 - t * t;
                ctx.drawImage(sprite, x + vx * drag - r, y + vy * drag + gravity * s * s * 0.5 - r, r * 2, r * 2);
            }, delay);
        }
    }

    function shockRing(x, y, colour, radius, life = 520) {
        addItem(life, (ctx, t) => {
            const grow = 1 - (1 - t) ** 3;
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (1 - t) ** 1.5;
            ctx.strokeStyle = `rgb(${colour.join()})`;
            ctx.lineWidth = 1 + 12 * (1 - t) ** 2;
            ctx.beginPath();
            ctx.ellipse(x, y, radius * grow, radius * grow, 0, 0, Math.PI * 2);
            ctx.stroke();
        });
    }

    // Light that travels along a curve, e.g. a point flying to the scoreboard
    function streakOfLight(from, to, colour, life = 480, delay = 0, arrive = null) {
        const sprite = glowSprite(colour);
        const bend = { x: (from.x + to.x) / 2 + (to.y - from.y) * 0.22, y: (from.y + to.y) / 2 - Math.abs(to.x - from.x) * 0.22 };
        const at = (t) => ({
            x: (1 - t) ** 2 * from.x + 2 * t * (1 - t) * bend.x + t * t * to.x,
            y: (1 - t) ** 2 * from.y + 2 * t * (1 - t) * bend.y + t * t * to.y
        });
        addItem(life, (ctx, t) => {
            const head = t * t * (3 - 2 * t);
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 14; i++) {
                const point = at(Math.max(0, head - i * 0.022));
                const r = 15 * (1 - i / 15);
                ctx.globalAlpha = (1 - i / 14) * 0.8;
                ctx.drawImage(sprite, point.x - r, point.y - r, r * 2, r * 2);
            }
        }, delay);
        if (arrive) later(arrive, delay + life);
    }

    function drawSparks(now) {
        const { ctx, canvas, ratio } = sparks;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        sparks.items = sparks.items.filter((item) => now < item.born + item.life);
        sparks.items.forEach((item) => {
            if (now < item.born) return;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            // save/restore also drops the clip shape that slices use
            ctx.save();
            item.draw(ctx, (now - item.born) / item.life, (now - item.born) / 1000);
            ctx.restore();
        });
    }

    /* ---------- Frame loop ---------- */
    let frame = 0;
    let sparksDirty = false;

    function wake() {
        if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
    }

    function tick(now) {
        frame = 0;
        // The background runs at about 30 fps to save battery; sparks run at full speed
        if (field.gl && now - field.last > 30) {
            const gap = now - field.last;
            drawField(now);
            // A device that keeps missing frames gets a smaller, cheaper background
            field.slow = gap > 60 && gap < 400 ? field.slow + 1 : Math.max(0, field.slow - 0.25);
            if (field.slow > 14 && field.scale > 0.3) {
                field.scale = Math.max(0.3, field.scale * 0.72);
                field.slow = 0;
                sizeField();
            }
        }
        if (sparks.items.length || sparksDirty) {
            sparksDirty = sparks.items.length > 0;
            drawSparks(now);
        }
        if ((field.gl && !calm()) || sparks.items.length || sparksDirty) wake();
    }

    /* ---------- 3. Moments ---------- */
    let timers = [];
    let running = [];

    function later(action, delay) {
        timers.push(setTimeout(action, delay));
    }

    function animate(element, frames, options) {
        if (!element || !element.animate) return null;
        const animation = element.animate(frames, options);
        running.push(animation);
        return animation;
    }

    // Stops whatever is still playing, so a fast player is never slowed down
    function cancel() {
        timers.forEach(clearTimeout);
        running.forEach((animation) => animation.cancel());
        timers = [];
        running = [];
        sparks.items = [];
        sparksDirty = true;
        document.querySelectorAll('.fly').forEach((node) => node.remove());
        document.querySelectorAll('.fighter').forEach((node) => {
            node.classList.remove('is-victor', 'is-beaten', 'is-even', 'is-incoming');
        });
        document.querySelectorAll('.is-played').forEach((node) => node.classList.remove('is-played'));
        const callout = $('callout');
        callout.textContent = '';
        callout.className = '';
        wake();
    }

    function centre(element) {
        const box = element.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2, w: box.width, h: box.height };
    }

    function fighter(side) {
        const root = document.querySelector(side === 'you' ? '.fighter-you' : '.fighter-rival');
        return { root, mover: root.querySelector('.mover'), image: root.querySelector('img'), flip: side !== 'you' };
    }

    function shake(strength) {
        const s = strength;
        // Only the arena shakes: moving the whole screen could make a scrollbar flash
        animate($('duel-results'), [
            { transform: 'translate(0,0)' }, { transform: `translate(${-s}px,${s * 0.5}px)` },
            { transform: `translate(${s * 0.8}px,${-s * 0.6}px)` }, { transform: `translate(${-s * 0.4}px,${s * 0.3}px)` },
            { transform: 'translate(0,0)' }
        ], { duration: 280, easing: 'ease-out' });
    }

    // The chosen object leaves its card and flies into the player's pod
    function pick(button, choice) {
        cancel();
        if (calm()) return;
        const colour = MOVE_COLOURS[choice];
        const source = button.querySelector('img');
        const from = centre(source);
        const you = fighter('you');
        const to = centre(you.image);
        burst(from.x, from.y, colour, 16, { speed: 220, size: 8, life: 520, gravity: 60 });

        const fly = document.createElement('img');
        fly.src = source.src;
        fly.alt = '';
        fly.className = 'fly';
        fly.style.width = `${to.w}px`;
        fly.style.height = `${to.h}px`;
        document.body.append(fly);
        const place = (x, y, scale, turn) => `translate(${x - to.w / 2}px,${y - to.h / 2}px) scale(${scale}) rotate(${turn}deg)`;
        const small = from.w / to.w;
        you.root.classList.add('is-incoming');
        button.classList.add('is-played');
        animate(fly, [
            { transform: place(from.x, from.y, small, 0), easing: 'cubic-bezier(.3,0,.6,1)' },
            { transform: place((from.x + to.x) / 2, Math.min(from.y, to.y) + Math.abs(from.y - to.y) * 0.35, (small + 1) / 2, -10), offset: 0.5, easing: 'cubic-bezier(.2,.6,.3,1)' },
            { transform: place(to.x, to.y, 1, 0) }
        ], { duration: 300, fill: 'forwards' });
        later(() => {
            fly.remove();
            you.root.classList.remove('is-incoming');
            const foot = centre(you.root.querySelector('.pad'));
            shockRing(to.x, to.y, colour, to.w * 0.62, 420);
            burst(foot.x, foot.y, CYAN, 14, { speed: 200, size: 7, life: 600, gravity: -60, angle: -Math.PI / 2, spread: 2 });
            pulseAt(foot.x, foot.y, CYAN, 0.8);
        }, 300);
        later(() => button.classList.remove('is-played'), 460);
    }

    /* How the losing object goes down. Each verb in the rules has its own look. */
    function piece(image, box, flip, sx, sy, size, motion, life, delay = 0) {
        const nw = image.naturalWidth;
        const nh = image.naturalHeight;
        const w = box.w * size;
        const h = box.h * size;
        const x0 = box.x + (flip ? 0.5 - sx - size : sx - 0.5) * box.w + w / 2;
        const y0 = box.y + (sy - 0.5) * box.h + h / 2;
        addItem(life, (ctx, t, s) => {
            const m = motion(t, s);
            ctx.globalAlpha = clamp(m.alpha === undefined ? 1 - t * t : m.alpha, 0, 1);
            ctx.translate(x0 + m.x, y0 + m.y);
            ctx.rotate(m.turn || 0);
            ctx.scale((flip ? -1 : 1) * (m.scale === undefined ? 1 : m.scale), m.scale === undefined ? 1 : m.scale);
            ctx.drawImage(image, sx * nw, sy * nh, size * nw, size * nh, -w / 2, -h / 2, w + 0.6, h + 0.6);
        }, delay);
    }

    function shatter(image, box, flip, away) {
        const cells = 6;
        for (let i = 0; i < cells * cells; i++) {
            const cx = (i % cells) / cells;
            const cy = Math.floor(i / cells) / cells;
            const vx = away * random(60, 420) + (cx - 0.5) * (flip ? -260 : 260);
            const vy = random(-420, 60) + (cy - 0.5) * 160;
            const spin = random(-9, 9);
            piece(image, box, flip, cx, cy, 1 / cells, (t, s) => ({ x: vx * s, y: vy * s + 900 * s * s, turn: spin * s }), random(520, 820));
        }
    }

    function dissolve(image, box, flip, sideways) {
        const cells = 11;
        for (let i = 0; i < cells * cells; i++) {
            const cx = (i % cells) / cells;
            const cy = Math.floor(i / cells) / cells;
            const start = (sideways ? Math.random() * 240 : cy * 300) + Math.random() * 80;
            const drift = random(-40, 40);
            const rise = sideways ? 0 : -random(90, 260);
            const jump = sideways ? (Math.floor(cy * cells) % 2 ? 1 : -1) * random(30, 150) : 0;
            addStill(image, box, flip, cx, cy, 1 / cells, start);
            piece(image, box, flip, cx, cy, 1 / cells, (t) => ({
                x: drift * t + jump * t, y: rise * t * t, scale: 1 - t * 0.7, alpha: 1 - t
            }), random(300, 560), start);
        }
    }

    function addStill(image, box, flip, cx, cy, size, life) {
        if (life > 0) piece(image, box, flip, cx, cy, size, () => ({ x: 0, y: 0, alpha: 1 }), life);
    }

    function slice(image, box, flip, away) {
        const slash = { x: box.w * 0.62, y: -box.h * 0.42 };
        [1, -1].forEach((half) => {
            addItem(820, (ctx, t, s) => {
                const open = 1 - Math.exp(-5 * s);
                ctx.globalAlpha = 1 - t ** 3;
                ctx.translate(box.x + half * open * box.w * 0.10 + away * open * 16, box.y + half * open * box.h * 0.13 + (half > 0 ? 260 * s * s : -10 * open));
                ctx.rotate(half * open * 0.16);
                ctx.beginPath();
                ctx.moveTo(-slash.x, -slash.y);
                ctx.lineTo(slash.x, slash.y);
                ctx.lineTo(slash.x, half * box.h);
                ctx.lineTo(-slash.x, half * box.h);
                ctx.closePath();
                ctx.clip();
                ctx.scale(flip ? -1 : 1, 1);
                ctx.drawImage(image, -box.w / 2, -box.h / 2, box.w, box.h);
            });
        });
        addItem(260, (ctx, t) => {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 1 - t;
            ctx.strokeStyle = '#fff';
            ctx.lineCap = 'round';
            ctx.lineWidth = 9 * (1 - t);
            const reach = 0.4 + t * 1.2;
            ctx.beginPath();
            ctx.moveTo(box.x - slash.x * reach, box.y - slash.y * reach);
            ctx.lineTo(box.x + slash.x * reach, box.y + slash.y * reach);
            ctx.stroke();
        });
    }

    function defeat(verb, loser, box, target, away, colour) {
        const { image, flip } = loser;
        switch (verb) {
        case 'cuts':
        case 'decapitates':
            slice(image, box, flip, away);
            break;
        case 'vaporizes':
            dissolve(image, box, flip, false);
            burst(box.x, box.y, colour, 34, { speed: 180, size: 10, life: 900, gravity: -320 });
            break;
        case 'disproves':
            dissolve(image, box, flip, true);
            break;
        case 'eats': // pulled into the winner
            piece(image, box, flip, 0, 0, 1, (t) => ({
                x: (target.x - box.x) * t * t, y: (target.y - box.y) * t * t, scale: 1 - t * 0.92, turn: t * t * 5, alpha: 1 - t ** 4
            }), 420);
            break;
        case 'poisons': // sags and sinks while bubbles rise
            piece(image, box, flip, 0, 0, 1, (t) => ({ x: Math.sin(t * 22) * 7 * (1 - t), y: box.h * 0.22 * t * t, turn: away * 0.35 * t * t, alpha: 1 - t ** 3 }), 760);
            for (let i = 0; i < 5; i++) burst(box.x, box.y + box.h * 0.1, colour, 7, { speed: 130, size: 13, life: 800, gravity: -260, angle: -Math.PI / 2, spread: 2.4, delay: i * 90 });
            break;
        case 'covers': // smothered: shrinks away behind the sheet
            piece(image, box, flip, 0, 0, 1, (t) => ({ x: 0, y: 0, scale: 1 - t * 0.55, alpha: 1 - t }), 380);
            break;
        default: // crushes, smashes
            shatter(image, box, flip, away);
        }
    }

    // The reveal has landed: the two objects meet
    function clash({ outcome, verb, playerPick, computerPick, streak, rounds, newBest }) {
        const you = fighter('you');
        const rival = fighter('rival');
        setMood(streak, rounds);
        if (calm()) {
            if (outcome === 'tie') {
                [you, rival].forEach((f) => f.root.classList.add('is-even'));
            } else {
                (outcome === 'win' ? you : rival).root.classList.add('is-victor');
                (outcome === 'win' ? rival : you).root.classList.add('is-beaten');
            }
            if (field.gl) requestAnimationFrame(drawField);
            return;
        }
        const youBox = centre(you.image);
        const rivalBox = centre(rival.image);
        const middle = { x: (youBox.x + rivalBox.x) / 2, y: (youBox.y + rivalBox.y) / 2 };
        const gap = rivalBox.x - youBox.x;
        shockRing(rivalBox.x, rivalBox.y, MOVE_COLOURS[computerPick], rivalBox.w * 0.6, 360);
        burst(rivalBox.x, rivalBox.y, MAGENTA, 14, { speed: 240, size: 7, life: 420, gravity: 0 });

        if (outcome === 'tie') {
            [[you, 1], [rival, -1]].forEach(([f, way]) => animate(f.mover, [
                { transform: 'translateX(0)' },
                { transform: `translateX(${-way * 14}px)`, offset: 0.18, easing: 'ease-in' },
                { transform: `translateX(${way * gap * 0.24}px) scale(1.05)`, offset: 0.4, easing: 'ease-out' },
                { transform: 'translateX(0)' }
            ], { duration: 600 }));
            later(() => {
                shockRing(middle.x, middle.y, WHITE, youBox.w * 0.8);
                burst(middle.x, middle.y, CYAN, 18, { angle: Math.PI, spread: 2.2 });
                burst(middle.x, middle.y, MAGENTA, 18, { angle: 0, spread: 2.2 });
                pulseAt(middle.x, middle.y + youBox.h * 0.5, WHITE, 0.7);
                [you, rival].forEach((f) => f.root.classList.add('is-even'));
            }, IMPACT_MS);
            return;
        }

        const won = outcome === 'win';
        const winner = won ? you : rival;
        const loser = won ? rival : you;
        const winBox = won ? youBox : rivalBox;
        const loseBox = won ? rivalBox : youBox;
        const way = won ? 1 : -1;
        const colour = MOVE_COLOURS[won ? playerPick : computerPick];
        const team = won ? CYAN : MAGENTA;
        // Paper has to land on top; everything else strikes and pulls back
        const reach = verb === 'covers' ? 0.98 : verb === 'vaporizes' || verb === 'disproves' || verb === 'poisons' ? 0.16 : 0.62;
        winner.root.style.zIndex = 3;
        animate(winner.mover, [
            { transform: 'translateX(0) scale(1)', easing: 'ease-out' },
            { transform: `translateX(${-way * winBox.w * 0.12}px) scale(.94) rotate(${-way * 6}deg)`, offset: 0.12, easing: 'cubic-bezier(.6,0,.9,.4)' },
            { transform: `translateX(${gap * way * reach}px) scale(1.12) rotate(${way * 9}deg)`, offset: 0.29 },
            { transform: `translateX(${gap * way * reach}px) scale(1.12) rotate(${way * 4}deg)`, offset: verb === 'covers' ? 0.62 : 0.36, easing: 'cubic-bezier(.3,0,.2,1)' },
            { transform: 'translateX(0) scale(1)' }
        ], { duration: IMPACT_MS / 0.29 });

        // Verbs that work at a distance send energy across first
        if (reach < 0.3) {
            for (let i = 0; i < 5; i++) streakOfLight(winBox, { x: loseBox.x + random(-30, 30), y: loseBox.y + random(-40, 40) }, colour, 190, 40 + i * 14);
        }

        later(() => {
            loser.mover.style.opacity = 0;
            defeat(verb, loser, loseBox, winBox, way, colour);
            shockRing(loseBox.x, loseBox.y, colour, loseBox.w * 0.95);
            burst(loseBox.x, loseBox.y, colour, 34, { speed: 420, size: 10, life: 800, gravity: 340 });
            burst(loseBox.x, loseBox.y, WHITE, 12, { speed: 520, size: 6, life: 420 });
            const foot = centre(loser.root.querySelector('.pad'));
            pulseAt(foot.x, foot.y, team, 1);
            field.warp = won ? 0.7 : 0.4;
            shake(won ? 5 : 10);
            winner.root.classList.add('is-victor');
            loser.root.classList.add('is-beaten');
            if (won) scoreMoment(loseBox, streak, newBest);
            else lifeMoment();
        }, IMPACT_MS);
        // The beaten object comes back as a dim echo, so both picks stay readable
        later(() => {
            loser.mover.style.opacity = '';
            winner.root.style.zIndex = '';
            animate(loser.mover, [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
        }, IMPACT_MS + 760);
    }

    function pop(element) {
        animate(element, [
            { transform: 'scale(1)' }, { transform: 'scale(1.55)', offset: 0.3 }, { transform: 'scale(1)' }
        ], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }

    function scoreMoment(from, streak, newBest) {
        const points = $('quantumPoints');
        const target = centre(points);
        streakOfLight(from, target, CYAN, 520, 60, () => {
            burst(target.x, target.y, CYAN, 14, { speed: 170, size: 7, life: 480 });
            pop(points);
        });
        if (streak >= 3) {
            const flame = centre($('winStreak'));
            later(() => {
                burst(flame.x, flame.y, MOVE_COLOURS.photonPaper, 10 + streak * 2, { speed: 200, size: 8, life: 700, gravity: -120 });
                pop($('winStreak'));
            }, 420);
        }
        if (newBest) {
            say('New best', 'is-best');
            const best = centre($('bestScore'));
            later(() => {
                burst(best.x, best.y, MOVE_COLOURS.photonPaper, 30, { speed: 280, size: 9, life: 900 });
                pop($('bestScore'));
            }, 640);
        } else if (streak >= 3) {
            say(`${streak} in a row`, 'is-streak');
        }
    }

    function lifeMoment() {
        const orb = document.querySelector('.orb.just-lost') || document.querySelector('.orb.is-lost');
        if (!orb) return;
        const spot = centre(orb);
        burst(spot.x, spot.y, [255, 107, 107], 20, { speed: 200, size: 8, life: 700, gravity: 420 });
    }

    function say(text, kind) {
        const callout = $('callout');
        callout.textContent = text;
        callout.className = '';
        void callout.offsetWidth; // restarts the CSS animation
        callout.className = `is-on ${kind}`;
    }

    // The field leans towards whoever is ahead: streaks feed cyan, lost rounds feed magenta
    function setMood(streak, rounds) {
        const base = restingLevel();
        field.ampTarget = [clamp(base + streak * 0.09, base, 1.5), clamp(base + (3 - rounds) * 0.2, base, 1.4)];
        document.body.classList.toggle('last-round', rounds === 1);
        document.body.classList.toggle('on-fire', streak >= 3);
    }

    function reset() {
        cancel();
        document.querySelectorAll('.mover').forEach((node) => { node.style.opacity = ''; });
        document.querySelectorAll('.fighter').forEach((node) => { node.style.zIndex = ''; });
        setMood(0, 3);
        if (field.gl && calm()) requestAnimationFrame(drawField);
    }

    // Moving between the title screen and the duel
    function scene(name) {
        requestAnimationFrame(() => {
            if (name === 'duel') field.ampTarget = [0.8, 0.8];
            placeSources();
            if (calm()) {
                if (field.gl) drawField(performance.now());
                return;
            }
            field.warp = 1.6;
            pulseAt(innerWidth / 2, innerHeight * 0.7, WHITE, name === 'duel' ? 1.2 : 0.6);
            // The pods slide into place, so follow them until they settle
            [200, 450, 800].forEach((delay) => setTimeout(placeSources, delay));
        });
    }

    /* The opening. Waves spread from both sides and form the floor, their light rises
       and builds the logo, then the five moves and the Start button light up. */
    function opening() {
        placeSources();
        field.formStart = performance.now() + 120;
        const middle = { x: innerWidth / 2, y: innerHeight / 2 };
        later(() => {
            shockRing(middle.x, middle.y, WHITE, Math.min(innerWidth, innerHeight) * 0.5, 700);
            burst(middle.x, middle.y, CYAN, 16, { angle: Math.PI, spread: 2.4, speed: 420, gravity: 0 });
            burst(middle.x, middle.y, MAGENTA, 16, { angle: 0, spread: 2.4, speed: 420, gravity: 0 });
        }, 300);
        buildLogo($('logo'), 600, LOGO_AT_MS);
        later(() => {
            const logo = centre($('logo'));
            field.warp = 0.9;
            pulseAt(innerWidth / 2, innerHeight * 0.75, WHITE, innerWidth < 700 ? 0.3 : 0.6);
            burst(logo.x - logo.w * 0.3, logo.y, CYAN, 14, { speed: 300, size: 6, gravity: 40 });
            burst(logo.x + logo.w * 0.3, logo.y, MAGENTA, 14, { speed: 300, size: 6, gravity: 40 });
        }, LOGO_AT_MS);
        document.querySelectorAll('#ring button').forEach((button, order) => {
            later(() => {
                const spot = centre(button);
                burst(spot.x, spot.y, MOVE_COLOURS[button.dataset.choice], 9, { speed: 200, size: 7, life: 520, gravity: 0 });
            }, 2250 + order * 110);
        });
        later(() => {
            const start = centre($('startButton'));
            pulseAt(start.x, start.y, CYAN, 0.9);
            for (let i = 0; i < 3; i++) {
                burst(start.x + (i - 1) * start.w * 0.36, start.y, CYAN, 8, { speed: 190, size: 7, life: 640, gravity: -80 });
            }
        }, 2980);
    }

    // Points of light travel from the two wave sources to the shape of the letters
    function buildLogo(logo, from, until) {
        const style = getComputedStyle(logo);
        const paper = document.createElement('canvas');
        const box = logo.getBoundingClientRect();
        paper.width = Math.ceil(box.width);
        paper.height = Math.ceil(box.height * 1.3);
        const ctx = paper.getContext('2d', { willReadFrequently: true });
        ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        // Word by word, because the name may break onto two lines
        const text = logo.firstChild;
        [...text.data.matchAll(/\S+/g)].forEach((word) => {
            const range = document.createRange();
            range.setStart(text, word.index);
            range.setEnd(text, word.index + word[0].length);
            const place = range.getBoundingClientRect();
            const size = ctx.measureText(word[0]);
            const ascent = size.fontBoundingBoxAscent || parseFloat(style.fontSize) * 0.95;
            const descent = size.fontBoundingBoxDescent || parseFloat(style.fontSize) * 0.25;
            ctx.setTransform(place.width / size.width, 0, 0, 1, place.left - box.left, 0);
            ctx.fillText(word[0], 0, place.top - box.top + ascent * (place.height / (ascent + descent)));
        });
        const pixels = ctx.getImageData(0, 0, paper.width, paper.height).data;
        const inside = [];
        for (let y = 0; y < paper.height; y += 2) {
            for (let x = 0; x < paper.width; x += 2) {
                if (pixels[(y * paper.width + x) * 4 + 3] > 128) inside.push([box.left + x, box.top + y]);
            }
        }
        if (!inside.length) return;
        const count = Math.min(inside.length, innerWidth < 700 ? 420 : 760);
        const radius = clamp(parseFloat(style.fontSize) * 0.075, 2.6, 6);
        const life = until - from + 550;
        const settle = (until - from) / life;
        const points = Array.from({ length: count }, () => {
            const [x, y] = inside[Math.floor(Math.random() * inside.length)];
            const left = Math.random() < 0.5;
            const source = left ? field.a : field.b;
            return {
                x, y, sprite: glowSprite(left ? CYAN : MAGENTA),
                sx: source[0] * innerWidth + random(-50, 50),
                sy: (1 - source[1]) * innerHeight + random(-14, 14),
                bend: random(-0.35, 0.35), start: random(0, 0.34)
            };
        });
        addItem(life, (c, t) => {
            c.globalCompositeOperation = 'lighter';
            const fade = t > settle ? 1 - (t - settle) / (1 - settle) : 1;
            points.forEach((p) => {
                const own = clamp((t / settle - p.start) / (1 - p.start), 0, 1);
                if (!own) return;
                const go = 1 - (1 - own) ** 3;
                const swing = Math.sin(go * Math.PI) * p.bend;
                const x = p.sx + (p.x - p.sx) * go + (p.y - p.sy) * swing;
                const y = p.sy + (p.y - p.sy) * go - (p.x - p.sx) * swing;
                const r = radius * (2.4 - 1.2 * go);
                c.globalAlpha = Math.min(1, own * 5) * fade * 0.85;
                c.drawImage(p.sprite, x - r, y - r, r * 2, r * 2);
            });
        }, from);
    }

    // Called when the opening is over or skipped
    function openingEnd() {
        const over = field.formStart === null || performance.now() - field.formStart > FORM_MS;
        field.formStart = null;
        if (!over) cancel(); // skipped: clear whatever is still flying
        if (field.gl && calm()) requestAnimationFrame(drawField);
    }

    // Dims the arena behind a dialog
    function focus(on) {
        field.focusTarget = on ? 1 : 0;
        if (calm()) {
            field.focus = field.focusTarget;
            if (field.gl) requestAnimationFrame(drawField);
        }
    }

    // Cards lean towards the pointer. Mouse only: touch has no hover.
    function tiltCards(container) {
        if (!window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
        container.addEventListener('pointermove', (event) => {
            const card = event.target.closest('button[data-choice]');
            if (!card || calm()) return;
            const box = card.getBoundingClientRect();
            card.style.setProperty('--tilt-y', `${((event.clientX - box.left) / box.width - 0.5) * 22}deg`);
            card.style.setProperty('--tilt-x', `${((event.clientY - box.top) / box.height - 0.5) * -18}deg`);
        });
        container.addEventListener('pointerout', (event) => {
            const card = event.target.closest('button[data-choice]');
            if (card && !card.contains(event.relatedTarget)) {
                card.style.removeProperty('--tilt-x');
                card.style.removeProperty('--tilt-y');
            }
        });
    }

    function start() {
        sparks.canvas = $('sparks');
        sparks.ctx = sparks.canvas.getContext('2d');
        try {
            startField();
        } catch (error) {
            field.gl = null; // no WebGL: the CSS background is used instead
        }
        const resize = () => {
            sizeSparks();
            sizeField();
            placeSources();
            sparksDirty = true;
            if (field.gl && calm()) drawField(performance.now());
            wake();
        };
        window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', () => {
            field.last = performance.now();
            wake();
        });
        tiltCards($('choices'));
        resize();
    }

    // Effects are optional: a failure here must never stop a round
    const safe = (action) => (...args) => {
        try {
            action(...args);
        } catch (error) {
            console.warn('Quantum Duels effects:', error);
        }
    };

    return {
        start: safe(start), pick: safe(pick), clash: safe(clash), reset: safe(reset), scene: safe(scene), focus: safe(focus),
        arena: safe(arena), opening: safe(opening), openingEnd: safe(openingEnd)
    };
})();
