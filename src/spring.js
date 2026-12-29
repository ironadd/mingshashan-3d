import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { level } from './strata.js';
// The basin is cut directly into the ground. The visible surface ends at the
// moving water line instead of relying on separate overlapping shore ribbons.
export function spring(scene) {
  const sheet = new T.PlaneGeometry(268, 162, 195, 128);
  const pooled = new T.Mesh(
    sheet,
    new T.MeshStandardMaterial({
      name: '月牙泉 · 水面',
      color: 0x315e41,
      metalness: 0.25,
      roughness: 0.062,
      side: T.DoubleSide,
    }),
  );
  pooled.name = '月牙泉水面';
  pooled.rotation.x = -Math.PI / 2;
  pooled.position.set(0, level, 1);
  pooled.receiveShadow = true;
  scene.add(pooled);
  if (typeof window === 'undefined') return () => {};
  const s = Reflector.ReflectorShader;
  const shader = {
    name: '月牙泉 · 荡漾的倒影',
    uniforms: { ...s.uniforms, clock: { value: 0 } },
    vertexShader:
      'varying vec3 worldPos;\n' +
      s.vertexShader.replace('vUv =', 'worldPos=(modelMatrix*vec4(position,1.)).xyz;vUv ='),
    fragmentShader:
      'uniform float clock;varying vec3 worldPos;\n' +
      s.fragmentShader
        .replace(
          'vec4 base = texture2DProj( tDiffuse, vUv );',
          `
    vec2 p=worldPos.xz;
    float a=sin(p.y*5.+sin(.57*p.x+clock)+p.x*1.3+clock*2.);
    float b=sin(p.x*4.-clock*1.8+p.y*11.+.62*a);
    vec2 uv=vUv.xy/vUv.w+vec2(.00048*b,.0026*a+.00115*b);
    vec4 base=texture2D(tDiffuse,clamp(uv,.001,.999));
    float angle=1.-max(0.,normalize(cameraPosition-worldPos).y);
    float fresnel=.165+.63*pow(angle,3.);
    vec3 tint=color*(.92+.048*a+.036*b);
    `,
        )
        .replace('blendOverlay( base.rgb, color )', 'mix(tint, min(base.rgb,vec3(1.72)), fresnel)'),
  };
  const mirror = new Reflector(sheet, {
    shader,
    textureWidth: 854,
    textureHeight: 480,
    multisample: 0,
    clipBias: 0.00003,
    color: 0x48886f,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.copy(pooled.position);
  mirror.name = '泉水倒影';
  scene.add(mirror);
  return (seconds, camera) => {
    const active =
      camera.position.lengthSq() < 670 * 670 && document.getElementById('quality').checked;
    mirror.visible = active;
    pooled.visible = !active;
    mirror.material.uniforms.clock.value = seconds;
  };
}
