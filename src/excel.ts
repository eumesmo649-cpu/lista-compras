import type { SavedItem } from './db';

const two = (n: number) => String(n).padStart(2, '0');

/** 03-11-2026 */
export function fileDate(d: Date): string {
  return `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`;
}

/**
 * Gera e baixa um arquivo .xlsx de verdade com duas colunas (Produto, Quantidade).
 * A quantidade fica exatamente como foi digitada (texto, nunca convertida em número).
 */
export async function exportToExcel(items: SavedItem[], date: Date = new Date()): Promise<void> {
  // Carrega a biblioteca só na hora de exportar (deixa a abertura do app mais rápida)
  const XLSX = await import('xlsx');

  const header = ['Produto', 'Quantidade'];
  const rows = items.map((i) => [i.name, i.qty]);

  const sheet = XLSX.utils.aoa_to_sheet([header, ...rows]);

  // Largura de cada coluna conforme o conteúdo
  const width = (col: number) =>
    Math.min(60, Math.max(header[col].length, ...rows.map((r) => r[col].length)) + 3);
  sheet['!cols'] = [{ wch: width(0) }, { wch: width(1) }];

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Compras');
  XLSX.writeFile(book, `compras_cereais_${fileDate(date)}.xlsx`, { bookType: 'xlsx', compression: true });
}
