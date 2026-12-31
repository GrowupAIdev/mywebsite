function createParticles(canvas) {
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  const tau = Math.PI * 2;
  const count = matchMedia('(max-width: 760px)').matches ? 31000 : 68000;
  const random = Math.random;
  const {sin, cos} = Math;
  const palette = ['#07135d','#0b20a5','#082aeb','#1644ff','#365fff','#678aff','#98b4ff'];
  const size = new Float32Array(count);
  const shade = new Uint8Array(count);
  const points = Array.from({length: 5}, () => new Float32Array(count * 3));

  for (let i = 0; i < count; i++) {
    const u = tau * random();
    const v = tau * (Math.floor(random() * 74) + random() * .13) / 74;
    const dust = random() ** 12;
    const r = .62 + .024 * sin(5*u + 3*v) + (random() - .5) * (.012 + 1.75 * dust);
    const a = v + 2*u + .33 * sin(3*u);
    const depth = r * sin(a);
    const width = r * cos(a);
    const scatter = dust * (random() - .5);
    size[i] = (.75 + random() ** 3 * 1.12) * (1 + dust * .8);
    shade[i] = Math.round(3 + 1.7 * cos(a + .45) + .9 * sin(u*3) + .4 * sin(v*12));

    // A tube around the trefoil. The normal follows the tangent in the image plane.
    const dx = cos(u) + 4*cos(2*u);
    const dy = -sin(u) + 4*sin(2*u);
    const normal = width / Math.hypot(dx, dy);
    const x = sin(u) + 2*sin(2*u) - dy*normal;
    const y = cos(u) - 2*cos(2*u) + dx*normal;
    const z = 1.21*sin(3*u) + depth;
    points[0].set([.94*x - .342*y + scatter, .342*x + .94*y + .18*z, z], i * 3);

    // The ring leaves its center clear for the portrait.
    const radius = 3.01 + width*.61 + .19*sin(5*u + v) + scatter;
    points[1].set([radius*cos(u), radius*sin(u), depth + .38*sin(4*u)], i * 3);

    // A rippling grid for computer vision and a twisted band for research.
    const row = v - Math.PI;
    const column = u - Math.PI;
    const height = 1.05*sin(1.5*column + row) + .45*cos(2*row);
    points[2].set([column + .28*row + scatter, height + .53*row - .24*column, row - height*.4], i * 3);

    const strip = row*.42;
    const loop = 2.48 + strip*cos(u*.5);
    points[3].set([loop*cos(u) + scatter, .72*loop*sin(u) - strip*sin(u*.5) + scatter,
      loop*sin(u)*.7 + strip*sin(u*.5)], i * 3);

    const phase = 1.62*u + (i % 2) * Math.PI;
    const across = (u - Math.PI) * 1.08;
    const wave = 1.38*sin(phase) + width*.86;
    points[4].set([.82*across + .57*wave + scatter, -.57*across + .82*wave, 1.38*cos(phase) + depth], i * 3);
  }

  const positions = points[0].slice();
  const from = new Float32Array(count * 3);
  let target = points[0];
  let elapsed = 0, progress = 1, last = 0, frame, paused = false;
  let mx = 0, my = 0, yaw = 0, pitch = 0;

  function draw() {
    const side = canvas.width;
    const scale = side * .098;
    const line = Math.max(side / 790, devicePixelRatio * .65);
    const tilt = .12*sin(elapsed*.38) + pitch;
    const spin = .17*sin(elapsed*.32) + yaw;
    const cs = cos(spin), sn = sin(spin), ct = cos(tilt), st = sin(tilt);
    const turn = .39*sin(elapsed*.23);
    const cr = cos(turn), sr = sin(turn);
    ctx.clearRect(0, 0, side, side);
    const buckets = palette.map(() => []);
    for (let i = 0; i < count; i++) {
      const j = i*3;
      if (progress < 1) {
        const q = Math.max(0, Math.min(1, progress*1.3 - (i%47)*.0065));
        const t = q*q*(3-2*q);
        const curl = t*(1-t);
        positions[j] = from[j] + (target[j] - from[j])*t + curl*from[j+1];
        positions[j+1] = from[j+1] + (target[j+1] - from[j+1])*t - curl*from[j];
        positions[j+2] = from[j+2] + (target[j+2] - from[j+2])*t;
      }
      const x = positions[j]*cs + positions[j+2]*sn;
      const back = positions[j+2]*cs - positions[j]*sn;
      const y = positions[j+1]*ct - back*st;
      const z = positions[j+1]*st + back*ct;
      const k = scale * (1 + z*.025);
      const d = line * size[i] * (1 + z*.1);
      const color = Math.min(6, Math.max(0, shade[i] - Math.round(z*.82)));
      buckets[color].push(side*.5 + k*(cr*x - sr*y), side*.5 + k*(sr*x + cr*y), d);
    }
    for (let b = palette.length - 1; b >= 0; b--) {
      ctx.fillStyle = palette[b];
      const dots = buckets[b];
      for (let n = 0; n < dots.length; n+=3) {
        ctx.fillRect(dots[n], dots[n+1], dots[n+2], dots[n+2]);
      }
    }
  }

  function tick(now) {
    const dt = Math.min(.08, (now - last)/1000);
    if (dt >= .031) {
      last = now;
      elapsed += dt;
      yaw += (mx - yaw)*.085;
      pitch += (my - pitch)*.085;
      if (progress < 1) {
        progress = Math.min(1, progress + dt/1.25);
        if (progress === 1) positions.set(target);
      }
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    draw();
  }).observe(canvas);
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = (e.clientX/innerWidth - .5)*.52;
    my = (e.clientY/innerHeight - .5)*.4;
  });

  return {
    form(index) {
      if (target === points[index]) return;
      from.set(positions);
      target = points[index];
      progress = 0;
      if (paused) {
        positions.set(target);
        progress = 1;
        draw();
      }
    },
    pause(value) {
      paused = value;
      cancelAnimationFrame(frame);
      if (paused) {
        progress = 1;
        positions.set(target);
        draw();
      } else {
        frame = requestAnimationFrame(tick);
      }
    }
  };
}
