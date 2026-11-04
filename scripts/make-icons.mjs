// Gera os ícones do app (PNG) a partir de um desenho SVG simples.
// Uso: npm run icons
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const GREEN = '#15803d';

// Três linhas de "lista com visto"
const list = `
  <g fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round">
    <path d="M118 170l24 24 44-48"/><path d="M226 170H394"/>
    <path d="M118 256l24 24 44-48"/><path d="M226 256H394"/>
    <path d="M118 342l24 24 44-48"/><path d="M226 342H394"/>
  </g>`;

const svg = (rounded, scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" ${rounded ? 'rx="112"' : ''} fill="${GREEN}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${list}</g>
</svg>`;

writeFileSync('public/icon.svg', svg(true, 1));

const make = (file, size, rounded, scale) =>
  sharp(Buffer.from(svg(rounded, scale))).resize(size, size).png().toFile(file);

await Promise.all([
  make('public/icon-192.png', 192, true, 1),
  make('public/icon-512.png', 512, true, 1),
  make('public/icon-maskable-512.png', 512, false, 0.78), // área segura para ícones adaptativos do Android
  make('public/apple-touch-icon.png', 180, false, 0.9),
]);
console.log('Ícones gerados em public/');
