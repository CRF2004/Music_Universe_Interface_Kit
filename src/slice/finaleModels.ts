import * as T from 'three'

function crystal(sky:T.Texture) {
  return new T.ShaderMaterial({
    uniforms:{ sky:{ value:sky } },
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 N;
      void main() {
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 N;
      uniform sampler2D sky;
      void main() {
        vec3 n=normalize(N);
        vec3 ray=refract(vec3(0.,0.,-1.), n, 1./1.46);
        vec3 env=texture2D(sky,vec2(.32,.57)+ray.xy*.61).rgb;
        float edge=pow(1.-abs(n.z),2.);
        float lamp=pow(max(0.,dot(n,normalize(vec3(-.62,.53,.62)))),60.);
        float rim=pow(max(0.,dot(n,normalize(vec3(.73,.24,.64)))),95.);
        vec3 warm=vec3(1.,.79,.43);
        vec3 tint=mix(env,vec3(.44,.85,1.),edge)+warm*lamp*3.+rim*2.+edge*.55;
        gl_FragColor=vec4(tint,.46+.48*edge+lamp+rim);
        #include <colorspace_fragment>
      }`,
  })
}

export function finaleModels(house:T.Group, chime:T.Group, wood:T.Texture, sky:T.Texture) {
  const porch=house.clone(), bell=chime.clone()
  const glass=crystal(sky)
  const resources:(T.Material|T.BufferGeometry)[]=[glass]
  const ink=new T.LineBasicMaterial({color:'#341a21',transparent:true,opacity:.58})
  resources.push(ink)
  porch.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshStandardMaterial)) return
    if(['Beam','Trim','Cedar'].includes(mesh.material.name)) {
      const timber=mesh.material.clone()
      // Meshopt may batch boards into instances and discard unused UVs.
      // Project the painted grain in world space so both paths stay continuous.
      timber.onBeforeCompile=shader=>{
        shader.uniforms.grain={value:wood}
        shader.vertexShader='varying vec3 timberPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          vec4 board=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            board=instanceMatrix*board;
          #endif
          timberPos=(modelMatrix*board).xyz;`)
        shader.fragmentShader='uniform sampler2D grain; varying vec3 timberPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 n=abs(normalize(cross(dFdx(timberPos),dFdy(timberPos))));
          vec2 uv=n.y>.6 ? timberPos.xz : vec2(timberPos.y,timberPos.x+timberPos.z);
          vec3 pigment=texture2D(grain,uv*.63).rgb;
          diffuseColor.rgb*=vec3(.31,.34,.42)+pigment*vec3(1.9,3.6,5.2);`)
      }
      mesh.material=timber
      if(mesh instanceof T.InstancedMesh)return
      const edges=new T.EdgesGeometry(mesh.geometry,35)
      mesh.add(new T.LineSegments(edges,ink))
      resources.push(edges,timber)
    }
    mesh.receiveShadow=true
  })
  bell.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshStandardMaterial)) return
    const name=mesh.material.name
    if(name==='Crystal') {
      mesh.material=glass
      mesh.renderOrder=3
    } else {
      const mat=new T.MeshBasicMaterial({color:mesh.material.color,side:T.DoubleSide})
      if(name==='Cord' || name==='Brass')mat.color.set('#65351e')
      if(name==='Rice') {
        const edges=new T.EdgesGeometry(mesh.geometry,35)
        mesh.add(new T.LineSegments(edges,ink))
        resources.push(edges)
      }
      resources.push(mat)
      mesh.material=mat
    }
  })
  const tongue=bell.getObjectByName('Tongue'), paper=bell.getObjectByName('Streamer')
  if(!tongue || !paper) throw Error('Missing wind chime pivot')
  return {porch,bell,glass,tongue,paper,dispose:()=>resources.forEach(r=>r.dispose())}
}

export function inkMark(kind:'boat'|'bell'){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const pen=canvas.getContext('2d')!
  pen.lineWidth=9
  pen.lineJoin='round'
  pen.lineCap='round'
  pen.strokeStyle='#553422'
  pen.fillStyle=kind==='boat'?'#fbdda1':'#8eb8ab'
  const shape=new Path2D(kind==='boat'
    ? 'M12 105 L84 115 L161 43 L170 104 L243 73 L187 178 L65 191 Z M84 115 L132 154 L170 104 M161 43 L132 154 M12 105 L132 154 L243 73'
    : 'M69 111 Q64 28 126 33 Q191 35 186 109 Q120 124 69 111 Z M122 32 L120 14 M129 118 L136 149 M116 150 L154 143 L181 224 L140 234 Z')
  pen.fill(shape)
  pen.stroke(shape)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}
