import * as THREE from 'three';
// Hàm sóng dùng chung cho JS (vật nổi) và shader (mặt nước) — phải giống nhau
export const waveH = (x, z, t) => .35 * Math.sin(.35 * (x * .958 + z * .287) + t) + .2 * Math.sin(.6 * (-x * .371 + z * .928) + 1.4 * t) + .1 * Math.sin(1.3 * (x * .707 - z * .707) + 2 * t);
const C = h => new THREE.Color(h);
const GH = 'float h(vec2 p){return .35*sin(.35*dot(p,vec2(.958,.287))+t)+.2*sin(.6*dot(p,vec2(-.371,.928))+1.4*t)+.1*sin(1.3*dot(p,vec2(.707,-.707))+2.*t);}';
export function createWorld(scene) {
  const U = { top: { value: C(0x3d8bd9) }, hor: { value: C(0xbfe3f5) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,hor,sunDir;uniform float night;varying vec3 d;
      float hs(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){vec3 n=normalize(d);float t=clamp(n.y,0.,1.);vec3 c=mix(hor,top,pow(t,.55));
        float s=max(dot(n,sunDir),0.);c+=vec3(1.,.9,.7)*(pow(s,900.)*4.+pow(s,10.)*.3);
        c+=vec3(step(.9975,hs(floor(n*180.))))*night*smoothstep(0.,.3,n.y);gl_FragColor=vec4(c,1.);}`
  }));
  scene.add(sky);
  const W = { t: { value: 0 }, sunDir: U.sunDir, deep: { value: C(0x0a4a6e) }, shallow: { value: C(0x2aa6b8) }, skyC: U.hor, fogC: { value: C(0xbfe3f5) }, fogD: { value: .0035 } };
  const wg = new THREE.PlaneGeometry(600, 600, 300, 300); wg.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({
    uniforms: W,
    vertexShader: `uniform float t;varying vec3 vW;varying vec3 vN;${GH}
      void main(){vec4 w=modelMatrix*vec4(position,1.);float e=.35;vec2 p=w.xz;
        vN=normalize(vec3(h(p-vec2(e,0.))-h(p+vec2(e,0.)),2.*e,h(p-vec2(0.,e))-h(p+vec2(0.,e))));
        w.y+=h(p);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 sunDir,deep,shallow,skyC,fogC;uniform float fogD;varying vec3 vW;varying vec3 vN;
      void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float f=pow(1.-max(dot(N,V),0.),3.);
        vec3 c=mix(deep,shallow,.3+.7*smoothstep(-.5,.5,vW.y));c=mix(c,skyC,f*.7);
        c+=vec3(1.,.93,.78)*pow(max(dot(N,normalize(sunDir+V)),0.),220.)*1.6;
        c=mix(c,vec3(1.),smoothstep(.5,.66,vW.y)*.4);
        float d=distance(vW.xz,cameraPosition.xz);c=mix(c,fogC,1.-exp(-d*d*fogD*fogD));gl_FragColor=vec4(c,1.);}`
  }));
  scene.add(water);
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.2), hemi = new THREE.HemisphereLight(0xaad4ff, 0x224466, .6);
  scene.add(sun, hemi); scene.fog = new THREE.FogExp2(0xbfe3f5, .0035);
  const topD = C(0x3d8bd9), topN = C(0x050b1c), horD = C(0xbfe3f5), horN = C(0x101c36), warm = C(0xff8a4a), deepD = C(0x0a4a6e), shD = C(0x2aa6b8);
  let dayT = .08;
  function update(dt, t, cam) {
    dayT = (dayT + dt / 480) % 1; // 1 ngày = 8 phút
    const a = dayT * Math.PI * 2, s = Math.sin(a), day = THREE.MathUtils.smoothstep(s, -.12, .25);
    U.sunDir.value.set(Math.cos(a) * .85, s, .35).normalize(); U.night.value = 1 - day;
    U.top.value.copy(topN).lerp(topD, day); U.hor.value.copy(horN).lerp(horD, day).lerp(warm, Math.max(0, 1 - Math.abs(s) * 4) * .55);
    W.deep.value.copy(deepD).multiplyScalar(.12 + .88 * day); W.shallow.value.copy(shD).multiplyScalar(.12 + .88 * day);
    W.fogC.value.copy(U.hor.value); scene.fog.color.copy(U.hor.value); W.t.value = t;
    sun.position.copy(U.sunDir.value).multiplyScalar(100); sun.intensity = .05 + 1.15 * day; sun.color.set(0xfff0d0).lerp(warm, Math.max(0, 1 - s * 3) * .5); hemi.intensity = .12 + .55 * day;
    sky.position.copy(cam.position); water.position.set(Math.round(cam.position.x / 2) * 2, 0, Math.round(cam.position.z / 2) * 2);
    return dayT;
  }
  return { update };
}
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true, ...o });
export class Islands {
  constructor(scene) { this.scene = scene; this.list = []; this.timer = 15; }
  make() {
    const g = new THREE.Group();
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(26, 32, 3, 20), mat(0xe3cf8a)); sand.position.y = -.2; g.add(sand);
    const hill = new THREE.Mesh(new THREE.ConeGeometry(15, 11, 9), mat(0x3f8f4a)); hill.position.set(-3, 6, 0); g.add(hill);
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * 6.28, r = 8 + Math.random() * 14, p = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.25, .4, 6, 6), mat(0x6b4a2a)); tr.position.y = 3; p.add(tr);
      for (let k = 0; k < 6; k++) {
        const pv = new THREE.Group(), l = new THREE.Mesh(new THREE.ConeGeometry(.5, 3.6, 4), mat(0x2f9a3c));
        l.position.x = 1.5; l.rotation.z = -1.2; pv.add(l); pv.position.y = 6; pv.rotation.y = k * 1.047; p.add(pv);
      }
      p.position.set(Math.cos(a) * r, 1.2, Math.sin(a) * r); g.add(p);
    }
    g.position.set(290, 0, (Math.random() < .5 ? -1 : 1) * (70 + Math.random() * 60)); g.scale.setScalar(1 + Math.random() * .4);
    this.scene.add(g); this.list.push(g);
  }
  update(dt, speed) {
    this.timer -= dt; if (this.timer <= 0) { this.timer = 70 + Math.random() * 50; this.make(); }
    for (let i = this.list.length - 1; i >= 0; i--) { const g = this.list[i]; g.position.x -= speed * dt; if (g.position.x < -330) { this.scene.remove(g); this.list.splice(i, 1); } }
  }
}
