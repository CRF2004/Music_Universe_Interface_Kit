import { Component, Suspense, useState, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Effects, useGLTF, useTexture } from '@react-three/drei'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import * as T from 'three'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { crossing, ease, releaseAt, type Flow } from './flow'
import { Boat, Desk } from './Props'
import { Creek } from './Creek'

async function sources(){
  const manifest=await loadRuntimeAssetManifest()
  return ['map','crouch','portrait','bridge','gate','boat'].map((name,i)=>resolveRuntimeAssetUrl(
    findRuntimeAsset(manifest,'slice-'+name,i>=3?'model':'texture').url,import.meta.env.BASE_URL))
}
type SceneProps = {
  clock:{current:Flow}
  ready:()=>void
  fade:{current:HTMLDivElement|null}
}

function spriteWidth(texture:T.Texture,height:number){
  const image=texture.image
  if(!(image instanceof HTMLImageElement))throw new Error('Missing sprite dimensions')
  return height*image.naturalWidth/image.naturalHeight
}

function World({clock,ready,fade,urls}: SceneProps & {urls:string[]}) {
  const [map,crouch,portrait]=useTexture(urls.slice(0,3))
  const [{scene:bridge},{scene:channel,nodes},{scene:boat}]=useGLTF(urls.slice(3))
  const lift=nodes.Lift
  const closed=useRef(lift.position.y)
  const room=useRef<T.Group>(null!), creek=useRef<T.Group>(null!)
  const ship=useRef<T.Group>(null!), mark=useRef<T.Group>(null!)
  const girl=useRef<T.Group>(null!), low=useRef<T.MeshStandardMaterial>(null!), high=useRef<T.MeshStandardMaterial>(null!)
  const key=useRef<T.DirectionalLight>(null!), fill=useRef<T.HemisphereLight>(null!)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const bloom=useMemo(()=>new UnrealBloomPass(new T.Vector2(512,300),.32,.7,.87),[])
  const output=useMemo(()=>new OutputPass(),[])
  useLayoutEffect(()=>{
    for(const tex of [map,crouch,portrait]){
      tex.colorSpace=T.SRGBColorSpace
      tex.anisotropy=8
      tex.needsUpdate=true
    }
    channel.traverse(o=>{o.castShadow=o.receiveShadow=true})
    bridge.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.castShadow=o.receiveShadow=true
      o.material.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
        shader.vertexShader='varying vec3 localStone;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\nlocalStone=(modelMatrix*vec4(position,1.)).xyz; transformed.y-=.097*localStone.x*localStone.x/length(modelMatrix[1].xyz);')
        shader.fragmentShader='varying vec3 localStone;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>', `#include <color_fragment>
            vec3 p=localStone*vec3(9.,14.,10.);
            float grain=fract(sin(dot(floor(p*7.),vec3(8.1,13.2,3.4)))*4127.);
            float veins=sin(p.y+sin(p.x*.4)+.6*sin(p.z))*sin(p.x+p.y);
            diffuseColor.rgb*=.49+.25*grain+.12*veins;
          `)
      }
    })
    ready()
    return ()=>{bloom.dispose();output.dispose()}
  },[map,crouch,portrait,bridge,channel,ready,bloom,output])
  useFrame(({camera,scene})=>{
    const f=clock.current
    const home=f.time<10 || f.after>=15
    room.current.visible=home
    creek.current.visible=!home
    const t=reduced?0:f.time
    const close=ease((f.after-.3)/5.8)
    if(fade.current)fade.current.style.opacity=String(Math.max(
      1-ease(Math.abs(f.time-10)/1.25),1-ease(Math.abs(f.after-15)/1.4)))
    fill.current.color.set(home?'#c9ddff':'#fff2e5')
    fill.current.intensity=home?1.75:1.23
    key.current.color.set(home?'#c2d6ef':'#ffbf64')
    key.current.intensity=home?1.54:5.4
    bloom.strength=home?.08:.28
    if(scene.fog instanceof T.FogExp2)scene.fog.density=home?.016:.039
    if(home){
      const push=f.passed?1:ease(t/11)
      camera.position.set(-.3+push*1.32,4.14-push*2.06,3.96-push*2.59)
      camera.lookAt(.86*push,0,-.18+.21*push)
      mark.current.visible=f.passed
      mark.current.scale.setScalar(.24*ease((f.after-16)/1.6))
      return
    }
    const progress=ease((f.steady-releaseAt)/(crossing-releaseAt))
    const drift=f.drift*(1-progress)
    lift.position.y=closed.current+f.gate
    ship.current.position.set(.33-1.13*ease(progress*1.5)+.12*drift,.015+.012*Math.sin(t*3),.33-3.61*progress-.68*ease(f.after/2))
    ship.current.rotation.set(.04*Math.sin(t*2),.35+1.16*ease(progress*1.6)+drift*.32,.06*drift+.035*Math.cos(t*2))
    girl.current.scale.y=1+.005*Math.sin(t*2)
    const pose=ease((f.after-.5)/.85)
    low.current.opacity=1-pose
    high.current.opacity=pose
    const follow=progress*(1-close)*(reduced?.12:1)
    const descent=reduced?0:1-ease((t-10)/4)
    const wide=1-follow-close
    camera.position.set(-.53*follow+.44*close,2.65*wide+.55*follow+1.55*close+3*descent,
      7.6*wide+2.67*follow+2*close+3*descent)
    camera.lookAt(-.69*follow+.79*close,1.16*wide+.4*follow+1.48*close,-1.78*follow)
  })
  return <>
    <color attach="background" args={['#ffd59a']}/>
    <fogExp2 attach="fog" args={['#ffca85',.12]}/>
    <hemisphereLight ref={fill} groundColor="#deb6a2"/>
    <directionalLight ref={key} position={[-3,5,-3.5]} castShadow shadow-mapSize={[2048,2048]}
      shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4}
      shadow-normalBias={.012} />
    <group ref={room}>
      <Desk map={map}/>
      <group ref={mark} position={[1.19,.067,-.08]} rotation-x={-.92}><Boat model={boat} ink/></group>
    </group>
    <group ref={creek}>
      <directionalLight position={[4,3,2]} intensity={2.1} color="#ffebd1"/>
      <Creek clock={clock} reduced={reduced}/>
      <primitive object={bridge} position-z={-2.6}/>
      <primitive object={channel} position={[-2.12,0,.04]} rotation-y={.81}/>
      <group ref={ship} scale={.78}><Boat model={boat}/></group>
      <group ref={girl} position={[.99,.048,.11]}>
        <mesh castShadow position-y={.92}>
          <planeGeometry args={[spriteWidth(crouch,1.84),1.84]}/>
          <meshStandardMaterial ref={low} transparent map={crouch} alphaTest={.02} side={T.DoubleSide}/>
        </mesh>
        <mesh castShadow position={[0,.935,.012]}>
          <planeGeometry args={[spriteWidth(portrait,1.87),1.87]}/>
          <meshStandardMaterial ref={high} transparent map={portrait} alphaTest={.02} side={T.DoubleSide}/>
        </mesh>
      </group>
    </group>
    <Effects disableGamma multisamping={2}>
      <primitive object={bloom}/><primitive object={output}/>
    </Effects>
  </>
}

class Boundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    return this.state.failed?<button className="absolute inset-0 z-10" onClick={()=>location.reload()}>画面加载失败 · 重新打开</button>:this.props.children
  }
}

export function Stage(props:SceneProps & {active:boolean}){
  const [urls,setUrls]=useState<string[]>()
  useEffect(()=>{
    sources().then(setUrls).catch(()=>setUrls([]))
  },[])
  if(!urls)return null
  if(!urls.length)return <button className="absolute inset-0 z-10" onClick={()=>location.reload()}>素材清单加载失败 · 重试</button>
  return <Boundary><Canvas shadows="percentage" flat dpr={[1,1.5]} frameloop={props.active?'always':'demand'} camera={{fov:32,near:.04,far:40}}>
    <Suspense fallback={null}><World {...props} urls={urls}/></Suspense>
  </Canvas></Boundary>
}
