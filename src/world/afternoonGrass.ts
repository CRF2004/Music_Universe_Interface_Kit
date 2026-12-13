import { MeshStandardMaterial } from 'three';

// Paint broad overlapping shapes in planet space, retaining Three's shadow
// and fog chunks. No UV seam across the return to the cottage.
export function createAfternoonGrass() {
  const material = new MeshStandardMaterial({ color: '#91b660', roughness: 1 });
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 pasture;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n pasture = position;',
    );
    shader.fragmentShader = 'varying vec3 pasture;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `
        #include <color_fragment>
        vec3 p = pasture;
        float wash = sin(p.x*.89 + sin(p.z*.83) + p.y*.41)
          + .62*cos(p.z*1.42 + p.y*1.3 + sin(p.x*1.39))
          + .16*sin(p.y*3.6 + p.z*3.7 + p.x*3.15);
        diffuseColor.rgb *= mix(vec3(.57,.78,.95),vec3(1.),smoothstep(-.64,-.59,wash));
        diffuseColor.rgb *= mix(vec3(1.),vec3(1.28,1.11,.94),smoothstep(.8,.85,wash));
        float fibre = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        diffuseColor.rgb *= .954+.092*fibre;
      `,
    );
  };
  return material;
}
