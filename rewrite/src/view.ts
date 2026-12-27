import { surface, screenEffects } from "./effects.ts";
import { chase, steerWheels } from "./mount.ts";
import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { clouds, volumeNoise } from "./clouds.ts";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { scenery } from "./scenery.ts";
import { entry, exit, pitSide } from "./pits.ts";
import { formula, mint } from "./model.ts";
import { type Track, wrap } from "./track.ts";
import { type Car, zoneAt } from "./sim.ts";
export function view(
  canvas: HTMLCanvasElement,
  t: Track,
  quality = 0,
  paint = mint,
  blur = false,
) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: quality === 1 });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.15, 680);
  const night = t.id === 3 || t.id === 6;
  const horizon = new T.Color(night ? 0x433760 : 0xffcba1);
  const fog = new T.FogExp2(horizon, 0.004);
  scene.background = horizon;
  scene.fog = fog;
  const sun = new T.DirectionalLight(
    night ? 0x9daeff : 0xffddae,
    night ? 1.2 : 2.4,
  );
  const enhanced = quality >= 2;
  const direction = new T.Vector3(47, 32, 17);
  sun.position.copy(direction);
  if (enhanced) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -36,
      right: 36,
      top: 36,
      bottom: -36,
      near: 1,
      far: 124,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.045;
    sun.shadow.bias = -0.00035;
    scene.add(sun.target);
  }
  scene.add(
    sun,
    new T.HemisphereLight(night ? 0xaabbff : 0xffffff, 0x956a77, 1.65),
  );
  const env = new RoomEnvironment(),
    generator = new T.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(env, 0.05).texture;
  env.dispose();
  generator.dispose();
  scene.environmentIntensity = night ? 0.13 : 0.45;
  const sky = new T.Mesh(
    new T.SphereGeometry(530, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        horizon: { value: horizon },
        high: { value: new T.Color(night ? 0x09081f : 0x48669c) },
        star: { value: night ? 0 : 1 },
        volume: { value: enhanced ? volumeNoise() : null },
        storm: { value: 0 },
        seconds: { value: 0 },
      },
      vertexShader:
        "varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v; uniform vec3 horizon,high;uniform float star;
 ${enhanced ? clouds : ""}
 void main(){vec3 dir=normalize(v);float d=distance(dir,normalize(vec3(.94,.18,.34)));
 vec3 c=mix(horizon,high,smoothstep(-.06,.55,dir.y));c+=star*vec3(1.,.59,.25)*(.055/(.03+d)+2.*(1.-smoothstep(.052,.055,d)));
 ${enhanced ? "c=cloudLight(c,dir,star);" : ""}
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.renderOrder = 100;
  scene.add(sky);
  const showTeams = scenery(scene, t, night);
  const road = new T.MeshStandardMaterial({
    color: 0x474854,
    roughness: 0.9,
    side: T.DoubleSide,
  });
  function ribbon(
    left: number,
    right: number,
    colour: number,
    h = 0,
    start = 0,
    end = t.n,
  ) {
    const v = [],
      idx = [],
      uv = [];
    for (let i = start; i <= end; i++) {
      for (const d of [left, right]) {
        const p = t.sample(i * t.ds, d);
        v.push(p.x, p.y + h, p.z);
        uv.push(d / 8, i / 4);
      }
      const k = (i - start) * 2;
      if (k) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const strip = new T.Mesh(
      g,
      colour === 0
        ? road
        : new T.MeshStandardMaterial({ color: colour, side: T.DoubleSide }),
    );
    strip.receiveShadow = enhanced;
    scene.add(strip);
  }
  Object.assign(road, surface());
  road.normalScale.set(0.28, 0.28);
  road.onBeforeCompile = (shader) => {
    // Keep aggregate matte until water collects in the low-roughness patches.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,roughness,.83*smoothstep(.54,.97,roughness));",
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "#include <opaque_fragment>\ngl_FragColor.a=0.5;",
    );
  };
  ribbon(-8, 8, 0);
  const first = Math.floor((entry - 6) / t.ds),
    last = Math.ceil((exit + 5) / t.ds);
  const side = pitSide(t);
  ribbon(8 * side, 30 * side, 0x404656, 0, first, last);
  for (const offset of [12, 16])
    ribbon(
      (offset - 0.1) * side,
      (offset + 0.1) * side,
      0xffd145,
      0.045,
      first,
      last,
    );
  for (const d of [-1, 1]) {
    ribbon(
      d * 8,
      d * (t.id === 7 ? 13 : 30),
      night ? 0x333447 : t.id === 6 ? 0xd39861 : 0x59653b,
      -0.04,
      d === side ? last : 0,
      d === side ? t.n + first : t.n,
    );
    ribbon(d * 7.6, d * 7.85, 0xffffff, 0.017);
  }
  const rainData = new Float32Array(quality ? 3000 : 600);
  const rainGeom = new T.BufferGeometry(),
    attr = new T.BufferAttribute(rainData, 3);
  rainGeom.setAttribute("position", attr);
  const drops = new T.Points(
    rainGeom,
    new T.PointsMaterial({
      color: 0xaedaff,
      size: 0.055,
      transparent: true,
      opacity: 0.6,
    }),
  );
  drops.frustumCulled = false;
  scene.add(drops);
  const mirror =
    quality >= 2
      ? new Reflector(new T.PlaneGeometry(10, 7), {
          textureWidth: 512,
          textureHeight: 256,
          color: 0x45485c,
          clipBias: 0.004,
        })
      : null;
  if (mirror) {
    mirror.rotation.x = -Math.PI / 2;
    scene.add(mirror);
  }
  const models: ReturnType<typeof formula>[] = [];
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const composer = quality >= 2 ? new EffectComposer(renderer, target) : null;
  const effects = screenEffects();
  if (composer) {
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(effects);
    composer.addPass(
      new UnrealBloomPass(
        new T.Vector2(640, 360),
        night ? 0.18 : 0.065,
        0.25,
        night ? 1.1 : 1.8,
      ),
    );
    composer.addPass(new OutputPass());
  }
  let width = 0,
    height = 0,
    scale = 1;
  const studio = new T.Scene();
  studio.background = new T.Color(0x2c243f);
  studio.environment = scene.environment;
  if (enhanced) {
    void import("./studio.hdr?inline")
      .then(async ({ default: url }) => {
        const probe = await new HDRLoader().loadAsync(url);
        probe.mapping = T.EquirectangularReflectionMapping;
        studio.environment = probe;
        studio.environmentIntensity = 0.72;
        canvas.dataset.probe = "cycles";
      })
      .catch(() =>
        console.warn("Studio HDR unavailable, keeping the fallback lighting"),
      );
  }
  studio.add(new T.HemisphereLight(0xfff7ef, 0x8974c1, 1.95));
  const softbox = new T.DirectionalLight(0xffecea, 2.3);
  softbox.position.set(1, 5, 3);
  studio.add(softbox);
  const base = new T.Mesh(
    new T.CylinderGeometry(3.92, 4, 0.14, 96),
    new T.MeshStandardMaterial({
      color: 0x171a2b,
      metalness: 0.44,
      roughness: 0.3,
    }),
  );
  base.position.y = -0.08;
  studio.add(base);
  const ring = new T.Mesh(
    new T.RingGeometry(2.88, 2.96, 96),
    new T.MeshBasicMaterial({ color: 0x68d6c4 }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.01;
  studio.add(ring);
  if (mirror) {
    studio.add(mirror);
    mirror.scale.set(0.53, 0.74, 1);
  }
  let orbit = 0.72,
    drag = 0;
  canvas.onpointerdown = (e) => {
    if (!canvas.closest(".stage")) return;
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      orbit += (e.clientX - drag) * 0.012;
      drag = e.clientX;
    }
  };

  function draw(
    cars: Car[],
    wet = 0,
    rain = 0,
    split = false,
    garage = false,
    clock = 0,
  ) {
    const ratio =
      Math.min(
        quality ? 1 : 1280 / innerWidth,
        quality ? 1 : 720 / innerHeight,
      ) * scale;
    const w = garage
        ? Math.max(1, canvas.clientWidth)
        : Math.max(1, Math.floor(innerWidth * ratio)),
      h = garage
        ? Math.max(1, canvas.clientHeight)
        : Math.max(2, Math.floor((innerHeight * ratio) / 2) * 2);
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      composer?.setSize(w, h);
    }
    showTeams(cars.reduce((id, c) => (c.id < 22 ? Math.max(id, c.id) : id), 0));
    road.envMapIntensity = 0.035 + wet * 0.74;
    road.envMap = scene.environment;
    road.roughness = 0.97 - 0.45 * wet;
    road.metalness = 0.04 + 0.12 * wet;
    fog.density = 0.0038 + rain * 0.005;
    cars.forEach((c, i) => {
      if (!models[i]) {
        const model = formula(
          i
            ? {
                ...mint,
                number: i + 1,
                body: ["#f88516", "#ec3464", "#487cfa", "#ffda3c", "#aa6cf4"][
                  i % 5
                ],
              }
            : paint,
          i < 2 || (quality > 1 && i < 4),
        );
        models.push(model);
        if (enhanced)
          model.group.traverse((part) => {
            if (part instanceof T.Mesh && !part.material.transparent) {
              part.castShadow = true;
              part.receiveShadow = true;
            }
          });
        scene.add(model.group);
      }
      const { group, wheels, flap } = models[i],
        p = t.sample(c.s, c.d);
      group.position.set(p.x, p.y + 0.045, p.z);
      group.rotation.set(
        -p.grade + c.pitch,
        p.yaw + c.yaw,
        p.bank + c.roll,
        "YXZ",
      );
      steerWheels(wheels, c.turn);
      flap.rotation.x = zoneAt(c.s, t) && c.v > 32 ? -0.7 : 0;
    });
    models.forEach((m, i) => (m.group.visible = i < cars.length));
    const hero = models[0].group;
    if (garage) {
      if (hero.parent !== studio) studio.add(hero);
      hero.position.set(0, 0.02, 0);
      hero.rotation.set(0, 0, 0);
      const radius = Math.max(8.4, (13 * h) / w);
      camera.position.set(
        radius * Math.sin(orbit),
        radius * 0.34,
        radius * Math.cos(orbit),
      );
      camera.lookAt(0, 0.65, 0);
      camera.aspect = w / h;
      camera.fov = 34;
      camera.updateProjectionMatrix();
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, w, h);
      renderer.render(studio, camera);
      return;
    }
    if (hero.parent !== scene) scene.add(hero);
    sky.material.uniforms.seconds.value = clock / 1000;
    sky.material.uniforms.storm.value = rain;
    const vh = split ? h / 2 : h;
    renderer.setScissorTest(split);
    for (let player = 0; player < (split ? 2 : 1); player++) {
      const c = cars[player];
      chase(camera, models[player].group);
      if (enhanced) {
        sun.target.position.copy(models[player].group.position);
        sun.position.copy(sun.target.position).add(direction);
      }
      camera.aspect = w / vh;
      camera.updateProjectionMatrix();
      sky.position.copy(camera.position);
      drops.visible = rain > 0.02;
      if (drops.visible) {
        rainGeom.setDrawRange(0, Math.floor((rain * rainData.length) / 3));
        drops.position.copy(camera.position);
        for (let i = 0; i < rainData.length; i += 3) {
          rainData[i] = ((i * 17.53) % 34) - 17;
          rainData[i + 1] = wrap(i * 7.12 - clock * 0.022, 16) - 6;
          rainData[i + 2] = ((i * 13.9) % 32) - 16;
        }
        attr.needsUpdate = true;
      }
      renderer.setViewport(0, player ? 0 : h - vh, w, vh);
      renderer.setScissor(0, player ? 0 : h - vh, w, vh);
      if (composer && !split) {
        camera.updateMatrixWorld();
        const u = effects.uniforms;
        u.depthMap.value = composer.readBuffer.depthTexture;
        u.projection.value = camera.projectionMatrix;
        u.inverseP.value = camera.projectionMatrixInverse;
        u.wet.value = wet;
        u.rain.value = rain;
        u.motion.value = blur ? c.v * 0.00012 : 0;
        u.clock.value = clock / 1000;
        u.headlights.value = night && !garage ? 0.4 + rain : 0;
        const star = camera.position
          .clone()
          .add(new T.Vector3(94, 18, 34))
          .project(camera);
        u.sunUV.value.set(
          night || star.z > 1 ? -5 : star.x * 0.5 + 0.5,
          star.y * 0.5 + 0.5,
        );
        composer.render();
      } else renderer.render(scene, camera);
    }
  }
  return {
    draw,
    renderer,
    models,
    setScale: (value: number) => (scale = value),
  };
}
