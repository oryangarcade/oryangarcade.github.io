// 실내 바닥에 비친 모습: 바닥 아래에서 올려다본 그림을 작게 따로 그려 바닥에 입힌다
import * as THREE from 'three';
export const RF = { tex: { value: null }, mx: { value: new THREE.Matrix4() }, on: { value: 0 }, mr: { value: 0 } };
export class Mirror {
  constructor(k = .5) { this.k = k; this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = false; this.sz = new THREE.Vector2(); this.F = new THREE.Matrix4(); this.hid = []; this.no = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.no.needsUpdate = true; RF.tex.value = this.rt.texture; }
  // g: 방, who: 같이 비칠 것(주인공)
  draw(R, scene, cam, g, y, who = []) {
    R.getDrawingBufferSize(this.sz); const w = Math.max(8, this.sz.x * this.k | 0), h = Math.max(8, this.sz.y * this.k | 0); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    // y=바닥 면으로 뒤집은 세상을 원래 카메라로 본다
    const F = this.F.set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1), c = this.cam; c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.matrixWorld.multiplyMatrices(F, cam.matrixWorld); c.matrixWorld.elements[4] *= -1; c.matrixWorld.elements[5] *= -1; c.matrixWorld.elements[6] *= -1; // 위아래를 한 번 더 뒤집어 앞뒷면을 지킨다
    c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.matrixWorldAutoUpdate = false; RF.mx.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const keep = new Set([g, ...who]), H = this.hid; H.length = 0; for (const o of scene.children) if (o.visible && !keep.has(o) && !o.isLight) { o.visible = false; H.push(o); }
    const t0 = R.getRenderTarget(), sh = R.shadowMap.autoUpdate, bg = scene.background, fg = scene.fog; R.shadowMap.autoUpdate = false; scene.background = null; RF.mr.value = 1; RF.on.value = 0; RF.tex.value = this.no; R.setRenderTarget(this.rt); R.setClearColor(0x05060a, 1); R.clear(); R.render(scene, c); R.setRenderTarget(t0); RF.mr.value = 0; RF.on.value = 1; RF.tex.value = this.rt.texture; scene.background = bg; scene.fog = fg; R.shadowMap.autoUpdate = sh; for (const o of H) o.visible = true;
  }
}
