import type { MemoryItem } from '../types';

export function mountMemoryPairsGame(
  container: HTMLElement,
  footer: HTMLElement,
  photos: MemoryItem[],
  onComplete: () => void,
  playChime: (pitch?: number) => void,
): void {
  container.innerHTML = '';
  const selected = photos.slice(0, 6);
  const deck = [...selected, ...selected]
    .map((mem, idx) => ({ key: `${mem.id}-${idx}`, mem }))
    .sort(() => Math.random() - 0.5);

  const grid = document.createElement('div');
  grid.className = 'pairs-grid';

  let flipped: HTMLButtonElement[] = [];
  let lock = false;
  let matched = 0;

  footer.textContent = `Pairs matched: 0 / ${selected.length}`;

  deck.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pair-card';
    btn.dataset.memId = item.mem.id;
    btn.innerHTML = `<span class="card-back">&#10023;</span><img src="${item.mem.photoUrl}" alt="${item.mem.title}" loading="lazy" />`;
    btn.addEventListener('click', () => {
      if (lock || btn.classList.contains('flipped') || btn.classList.contains('matched')) return;
      btn.classList.add('flipped');
      playChime(480 + matched * 35);
      flipped.push(btn);

      if (flipped.length === 2) {
        lock = true;
        const [a, b] = flipped;
        if (a.dataset.memId === b.dataset.memId) {
          a.classList.add('matched');
          b.classList.add('matched');
          flipped = [];
          lock = false;
          matched++;
          playChime(659.25 + matched * 65);
          footer.textContent = `Pairs matched: ${matched} / ${selected.length}`;
          if (matched >= selected.length) {
            footer.textContent = 'Every echo matched — the Universe Crystal awakens!';
            window.setTimeout(onComplete, 750);
          }
        } else {
          window.setTimeout(() => {
            a.classList.remove('flipped');
            b.classList.remove('flipped');
            flipped = [];
            lock = false;
          }, 720);
        }
      }
    });
    grid.appendChild(btn);
  });

  container.appendChild(grid);
}

export function mountConstellationGame(
  container: HTMLElement,
  footer: HTMLElement,
  onComplete: () => void,
  playChime: (pitch?: number) => void,
): void {
  container.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'constellation-canvas-wrap';

  // 8 ordered heart-shaped constellation stars inside 560x360 viewBox
  const stars = [
    { x: 280, y: 120, n: 1 },
    { x: 215, y: 74, n: 2 },
    { x: 145, y: 126, n: 3 },
    { x: 192, y: 212, n: 4 },
    { x: 280, y: 292, n: 5 },
    { x: 368, y: 212, n: 6 },
    { x: 415, y: 126, n: 7 },
    { x: 345, y: 74, n: 8 },
  ];

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.id = 'constellation-svg';
  svg.setAttribute('viewBox', '0 0 560 360');

  // Subtle ambient background stars
  for (let i = 0; i < 42; i++) {
    const bg = document.createElementNS(ns, 'circle');
    bg.setAttribute('cx', String(Math.random() * 560));
    bg.setAttribute('cy', String(Math.random() * 360));
    bg.setAttribute('r', String(0.8 + Math.random() * 1.5));
    bg.setAttribute('fill', '#ffeef8');
    bg.setAttribute('opacity', String(0.25 + Math.random() * 0.5));
    svg.appendChild(bg);
  }

  const lineLayer = document.createElementNS(ns, 'g');
  svg.appendChild(lineLayer);

  let nextIdx = 0;
  footer.textContent = `Tap star 1 of ${stars.length} to begin drawing our heart.`;

  const drawSegment = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', String(a.x));
    line.setAttribute('y1', String(a.y));
    line.setAttribute('x2', String(b.x));
    line.setAttribute('y2', String(b.y));
    line.setAttribute('stroke', '#ffc0da');
    line.setAttribute('stroke-width', '3.5');
    line.setAttribute('stroke-linecap', 'round');
    line.style.filter = 'drop-shadow(0 0 8px rgba(255,160,200,0.9))';
    lineLayer.appendChild(line);
  };

  stars.forEach((st, idx) => {
    const g = document.createElementNS(ns, 'g');
    g.classList.add('star-node');

    const glow = document.createElementNS(ns, 'circle');
    glow.setAttribute('cx', String(st.x));
    glow.setAttribute('cy', String(st.y));
    glow.setAttribute('r', idx === 0 ? '20' : '15');
    glow.setAttribute('fill', idx === 0 ? 'rgba(255,214,170,0.28)' : 'rgba(215,190,255,0.14)');

    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('cx', String(st.x));
    dot.setAttribute('cy', String(st.y));
    dot.setAttribute('r', '9');
    dot.setAttribute('fill', idx === 0 ? '#ffe0a3' : '#e6d6ff');
    dot.setAttribute('stroke', '#fff');
    dot.setAttribute('stroke-width', '2');

    const txt = document.createElementNS(ns, 'text');
    txt.setAttribute('x', String(st.x));
    txt.setAttribute('y', String(st.y + 4));
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('fill', '#211126');
    txt.setAttribute('font-size', '11');
    txt.setAttribute('font-weight', '700');
    txt.textContent = String(st.n);

    g.append(glow, dot, txt);

    g.addEventListener('click', () => {
      if (idx !== nextIdx) {
        playChime(310);
        footer.textContent = `Try star ${nextIdx + 1} next — follow the heart softly.`;
        return;
      }
      dot.setAttribute('fill', '#ffb8d4');
      glow.setAttribute('fill', 'rgba(255,155,200,0.45)');
      glow.setAttribute('r', '24');
      playChime(440 + idx * 65);
      if (idx > 0) drawSegment(stars[idx - 1], st);
      nextIdx++;
      if (nextIdx >= stars.length) {
        drawSegment(stars[stars.length - 1], stars[0]);
        footer.textContent = 'Our star heart is complete — look up at the sky!';
        window.setTimeout(onComplete, 900);
      } else {
        footer.textContent = `Now connect star ${nextIdx + 1} of ${stars.length}.`;
      }
    });

    svg.appendChild(g);
  });

  wrap.appendChild(svg);
  container.appendChild(wrap);
}
