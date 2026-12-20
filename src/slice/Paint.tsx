import { useEffect, useMemo } from 'react'
import * as T from 'three'

type Finish = 'meadow' | 'rock' | 'bark' | 'paper' | 'stone' | 'wood' | 'trim'

// Local projections follow the moving gate. World-space lighting stays fixed
// as the camera follows the boat and turns back towards the shore.
export function paint(finish:Finish, color:T.ColorRepresentation, tile?:T.Texture) {
  return new T.ShaderMaterial({
    uniforms:{pigment:{value:new T.Color(color)}, tile:{value:tile}},
    defines:{[finish.toUpperCase()]:1},
    vertexShader:`
      varying vec3 p,n,eye,tint;
      uniform vec3 pigment;
      void main(){
        mat4 m=modelMatrix;
        tint=pigment;
        #ifdef USE_INSTANCING
          m*=instanceMatrix;
        #endif
        #ifdef USE_INSTANCING_COLOR
          tint*=instanceColor;
        #endif
        vec4 w=m*vec4(position,1.);
        n=normalize(transpose(inverse(mat3(m)))*normal);
        p=position*length(m[0].xyz);
        #ifdef ROCK
          p=position;
        #endif
        eye=cameraPosition-w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      varying vec3 p,n,eye,tint;
      uniform sampler2D tile;
      void main(){
        vec3 N=normalize(n);
        vec3 base=tint;
        float light=dot(N,normalize(vec3(-.6,.82,.24)));
        #if defined(STONE) || defined(WOOD)
          vec3 weight=pow(abs(normalize(cross(dFdx(p),dFdy(p)))),vec3(6.));
          weight/=dot(weight,vec3(1.));
          #ifdef STONE
            vec3 q=p/1.58;
          #else
            vec3 q=p/2.04;
          #endif
          base*=texture2D(tile,q.zy).rgb*weight.x+
                texture2D(tile,q.xz).rgb*weight.y+
                texture2D(tile,q.xy).rgb*weight.z;
        #endif
        #ifdef ROCK
          float wash=sin(p.x*9.+sin(p.z*14.))+sin(p.z*11.+p.y*7.)+.45*sin(p.y*30.+p.x*17.);
          light+=.11*wash;
          base*=.9+.21*smoothstep(.32,.47,wash)+.23*smoothstep(1.6,1.8,wash);
        #endif
        #ifdef BARK
          base*=.8+.28*smoothstep(.3,.6,sin(80.*p.x+2.*sin(p.y*3.)+p.z*40.));
        #endif
        #ifdef MEADOW
          float fleck=sin(p.x*13.+sin(p.z*16.))+sin(p.z*11.+p.x*5.);
          light+=.14*fleck;
          base*=.7+.24*smoothstep(.36,.52,fleck);
        #endif
        vec3 band=mix(vec3(.47,.44,.49),vec3(.84,.71,.59),smoothstep(-.08,.01,light));
        band=mix(band,vec3(1.32,1.08,.77),smoothstep(.57,.63,light));
        #ifdef PAPER
          band=band*.76+.12;
        #endif
        float rim=1.-smoothstep(.06,.29,abs(dot(N,normalize(eye))));
        vec3 c=mix(base*band,vec3(.044,.023,.016),.76*rim);
        c=mix(c,vec3(.99,.57,.24),smoothstep(5.,21.,length(eye))*.32);
        gl_FragColor=vec4(c,1.);
      }`
  })
}

export function usePaintedModel({model,stone,wood,ink=false}:{
  model:T.Group; stone?:T.Texture; wood?:T.Texture; ink?:boolean
}) {
  const {instance,materials}=useMemo(()=>{
    const instance=model.clone()
    const materials:(T.Material|T.BufferGeometry)[]=[]
    instance.traverse(o=>{
      if(!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial))return
      const {color,name}=o.material
      const masonry=stone && (!wood || ['806e62','ae977a','958377'].includes(name))
      // Recess the gate's stone cheeks below the lower gauge in the oblique shot.
      if (masonry && wood) o.position.y -= .12
      const timber=wood && ['884423','a55c30','af6131','8c4926','ba713b'].includes(name)
      // Keep the drawing's ivory whites on both shaded and sunlit folds.
      const mat=!wood && !stone && !ink
        ? new T.MeshBasicMaterial({color:color.clone().lerp(new T.Color('#f8f7f1'),.81), side:T.DoubleSide})
        : masonry ? paint('stone',color.clone().lerp(new T.Color('white'),.72),stone)
        : timber ? paint('wood','#ffc698',wood)
        : paint(wood?'trim':'paper',ink?color.clone().multiply(new T.Color('#94512c')):color)
      if(!wood && !stone){
        const folds=new T.EdgesGeometry(o.geometry,25)
        const line=new T.LineBasicMaterial({color:'#3b2a22',transparent:true,opacity:ink?.46:.19})
        materials.push(folds,line)
        o.add(new T.LineSegments(folds,line))
      }
      materials.push(mat)
      o.material=mat
      o.castShadow=true
    })
    return {instance,materials}
  },[model,stone,wood,ink])
  useEffect(()=>()=>materials.forEach(m=>m.dispose()),[materials])
  return instance
}
