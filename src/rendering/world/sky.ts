import {
  BackSide,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

export const HAZE = '#d9808a';
export const SUN = new Vector3(-0.2, 0.085, -1).normalize();

/** The evening sky without its clouds; the sea reflects this. */
export const SKY_GLSL = /* glsl */ `
  uniform vec3 sun;
  vec3 paint(float r, float g, float b) { return pow(vec3(r, g, b) / 255., vec3(2.2)); }
  vec3 dusk(vec3 d) {
    float h = max(d.y, 0.);
    vec3 c = mix(paint(255., 176., 112.), paint(244., 112., 128.), smoothstep(.01, .11, h));
    c = mix(c, paint(146., 76., 156.), smoothstep(.09, .25, h));
    c = mix(c, paint(38., 38., 108.), smoothstep(.22, .55, h));
    float s = max(dot(d, sun), 0.);
    return c + paint(255., 150., 70.) * pow(s, 10.) * .32 + paint(255., 210., 140.) * pow(s, 140.) * .42;
  }`;

const CLOUDS_GLSL = /* glsl */ `
  float grain(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float cloudNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + 1.), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0., a = .5;
    for (int i = 0; i < 5; i++) { v += a * cloudNoise(p); p *= 2.03; a *= .5; }
    return v;
  }
  vec3 sky(vec3 d) {
    float h = max(d.y, 0.);
    float s = max(dot(d, sun), 0.);
    vec3 c = dusk(d);
    vec2 uv = vec2(atan(d.x, -d.z) * 2.2, h * 19.);
    float n = fbm(uv + fbm(uv * 1.7) * .8);
    float band = smoothstep(.035, .09, h) * (1. - smoothstep(.22, .42, h));
    float cover = smoothstep(.42, .68, n) * band;
    float under = clamp((n - fbm(uv + vec2(0., .55))) * 3. + .35, 0., 1.);
    vec3 cloud = mix(paint(112., 62., 126.), paint(255., 150., 112.), under) + paint(255., 190., 110.) * pow(s, 14.) * .9;
    c = mix(c, cloud, cover * .92);
    return c + paint(255., 236., 190.) * smoothstep(.99915, .99945, dot(d, sun)) * 2.4;
  }`;

const WIDE = 3.6;
const LOW = -0.03;
const HIGH = 1.25;
const RADIUS = 1400;

/** Part of a sphere in front of the camera; the player never looks back. */
function screen(): BufferGeometry {
  const [columns, rows] = [48, 24];
  const [position, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const [u, v] = [i / columns, j / rows];
      const around = (u - 0.5) * WIDE;
      const up = LOW + (HIGH - LOW) * v;
      const flat = Math.cos(up) * RADIUS;
      position.push(Math.sin(around) * flat, Math.sin(up) * RADIUS, -Math.cos(around) * flat);
      uv.push(u, v);
      if (i < columns && j < rows) {
        const k = j * (columns + 1) + i;
        index.push(k, k + 1, k + columns + 1, k + 1, k + columns + 2, k + columns + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return geometry.setIndex(index);
}

/** Clouds take a lot of arithmetic, so the sky is painted once and then only shown. */
export class Sky {
  readonly mesh: Mesh;
  private readonly picture = new WebGLRenderTarget(2048, 1024, {
    type: HalfFloatType,
    depthBuffer: false,
  });

  constructor(private readonly renderer: WebGLRenderer) {
    this.mesh = new Mesh(
      screen(),
      new ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms: { picture: { value: this.picture.texture } },
        vertexShader:
          'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform sampler2D picture; varying vec2 v;
          void main() { gl_FragColor = vec4(texture2D(picture, v).rgb, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.renderOrder = -10;
    this.mesh.frustumCulled = false;
    this.paint();
  }

  /** Also needed after the browser took the graphics memory away for a while. */
  paint(): void {
    const material = new ShaderMaterial({
      uniforms: { sun: { value: SUN } },
      vertexShader:
        'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `${SKY_GLSL}${CLOUDS_GLSL} varying vec2 v;
        void main() {
          float around = (v.x - .5) * ${WIDE.toFixed(2)};
          float up = mix(${LOW.toFixed(2)}, ${HIGH.toFixed(2)}, v.y);
          gl_FragColor = vec4(sky(vec3(sin(around) * cos(up), sin(up), -cos(around) * cos(up))), 1.);
        }`,
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    this.renderer.setRenderTarget(this.picture);
    this.renderer.render(quad, new OrthographicCamera());
    this.renderer.setRenderTarget(null);
    material.dispose();
    quad.geometry.dispose();
  }
}

/** What shiny paint and glass reflect. */
export function skyReflections(renderer: WebGLRenderer): Texture {
  const scene = new Scene();
  const ground = new Color('#241a28');
  scene.add(
    new Mesh(
      new SphereGeometry(100, 48, 32),
      new ShaderMaterial({
        side: BackSide,
        uniforms: { sun: { value: SUN }, ground: { value: ground } },
        vertexShader:
          'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `${SKY_GLSL}${CLOUDS_GLSL} uniform vec3 ground; varying vec3 p;
          void main() { vec3 d = normalize(p); gl_FragColor = vec4(mix(ground, sky(d), smoothstep(-.04, .02, d.y)), 1.); }`,
      }),
    ),
  );
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(scene, 0, 0.1, 200);
  generator.dispose();
  return texture;
}
