import * as T from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
export function surface(brick = false) {
  const n = 256,
    normal = new Uint8Array(n * n * 4),
    rough = normal.slice(),
    albedo = normal.slice();
  const hash = (x: number, y: number) =>
    Math.abs(Math.sin(x * 27.15 + y * 54.16) * 20521) % 1;
  function height(x: number, y: number) {
    const joint =
      brick && (y % 16 < 2 || (x + 16 * Math.floor(y / 16)) % 32 < 2);
    return (joint ? 0 : 1) + hash(x, y) * (brick ? 0.15 : 0.32);
  }
  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++) {
      const i = (x + y * n) * 4,
        h = height(x, y);
      normal.set(
        [
          128 + 90 * (h - height(x + 1, y)),
          128 + 90 * (h - height(x, y + 1)),
          250,
          255,
        ],
        i,
      );
      const value = brick
        ? h < 1
          ? 98
          : 200 + hash(x >> 5, y >> 4) * 45
        : 165 + hash(x, y) * 63;
      albedo.set([value, value, value, 255], i);
      const a = (x * 2 * Math.PI) / n,
        b = (y * 2 * Math.PI) / n;
      const v =
        156 +
        48 * Math.sin(3 * a + Math.sin(b * 5)) +
        36 * Math.cos(2 * b - a) +
        13 * hash(x, y);
      rough.set([v, v, v, 255], i);
    }
  function texture(bytes: Uint8Array) {
    const map = new T.DataTexture(bytes, n, n);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.needsUpdate = true;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    return map;
  }
  return {
    map: texture(albedo),
    normalMap: texture(normal),
    roughnessMap: texture(rough),
  };
}
export function screenEffects() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      depthMap: { value: null },
      projection: { value: new T.Matrix4() },
      inverseP: { value: new T.Matrix4() },
      clock: { value: 0 },
      rain: { value: 0 },
      wet: { value: 0 },
      motion: { value: 0 },
      headlights: { value: 0 },
      sunUV: { value: new T.Vector2(-5, -5) },
    },
    vertexShader: `varying vec2 uv0; void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 uv0;
 uniform sampler2D tDiffuse,depthMap;
 uniform mat4 projection,inverseP;
 uniform float clock,rain,wet,motion,headlights;
 uniform vec2 sunUV;
 vec3 positionAt(vec2 uv){
 vec4 p=inverseP*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);
 return p.xyz/p.w;
 }
 void main(){
 vec2 uv=uv0;
 vec2 tile=uv*vec2(26.,15.);
 float seed=fract(sin(dot(floor(tile),vec2(17.,241.)))*753.2);
 vec2 bead=fract(tile)-.5+.27*vec2(sin(seed*152.),cos(seed*26.+clock*.45));
 float r=length(bead);
 if(seed<rain*.27)uv+=bead*.036*(1.-smoothstep(.07,.145,r));
 vec4 base=texture2D(tDiffuse,uv);
 vec3 col=base.rgb;
 vec3 p=positionAt(uv);
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 if(p.z> -70.){
 float occ=0.;
 for(int i=0;i<8;i++){
 float angle=float(i)*.7854;
 vec3 delta=positionAt(uv+vec2(cos(angle),sin(angle))*.008)-p;
 occ+=max(0.,dot(normal,normalize(delta))-.16)*(1.-smoothstep(.08,1.5,length(delta)));
 }
 col*=1.-occ*.063;
 // Approximate one diffuse bounce from nearby visible surfaces in linear HDR.
 vec3 bounce=vec3(0.);
 for(int i=0;i<8;i++){
   float angle=float(i)*2.4;
   vec2 st=uv+vec2(cos(angle),sin(angle))*(.013+.004*float(i));
   vec3 ray=positionAt(st)-p;
   float d2=max(dot(ray,ray),.001);
   float weight=max(0.,dot(normal,ray)*inversesqrt(d2)-.08)/(1.+d2);
   bounce+=min(texture2D(tDiffuse,st).rgb,vec3(3.))*weight;
 }
 col+=sqrt(max(base.rgb,vec3(.015)))*bounce*.075;
 // The road writes a surface mask in alpha before the output pass.
 if(base.a<.8&&wet>.1&&normal.y>.5){
 vec3 ray=reflect(normalize(p),normal);
 for(int i=1;i<=20;i++){
 float k=float(i);
 vec3 q=p+normal*.09+ray*k*(.2+k*.047);
 vec4 proj=projection*vec4(q,1.);
 vec2 st=proj.xy/proj.w*.5+.5;
 if(any(lessThan(st,vec2(0.)))||any(greaterThan(st,vec2(1.))))break;
 float dz=positionAt(st).z-q.z;
 if(dz>0.&&dz<1.8&&texture2D(tDiffuse,st).a>.9){
 col=mix(col,texture2D(tDiffuse,st).rgb,wet*.39*(1.-k/23.));break;
 }
 }
 }
 }
 if(motion>.001){
 vec2 stepUV=(uv-.5)*motion*smoothstep(.12,.45,length(uv-.5));
 for(int i=1;i<=4;i++)col=mix(col,texture2D(tDiffuse,uv+stepUV*float(i)).rgb,.14);
 }
 if(headlights>0.){
 float mist=0.;
 for(int i=1;i<=8;i++){
 vec3 v=p*min(1.,32./max(.1,-p.z))*(float(i)/8.);
 float dist=-v.z-10.;
 float spread=max(.1,dist*.14);
 float radial=length(vec2(abs(v.x)-1.,v.y+2.6+v.z*.10));
 mist+=smoothstep(0.,3.,dist)*(1.-smoothstep(0.,spread,radial))*.023;
 }
 col+=vec3(.68,.8,1.)*mist*headlights;
 }
 if(sunUV.x>0.&&sunUV.x<1.&&sunUV.y>0.&&sunUV.y<1.){
 float vis=0.;
 for(int i=1;i<=10;i++)vis+=step(.9997,texture2D(depthMap,mix(uv,sunUV,float(i)*.095)).r);
 col+=vec3(1.,.76,.43)*vis*.009*max(0.,1.-distance(uv,sunUV)*1.8);
 }
 gl_FragColor=vec4(col,1.);
 }`,
  });
}
