// Lê modelos.glb (feito em Blender): nós, malhas com cor por vértice, materiais simples e, onde há, textura de cor embutida (pele do rosto, cabelo).
(function () {
  const T = THREE, VIEW = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const M = window.Modelos = {
    pronto: false, peca: {},
    async carregar(url) {
      const r = await fetch(url); if (!r.ok) throw new Error('modelos ' + r.status);
      const buf = await r.arrayBuffer(), dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('modelos: formato');
      const n = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), bin = 28 + n;
      const attr = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], k = N[a.type]; return new T.BufferAttribute(new VIEW[a.componentType](buf, bin + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * k), k, !!a.normalized); };
      const tex = await Promise.all((J.textures || []).map(async t => { const im = J.images[t.source], v = J.bufferViews[im.bufferView], x = new T.Texture(await createImageBitmap(new Blob([new Uint8Array(buf, bin + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType }))); x.flipY = false; x.colorSpace = T.SRGBColorSpace; x.wrapS = T.RepeatWrapping; x.anisotropy = 4; x.needsUpdate = true; return x; }));
      const mats = J.materials.map(m => { const p = m.pbrMetallicRoughness, c = p.baseColorFactor || [1, 1, 1, 1], o = new T.MeshStandardMaterial({ name: m.name, map: p.baseColorTexture ? tex[p.baseColorTexture.index] : null, vertexColors: true, roughness: p.roughnessFactor ?? 1, metalness: Math.min(.55, p.metallicFactor ?? 1), transparent: m.alphaMode === 'BLEND', opacity: c[3], depthWrite: m.alphaMode !== 'BLEND' }); o.color.setRGB(c[0], c[1], c[2], T.LinearSRGBColorSpace); return o; });
      const geos = J.meshes.map(m => { const p = m.primitives[0], g = new T.BufferGeometry(); g.setAttribute('position', attr(p.attributes.POSITION)); g.setAttribute('normal', attr(p.attributes.NORMAL)); if (p.attributes.COLOR_0 != null) g.setAttribute('color', attr(p.attributes.COLOR_0)); if (p.attributes.TEXCOORD_0 != null) g.setAttribute('uv', attr(p.attributes.TEXCOORD_0)); g.setIndex(attr(p.indices)); return [g, mats[p.material]]; });
      const make = i => {
        const d = J.nodes[i], o = d.mesh != null ? new T.Mesh(...geos[d.mesh]) : new T.Group(); o.name = d.name;
        if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.transparent;
        if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale);
        (d.children || []).forEach(k => o.add(make(k))); return o;
      };
      J.scenes[0].nodes.forEach(i => { const o = make(i); o.position.set(0, 0, 0); M.peca[o.name] = o; }); M.pronto = true;
    },
    nova(nome) { return M.peca[nome].clone(); } // partilha a geometria
  };
})();
