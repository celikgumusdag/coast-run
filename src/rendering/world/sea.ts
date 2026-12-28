import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
} from 'three';
import { HAZE, SKY_GLSL, SUN } from './sky';

/** A power of two. */
const SIZE = 256;

/** Slopes of small waves, on a tile that repeats without a seam. */
function ripples(): DataTexture {
  const height = new Float32Array(SIZE * SIZE);
  const waves = Array.from({ length: 46 }, (_, i) => {
    const angle = i * 2.399;
    const long = 2 + (i % 23) * 1.25;
    return {
      x: Math.round(Math.cos(angle) * long * 0.7),
      y: Math.round(Math.sin(angle) * long + Math.sign(Math.sin(angle)) * 2),
      // Whole waves fit the tile, so one row of heights serves every point.
      heights: Float64Array.from(
        { length: SIZE },
        (_, k) => Math.sin((k / SIZE) * Math.PI * 2 + i * 1.7) / (1 + long * 0.42),
      ),
    };
  });
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      let h = 0;
      for (const wave of waves) {
        h += wave.heights[(i * wave.x + j * wave.y) & (SIZE - 1)] as number;
      }
      height[j * SIZE + i] = h;
    }
  }
  const at = (i: number, j: number) =>
    height[((j + SIZE) % SIZE) * SIZE + ((i + SIZE) % SIZE)] as number;
  const data = new Uint8Array(SIZE * SIZE * 4);
  const pack = (slope: number) => Math.max(0, Math.min(255, 127.5 + slope * 105));
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      data.set(
        [pack(at(i + 1, j) - at(i - 1, j)), pack(at(i, j + 1) - at(i, j - 1)), 0, 255],
        (j * SIZE + i) * 4,
      );
    }
  }
  const texture = new DataTexture(data, SIZE, SIZE);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** The sea: ripples that mirror the sky, with a path of light under the sun. */
export class Sea {
  readonly mesh: Mesh;
  private readonly uniforms = {
    sun: { value: SUN },
    haze: { value: new Color(HAZE) },
    ripples: { value: ripples() },
    travelled: { value: 0 },
    time: { value: 0 },
  };

  constructor() {
    this.mesh = new Mesh(
      new PlaneGeometry(2800, 1500),
      new ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader:
          'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
        fragmentShader: `${SKY_GLSL}
          uniform vec3 haze; uniform sampler2D ripples; uniform float travelled, time; varying vec3 w;
          vec2 slope(vec2 p) { return texture2D(ripples, p).xy * 2. - 1.; }
          void main() {
            vec3 toEye = cameraPosition - w;
            float away = length(toEye);
            toEye /= away;
            vec2 p = vec2(w.x, w.z - travelled);
            vec2 s = slope(p * vec2(.021, .043) + time * vec2(.006, .011)) * .55
                   + slope(p.yx * vec2(.089, .061) + time * vec2(-.016, .02)) * .4
                   + slope(p * vec2(.0052, .0097) - time * vec2(.002, .003)) * .5;
            float calm = 1. / (1. + away * .006);
            vec3 n = normalize(vec3(-s.x * .62 * calm, 1., -s.y * .62 * calm));
            vec3 r = reflect(-toEye, n);
            r.y = abs(r.y);
            float mirror = clamp(.16 + .96 * pow(1. - max(dot(n, toEye), 0.), 4.), 0., 1.);
            vec3 c = mix(paint(24., 52., 92.), dusk(r) * .92, mirror);
            float light = max(dot(r, sun), 0.);
            c += paint(255., 196., 110.) * (pow(light, 300.) * 3.4 + pow(light, 50.) * .16);
            c = mix(c, haze, 1. - exp(-pow(away * .0019, 2.)));
            gl_FragColor = vec4(c, 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.set(0, -1.12, -700);
    this.mesh.frustumCulled = false;
  }

  update(travelled: number, time: number): void {
    // The ripples repeat; small numbers keep them sharp on phones.
    this.uniforms.travelled.value = travelled % 100_000;
    this.uniforms.time.value = time % 10_000;
  }
}
