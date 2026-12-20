import { useLayoutEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { ease } from './flow'

// Exponential map from the creek's metre grid onto a small globe. Keep the
// sluice, arch and playable reach on their surveyed tangent patch.
const radius = 15
const centre = new T.Vector3(0,-radius,-5)
const up = new T.Vector3(0,1,0)
export function onPlanet(x:number,y:number,z:number) {
  const r = Math.hypot(x,z+5)
  const angle = r/radius
  const blend = ease((r-6)/7)
  const radial = new T.Vector3(x/(r||1)*Math.sin(angle), Math.cos(angle), (z+5)/(r||1)*Math.sin(angle))
  const point = new T.Vector3(x,y,z).lerp(centre.clone().addScaledVector(radial,radius+y),blend)
  const tilt = new T.Quaternion().setFromUnitVectors(up,radial).slerp(new T.Quaternion(),1-blend)
  return {point,tilt}
}

export function bendGrid(g:T.BufferGeometry) {
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const {point}=onPlanet(p.getX(i),p.getY(i),p.getZ(i))
    p.setXYZ(i,point.x,point.y,point.z)
  }
  g.computeVertexNormals()
}

export function Planet() {
  const hills=useRef<T.InstancedMesh>(null!), copses=useRef<T.InstancedMesh>(null!)
  const ridge=useMemo(()=>{
    const g=new T.SphereGeometry(1,24,14)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const width=(1-y*.54)*(1+.09*Math.sin(x*11+z*6)+.05*Math.cos(17*z))
      p.setXYZ(i,x*width,y+.09*Math.sin(9*x+z),z*width)
    }
    g.computeVertexNormals()
    return g
  },[])
  useLayoutEffect(()=>{
    const o=new T.Object3D()
    for(let i=0;i<48;i++){
      const a=i*2.4, r=16+6*Math.sin(i*23)**2
      const {point,tilt}=onPlanet(Math.sin(a)*r,.16,Math.cos(a)*r-5)
      o.position.copy(point)
      o.quaternion.copy(tilt)
      o.rotateY(a)
      o.scale.set(3.7+Math.cos(i),1.4+2.45*Math.cos(i*7)**2,3.8)
      o.updateMatrix()
      hills.current.setMatrixAt(i,o.matrix)
      hills.current.setColorAt(i,new T.Color(['#825565','#985467','#694562','#5b475a'][i%4]))
    }
    for(let i=0;i<750;i++){
      const a=i*2.4,r=11.4+5.5*Math.cos(i*82)**2
      const {point,tilt}=onPlanet(Math.sin(a)*r,.3,Math.cos(a)*r-5)
      o.position.copy(point)
      o.quaternion.copy(tilt)
      const s=.64+.88*Math.sin(i*4)**2
      o.scale.set(s,1.48*s,s)
      o.updateMatrix()
      copses.current.setMatrixAt(i,o.matrix)
      copses.current.setColorAt(i,new T.Color(['#a86a2d','#495739','#773b30','#5b5127','#d78126'][i%5]))
    }
  },[])
  return <>
    <mesh position={centre}><sphereGeometry args={[radius-.48,96,64]}/><meshStandardMaterial color="#696134"/></mesh>
    <instancedMesh ref={hills} args={[ridge,undefined,48]}><meshStandardMaterial flatShading/></instancedMesh>
    <instancedMesh ref={copses} args={[undefined,undefined,750]}>
      <icosahedronGeometry args={[1,2]}/><meshStandardMaterial/>
    </instancedMesh>
    <mesh>
      <sphereGeometry args={[88,48,32]}/>
      <shaderMaterial side={T.BackSide} depthWrite={false}
        vertexShader={`varying vec3 v;
          void main(){v=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec3 v;
          void main(){
            vec3 d=normalize(v);
            float h=d.y+clamp(cameraPosition.y*.045,0.,1.1);
            vec3 c=mix(vec3(1.,.52,.22),vec3(.25,.105,.26),smoothstep(.02,.26,h));
            c=mix(c,vec3(.014,.022,.093),smoothstep(.16,.43,h));
            float s=length(d-normalize(vec3(-.14,.17,-1.)));
            c+=vec3(1.,.61,.24)*(2.*exp(-s*12.)+2.*(1.-smoothstep(.037,.039,s)));
            vec2 cell=vec2(atan(d.x,-d.z),asin(d.y))*114.;
            float seed=fract(sin(dot(floor(cell),vec2(4.23,27.84)))*319.14);
            c+=smoothstep(.89,.99,seed)*exp(-length(fract(cell)-.5)*18.)*3.;
            gl_FragColor=vec4(c,1.);
          }`}/>
    </mesh>
  </>
}
