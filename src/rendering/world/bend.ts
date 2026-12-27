import { Material, ShaderChunk } from 'three';
import { CONFIG } from '../../config/game';
import type { Track } from '../../entities/Track';
import { toMetres } from './units';

const SAMPLES = 96;
const SEGMENTS_PER_SAMPLE = 4;
const STEP = toMetres(CONFIG.SEG * SEGMENTS_PER_SAMPLE);

/** Sideways shift of the road, in metres, at even distances ahead of the camera. */
const bend = { value: new Float32Array(SAMPLES) };

/**
 * The world is built along a straight road, and the graphics card bends it.
 * Everything that stands beside the road, its shadow included, follows by itself.
 */
export function installBend(): void {
  if (ShaderChunk.common.includes('bendAt')) return;
  ShaderChunk.common += `
    uniform float bend[${SAMPLES}];
    float bendAt(float z) {
      float s = clamp(-z / ${STEP.toFixed(5)}, 0., ${SAMPLES - 1}.001 - 1.);
      int i = int(s);
      return mix(bend[i], bend[i + 1], s - float(i));
    }`;
  ShaderChunk.project_vertex += `
    mvPosition.xyz += (viewMatrix * vec4(bendAt((modelMatrix * vec4(transformed, 1.)).z), 0., 0., 0.)).xyz;
    gl_Position = projectionMatrix * mvPosition;`;
  ShaderChunk.worldpos_vertex = ShaderChunk.worldpos_vertex.replace(
    'worldPosition = modelMatrix * worldPosition;',
    'worldPosition = modelMatrix * worldPosition; worldPosition.x += bendAt(worldPosition.z);',
  );
  Material.prototype.onBeforeCompile = shareBend;
}

/** Hands a shader the bend. Materials with their own `onBeforeCompile` call it too. */
export function shareBend(shader: { uniforms: Record<string, { value: unknown }> }): void {
  shader.uniforms.bend = bend;
}

/** Follows the curves ahead of the camera, as `Track` lists them. */
export function updateBend(track: Track, pos: number): void {
  const base = Math.floor(pos / CONFIG.SEG);
  const part = (pos % CONFIG.SEG) / CONFIG.SEG;
  let offset = 0;
  let slope = -track.curveAt(base) * part;
  let n = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const at = i === 0 ? 0 : i * SEGMENTS_PER_SAMPLE + part;
    while (n + 1 <= at) {
      offset += slope;
      n++;
      slope += track.curveAt(base + n);
    }
    bend.value[i] = toMetres(offset + slope * (at - n));
  }
}

/** The same shift, for the few things that are placed by hand. */
export function bendAt(z: number): number {
  const s = Math.max(0, Math.min(SAMPLES - 1.001, -z / STEP));
  const i = Math.floor(s);
  const a = bend.value[i] ?? 0;
  return a + ((bend.value[i + 1] ?? a) - a) * (s - i);
}
