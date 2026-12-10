// Estilos reutilizados nos botões e campos.

const base =
  'flex w-full items-center justify-center rounded-2xl px-4 text-center font-bold transition active:scale-[0.99] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-500';

export const btnGreen = `${base} min-h-16 bg-green-700 text-xl text-white active:bg-green-800`;
export const btnDark = `${base} min-h-16 bg-stone-800 text-xl text-white active:bg-stone-900`;
export const btnBlue = `${base} min-h-16 bg-blue-700 text-xl text-white active:bg-blue-800`;
export const btnOutline = `${base} min-h-14 border-2 border-stone-400 bg-white text-lg text-stone-800 active:bg-stone-100`;
export const btnDanger = `${base} min-h-14 bg-red-700 text-lg text-white active:bg-red-800`;
export const btnLink =
  'flex min-h-12 w-full items-center justify-center text-lg font-semibold text-stone-700 underline underline-offset-4 focus-visible:outline-4 focus-visible:outline-blue-500';

export const input =
  'h-14 w-full rounded-xl border-2 border-stone-300 bg-white px-4 text-lg text-stone-900 placeholder:text-stone-400 focus:border-green-700 focus:outline-none focus:ring-4 focus:ring-green-700/20';
