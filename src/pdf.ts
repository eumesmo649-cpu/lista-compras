import type { SavedItem } from './db';
import { fileDate } from './excel';

// Medidas em milímetros (folha A4 em pé)
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 15;
const GAP = 10;
const COL_W = (PAGE_W - MARGIN_X * 2 - GAP) / 2;
const TOP = 34; // onde começam os produtos
const BOTTOM = 282; // onde terminam os produtos
const BOX = 4.8; // quadradinho para marcar
const TEXT_X = BOX + 3.5;

// A fonte padrão do PDF aceita acentos do português, mas não emojis e símbolos raros.
const clean = (s: string) =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/•/g, '-')
    .replace(/[^ -~ -ÿ]/g, '')
    .trim();

/**
 * Gera e baixa um PDF (A4) com a lista em 2 colunas, com um quadradinho
 * ao lado de cada produto para riscar durante a compra.
 * A lista desce pela 1ª coluna, depois pela 2ª, e segue para a próxima folha.
 */
export async function exportToPdf(items: SavedItem[], date: Date = new Date()): Promise<void> {
  const { jsPDF } = await import('jspdf'); // só carrega quando for usar
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

  const NAME_LINE = 5.4;
  const QTY_LINE = 4.8;
  const PAD = 4.4; // espaço depois de cada produto (a linha fina fica no meio dele)

  let col = 0;
  let y = TOP;

  for (const item of items) {
    const name = clean(item.name) || '(sem nome)';
    const qty = clean(item.qty);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    const nameLines: string[] = doc.splitTextToSize(name, COL_W - TEXT_X);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11.5);
    const qtyLines: string[] = qty ? doc.splitTextToSize(qty, COL_W - TEXT_X) : [];

    const height = nameLines.length * NAME_LINE + qtyLines.length * QTY_LINE + PAD;

    // Não cabe mais nesta coluna: vai para a próxima coluna (ou para a próxima folha)
    if (y + height > BOTTOM) {
      if (col === 0) {
        col = 1;
      } else {
        doc.addPage();
        col = 0;
      }
      y = TOP;
    }

    const x = MARGIN_X + col * (COL_W + GAP);

    // Quadradinho para marcar
    doc.setDrawColor(40);
    doc.setLineWidth(0.4);
    doc.rect(x, y - 3.7, BOX, BOX);

    // Nome do produto
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text(nameLines, x + TEXT_X, y, { baseline: 'alphabetic' });

    // Quantidade
    if (qtyLines.length) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11.5);
      doc.setTextColor(60);
      doc.text(qtyLines, x + TEXT_X, y + (nameLines.length - 1) * NAME_LINE + QTY_LINE + 0.4);
    }

    // Linha fina separando os produtos
    const lineY = y + height - 5.7;
    doc.setDrawColor(205);
    doc.setLineWidth(0.2);
    doc.line(x, lineY, x + COL_W, lineY);

    y += height;
  }

  // Cabeçalho, divisória das colunas e número da página em todas as folhas
  const pages = doc.getNumberOfPages();
  const day = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
  const total = `${items.length} ${items.length === 1 ? 'produto' : 'produtos'}`;

  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);

    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('Lista de Compras', MARGIN_X, 20);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(60);
    doc.text(day, PAGE_W - MARGIN_X, 17.5, { align: 'right' });
    doc.text(total, PAGE_W - MARGIN_X, 23, { align: 'right' });

    doc.setDrawColor(40);
    doc.setLineWidth(0.6);
    doc.line(MARGIN_X, 27, PAGE_W - MARGIN_X, 27);

    doc.setDrawColor(215);
    doc.setLineWidth(0.2);
    const mid = MARGIN_X + COL_W + GAP / 2;
    doc.line(mid, TOP - 4, mid, BOTTOM);

    doc.setFontSize(10);
    doc.setTextColor(110);
    doc.text(`Página ${p} de ${pages}`, PAGE_W / 2, PAGE_H - 9, { align: 'center' });
  }

  doc.save(`lista_compras_${fileDate(date)}.pdf`);
}
