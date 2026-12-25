import type { Point } from '../scene/maths';
import type { HouseData } from './scene-data';
import { cornersShader, raysShader, sceneShader } from './shaders';

export type LightValues = Record<string, number | readonly number[]>;

const units = {
  skyMask: 0,
  nameArt: 1,
  dayPictures: 2,
  panelPictures: 3,
  panelMask: 4,
  rayLight: 5,
} as const;
type Unit = keyof typeof units;

function build(gl: WebGL2RenderingContext, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, cornersShader],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('The browser gave no shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.bindAttribLocation(program, 0, 'corner');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`The light program failed: ${gl.getProgramInfoLog(program)}`);
  }
  const count: number = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  const uniforms = Array.from({ length: count }, (_, index) => {
    const info = gl.getActiveUniform(program, index);
    if (!info) throw new Error('The light program lost a value');
    return { name: info.name, type: info.type, place: gl.getUniformLocation(program, info.name) };
  });
  return { program, uniforms };
}
type Program = ReturnType<typeof build>;

/** Paints the sky, the sun, the house and the water. */
export function createLight(canvas: HTMLCanvasElement, data: HouseData) {
  const context = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!context) throw new Error('This browser has no WebGL2');
  const gl = context;
  const rays = build(gl, raysShader);
  const scene = build(gl, sceneShader);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const textures: WebGLTexture[] = [];
  function texture(unit: Unit, target: number, small: number = gl.LINEAR) {
    const made = gl.createTexture();
    textures.push(made);
    gl.activeTexture(gl.TEXTURE0 + units[unit]);
    gl.bindTexture(target, made);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, small);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  }
  function fill(unit: Unit, source: TexImageSource) {
    gl.activeTexture(gl.TEXTURE0 + units[unit]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  const [left, top, end, bottom] = data.roofBox;
  const layers = data.pictures.length;
  texture('skyMask', gl.TEXTURE_2D);
  texture('nameArt', gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR);
  texture('dayPictures', gl.TEXTURE_2D_ARRAY);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, data.width, data.height, layers);
  texture('panelPictures', gl.TEXTURE_2D_ARRAY);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, end - left, bottom - top, layers);
  texture('panelMask', gl.TEXTURE_2D);
  const rayTexture = texture('rayLight', gl.TEXTURE_2D);
  const rayBuffer = gl.createFramebuffer();
  let raySize: Point = [1, 1];

  function setVector(type: number, place: WebGLUniformLocation | null, value: readonly number[]) {
    if (type === gl.FLOAT_VEC2) gl.uniform2fv(place, value);
    else if (type === gl.FLOAT_VEC3) gl.uniform3fv(place, value);
    else if (type === gl.FLOAT_VEC4) gl.uniform4fv(place, value);
    else throw new Error('The light has a value of an unknown kind');
  }

  function setValues({ program, uniforms }: Program, values: LightValues) {
    // biome-ignore lint/correctness/useHookAtTopLevel: this is WebGL's useProgram, not a React hook.
    gl.useProgram(program);
    for (const { name, type, place } of uniforms) {
      if (name in units) {
        gl.uniform1i(place, units[name as Unit]);
        continue;
      }
      const value = values[name];
      if (value === undefined) throw new Error(`The light needs a value for ${name}`);
      if (typeof value === 'number') gl.uniform1f(place, value);
      else setVector(type, place, value);
    }
  }

  /** A full memory gives no error by itself, only a black house. Slow, so not for each frame. */
  function check() {
    const code = gl.getError();
    if (code) throw new Error(`The graphics refused a picture: ${code}`);
  }
  check();

  return {
    check,
    setSky: (picture: TexImageSource) => fill('skyMask', picture),
    setName(picture: TexImageSource) {
      fill('nameArt', picture);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    setPanelMask: (picture: TexImageSource) => fill('panelMask', picture),
    setPicture(kind: 'dayPictures' | 'panelPictures', layer: number, picture: HTMLImageElement) {
      gl.activeTexture(gl.TEXTURE0 + units[kind]);
      const { width, height } = picture;
      const { TEXTURE_2D_ARRAY, RGBA, UNSIGNED_BYTE } = gl;
      gl.texSubImage3D(
        TEXTURE_2D_ARRAY,
        0,
        0,
        0,
        layer,
        width,
        height,
        1,
        RGBA,
        UNSIGNED_BYTE,
        picture,
      );
    },
    resize(width: number, height: number) {
      raySize = [Math.ceil(width / 3), Math.ceil(height / 3)];
      gl.activeTexture(gl.TEXTURE0 + units.rayLight);
      gl.bindTexture(gl.TEXTURE_2D, rayTexture);
      const { TEXTURE_2D, RGBA8, RGBA, UNSIGNED_BYTE } = gl;
      gl.texImage2D(TEXTURE_2D, 0, RGBA8, raySize[0], raySize[1], 0, RGBA, UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rayBuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, TEXTURE_2D, rayTexture, 0);
    },
    draw(values: LightValues) {
      const all = { ...values, raySize };
      // A texture must not be read while it is painted.
      gl.activeTexture(gl.TEXTURE0 + units.rayLight);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rayBuffer);
      gl.viewport(0, 0, ...raySize);
      setValues(rays, all);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_2D, rayTexture);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      setValues(scene, all);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      for (const made of textures) gl.deleteTexture(made);
      gl.deleteFramebuffer(rayBuffer);
      gl.deleteBuffer(corners);
      gl.deleteProgram(rays.program);
      gl.deleteProgram(scene.program);
    },
  };
}
export type Light = ReturnType<typeof createLight>;
