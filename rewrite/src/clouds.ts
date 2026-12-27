import * as T from "three";
// A repeatable, trilinearly filtered volume keeps noise work out of the sky shader.
export function volumeNoise() {
  const n = 32,
    noise = new Uint8Array(n ** 3);
  let state = 127;
  for (let i = 0; i < noise.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    noise[i] = state >>> 24;
  }
  const texture = new T.Data3DTexture(noise, n, n, n);
  texture.format = T.RedFormat;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = T.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
export const clouds = `
uniform highp sampler3D volume;
uniform float storm,seconds;
vec3 cloudLight(vec3 sky,vec3 dir,float day){
 if(dir.y<.018)return sky;
 vec3 radiance=vec3(0.);
 float transmittance=1.;
 for(int i=0;i<10;i++){
  float h=(float(i)+.5)*.1;
  vec3 p=dir*((.045+.042*h)/dir.y)+vec3(seconds*.0015,.32,.62);
  float n=texture(volume,p).r*.62+texture(volume,p*2.27).r*.26+texture(volume,p*5.5).r*.12;
  float density=smoothstep(.42-storm*.17,.72,n-.55*(h-.5)*(h-.5));
  float opacity=1.-exp(-density*.27/max(.25,dir.y));
  vec3 light=mix(vec3(.11,.105,.24),mix(vec3(.52,.42,.51),vec3(1.45,1.16,.87),h),day);
  radiance+=transmittance*opacity*light*(1.-storm*.54);
  transmittance*=1.-opacity;
 }
 return mix(sky,sky*transmittance+radiance,smoothstep(.018,.12,dir.y));
}`;
