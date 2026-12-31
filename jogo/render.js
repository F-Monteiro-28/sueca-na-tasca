// Imagem final: oclusão ambiente (sombra nos cantos e contactos), brilho suave e tons como no Blender (AgX).
(function () {
  const T = THREE, VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const pass = (fs, uni, defs) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(uni).map(([k, v]) => [k, { value: v }])), defines: defs || {}, depthTest: false, depthWrite: false, toneMapped: false });
  window.Pintor = function (R) {
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.Camera(); quad.frustumCulled = false; qs.add(quad);
    const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o });
    const main = rt({ samples: 4, depthBuffer: true }); main.depthTexture = new T.DepthTexture(4, 4); main.depthTexture.type = T.UnsignedIntType;
    const ao = [rt(), rt()], bl = [rt(), rt()], sz = new T.Vector2(), P = { ao: true };
    const aoM = pass(`varying vec2 u; uniform sampler2D d; uniform mat4 ip, pr; uniform vec2 px; 
      vec3 pos(vec2 c){ vec4 q = ip * vec4(c * 2. - 1., texture2D(d, c).r * 2. - 1., 1.); return q.xyz / q.w; }
      void main(){
        vec3 p = pos(u); if (p.z < -14.) { gl_FragColor = vec4(1.); return; }
        vec3 a = pos(u + vec2(px.x, 0.)) - p, b = p - pos(u - vec2(px.x, 0.)), c = pos(u + vec2(0., px.y)) - p, e = p - pos(u - vec2(0., px.y));
        vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(e.z) ? c : e));
        float r0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, s = 0., w = 0.;
        for (int i = 0; i < 16; i++) {
          float f = (float(i) + .5) / 16., t = float(i) * 2.39996 + r0, R0 = i % 2 == 0 ? .34 : .1; vec3 v = vec3(cos(t) * sqrt(f), sin(t) * sqrt(f), 0.);
          vec3 q = p + v * R0; vec4 h = pr * vec4(q, 1.); vec2 k = h.xy / h.w * .5 + .5; vec3 g = pos(k) - p; float l = length(g);
          s += max(0., dot(n, g) / (l + .002) - .12) * smoothstep(R0 * 1.8, 0., l) * 1.25; w += 1.;
        }
        gl_FragColor = vec4(vec3(pow(clamp(1. - s / w * 2.1, 0., 1.), 1.25)), 1.);
      }`, { d: main.depthTexture, ip: new T.Matrix4(), pr: new T.Matrix4(), px: new T.Vector2() });
    const blurM = pass(`varying vec2 u; uniform sampler2D t, d; uniform vec2 dir; uniform float nf;
      float z(vec2 c){ return nf / (1.0001 - texture2D(d, c).r); }
      void main(){ float z0 = z(u), s = 0., w = 0.; for (int i = -4; i <= 4; i++) { vec2 c = u + dir * float(i); float k = exp(-float(i * i) / 9.) * exp(-abs(z(c) - z0) / z0 * 60.); s += texture2D(t, c).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.); }`, { t: null, d: main.depthTexture, dir: new T.Vector2(), nf: .05 });
    const brM = pass('varying vec2 u; uniform sampler2D t; void main(){ vec3 c = min(texture2D(t, u).rgb, vec3(12.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(4., 8., l), 1.); }', { t: main.texture });
    const gaM = pass('varying vec2 u; uniform sampler2D t; uniform vec2 dir; void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = -7; i <= 7; i++) { float k = exp(-float(i * i) / 22.); s += texture2D(t, u + dir * float(i)).rgb * k; w += k; } gl_FragColor = vec4(s / w, 1.); }', { t: null, dir: new T.Vector2() });
    const fiM = pass(`varying vec2 u; uniform sampler2D t, a, b; uniform float on;
      void main(){ vec3 c = texture2D(t, u).rgb; float o = mix(1., texture2D(a, u).r, on); c *= mix(vec3(1.), pow(vec3(o), vec3(.9, 1., 1.08)), 1.); c += texture2D(b, u).rgb * .4;
        vec2 q = u - .5; c *= 1. - dot(q, q) * .25; gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 g = gl_FragColor.rgb; float l = dot(g, vec3(.2126, .7152, .0722)); g = mix(vec3(l), g, 1.22); g = mix(g, smoothstep(0., 1., g), .42); gl_FragColor.rgb = clamp(g, 0., 1.);
        gl_FragColor.rgb += (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.;
      }`, { t: main.texture, a: ao[0].texture, b: bl[0].texture, on: 1 }); fiM.toneMapped = true;
    const go = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(qs, qc); };
    P.size = () => { R.getDrawingBufferSize(sz); main.setSize(sz.x, sz.y); const h = [sz.x >> 1, sz.y >> 1], q = [sz.x >> 2, sz.y >> 2]; ao.forEach(x => x.setSize(...h)); bl.forEach(x => x.setSize(...q)); };
    P.render = (scene, cam) => { // camada 0 = cena; camada 1 = cartas na mão, nítidas e sem efeitos
      const auto = R.autoClear; cam.layers.set(0); R.setRenderTarget(main); R.render(scene, cam);
      R.shadowMap.autoUpdate = false;
      if (P.ao) { aoM.uniforms.ip.value.copy(cam.projectionMatrixInverse); aoM.uniforms.pr.value.copy(cam.projectionMatrix); aoM.uniforms.px.value.set(1 / sz.x, 1 / sz.y); go(aoM, ao[1]); blurM.uniforms.t.value = ao[1].texture; blurM.uniforms.dir.value.set(2 / sz.x, 0); go(blurM, ao[0]); blurM.uniforms.t.value = ao[0].texture; blurM.uniforms.dir.value.set(0, 2 / sz.y); go(blurM, ao[1]); fiM.uniforms.a.value = ao[1].texture; }
      go(brM, bl[1]); gaM.uniforms.t.value = bl[1].texture; gaM.uniforms.dir.value.set(5 / sz.x, 0); go(gaM, bl[0]); gaM.uniforms.t.value = bl[0].texture; gaM.uniforms.dir.value.set(0, 5 / sz.y); go(gaM, bl[1]); fiM.uniforms.b.value = bl[1].texture;
      fiM.uniforms.on.value = P.ao ? 1 : 0; go(fiM, null);
      const bg = scene.background, en = scene.environment; scene.background = null; cam.layers.set(1); R.autoClear = false; R.clearDepth(); R.render(scene, cam); R.autoClear = auto; scene.background = bg; cam.layers.set(0); R.shadowMap.autoUpdate = true;
    };
    return P;
  };
})();
