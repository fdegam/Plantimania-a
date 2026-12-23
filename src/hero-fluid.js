// Humo bajo el cursor para el fondo de plantas: como scripts/space/smoke.js de EFEDEGAM, pero en CPU
// y sobre una rejilla pequeña. El cursor arrastra un fluido, este se enrosca y se disipa, y lo que
// descansa en cada celda viaja con él y vuelve poco a poco a su sitio.
const ROWS = 34;

export function createFluid(W, H) {
  const rows = ROWS, cols = Math.max(8, Math.round(ROWS * W / H)), n = cols * rows;
  const cell = H / rows; // px por celda
  const arr = () => new Float32Array(n);
  let u = arr(), v = arr(), u2 = arr(), v2 = arr(), heat = arr(), heat2 = arr();
  const press = arr(), div = arr(), curl = arr(), dx = arr(), dy = arr();
  let now = null, last = null, active = false;

  // Muestreo bilineal de un campo en coordenadas de celda.
  function sample(f, x, y) {
    x = Math.min(cols - 1.001, Math.max(0, x));
    y = Math.min(rows - 1.001, Math.max(0, y));
    const i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * cols + i;
    return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + cols] * (1 - a) + f[k + cols + 1] * a) * b;
  }

  // El cursor arrastra el fluido a lo largo de su recorrido, vaya como vaya.
  function drag() {
    if (!now || !last) return;
    const mx = now.x - last.x, my = now.y - last.y, way = Math.hypot(mx, my);
    if (way < 1e-4) return;
    const speed = Math.min(2.2, way / 0.016), gx = (mx / way) * speed, gy = (my / way) * speed;
    const radius = Math.max(1.4, rows * 0.085);
    const i0 = Math.max(1, Math.floor(Math.min(now.x, last.x) - radius * 2.2)), i1 = Math.min(cols - 2, Math.ceil(Math.max(now.x, last.x) + radius * 2.2));
    const j0 = Math.max(1, Math.floor(Math.min(now.y, last.y) - radius * 2.2)), j1 = Math.min(rows - 2, Math.ceil(Math.max(now.y, last.y) + radius * 2.2));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = i + 0.5 - last.x, y = j + 0.5 - last.y;
        const t = Math.min(1, Math.max(0, (x * mx + y * my) / (way * way)));
        const w = Math.exp(-((x - mx * t) ** 2 + (y - my * t) ** 2) / (radius * radius)), k = j * cols + i, grip = w * 0.55;
        u[k] += (gx - u[k]) * grip; v[k] += (gy - v[k]) * grip;
        heat[k] = Math.max(heat[k], w * Math.min(1, speed * 1.4));
      }
    active = true;
  }

  // Se enrosca (las turbulencias pequeñas recuperan fuerza), se proyecta y se avanza.
  function flow(dt) {
    for (let j = 1; j < rows - 1; j++)
      for (let i = 1; i < cols - 1; i++) { const k = j * cols + i; curl[k] = (v[k + 1] - v[k - 1] - u[k + cols] + u[k - cols]) * 0.5; }
    for (let j = 2; j < rows - 2; j++)
      for (let i = 2; i < cols - 2; i++) {
        const k = j * cols + i;
        const gx = Math.abs(curl[k + 1]) - Math.abs(curl[k - 1]), gy = Math.abs(curl[k + cols]) - Math.abs(curl[k - cols]);
        const l = Math.hypot(gx, gy) + 1e-5;
        u[k] += (gy / l) * curl[k] * dt * 13;
        v[k] += (-gx / l) * curl[k] * dt * 13 + heat[k] * dt * 0.22;
        div[k] = (u[k + 1] - u[k - 1] + v[k + cols] - v[k - cols]) * 0.5;
      }
    for (let it = 0; it < 12; it++)
      for (let j = 1; j < rows - 1; j++)
        for (let i = 1; i < cols - 1; i++) {
          const k = j * cols + i;
          press[k] += ((press[k - 1] + press[k + 1] + press[k - cols] + press[k + cols] - div[k]) * 0.25 - press[k]) * 1.6;
        }
    for (let j = 1; j < rows - 1; j++)
      for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i;
        u[k] -= (press[k + 1] - press[k - 1]) * 0.5; v[k] -= (press[k + cols] - press[k - cols]) * 0.5;
      }
    const slow = Math.exp(-dt * 1.1), cool = Math.exp(-dt * 0.8);
    for (let j = 1; j < rows - 1; j++)
      for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i, x = i - u[k] * dt, y = j - v[k] * dt;
        u2[k] = sample(u, x, y) * slow; v2[k] = sample(v, x, y) * slow; heat2[k] = sample(heat, x, y) * cool;
      }
    [u, u2] = [u2, u]; [v, v2] = [v2, v]; [heat, heat2] = [heat2, heat];
  }

  // Lo que descansa en cada celda viaja con el fluido y un resorte suave lo devuelve a casa.
  function carry(dt) {
    const home = Math.exp(-dt * 1.25);
    let most = 0;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        const x = i + dx[k], y = j + dy[k];
        dx[k] = (dx[k] + sample(u, x, y) * dt * 0.9) * home;
        dy[k] = (dy[k] + sample(v, x, y) * dt * 0.9) * home;
        most = Math.max(most, Math.abs(dx[k]), Math.abs(dy[k]), heat[k] * 0.02);
      }
    active = most > 1e-3;
    if (!active) for (const f of [u, v, heat, press, dx, dy]) f.fill(0);
  }

  return {
    cell, cols, rows, dx, dy, heat,
    get active() { return active; },
    // Cursor en px del canvas, o null si sale.
    setPointer(x, y) {
      if (x === null) { now = last = null; return; }
      now = {x: x / cell, y: y / cell};
      last ??= now;
    },
    update(dt) {
      dt = Math.min(dt, 1 / 30);
      drag();
      flow(dt);
      carry(dt);
      last = now ? {x: now.x, y: now.y} : null;
      return active;
    },
    // Desplazamiento en px de un punto del canvas.
    disp(x, y, out) {
      const gx = x / cell - 0.5, gy = y / cell - 0.5;
      out[0] = sample(dx, gx, gy) * cell; out[1] = sample(dy, gx, gy) * cell;
      return out;
    },
    // Cuánto se está moviendo la celda que contiene un punto (0-1).
    stirAt(x, y) {
      const i = Math.min(cols - 1, Math.max(0, x / cell | 0)), j = Math.min(rows - 1, Math.max(0, y / cell | 0)), k = j * cols + i;
      return Math.min(1, Math.hypot(dx[k], dy[k]) * 1.2 + heat[k] * 0.5);
    },
  };
}
