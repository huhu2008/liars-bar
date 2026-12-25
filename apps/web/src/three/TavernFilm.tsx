import {useQuality} from '../quality';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/** 生成线性 HDR 环境照明，保留酒馆内暖色顶灯、偏冷侧窗和暗木地板反射。 */
function tavernRadiance() {
  const width = 256;
  const height = width / 2;
  const data = new Uint16Array(width * height * 4);
  const ray = new THREE.Vector3();
  const sky = new THREE.Color();
  const floor = new THREE.Color(.026, .014, .008);
  const ceiling = new THREE.Color(.28, .31, .38);
  const lamps = [
    { axis: new THREE.Vector3(.24, .96, .15).normalize(), tint: new THREE.Color(10, 6, 2.6), power: 26 },
    { axis: new THREE.Vector3(-1, .43, .55).normalize(), tint: new THREE.Color(1.8, 2.6, 4.1), power: 18 },
    { axis: new THREE.Vector3(.71, .14, -.83).normalize(), tint: new THREE.Color(6, 2.8, .89), power: 45 },
  ];
  for (let y = 0; y < height; y++) {
    const latitude = ((y + .5) / height - .5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const angle = ((x + .5) / width - .5) * Math.PI * 2;
      ray.set(Math.cos(latitude) * Math.cos(angle), Math.sin(latitude), Math.cos(latitude) * Math.sin(angle));
      sky.lerpColors(floor, ceiling, THREE.MathUtils.smoothstep(ray.y, -.32, .55));
      for (const lamp of lamps) {
        const radiance = Math.pow(Math.max(0, lamp.axis.dot(ray)), lamp.power);
        sky.r += lamp.tint.r * radiance;
        sky.g += lamp.tint.g * radiance;
        sky.b += lamp.tint.b * radiance;
      }
      const start = (y * width + x) * 4;
      data[start] = THREE.DataUtils.toHalfFloat(sky.r);
      data[start + 1] = THREE.DataUtils.toHalfFloat(sky.g);
      data[start + 2] = THREE.DataUtils.toHalfFloat(sky.b);
      data[start + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// 在同一次合成中使用周边深度差估计接触遮蔽。远处墙面才散焦，牌桌与三席全在焦内。
const fragment = /* glsl */ `
uniform sampler2D colour;
uniform sampler2D depth;
uniform vec2 pixel;
uniform vec2 range;
uniform vec2 lens;
varying vec2 screenUV;
float distanceAt(vec2 uv) {
  return range.x * range.y / (range.y - texture2D(depth, uv).x * (range.y - range.x));
}
void main() {
  vec3 source = texture2D(colour, screenUV).rgb;
  float z = distanceAt(screenUV);
  #ifdef SINGLE_SAMPLE
    // 大画幅改用相邻像素估计边缘方向。只柔化斜向阶梯，保留细字与孤立的毛发高光。
    vec3 north=texture2D(colour,screenUV+vec2(0.,pixel.y)).rgb;
    vec3 south=texture2D(colour,screenUV-vec2(0.,pixel.y)).rgb;
    vec3 east=texture2D(colour,screenUV+vec2(pixel.x,0.)).rgb;
    vec3 west=texture2D(colour,screenUV-vec2(pixel.x,0.)).rgb;
    vec3 luma=vec3(.2126,.7152,.0722);
    vec2 gradient=abs(vec2(dot(east-west,luma),dot(north-south,luma)));
    float contrast=min(gradient.x,gradient.y);
    float strength=smoothstep(.035,.24,contrast/(.15+dot(source,luma)));
    vec3 adjacent=(north+south+east+west)*.25;
    // 细发划过背景时可能只覆盖一个像素。仅在轮廓外侧出现明显深度落差时收敛孤立亮点。
    float farCount=0.;
    farCount+=smoothstep(.18,.54,distanceAt(screenUV+vec2(0.,pixel.y))-z);
    farCount+=smoothstep(.18,.54,distanceAt(screenUV-vec2(0.,pixel.y))-z);
    farCount+=smoothstep(.18,.54,distanceAt(screenUV+vec2(pixel.x,0.))-z);
    farCount+=smoothstep(.18,.54,distanceAt(screenUV-vec2(pixel.x,0.))-z);
    float outlier=smoothstep(.025,.13,dot(source-adjacent,luma));
    float coverage=smoothstep(1.5,3.8,farCount)*outlier;
    source=mix(source,adjacent,max(.30*strength,.62*coverage));
  #endif
  // 焦平面随当前受关注的座位移动。保留桌边、前景道具及手牌的清晰度。
  float farEdge = mix(5.95, max(3.45, lens.x + .64), lens.y);
  float blur = smoothstep(farEdge, farEdge + mix(2.,1.28,lens.y), z);
  float occlusion = 0.0;
  vec3 background = source;
  vec3 bloom = vec3(0.);
  float count = 1.;
  for (int k = 0; k < 8; k++) {
    float angle = float(k) * .78539816;
    vec2 axis = vec2(cos(angle), sin(angle)) * pixel;
    float radius = mod(float(k), 2.) * 2.7 + 2.1;
    vec2 uv = screenUV + axis * radius * (1. + .6 * lens.y * blur);
    float neighbour = distanceAt(uv);
    float stepZ = z - neighbour;
    occlusion += smoothstep(.012, .055, stepZ) * (1. - smoothstep(.085, .24, stepZ));
    vec3 light = texture2D(colour, uv).rgb;
    bloom += max(light - vec3(1.85), vec3(0.));
    // 排除近景采样，防止帽檐、发丝边缘向墙面拖色。
    if (blur > .0 && neighbour > farEdge) {
      background += light;
      count += 1.;
    }
  }
  vec3 result = mix(source, background / count, blur * .87);
  result *= 1. - .32 * occlusion / 8.;
  result += min(bloom / 8., vec3(1.3)) * .028;
  gl_FragColor = vec4(result, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** 按颜色和深度附件共同支持的采样数创建合成缓冲。 */
function filmPass(samples: number) {
  const buffer = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, samples,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const uniforms = {
    colour: { value: buffer.texture }, depth: { value: buffer.depthTexture },
    lens: { value: new THREE.Vector2(5,0) },
    pixel: { value: new THREE.Vector2() }, range: { value: new THREE.Vector2() },
  };
  const material = new THREE.ShaderMaterial({
    defines: samples ? {} : {SINGLE_SAMPLE:1},
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 screenUV; void main(){screenUV=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: fragment,
  });
  const quad = new FullScreenQuad(material);
  return { buffer, uniforms, material, quad };
}

/** 牌桌使用 ACES 统一曝光，移动端保留环境照明和直接阴影，省去大尺寸离屏缓冲。 */
export function TavernFilm() {
  const gl = useThree(state => state.gl);
  const scene = useThree(state => state.scene);
  const size = useThree(state => state.size);
  const dpr = useThree(state => state.viewport.dpr);
  const pass = useRef<ReturnType<typeof filmPass> | null>(null);
  // 低端设备缺少半浮点颜色附件时，Three 也无法为 HDR 贴图预过滤反射。
  const hdr = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float');
  const mode=useQuality();
  const pixels=size.width*size.height*dpr*dpr;
  const enabled=hdr && mode!=='low' && mode!=='balanced' &&
    !window.matchMedia('(pointer: coarse)').matches && pixels<=8_400_000;
  // 两种附件必须采用相同采样数。只在可用的桌面上下文查询，避免逐帧同步读取 GPU。
  const supported=useMemo(()=>{
    if(!enabled)return [];
    const ctx=gl.getContext() as WebGL2RenderingContext;
    const colour=ctx.getInternalformatParameter(ctx.RENDERBUFFER,ctx.RGBA16F,ctx.SAMPLES) as Int32Array;
    const depth=ctx.getInternalformatParameter(ctx.RENDERBUFFER,ctx.DEPTH_COMPONENT24,ctx.SAMPLES) as Int32Array;
    return [4,2].filter(n=>colour?.includes(n)&&depth?.includes(n));
  },[gl,enabled]);
  // 颜色和深度每像素合计 12 字节，另计一次解析目标。沿用原先 320 万像素四倍采样的峰值。
  const samples=supported.find(n=>pixels*(n+1)<=16_000_000)??0;
  useLayoutEffect(() => {
    const saved = { environment: scene.environment, environmentIntensity: scene.environmentIntensity };
    const previousExposure = gl.toneMappingExposure;
    const previousMapping = gl.toneMapping;
    const light = hdr ? tavernRadiance() : null;
    if (light) {
      scene.environment = light;
      scene.environmentIntensity = .42;
    }
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.03;
    return () => {
      Object.assign(scene, saved);
      gl.toneMappingExposure = previousExposure;
      gl.toneMapping = previousMapping;
      light?.dispose();
    };
  }, [gl, scene, hdr]);
  useLayoutEffect(() => {
    if (!enabled) return;
    const effect = filmPass(samples);
    pass.current = effect;
    return () => {
      pass.current = null;
      effect.buffer.dispose();
      effect.material.dispose();
      effect.quad.dispose();
    };
  }, [enabled,samples]);
  // 画布分辨率和相机近远裁剪面均取自实际渲染帧，暂停时不自行请求更新。
  useFrame(({ camera }, delta) => {
    const effect = pass.current;
    if (!effect) {
      gl.render(scene, camera);
      return;
    }
    const { buffer, uniforms, quad } = effect;
    const { width, height } = gl.domElement;
    buffer.setSize(width, height);
    uniforms.pixel.value.set(1 / width, 1 / height);
    uniforms.range.value.set(camera.near, camera.far);
    const lens=uniforms.lens.value;
    lens.x=THREE.MathUtils.damp(lens.x,camera.userData.actorDepth??5,7,Math.min(.08,delta));
    lens.y=THREE.MathUtils.damp(lens.y,camera.userData.focusWeight??0,9,Math.min(.08,delta));
    gl.setRenderTarget(buffer);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    quad.render(gl);
  }, 1);
  return null;
}
