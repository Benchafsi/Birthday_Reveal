const card = document.querySelector('.card');
const intro = document.querySelector('#intro');
const countdown = document.querySelector('#countdown');
const count = document.querySelector('#count');
const reveal = document.querySelector('#reveal');
const birthdayTitle = document.querySelector('#birthday-title');
const reactions = document.querySelector('#birthday-reactions');
const reactionImages = reactions.querySelectorAll('img');
const replay = document.querySelector('#replay');
const canvas = document.querySelector('#confetti');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let animationFrame = 0;

intro.hidden = false;
replay.hidden = false;

document.querySelector('#start').addEventListener('click', startCountdown);
replay.addEventListener('click', startCountdown);

function startCountdown() {
  if (!countdown.hidden) return;

  cancelAnimationFrame(animationFrame);
  canvas.width = 0;
  intro.hidden = true;
  reveal.hidden = true;
  reactions.hidden = true;
  for (const image of reactionImages) image.removeAttribute('src');
  countdown.hidden = false;
  card.dataset.stage = 'countdown';
  countdown.focus();
  showNumber(3);
}

function showNumber(number) {
  const numeral = document.createElement('span');
  numeral.className = 'count-tick';
  numeral.textContent = number;
  count.replaceChildren(numeral);

  window.setTimeout(() => {
    if (number > 1) {
      showNumber(number - 1);
      return;
    }

    countdown.hidden = true;
    reveal.hidden = false;
    card.dataset.stage = 'reveal';
    birthdayTitle.focus();
    if (!reducedMotion.matches) {
      for (const image of reactionImages) image.src = image.dataset.src;
      reactions.hidden = false;
      launchCelebration();
    }
  }, 1000);
}

function launchCelebration() {
  const context = canvas.getContext('2d');
  if (!context) return;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.scale(pixelRatio, pixelRatio);

  const palette = ['#ff9baf', '#ffd299', '#fff1d9', '#ed867e', '#d596bf'];
  const confetti = Array.from({ length: 200 }, (_, index) => {
    const side = index % 2 === 0 ? 1 : -1;
    return {
      delay: index < 130 ? Math.random() * 0.12 : 0.47 + Math.random() * 0.24,
      x: width * (side === 1 ? 0.015 : 0.985),
      y: height * (0.72 + Math.random() * 0.12),
      speedX: side * (0.14 + Math.random() * 0.37) * width,
      speedY: -(0.7 + Math.random() * 0.71) * height,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 12,
      size: 3 + Math.random() * 7,
      color: palette[index % palette.length],
    };
  });

  const fireworks = [
    { x: 0.49, y: 0.32, delay: 0, size: 1.24, color: '#ffd299' },
    { x: 0.19, y: 0.19, delay: 0.19, size: 0.86, color: '#ff9bb4' },
    { x: 0.78, y: 0.22, delay: 0.33, size: 1.04, color: '#ffc694' },
    { x: 0.91, y: 0.49, delay: 0.71, size: 0.78, color: '#ec9fc8' },
    { x: 0.31, y: 0.54, delay: 0.96, size: 0.83, color: '#ff9baf' },
    { x: 0.62, y: 0.22, delay: 1.28, size: 1.28, color: '#ffd299' },
  ].map((burst) => makeFirework(burst, width, height));

  const started = performance.now();
  function draw(now) {
    const elapsed = (now - started) / 1000;
    if (elapsed >= 3.65 || reducedMotion.matches) {
      canvas.width = 0;
      animationFrame = 0;
      return;
    }

    context.clearRect(0, 0, width, height);
    for (const firework of fireworks) drawFirework(context, firework, elapsed);

    for (const particle of confetti) {
      const age = elapsed - particle.delay;
      if (age < 0) continue;

      const x = particle.x + particle.speedX * age;
      const y = particle.y + (particle.speedY + height * 0.63 * age) * age;
      if (y > height + particle.size || x < -particle.size || x > width + particle.size) continue;

      context.save();
      context.globalAlpha = Math.min(1, (3.65 - elapsed) * 1.8);
      context.translate(x, y);
      context.rotate(particle.rotation + particle.spin * age);
      context.fillStyle = particle.color;
      context.fillRect(0, 0, particle.size, Math.max(1, particle.size * Math.abs(Math.cos(age * 10 + particle.rotation))));
      context.restore();
    }
    animationFrame = requestAnimationFrame(draw);
  }
  animationFrame = requestAnimationFrame(draw);
}

function makeFirework(burst, width, height) {
  const radius = Math.min(width, height) * 0.24 * burst.size;
  const sparks = Array.from({ length: Math.round(54 * burst.size) }, (_, index) => {
    const angle = index * 2.39996;
    const speed = radius * (0.4 + Math.random() * 1.26);
    return {
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed,
      shimmer: Math.random() * Math.PI * 2,
    };
  });

  return { ...burst, x: burst.x * width, y: burst.y * height, radius, sparks };
}

function drawFirework(context, burst, elapsed) {
  const age = elapsed - burst.delay;
  const duration = 1.58;
  if (age < 0 || age >= duration) return;

  const opacity = 1 - age / duration;
  const travel = age / (1 + age * 0.66);
  const previousAge = Math.max(0, age - 0.09);
  const previousTravel = previousAge / (1 + previousAge * 0.66);
  const gravity = burst.radius * 0.26;
  const drop = gravity * age * age;
  const previousDrop = gravity * previousAge * previousAge;

  context.save();
  context.translate(burst.x, burst.y);

  if (age < 0.46) {
    const haloRadius = burst.radius * (0.23 + age * 1.06);
    const halo = context.createRadialGradient(0, 0, 0, 0, 0, haloRadius);
    halo.addColorStop(0, '#fff1d9');
    halo.addColorStop(0.18, burst.color);
    halo.addColorStop(1, burst.color + '00');
    context.globalAlpha = 0.38 * (1 - age / 0.46);
    context.fillStyle = halo;
    context.fillRect(-haloRadius, -haloRadius, haloRadius * 2, haloRadius * 2);

    context.globalAlpha *= 0.85;
    context.strokeStyle = burst.color;
    context.lineWidth = 1.3;
    context.beginPath();
    context.arc(0, 0, burst.radius * (0.05 + age * 1.65), 0, Math.PI * 2);
    context.stroke();
  }

  context.lineCap = 'round';
  context.beginPath();
  for (const spark of burst.sparks) {
    context.moveTo(spark.x * previousTravel, spark.y * previousTravel + previousDrop);
    context.lineTo(spark.x * travel, spark.y * travel + drop);
  }
  context.strokeStyle = burst.color;
  context.globalAlpha = opacity * 0.34;
  context.lineWidth = 4;
  context.stroke();
  context.globalAlpha = opacity * 0.96;
  context.lineWidth = 1.35;
  context.stroke();

  context.fillStyle = '#fff1d9';
  for (const spark of burst.sparks) {
    const shimmer = 0.49 + 0.39 * Math.sin(age * 19 + spark.shimmer);
    context.globalAlpha = opacity * shimmer;
    const size = 1.05 + shimmer * 1.4;
    context.fillRect(spark.x * travel, spark.y * travel + drop, size, size);
  }
  context.restore();
}
