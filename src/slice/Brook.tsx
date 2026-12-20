import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { Sluice } from './Sluice'
import { Footing, Village, landscape } from './Village'
import { fallTime, launch, outlet, waveTime, type Flow } from './flow'
import { sunlight } from './score'

const surface = `
  varying vec2 p;
  varying float d;
  uniform float waterTime, ripple, front, gate, gold, travel;
  uniform vec2 source, stone, boat;
  float noise(vec2 cell){return fract(sin(dot(cell,vec2(72.12,34.74)))*424.08);}
  void main(){
    float t=waterTime;
    vec2 q=p+vec2(.1,.83)*travel*1.6;
    float w=sin(5.*q.x+3.*q.y+.61*sin(q.y*3.+t))+.67*sin(8.*q.y-q.x*1.7-t*.51);
    float line=sin(q.y*30.+w*1.33+sin(7.*q.x+t));
    float flicker=smoothstep(.42,1.,sin(8.*q.x+q.y*5.+w)) * smoothstep(.59,1.,line);
    float deep=smoothstep(.01,.39,d+.023*w);
    vec3 c=mix(vec3(.16,.45,.36),vec3(.024,.124,.166),deep);
    float band=p.x+.87-.041*p.y+.145*w+.021*line;
    float sun=exp(-1.45*band*band);
    float fresnel=pow(1.-normalize(cameraPosition-vec3(p.x,0.,p.y)).y,3.);
    vec2 tile=vec2(2.6*p.x+.12*w,p.y*5.+.29*w);
    float star=noise(floor(tile));
    float speck=exp(-12.*length(fract(tile)-.5))*smoothstep(.83,.98,star);
    vec3 sky=mix(vec3(.047,.059,.15),vec3(.97,.36,.14),sun);
    c=mix(c,sky,.39*fresnel+.36*deep*sun);
    float shoulder=smoothstep(.6,1.67,abs(p.x+.5)+.08*w);
    c=mix(c,vec3(.031,.115,.107),.45*shoulder*fresnel);
    float window=sin(p.x*14.+.61*w+sin(p.y*6.));
    c+=vec3(.86,.36,.078)*smoothstep(.68,1.,window)*shoulder*fresnel*deep*(.35+.23*line);
    c+=vec3(.98,.61,.25)*(sun*(.11+.116*w+.38*flicker+.24*gold)+.045*flicker);
    c+=vec3(.65,.83,1.)*deep*speck;
    float foam=(1.-smoothstep(.0,.075,d+.014*w))*(.18+.09*line+.13*flicker);
    float impact=length((p-source)*vec2(1.,1.2));
    foam+=gate*exp(-5.*impact*impact)*(.55+.18*w+.13*line);
    float surge=length(p-source)-front;
    foam+=smoothstep(0.,.15,front)*exp(-62.*surge*surge)*.31;
    float r=length(p-stone)-ripple*.59;
    if(ripple>0.)foam+=exp(-820.*r*r)*.36*(1.-smoothstep(.08,1.35,ripple));
    if(ripple>=0.){
      vec2 offset=p-boat;
      c*=1.-.56*exp(-150.*offset.x*offset.x-56.*offset.y*offset.y);
      foam+=.18*exp(-860.*pow(abs(abs(offset.x)-.06-.34*offset.y),2.))*smoothstep(-.09,.1,offset.y)*(1.-smoothstep(.12,.67,offset.y));
    }
    c=mix(c,vec3(.63,.82,.68),clamp(foam,0.,.63));
    gl_FragColor=vec4(c,.34+.54*deep+.08*fresnel);
  }`

export function Brook({clock,reduced,models,wood,stone}:{
  clock:{current:Flow};reduced:boolean;models:string[];wood:T.Texture;stone:T.Texture
}){
  const {bed,water,stones,tints,grass,pollen}=useMemo(landscape,[])
  const rocks=useRef<T.InstancedMesh>(null!)
  const params=useMemo(()=>({uniforms:{
    waterTime:{value:0},gate:{value:0},travel:{value:0},ripple:{value:-1},gold:{value:0},
    stone:{value:new T.Vector2(launch.x,launch.z)},boat:{value:new T.Vector2()},
    front:{value:-1},source:{value:new T.Vector2(outlet.x+Math.sin(outlet.yaw)*.83,outlet.z+Math.cos(outlet.yaw)*.83)}
  }}),[])
  const u=params.uniforms
  useLayoutEffect(()=>{
    stones.forEach((m,i)=>{
      rocks.current.setMatrixAt(i,m)
      rocks.current.setColorAt(i,tints[i])
    })
  },[stones,tints])
  useFrame(()=>{
    const f=clock.current
    u.waterTime.value=reduced?0:f.time
    u.travel.value=reduced?0:f.travel
    u.gate.value=f.gate
    u.gold.value=sunlight(f.scoreTime)
    u.front.value=f.latched && !reduced?(f.time-f.latchTime)*u.source.value.distanceTo(u.stone.value)/waveTime:-1
    u.ripple.value=f.released?f.time-f.releaseTime-fallTime:-1
    u.boat.value.set(f.boat.x,f.boat.z)
  })
  return <>
    <Village models={models} wood={wood} stone={stone}/>
    <Footing/>
    <Sluice clock={clock} gate={u.gate} travel={u.travel} waterTime={u.waterTime} stone={stone} reduced={reduced}/>
    <mesh geometry={bed}><meshStandardMaterial vertexColors roughness={1}/></mesh>
    <instancedMesh ref={rocks} args={[undefined,undefined,stones.length]}>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.93}/>
    </instancedMesh>
    <mesh geometry={water} renderOrder={1}>
      <shaderMaterial args={[params]} transparent depthWrite={false}
        vertexShader={`attribute float depth; varying vec2 p; varying float d; uniform float waterTime;
        void main(){
          p=position.xz; d=depth;
          vec3 v=position;
          v.y=.006*sin(6.*p.y+waterTime+sin(p.x*5.));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
        }`} fragmentShader={surface}/>
    </mesh>
    <mesh>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[grass,3]}/></bufferGeometry>
      <shaderMaterial side={T.DoubleSide} args={[params]}
        vertexShader={`uniform float waterTime; varying float h; varying vec3 w;
          void main(){
            h=float(gl_VertexID%3==2); w=position;
            w.x+=h*.044*sin(2.*waterTime+w.x*3.+w.z);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
          }`}
        fragmentShader={`varying float h; varying vec3 w;
          void main(){
            vec3 c=mix(vec3(.057,.109,.041),vec3(.65,.51,.105),h*(.84+.24*sin(5.*w.x+w.z)));
            gl_FragColor=vec4(mix(c,vec3(.94,.54,.26),.34*smoothstep(5.,22.,length(cameraPosition-w))),1.);
          }`}/>
    </mesh>
    <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[pollen,3]}/></bufferGeometry>
      <shaderMaterial transparent args={[params]} depthWrite={false}
        vertexShader={`uniform float waterTime,gold;
          void main(){
            vec3 w=position;
            w.x+=.23*sin(w.z+waterTime*.69); w.y+=.13*cos(w.x*3.+waterTime*.81);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
            gl_PointSize=clamp((24.+12.*gold)/gl_Position.w,1.,12.);
          }`}
        fragmentShader={`void main(){gl_FragColor=vec4(1.,.84,.39,.85*(1.-smoothstep(.08,.49,length(gl_PointCoord-.5))));}`}/>
    </points>
    <mesh position={[0,0,-33]}>
      <planeGeometry args={[120,72]}/>
      <shaderMaterial vertexShader={`varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 p;
          void main(){
            float h=p.y+.009*p.x*p.x;
            vec3 c=mix(vec3(1.,.53,.23),vec3(.24,.12,.25),smoothstep(3.,13.,h));
            c=mix(c,vec3(.023,.041,.116),smoothstep(10.,18.,h));
            float d=length(p-vec2(-4.,5.1));
            c+=vec3(1.,.61,.24)*(2.*exp(-d*.37)+2.*(1.-smoothstep(1.21,1.25,d)));
            vec2 cell=p*1.58;
            float seed=fract(sin(dot(floor(cell),vec2(4.23,27.84)))*319.14);
            c+=smoothstep(.87,.99,seed)*exp(-length(fract(cell)-.5)*23.)*4.;
            for(int i=0;i<3;i++){
              float k=float(i);
              float ridge=4.2-1.3*k+.71*sin(.45*p.x+k*2.)+.39*cos(1.17*p.x+k)+.074*sin(8.*p.x-k);
              c=mix(c,mix(vec3(.82,.37,.21),vec3(.146,.096,.113),k*.48),1.-smoothstep(ridge-.1,ridge+.1,p.y));
            }
            gl_FragColor=vec4(c,1.);
          }`}/>
    </mesh>
  </>
}
