(() => {
  const canvas = document.querySelector('#cursor-tubes');
  const context = canvas.getContext('2d');
  if (!context) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const palettes = [
    ['#ffc0bb', '#f4c888', '#b674a1'],
    ['#f6a0ad', '#e7aa7d', '#d2a0bf'],
    ['#f4baae', '#ffe0b0', '#a66388'],
    ['#ffcfbd', '#e7a269', '#cb87a5'],
  ];
  const pointer = { x: 0, y: 0 };
  const spine = Array.from({ length: 10 }, () => ({ x: 0, y: 0 }));
  const offsets = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  const idleDuration = 1500;
  let backgroundPaths = [];
  let paletteIndex = 0;
  let frame = 0;
  let lastMove = 0;
  let previousFrame = 0;
  let heading = 0;
  let width = 0;
  let height = 0;

  function sizeCanvas() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineCap = 'round';
    context.lineJoin = 'round';

    const gap = Math.min(width * 0.015, 17);
    backgroundPaths = offsets.map((_, index) => {
      const shift = (index - 1) * gap;
      const path = new Path2D();
      path.moveTo(-20, height * 0.26 + shift);
      path.bezierCurveTo(width * 0.08, height * 0.06 + shift, width * 0.21, height * 0.25 - shift, width * 0.33, height * 0.12 + shift);
      path.bezierCurveTo(width * 0.39, height * 0.06 + shift, width * 0.46, height * 0.08 - shift, width * 0.54, -24);
      path.moveTo(-20, height * 0.81 + shift);
      path.bezierCurveTo(width * 0.12, height * 0.82 - shift, width * 0.08, height * 0.98 + shift, width * 0.28, height * 0.96 - shift);
      path.bezierCurveTo(width * 0.35, height * 0.95 - shift, width * 0.46, height * 0.98 + shift, width * 0.5, height + 24);
      return path;
    });
    drawBackground();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    drawBackground();
  }

  function follow(event) {
    if (event.pointerType === 'touch' || motion.matches) return;

    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    lastMove = performance.now();

    if (Math.hypot(dx, dy) > 2) heading = Math.atan2(dy, dx);
    if (frame) return;

    if (canvas.clientWidth !== width || canvas.clientHeight !== height) sizeCanvas();
    spine.forEach((point, index) => {
      point.x = pointer.x - Math.cos(heading) * index * 2.5;
      point.y = pointer.y - Math.sin(heading) * index * 2.5;
    });
    previousFrame = lastMove;
    frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    const idle = now - lastMove;
    if (idle >= idleDuration || motion.matches) {
      stop();
      return;
    }

    const step = Math.min((now - previousFrame) / (1000 / 60), 2);
    previousFrame = now;
    const headEase = 1 - 0.52 ** step;
    const tailEase = 1 - 0.77 ** step;

    spine[0].x += (pointer.x - spine[0].x) * headEase;
    spine[0].y += (pointer.y - spine[0].y) * headEase;
    for (let index = 1; index < spine.length; index += 1) {
      const leader = spine[index - 1];
      spine[index].x += (leader.x - spine[index].x) * tailEase;
      spine[index].y += (leader.y - spine[index].y) * tailEase;
    }

    drawBackground();
    const opacity = 0.45 * Math.min(1, (idleDuration - idle) / 560);
    offsets.forEach((phase, index) => {
      drawTube(phase, palettes[paletteIndex][index], now, opacity);
    });
    frame = requestAnimationFrame(draw);
  }

  function drawTube(phase, color, now, opacity) {
    const path = new Path2D();
    const normalX = -Math.sin(heading);
    const normalY = Math.cos(heading);
    const head = spine[0];
    const tail = spine[spine.length - 1];
    const length = Math.hypot(head.x - tail.x, head.y - tail.y);
    const radius = Math.min(12, 3 + length * 0.09);
    let previousX = head.x;
    let previousY = head.y;
    path.moveTo(head.x, head.y);

    for (let index = 1; index < spine.length; index += 1) {
      const position = index / (spine.length - 1);
      const twist = Math.sin(position * 8 + phase + now * 0.007);
      const offset = radius * Math.sin(position * Math.PI) * twist;
      const x = spine[index].x + normalX * offset;
      const y = spine[index].y + normalY * offset;
      path.quadraticCurveTo(previousX, previousY, (previousX + x) / 2, (previousY + y) / 2);
      previousX = x;
      previousY = y;
    }
    path.lineTo(previousX, previousY);

    strokeTube(path, color, 5, opacity);
  }

  function drawBackground() {
    context.clearRect(0, 0, width, height);
    backgroundPaths.forEach((path, index) => {
      strokeTube(path, palettes[paletteIndex][index], 3, 0.27);
    });
  }

  function strokeTube(path, color, thickness, opacity) {
    context.strokeStyle = color;
    context.globalAlpha = opacity * 0.16;
    context.lineWidth = thickness * 3.2;
    context.stroke(path);
    context.globalAlpha = opacity * 0.88;
    context.lineWidth = thickness;
    context.stroke(path);
    context.globalAlpha = opacity * 0.35;
    context.strokeStyle = '#fff5ee';
    context.lineWidth = Math.max(1, thickness * 0.27);
    context.stroke(path);
  }

  window.addEventListener('pointermove', follow, { passive: true });
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || motion.matches) return;
    paletteIndex = (paletteIndex + 1 + Math.floor(Math.random() * (palettes.length - 1))) % palettes.length;
    follow(event);
  }, { passive: true });
  window.addEventListener('resize', sizeCanvas);
  window.addEventListener('blur', stop);
  motion.addEventListener('change', stop);
  sizeCanvas();
})();
