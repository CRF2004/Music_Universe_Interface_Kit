import { Component, Suspense, useState, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Effects, useGLTF, useTexture } from '@react-three/drei'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import * as T from 'three'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { crossing, ease, releaseAt, type Flow } from './flow'
import { Boat, Desk, Gate, Timber } from './Props'
import { Creek } from './Creek'

async function sources(){
  const manifest=await loadRuntimeAssetManifest()
  return ['map','crouch','portrait','bridge'].map(name=>resolveRuntimeAssetUrl(
    findRuntimeAsset(manifest,'slice-'+name,name==='bridge'?'model':'texture').url,import.meta.env.BASE_URL))
}
type SceneProps = {
  clock:{current:Flow}
  ready:()=>void
  fade:{current:HTMLDivElement|null}
}

function World({clock,ready,fade,urls}: SceneProps & {urls:string[]}) {
  const [map,crouch,portrait]=useTexture(urls.slice(0,3))
  const {scene:bridge}=useGLTF(urls[3])
  const room=useRef<T.Group>(null!), creek=useRef<T.Group>(null!)
  const gate=useRef<T.Group>(null!), ship=useRef<T.Group>(null!), mark=useRef<T.Group>(null!)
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
    bridge.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.castShadow=o.receiveShadow=true
      o.material.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
        shader.vertexShader='varying vec3 localStone;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\nlocalStone=position;')
        shader.fragmentShader='varying vec3 localStone;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>', `#include <color_fragment>
            vec3 p=localStone*vec3(18.,28.,21.);
            float grain=fract(sin(dot(floor(p*7.),vec3(8.1,13.2,3.4)))*4127.);
            float veins=sin(p.y+sin(p.x*.4)+.6*sin(p.z))*sin(p.x+p.y);
            diffuseColor.rgb*=.49+.25*grain+.12*veins;
          `)
      }
    })
    ready()
    return ()=>{bloom.dispose();output.dispose()}
  },[map,crouch,portrait,bridge,ready,bloom,output])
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
    gate.current.position.y=f.gate
    ship.current.position.set(.45-1.25*progress+.09*drift,.015+.012*Math.sin(t*3),.33-3.61*progress-.68*ease(f.after/2))
    ship.current.rotation.set(.04*Math.sin(t*2),.25+.66*progress+drift*.32,.06*drift+.035*Math.cos(t*2))
    girl.current.scale.y=1+.005*Math.sin(t*2)
    const pose=ease((f.after-.5)/.85)
    low.current.opacity=1-pose
    high.current.opacity=pose
    const follow=progress*(1-close)*(reduced?.12:1)
    camera.position.set(-.53*follow+.44*close,1.43-.88*follow+.12*close,5.14-2.47*follow-3.14*close)
    camera.lookAt(-.69*follow+.79*close,.83-.43*follow+.65*close,-1.78*follow)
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
      <group ref={mark} position={[1.19,.067,-.08]} rotation-x={-.92}><Boat ink/></group>
    </group>
    <group ref={creek}>
      <directionalLight position={[4,3,2]} intensity={2.1} color="#ffebd1"/>
      <Creek clock={clock} reduced={reduced}/>
      <primitive object={bridge} position-z={-2.6}/>
      <group position={[-1.56,0,.34]}>
        <Gate/>
        <group ref={gate}>
          {[0,1,2].map(i=><Timber key={i} at={[0,.087+i*.174,0]} size={[.82,.17,.1]} color={i===1?'#864425':'#b36a39'}/>)}
          <Timber at={[0,.69,0]} size={[.065,.57,.06]}/>
          <Timber at={[0,.015,.06]} size={[.82,.03,.04]} color="#efc27e"/>
        </group>
      </group>
      <group ref={ship} scale={.78}><Boat/></group>
      <group ref={girl} position={[.99,.048,.11]}>
        <mesh castShadow position-y={.92}>
          <planeGeometry args={[1.32,1.84]}/>
          <meshStandardMaterial ref={low} transparent map={crouch} alphaTest={.02} side={T.DoubleSide}/>
        </mesh>
        <mesh castShadow position={[0,.935,.012]}>
          <planeGeometry args={[1.27,1.87]}/>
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
