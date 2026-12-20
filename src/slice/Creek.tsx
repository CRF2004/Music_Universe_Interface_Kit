import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { paint } from './Paint'
import { Sluice } from './Sluice'
import { Grove } from './Grove'
import { sunlight } from './score'
import { currentAt, flowBasis, flowStrength, outlet, riverDirection, riverEnd, riverStart, type Flow } from './flow'

const fieldSize = 96
const fieldMin = new T.Vector2(-3.5,-4.5)
const fieldSpan = new T.Vector2(5.5,7)
const sprayCount = 180

function velocityTexture() {
  const data = new Uint16Array(fieldSize * fieldSize * 4)
  for (let j=0;j<fieldSize;j++) {
    for (let i=0;i<fieldSize;i++) {
      const x=fieldMin.x+(i+.5)*fieldSpan.x/fieldSize
      const z=fieldMin.y+(j+.5)*fieldSpan.y/fieldSize
      const {jetX,jetZ,overflowX,overflowZ}=flowBasis(x,z)
      data.set([jetX,jetZ,overflowX,overflowZ].map(T.DataUtils.toHalfFloat),4*(j*fieldSize+i))
    }
  }
  const map=new T.DataTexture(data,fieldSize,fieldSize,T.RGBAFormat,T.HalfFloatType)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// GL and JS both consume the same world-space velocity coefficients and gate strengths.
const waterField = `
  uniform sampler2D velocityMap;
  uniform vec2 fieldMin,fieldSpan,riverDirection,riverStart,riverEnd;
  uniform vec3 strength;
  uniform float waterTime;
  vec2 flowBasisUv(vec2 p){return (p-fieldMin)/fieldSpan;}
  vec2 jetAt(vec2 p){
    vec4 basis=texture2D(velocityMap,flowBasisUv(p));
    return basis.xy*strength.y+basis.zw*strength.z;
  }
  vec2 currentAt(vec2 p){
    float river=smoothstep(0.,1.,(p.x-riverStart.x)/riverStart.y)
      *(1.-smoothstep(0.,1.,(riverEnd.x-p.y)/riverEnd.y));
    return riverDirection*strength.x*river+jetAt(p);
  }
  vec2 upstream(vec2 p,float phase){
    vec2 v=currentAt(p);
    return p-currentAt(p-v*phase*.5)*phase;
  }
`

function drop(x:number,z:number) {
  return .115*Math.max(0,Math.abs(x)-.85)**2+.065*Math.max(0,-z-3.8)**2
}

// Follow the water curvature, leaving the upstream channel and arch approach open.
function ground(x:number,z:number) {
  const right=x-1.39-.19*Math.sin(z*3)
  const left=Math.min(-2.29-x,Math.abs(z-.04-(x+2.12)*.95)-.89)
  const bank=Math.max(left,right,-z-4.57)
  const rise=.26*Math.tanh(bank*1.9)+.034*Math.sin(x*5+z*4)
  const curve=.115*Math.max(0,Math.abs(x)-.85)**2
  const inland=T.MathUtils.smoothstep(Math.abs(z),.55,2.5)
  const hill=T.MathUtils.smoothstep(Math.abs(x),2.65,5)*(.48+.25*Math.sin(x*2+z)+.16*Math.cos(z*2))
  return rise-drop(x,z)+curve*(1-inland)*.79+hill
}

function hillside() {
  const g=new T.PlaneGeometry(18,14,160,140)
  g.rotateX(-Math.PI/2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), z=p.getZ(i)
    p.setY(i,ground(x,z))
  }
  g.computeVertexNormals()
  return g
}

function bank(crossing:boolean) {
  let seed = 235
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const stones: T.Matrix4[] = [], colors: T.Color[] = [], blades: number[] = [], dust: number[] = []
  const heights:number[]=[], petals:number[]=[], rings:number[]=[]
  function tuft(x:number,y:number,z:number) {
    if(!crossing && x>2.39 && x<3.35 && z>-2.15 && z<2.07)return
    const h=.12+random()*.23
    for(let j=0;j<7;j++){
      const lean=j===0?0:random()*.34-.17, length=j===0?h+.04:h*(.6+random()*.64)
      const base=j===0?x+.09:x+random()*.19, depth=j===0?z:z+random()*.15
      function edge(t:number,side:number){
        return [base+lean*t*t+side*.017*(1-t*t),y+length*t,depth+.05*t]
      }
      for(let k=0;k<4;k++){
        const a=k/4,b=a+.25
        heights.push(a,a,b,a,b,b)
        blades.push(...edge(a,-1),...edge(a,1),...edge(b,1),...edge(a,-1),...edge(b,1),...edge(b,-1))
      }
    }
    if(random()<.17){
      for(let i=0;i<5;i++){
        const a=i*1.257
        petals.push(x+.09,y+h+.04,z, x+.09+.023*Math.cos(a),y+h+.04+.023*Math.sin(a),z,
          x+.09+.022*Math.cos(a+.92),y+h+.04+.022*Math.sin(a+.92),z)
      }
    }
  }
  const obj = new T.Object3D()
  function rock(x:number,y:number,z:number,size:number,palette:string[]) {
    if(size>.15 && Math.abs(y)<size*.42 && z>-3.8 && x> -2.22 && x<1.31){
      for(let i=0;i<26;i++){
        const a=i*.242
        if(Math.sin(a*3+x*21)<-.28)continue
        function point(angle:number,r:number){
          return [x+size*r*Math.cos(angle),.012-drop(x,z),z+size*r*.85*Math.sin(angle)]
        }
        rings.push(...point(a,.96),...point(a,1.025),...point(a+.25,1.025),
          ...point(a,.96),...point(a+.25,1.025),...point(a+.25,.96))
      }
    }
    obj.position.set(x,y,z)
    obj.rotation.set(random()*.25, random()*3, random()*.35)
    obj.scale.set(size, size*(.4+random()*.25),size*.84)
    obj.updateMatrix()
    stones.push(obj.matrix.clone())
    colors.push(new T.Color(palette[Math.floor(random()*palette.length)]))
  }
  for(let i=0;i<850;i++){
    const z = random()*7-4
    const x = i%3 ? .72+random()*2+.32*Math.sin(z*3) : -2.12-random()
    if(x<0 && Math.abs(z-.04-(x+2.12)*.95)<.65)continue
    const y = -.06 + .2*Math.max(0,x-1)-drop(x,z)
    const size = .04+random()**3*.28
    rock(x,y,z,size,['#564847','#847364','#ab8c72','#5b6150','#b9af90'])
    if(x>1.57 || x< -2.17 || z<-.85) {
      tuft(x,y,z)
    }
    if(i<330) dust.push(random()*6-3,random()*3,random()*5-3)
  }
  for(let i=0;i<85;i++){
    const x=random()*18-9,z=-5-random()*2.5
    rock(x,-.18-drop(x,z),z,.28+random()*.69,['#a37a43','#8e6d48','#43492d'])
  }
  // Build up the bank around the cut, leaving the channel bed open.
  for(let i=0;i<590;i++){
    const x=-2.18-random()*2.7, z=random()*5-2.5
    if(Math.abs(z-.04-(x+2.12)*.95)<.97)continue
    const y=.09+.13*random()-.07*(x+2.25)**2
    rock(x,y-.12,z,.19+random()*.23,['#564847','#847364','#716745','#5b6150'])
    tuft(x,y,z)
  }
  for(let i=0;i<820;i++){
    const x=(i%2?1:-1)*(2.1+random()*3.7),z=random()*8-4
    const y=ground(x,z)
    if(y>-.5 && (x>0 || Math.abs(z-.04-(x+2.12)*.95)>1.1))tuft(x,y-.04,z)
  }
  return {stones,colors,heights:new Float32Array(heights),petals:new Float32Array(petals),rings:new Float32Array(rings),blades:new Float32Array(blades),dust:new Float32Array(dust)}
}

export function Creek({clock, reduced, leaves, masonry, wood, models, night}:{wood:T.Texture; models:string[]; masonry:T.Texture;leaves:T.Texture[]; clock:{current:Flow}; reduced:boolean; night?:{value:number} }) {
  const terrain=useMemo(hillside,[])
  const grass=useMemo(()=>paint('meadow','#9f9b4b'),[])
  const stone=useMemo(()=>paint('rock','white'),[])
  const {stones,colors,blades,dust,petals,rings,heights} = useMemo(()=>bank(!!night),[night])
  const rocks = useRef<T.InstancedMesh>(null!)
  const motes = useRef<T.Points>(null!)
  const dustLight = useRef<T.PointsMaterial>(null!)
  const velocityMap=useMemo(velocityTexture,[])
  useLayoutEffect(()=>()=>velocityMap.dispose(),[velocityMap])
  const params = useMemo(()=>({uniforms:{
    night:night ?? {value:0},
    travel:{value:0},ripple:{value:0},t:{value:0},gate:{value:0},waterTime:{value:0},
    velocityMap:{value:velocityMap},fieldMin:{value:fieldMin},fieldSpan:{value:fieldSpan},
    riverDirection:{value:new T.Vector2(riverDirection.x,riverDirection.z)},
    riverStart:{value:new T.Vector2(riverStart.x,riverStart.length)},
    riverEnd:{value:new T.Vector2(riverEnd.start,riverEnd.length)},
    strength:{value:new T.Vector3()},
  }}),[velocityMap,night])
  const spray=useMemo(()=>({
    position:new T.BufferAttribute(new Float32Array(sprayCount*3),3).setUsage(T.DynamicDrawUsage),
    life:new T.BufferAttribute(new Float32Array(sprayCount),1).setUsage(T.DynamicDrawUsage),
    time:0,
  }),[])
  const {uniforms}=params
  useLayoutEffect(()=>{
    stones.forEach((m,i)=>{
      rocks.current.setMatrixAt(i,m)
      rocks.current.setColorAt(i,colors[i])
    })
  },[stones,colors])
  useFrame(()=>{
    const f=clock.current
    const gold = reduced ? 0 : sunlight(f.scoreTime)
    dustLight.current.size = .012 + .008 * gold
    dustLight.current.opacity = .51 + .38 * gold
    const strength=flowStrength(f.gate)
    uniforms.gate.value=f.gate
    uniforms.travel.value=f.travel*(reduced?.14:1)
    uniforms.ripple.value=reduced?0:f.time-(f.released?f.releaseTime:11.9)
    uniforms.t.value=reduced?0:f.time
    const time=f.time*(reduced?.14:1)
    const dt=Math.max(0,Math.min(.05,time-spray.time))
    uniforms.waterTime.value=time
    uniforms.strength.value.set(strength.river,strength.jet,strength.overflow)
    for(let i=0;i<sprayCount;i++){
      const span=.65+1.5*(i%19)/18
      const age=(time+i*.431)%span
      let x=spray.position.getX(i), z=spray.position.getZ(i)
      if(age<dt || time<spray.time || x===0){
        const side=.19*(2*((i*37)%sprayCount)/sprayCount-1)
        x=outlet.x+.08*Math.sin(outlet.yaw)+side*Math.cos(outlet.yaw)
        z=outlet.z+.08*Math.cos(outlet.yaw)-side*Math.sin(outlet.yaw)
      }
      const v=currentAt(x,z,strength)
      const life=age/span
      const px=x+v.x*dt,pz=z+v.z*dt
      spray.position.setXYZ(i,px,.018+f.gate*.21*Math.sin(Math.PI*life),pz)
      spray.life.setX(i,Math.sin(Math.PI*life))
    }
    spray.time=time
    spray.position.needsUpdate=true
    spray.life.needsUpdate=true
    motes.current.position.set(.14*Math.sin(uniforms.t.value),.2*Math.sin(uniforms.t.value*.47),0)
  })
  return <>
    <mesh geometry={terrain} material={grass}/>
    {!night && <Sluice clock={clock} gate={uniforms.gate} waterTime={uniforms.waterTime} travel={uniforms.travel} stone={masonry} reduced={reduced}/>}
    <Grove models={models} stone={masonry} wood={wood} ground={ground} leaves={leaves} time={uniforms.t} crossing={!!night}/>
    <mesh position={[0,0,-14]}>
      <planeGeometry args={[45,32]}/>
      <shaderMaterial args={[params]} vertexShader={`varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 p; uniform float night;
        void main(){
          float h=p.y+.056*p.x*p.x+night*5.;
          vec3 c=mix(vec3(1.,.46,.17),vec3(.36,.13,.25),smoothstep(1.,5.,h));
          c=mix(c,vec3(.034,.036,.126),smoothstep(3.,7.,h));
          float d=length(p-vec2(-2.38,3.42));
          c+=(vec3(1.,.49,.14)*1.8*exp(-d*.87)+vec3(5.,3.,1.)*(1.-smoothstep(.61,.64,d)))*(1.-smoothstep(0.,.4,night));
          vec2 cell=p*2.7*vec2(${night?'2.6':'1.'},1.);
          float seed=fract(sin(dot(floor(cell),vec2(12.91,78.23)))*43758.);
          float star=length(fract(cell)-vec2(.2+.6*seed,fract(seed*135.)));
          c+=vec3(1.,.91,.76)*smoothstep(.81,1.,seed)*exp(-star*24.)*4.;
          // Three valleys seen through the gaps between the trees.
          for(int i=0;i<3;i++){
            float k=float(i), x=p.x*(.7+.12*k);
            float ridge=1.75-.61*k+.42*sin(x+3.*k)+.25*cos(2.4*x-k)
                       +.05*sin(9.*x+k)-.038*p.x*p.x;
            vec3 dusk=mix(vec3(.78,.32,.17),vec3(.24,.14,.104),k*.42);
            vec3 blue=mix(vec3(.19,.135,.24),vec3(.04,.065,.115),k*.41);
            float depth=ridge-p.y;
            float haze=.29*exp(-1.9*max(depth,0.));
            vec3 slope=mix(dusk,blue,night);
            slope=mix(slope,mix(vec3(1.,.64,.32),vec3(.38,.32,.50),night),haze);
            float blur=.17-.032*k;
            c=mix(c,slope,smoothstep(-blur,blur,depth));
          }
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
    <mesh visible={!night} position={[-.67,.85,-1.76]}>
      <planeGeometry args={[3,1.65]}/>
      <shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending}
        vertexShader={`varying vec2 v;
        void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 v;
        void main(){
          float u=v.x+.31*v.y;
          float light=exp(-24.*pow(abs(u-.6),2.))*(.84+.14*sin(u*61.)+.07*sin(u*155.));
          float edge=1.-smoothstep(.35,.49,length(v-vec2(.5,.5)));
          gl_FragColor=vec4(1.,.52,.13,light*edge*.55);
        }`}/>
    </mesh>
    <instancedMesh args={[undefined,undefined,stones.length]} ref={rocks} material={stone} castShadow>
      <dodecahedronGeometry args={[1,1]}/>
    </instancedMesh>
    <mesh>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[rings,3]}/></bufferGeometry>
      <meshBasicMaterial side={T.DoubleSide} color="#fff9d7"/>
    </mesh>
    <mesh>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[petals,3]}/></bufferGeometry>
      <shaderMaterial args={[params]} side={T.DoubleSide}
        vertexShader={`uniform float t;
        void main(){
          vec3 p=position;
          p.x+=.046*sin(t*1.8+p.z*3.+p.x*2.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`}
        fragmentShader={`void main(){gl_FragColor=vec4(1.,.9,.46,1.);}`}/>
    </mesh>
    <mesh>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[blades,3]}/>
        <bufferAttribute attach="attributes-height" args={[heights,1]}/>
      </bufferGeometry>
      <shaderMaterial side={T.DoubleSide} args={[params]}
        vertexShader={`uniform float t; attribute float height; varying float v;
        void main(){
          vec3 p=position;
          v=height;
          p.x+=v*v*.046*sin(t*1.8+p.z*3.+p.x*2.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`}
        fragmentShader={`varying float v;
        void main(){
          vec3 c=mix(vec3(.042,.066,.021),vec3(.23,.29,.058),smoothstep(.19,.32,v));
          gl_FragColor=vec4(mix(c,vec3(.68,.55,.13),smoothstep(.61,.79,v)),1.);
        }`}/>
    </mesh>
    <points ref={motes}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[dust,3]}/></bufferGeometry>
      <pointsMaterial ref={dustLight} color="#ffde94" transparent blending={T.AdditiveBlending} depthWrite={false}/>
    </points>
    <points frustumCulled={false}>
      <bufferGeometry>
        <primitive attach="attributes-position" object={spray.position}/>
        <primitive attach="attributes-life" object={spray.life}/>
      </bufferGeometry>
      <shaderMaterial args={[params]} transparent depthWrite={false}
        vertexShader={`uniform float gate; attribute float life; varying float opacity;
        void main(){
          opacity=life;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_PointSize=1.+gate*3.*life;
        }`}
        fragmentShader={`uniform float gate; varying float opacity;
        void main(){gl_FragColor=vec4(1.,.96,.78,gate*opacity*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`}/>
    </points>
    <mesh receiveShadow>
      <planeGeometry args={[22,22,160,160]}/>
      <shaderMaterial args={[params]}
        vertexShader={`${waterField}
        varying vec2 p;
        void main(){
          p=vec2(position.x,-position.y);
          float phase=fract(waterTime), phase2=fract(phase+.5);
          vec2 a=upstream(p,phase), b=upstream(p,phase2);
          float wave=mix(sin(-a.y*12.+sin(a.x*7.)),sin(-b.y*12.+sin(b.x*7.)+2.1),abs(phase*2.-1.));
          float y=.009*wave-.115*pow(max(0.,abs(p.x)-.85),2.)*smoothstep(.55,2.5,abs(p.y))
            -.065*pow(max(0.,-p.y-3.8),2.);
          vec3 q=vec3(p.x,y,p.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
        }`}
        fragmentShader={`${waterField}
        varying vec2 p;
        uniform float ripple,night;
        vec3 markings(vec2 q){
          float wave=sin(-4.*q.y+sin(q.x*3.))+.53*sin(-8.*q.y+q.x*2.);
          float streak=.44+.3*sin(dot(q,vec2(24.,-14.)));
          float stripe=sin(-q.y*39.+sin(q.x*3.-q.y*6.));
          float glint=smoothstep(.87,.98,stripe)*smoothstep(.28,.65,sin(q.x*7.-q.y*13.));
          return vec3(wave,streak,glint);
        }
        void main(){
          float phase=fract(waterTime), phase2=fract(phase+.5);
          vec3 marks=mix(markings(upstream(p,phase)),markings(upstream(p,phase2)+vec2(.39,.61)),abs(phase*2.-1.));
          float w=marks.x;
          float shore=min(p.x+2.18,.8-p.x+.29*sin(p.y*3.))+.043*w;
          float depth=shore+.11*w;
          vec3 c=mix(vec3(.23,.54,.39),vec3(.081,.34,.31),smoothstep(.13,.22,depth));
          c=mix(c,vec3(.036,.17,.21),smoothstep(.63,.73,depth));
          float foam=(1.-smoothstep(.014,.034,abs(shore)))*smoothstep(-.48,.2,w);
          foam+=min(.9,length(jetAt(p)))*marks.y;
          c=mix(c,vec3(.96,.97,.77),clamp(foam,0.,1.));
          float glow=exp(-2.5*pow(abs(p.x+.78+.16*w),2.));
          if(ripple>0. && ripple<1.7){
            float d=length(p-vec2(.33,.27))-.46*ripple;
            float ring=min(abs(d),abs(d+.13));
            c=mix(c,vec3(1.,.98,.71),(1.-smoothstep(.008,.026,ring))*(1.-ripple/1.7));
          }
          float glint=marks.z;
          c+=vec3(1.,.56,.17)*glow*(.17+glint*1.48);
          c=mix(c,c*vec3(.52,.72,1.08)+vec3(.018,.016,.042),night);
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
  </>
}
