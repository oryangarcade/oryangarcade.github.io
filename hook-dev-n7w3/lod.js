// 화면에 안 나오는 차, 나무, 거리 물건은 빼고, 먼 것은 간단한 모양으로 바꿔 그린다
import * as THREE from 'three';
// 가까운 꼭짓점끼리 합쳐서 모양을 간단하게. 색이나 면 방향이 다르면 안 합친다
export function simplify(g, cell) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, ix = g.index, N = ix ? ix.count : p.count, map = new Map(), id = new Int32Array(p.count), P = [], M = [], C = [], W = [], q = v => Math.round(v / cell), cs = c ? c.itemSize : 0;
  for (let i = 0; i < p.count; i++) { const k = q(p.getX(i)) + ',' + q(p.getY(i)) + ',' + q(p.getZ(i)) + ',' + (c ? Math.round(c.getX(i) * 12) + ',' + Math.round(c.getY(i) * 12) + ',' + Math.round(c.getZ(i) * 12) : '') + ',' + Math.round(n.getX(i)) + Math.round(n.getY(i)) + Math.round(n.getZ(i)); let j = map.get(k); if (j === undefined) { j = W.length; map.set(k, j); P.push(0, 0, 0); M.push(0, 0, 0); W.push(0); if (c) for (let a = 0; a < cs; a++) C.push(c.array[i * cs + a]); } id[i] = j; P[j * 3] += p.getX(i); P[j * 3 + 1] += p.getY(i); P[j * 3 + 2] += p.getZ(i); M[j * 3] += n.getX(i); M[j * 3 + 1] += n.getY(i); M[j * 3 + 2] += n.getZ(i); W[j]++; }
  for (let j = 0; j < W.length; j++) { const l = Math.hypot(M[j * 3], M[j * 3 + 1], M[j * 3 + 2]) || 0; for (let a = 0; a < 3; a++) { P[j * 3 + a] /= W[j]; M[j * 3 + a] = l > .02 ? M[j * 3 + a] / l : a === 1 ? 1 : 0; } }
  const I = [], seen = new Set(); for (let i = 0; i < N; i += 3) { const a = id[ix ? ix.getX(i) : i], b = id[ix ? ix.getX(i + 1) : i + 1], d = id[ix ? ix.getX(i + 2) : i + 2]; if (a === b || b === d || a === d) continue; const k = [a, b, d].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); I.push(a, b, d); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); if (c) o.setAttribute('color', new THREE.Float32BufferAttribute(C, cs)); o.setIndex(I); return o;
}
export class Lod {
  constructor(list, group) {
    this.k = 1; this.L = []; this.fr = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.on = true;
    for (const [o, g, lowG, kind] of list.flatMap(o => o.userData.skip ? [] : o.userData.kinds ? o.userData.kinds.map(([a, b], k) => [o, a, b, k]) : [[o, o.geometry, o.userData.far, -1]])) { const os = o.userData.mate ? [o, o.userData.mate] : [o], cap = os.reduce((a, q) => a + q.instanceMatrix.count, 0), t = (g.index ? g.index.count : g.attributes.position.count) / 3; if (t < 60) continue; g.computeBoundingSphere(); const b = g.boundingSphere, far = lowG || (t > 400 ? simplify(g, b.radius / 11) : null), g3 = (far || t > 120) && t > 120 ? simplify(lowG || g, b.radius / (t > 400 ? 6 : 5)) : null, t3 = g3 ? g3.index.count / 3 : 0, use3 = g3 && t3 < .62 * (far ? (far.index ? far.index.count : far.attributes.position.count) / 3 : t), mk = geo => { const m = new THREE.InstancedMesh(geo, o.material, cap); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (o.instanceColor) m.setColorAt(0, new THREE.Color(1, 1, 1)); m.renderOrder = o.renderOrder; group.add(m); return m; };
      for (const q of os) q.layers.set(1); this.L.push({ o, os, kind, r: b.radius, c: b.center, t, ft: far ? (far.index ? far.index.count : far.attributes.position.count) / 3 : t, D: t > 5000 && b.radius < 4 ? 26 : Math.max(18, Math.min(Math.max(38, b.radius * 7), b.radius * 15)), a: mk(g), b: far ? mk(far) : null, e: use3 ? mk(g3) : null, et: t3 }); }
  }
  update(cam) {
    const pl = this.fr.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, z = 60 / cam.fov, mn = .0050 / this.k / z; this.tris = 0;
    for (const l of this.L) {
      const D2 = (l.D * this.k * Math.max(1, z)) ** 2, E2 = D2 * 7, a = l.a, b = l.b, e = l.e; let na = 0, nb = 0, ne = 0;
      for (const o of l.os) if (o.visible) { const A = o.instanceMatrix.array, K = o.instanceColor && o.instanceColor.array, kd = l.kind < 0 ? null : o.userData.kind; for (let i = 0; i < o.count; i++) {
        if (kd && kd[i] !== l.kind) continue; const j = i * 16, s = Math.max(Math.abs(A[j]) + Math.abs(A[j + 2]), Math.abs(A[j + 5])); if (!s) continue; const c = l.c, x = A[j + 12] + A[j] * c.x + A[j + 4] * c.y + A[j + 8] * c.z, y = A[j + 13] + A[j + 1] * c.x + A[j + 5] * c.y + A[j + 9] * c.z, w = A[j + 14] + A[j + 2] * c.x + A[j + 6] * c.y + A[j + 10] * c.z, r = l.r * s, dx = x - cx, dy = y - cy, dz = w - cz, d = dx * dx + dy * dy + dz * dz; if (r * r < d * mn * mn) continue;
        let out = false; for (let p = 0; p < 5; p++) { const q = pl[p]; if (q.normal.x * x + q.normal.y * y + q.normal.z * w + q.constant < -r) { out = true; break; } } if (out) continue;
        const vf = e && d > E2, far = b && d > D2, m = vf ? e : far ? b : a, n = vf ? ne++ : far ? nb++ : na++, T = m.instanceMatrix.array; for (let q = 0; q < 16; q++) T[n * 16 + q] = A[j + q]; if (K) { if (!m.instanceColor) m.setColorAt(0, new THREE.Color(1, 1, 1)); const E = m.instanceColor.array; E[n * 3] = K[i * 3]; E[n * 3 + 1] = K[i * 3 + 1]; E[n * 3 + 2] = K[i * 3 + 2]; }
      } }
      this.set(a, na); if (b) this.set(b, nb); if (e) this.set(e, ne); this.tris += na * l.t + nb * l.ft + ne * l.et;
    }
  }
  set(m, n) { m.count = n; m.visible = n > 0; if (!n) return; for (const a of [m.instanceMatrix, m.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
}
