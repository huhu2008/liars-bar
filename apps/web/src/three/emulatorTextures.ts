import type { WebGLRenderer } from 'three';

/** 安卓模拟器的图形转译层把数组纹理按三维纹理限宽，避免形变数据上传失败。 */
export function configureEmulatorTextures({ gl }: { gl: WebGLRenderer }) {
  if (!/Android/i.test(navigator.userAgent)) return;
  const context = gl.getContext() as WebGL2RenderingContext;
  const info = context.getExtension('WEBGL_debug_renderer_info');
  const renderer = info ? context.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  if (!/sdk_gphone|Android Emulator|goldfish|ranchu/i.test(navigator.userAgent + ' ' + renderer)) return;
  // Three 按此值自动换行。仅模拟器限制上传尺寸，真机沿用设备原值。
  const limit = context.getParameter(context.MAX_3D_TEXTURE_SIZE);
  if (limit > 0) gl.capabilities.maxTextureSize = Math.min(gl.capabilities.maxTextureSize, limit);
}
