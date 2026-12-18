import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { paint } from './Paint'
import { Grove } from './Grove'
import type { Flow } from './flow'

function drop(x:number,z:number) {
  return .115*Math.max(0,Math.abs(x)-.85)**2+.065*Math.max(0,-z-3.8)**2
}

// Follow the water curvature, leaving the upstream channel and arch approach open.
function hillside() {
  const g=new T.PlaneGeometry(18,14,160,140)
  g.rotateX(-Math.PI/2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), z=p.getZ(i)
    const right=x-1.39-.19*Math.sin(z*3)
    const left=Math.min(-2.29-x,Math.abs(z-.04-(x+2.12)*.95)-.89)
    const bank=Math.max(left,right,-z-4.57)
    const rise=.26*Math.tanh(bank*1.9)+.034*Math.sin(x*5+z*4)
    const curve=.115*Math.max(0,Math.abs(x)-.85)**2
    const inland=T.MathUtils.smoothstep(Math.abs(z),.55,2.5)
    p.setY(i,rise-drop(x,z)+curve*(1-inland)*.79)
  }
  g.computeVertexNormals()
  return g
}

function bank() {
  let seed = 235
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const stones: T.Matrix4[] = [], colors: T.Color[] = [], blades: number[] = [], dust: number[] = []
  const heights:number[]=[], petals:number[]=[], rings:number[]=[]
  function tuft(x:number,y:number,z:number) {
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
  return {stones,colors,heights:new Float32Array(heights),petals:new Float32Array(petals),rings:new Float32Array(rings),blades:new Float32Array(blades),dust:new Float32Array(dust)}
}

export function Creek({clock, reduced, leaves}:{leaves:T.Texture[]; clock:{current:Flow}; reduced:boolean }) {
  const terrain=useMemo(hillside,[])
  const grass=useMemo(()=>paint('meadow','#9f9b4b'),[])
  const stone=useMemo(()=>paint('rock','white'),[])
  const {stones,colors,blades,dust,petals,rings,heights} = useMemo(bank,[])
  const rocks = useRef<T.InstancedMesh>(null!)
  const motes = useRef<T.Points>(null!)
  const params = useMemo(()=>({uniforms:{t:{value:0},gate:{value:0},travel:{value:0}}}),[])
  const {uniforms}=params
  useLayoutEffect(()=>{
    stones.forEach((m,i)=>{
      rocks.current.setMatrixAt(i,m)
      rocks.current.setColorAt(i,colors[i])
    })
  },[stones,colors])
  useFrame(()=>{
    const f=clock.current
    uniforms.gate.value=f.gate
    uniforms.t.value=reduced?0:f.time
    uniforms.travel.value=(f.travel+f.after*1.4)*(reduced?.14:1)
    motes.current.position.set(.14*Math.sin(uniforms.t.value),.2*Math.sin(uniforms.t.value*.47),0)
  })
  return <>
    <mesh geometry={terrain} material={grass}/>
    <Grove leaves={leaves} time={uniforms.t}/>
    <mesh position={[0,0,-14]}>
      <planeGeometry args={[45,32]}/>
      <shaderMaterial vertexShader={`varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 p;
        void main(){
          float h=p.y+.056*p.x*p.x;
          vec3 c=mix(vec3(1.,.46,.17),vec3(.36,.13,.25),smoothstep(1.,5.,h));
          c=mix(c,vec3(.034,.036,.126),smoothstep(3.,7.,h));
          float d=length(p-vec2(-2.38,3.42));
          c+=vec3(1.,.49,.14)*1.8*exp(-d*.87)+vec3(5.,3.,1.)*(1.-smoothstep(.61,.64,d));
          vec2 cell=p*2.7;
          float seed=fract(sin(dot(floor(cell),vec2(12.91,78.23)))*43758.);
          float star=length(fract(cell)-vec2(.2+.6*seed,fract(seed*135.)));
          c+=vec3(1.,.91,.76)*smoothstep(.81,1.,seed)*exp(-star*24.)*4.;
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
    <mesh position={[-.67,.85,-1.76]}>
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
      <pointsMaterial color="#ffde94" size={.013} transparent opacity={.65} blending={T.AdditiveBlending} depthWrite={false}/>
    </points>
    <points frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[dust,3]}/></bufferGeometry>
      <shaderMaterial args={[params]} transparent depthWrite={false}
        vertexShader={`uniform float travel,gate;
        void main(){
          float u=fract(position.x+travel*1.2);
          vec3 p=vec3(-1.78+u*.64+position.y*.1,gate*u*(1.-u)*1.48,.47+position.z*.115);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize=1.+gate*4.;
        }`}
        fragmentShader={`uniform float gate;
        void main(){gl_FragColor=vec4(1.,.96,.78,gate*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`}/>
    </points>
    <mesh rotation-x={-Math.PI/2} receiveShadow>
      <planeGeometry args={[22,22,160,160]}/>
      <shaderMaterial args={[params]}
        vertexShader={`uniform float travel; varying vec2 p;
        void main(){
          p=position.xy;
          vec3 q=position;
          q.z-=.115*pow(max(0.,abs(p.x)-.85),2.)*smoothstep(.55,2.5,abs(p.y))+.065*pow(max(0.,p.y-3.8),2.);
          q.z+=.009*sin(p.y*12.-travel*3.+sin(p.x*7.));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
        }`}
        fragmentShader={`varying vec2 p; uniform float travel,gate;
        void main(){
          float w=sin(4.*p.y-travel+sin(p.x*3.))+.53*sin(8.*p.y+p.x*2.+travel*.5);
          float shore=min(p.x+2.18,.8-p.x-.29*sin(p.y*3.))+.043*w;
          float depth=shore+.11*w;
          vec3 c=mix(vec3(.23,.54,.39),vec3(.081,.34,.31),smoothstep(.13,.22,depth));
          c=mix(c,vec3(.036,.17,.21),smoothstep(.63,.73,depth));
          vec2 r=p-vec2(-2.12,-.04);
          float jet=exp(-12.*pow(abs(r.y+.77*r.x-.34*r.x*r.x),2.))*smoothstep(0.,.23,r.x)*(1.-smoothstep(.9,2.5,r.x));
          float dist=length((r-vec2(.63,-.4))*vec2(.7,1.));
          float ripple=smoothstep(.86,.96,sin(dist*27.-travel*4.+w*.5))*exp(-dist*2.1);
          ripple*=smoothstep(-.6,.16,sin(r.x*13.+r.y*8.+w));
          float foam=(1.-smoothstep(.014,.034,abs(shore)))*smoothstep(-.48,.2,w);
          foam+=gate*(jet*(.41+.23*w+.28*sin(r.x*26.-travel*6.))+ripple*2.3);
          c=mix(c,vec3(.96,.97,.77),clamp(foam,0.,1.));
          float glow=exp(-2.5*pow(abs(p.x+.78+.16*w),2.));
          float stripe=sin(p.y*39.-travel*2.+sin(p.x*3.+p.y*6.));
          float glint=smoothstep(.87,.98,stripe)*smoothstep(.28,.65,sin(p.x*7.+p.y*13.+travel));
          c+=vec3(1.,.56,.17)*glow*(.17+glint*1.48);
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
  </>
}
