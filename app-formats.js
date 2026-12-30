/* Glencoe Group 3D — 3DS reader and model recentring.
 * 3DS is read here directly so Pryda-style millimetre models stay on the device. */
(function (root) {
  'use strict';

  function recenter(model) {
    var cx = (model.min[0] + model.max[0]) / 2;
    var cy = (model.min[1] + model.max[1]) / 2;
    var cz = (model.min[2] + model.max[2]) / 2;
    if (!isFinite(cx) || Math.hypot(cx, cy, cz) < 10000) {
      model.originShift = [0, 0, 0];
      return model;
    }
    function shift(buf) {
      var a = buf.a, n = buf.n, i;
      for (i = 0; i < n; i += 3) {
        a[i] -= cx; a[i + 1] -= cy; a[i + 2] -= cz;
      }
    }
    shift(model.mb.pos);
    shift(model.mb.lpos);
    var t;
    for (t = 0; t < model.texts.length; t++) {
      model.texts[t].x -= cx;
      model.texts[t].y -= cy;
      model.texts[t].z -= cz;
    }
    model.min[0] -= cx; model.min[1] -= cy; model.min[2] -= cz;
    model.max[0] -= cx; model.max[1] -= cy; model.max[2] -= cz;
    model.originShift = [cx, cy, cz];
    return model;
  }

  function finishBounds(model) {
    var mb = model.mb, k;
    var pv = mb.pos.view();
    for (k = 0; k + 2 < pv.length; k += 3) {
      if (pv[k] < model.min[0]) model.min[0] = pv[k];
      if (pv[k + 1] < model.min[1]) model.min[1] = pv[k + 1];
      if (pv[k + 2] < model.min[2]) model.min[2] = pv[k + 2];
      if (pv[k] > model.max[0]) model.max[0] = pv[k];
      if (pv[k + 1] > model.max[1]) model.max[1] = pv[k + 1];
      if (pv[k + 2] > model.max[2]) model.max[2] = pv[k + 2];
    }
    var lv = mb.lpos.view();
    for (k = 0; k + 2 < lv.length; k += 3) {
      if (lv[k] < model.min[0]) model.min[0] = lv[k];
      if (lv[k + 1] < model.min[1]) model.min[1] = lv[k + 1];
      if (lv[k + 2] < model.min[2]) model.min[2] = lv[k + 2];
      if (lv[k] > model.max[0]) model.max[0] = lv[k];
      if (lv[k + 1] > model.max[1]) model.max[1] = lv[k + 1];
      if (lv[k + 2] > model.max[2]) model.max[2] = lv[k + 2];
    }
    for (k = 0; k < model.texts.length; k++) {
      var tp = model.texts[k];
      if (tp.x < model.min[0]) model.min[0] = tp.x;
      if (tp.y < model.min[1]) model.min[1] = tp.y;
      if (tp.z < model.min[2]) model.min[2] = tp.z;
      if (tp.x > model.max[0]) model.max[0] = tp.x;
      if (tp.y > model.max[1]) model.max[1] = tp.y;
      if (tp.z > model.max[2]) model.max[2] = tp.z;
    }
    if (!isFinite(model.min[0])) { model.min = [0, 0, 0]; model.max = [1, 1, 1]; }
    return recenter(model);
  }

  function pushElem(model, layer, color, v0, l0, kindName) {
    var mb = model.mb;
    var v1 = mb.pos.n / 3, l1 = mb.lpos.n / 3;
    if (v1 === v0 && l1 === l0) { model.skipped++; return; }
    var mat = Dxf.materialOf(layer);
    var beam = Dxf.isBeam(layer);
    var beamMat = beam ? (mat === 'steel' ? 'steel' : mat === 'timber' ? 'timber' : 'other') : null;
    model.elements.push({
      ifc: model.elements.length,
      id: model.elements.length,
      layer: layer,
      material: mat,
      isBeam: beam,
      beamMat: beamMat,
      colorLayer: color,
      colorMaterial: beam ? BEAM_COLOR[beamMat] : color,
      dxfType: kindName,
      block: null,
      colorIdx: null,
      type: 'L:' + layer,
      nice: layer,
      name: layer,
      tag: null, gid: null, objType: null, profile: null,
      color: beam ? BEAM_COLOR[beamMat] : color,
      v0: v0, v1: v1, l0: l0, l1: l1
    });
  }

  function read3ds(buf) {
    var view = new DataView(buf);
    var bytes = new Uint8Array(buf);
    if (view.byteLength < 6 || view.getUint16(0, true) !== 0x4d4d) {
      throw new Error('That does not look like a 3DS model.');
    }

    function cstr(off, end) {
      var s = '', i = off;
      while (i < end && bytes[i]) { s += String.fromCharCode(bytes[i]); i++; }
      return { s: s, next: i + 1 };
    }

    var meshes = [];
    var objectName = 'Object';

    function walk(start, end) {
      var off = start;
      while (off + 6 <= end) {
        var id = view.getUint16(off, true);
        var size = view.getUint32(off + 2, true);
        if (size < 6 || off + size > end) break;
        var body = off + 6;
        var next = off + size;
        if (id === 0x3d3d || id === 0x4100) walk(body, next);
        else if (id === 0x4000) {
          var nm = cstr(body, next);
          objectName = nm.s || 'Object';
          walk(nm.next, next);
        } else if (id === 0x4110) {
          var nv = view.getUint16(body, true);
          var verts = new Float32Array(nv * 3);
          var p = body + 2, i;
          for (i = 0; i < nv * 3; i++) verts[i] = view.getFloat32(p + i * 4, true);
          meshes.push({ name: objectName, verts: verts, faces: null, xform: null });
        } else if (id === 0x4120) {
          var nf = view.getUint16(body, true);
          var faces = new Uint16Array(nf * 3);
          var q = body + 2, f;
          for (f = 0; f < nf; f++) {
            faces[f * 3] = view.getUint16(q, true);
            faces[f * 3 + 1] = view.getUint16(q + 2, true);
            faces[f * 3 + 2] = view.getUint16(q + 4, true);
            q += 8;
          }
          if (meshes.length) meshes[meshes.length - 1].faces = faces;
          /* face chunk can contain subchunks; skip them by walking remainder */
          if (q < next) walk(q, next);
        } else if (id === 0x4160) {
          var xf = new Float32Array(12);
          for (var k = 0; k < 12; k++) xf[k] = view.getFloat32(body + k * 4, true);
          if (meshes.length) meshes[meshes.length - 1].xform = xf;
        }
        off = next;
      }
    }

    walk(6, view.byteLength);
    if (!meshes.length) throw new Error('That 3DS file has no meshes.');
    return meshes;
  }

  function applyXform(xf, x, y, z, out) {
    if (!xf) { out[0] = x; out[1] = y; out[2] = z; return out; }
    out[0] = xf[9] + xf[0] * x + xf[3] * y + xf[6] * z;
    out[1] = xf[10] + xf[1] * x + xf[4] * y + xf[7] * z;
    out[2] = xf[11] + xf[2] * x + xf[5] * y + xf[8] * z;
    return out;
  }

  async function load3ds(buf, name, onProg) {
    onProg = onProg || function () {};
    onProg(0.1, 'Reading 3DS');
    await breathe();
    var meshes = read3ds(buf);
    var model = new DxfModel();
    model.kind = '3ds';
    var mb = model.mb;
    var A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0];
    var mi, total = 0;
    for (mi = 0; mi < meshes.length; mi++) total += meshes[mi].faces ? meshes[mi].faces.length / 3 : 0;

    var done = 0;
    for (mi = 0; mi < meshes.length; mi++) {
      var mesh = meshes[mi];
      if (!mesh.faces || !mesh.verts) continue;
      var layer = mesh.name || ('Mesh ' + (mi + 1));
      var col = [0.55, 0.68, 0.82];
      var v0 = mb.pos.n / 3, l0 = mb.lpos.n / 3;
      mb.cur = model.elements.length;
      var faces = mesh.faces, verts = mesh.verts, xf = mesh.xform;
      for (var f = 0; f + 2 < faces.length; f += 3) {
        var ia = faces[f] * 3, ib = faces[f + 1] * 3, ic = faces[f + 2] * 3;
        if (ia + 2 >= verts.length || ib + 2 >= verts.length || ic + 2 >= verts.length) continue;
        applyXform(xf, verts[ia], verts[ia + 1], verts[ia + 2], A);
        applyXform(xf, verts[ib], verts[ib + 1], verts[ib + 2], B);
        applyXform(xf, verts[ic], verts[ic + 1], verts[ic + 2], C);
        mb.tri(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]);
        mb.seg(A[0], A[1], A[2], B[0], B[1], B[2]);
        mb.seg(B[0], B[1], B[2], C[0], C[1], C[2]);
        mb.seg(C[0], C[1], C[2], A[0], A[1], A[2]);
        done++;
        if ((done & 2047) === 0) {
          onProg(0.15 + 0.75 * (done / Math.max(1, total)), 'Building ' + done.toLocaleString() + ' triangles');
          await breathe();
        }
      }
      pushElem(model, layer, col, v0, l0, '3DS');
    }

    finishBounds(model);
    model.bigModel = model.elements.length > 20000 || total > 200000;
    if (!model.elements.length) throw new Error('That 3DS file has no drawable triangles.');
    onProg(1, 'Ready');
    return model;
  }

  root.GlencoeFormats = {
    recenter: recenter,
    finishBounds: finishBounds,
    load3ds: load3ds
  };
})(window);
