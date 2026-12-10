import { useEffect, useState } from 'react';
import { deletePurchase, loadHistory, type Purchase } from './db';
import { exportToExcel } from './excel';
import { exportToPdf } from './pdf';
import Modal from './Modal';
import { btnBlue, btnDanger, btnDark, btnOutline, btnLink } from './ui';

const longDate = (ms: number) =>
  new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

const count = (n: number) => `${n} ${n === 1 ? 'produto' : 'produtos'}`;

// Compras anteriores: ver a lista de cada mês e gerar o Excel de novo.
export default function History({
  onBack,
  notify,
}: {
  onBack: () => void;
  notify: (text: string, error?: boolean) => void;
}) {
  const [purchases, setPurchases] = useState<Purchase[] | null>(null);
  const [open, setOpen] = useState<Purchase | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    loadHistory()
      .then(setPurchases)
      .catch(() => {
        setPurchases([]);
        notify('Não foi possível abrir as compras anteriores.', true);
      });
  }, [notify]);

  async function exportAgain(p: Purchase) {
    try {
      await exportToExcel(p.items, new Date(p.date));
      notify('Lista exportada com sucesso!');
    } catch {
      notify('Não foi possível gerar o arquivo. Tente de novo.', true);
    }
  }

  async function listAgain(p: Purchase) {
    try {
      await exportToPdf(p.items, new Date(p.date));
      notify('Lista pronta! Abra o arquivo para imprimir.');
    } catch {
      notify('Não foi possível gerar a lista. Tente de novo.', true);
    }
  }

  async function remove(p: Purchase) {
    try {
      await deletePurchase(p.id);
      setPurchases((prev) => (prev ?? []).filter((x) => x.id !== p.id));
      setOpen(null);
      setConfirmDelete(false);
      notify('Compra apagada.');
    } catch {
      notify('Não foi possível apagar. Tente de novo.', true);
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-6">
      <button
        type="button"
        onClick={open ? () => setOpen(null) : onBack}
        className="mb-4 flex min-h-12 items-center gap-2 text-lg font-semibold text-stone-700 focus-visible:outline-4 focus-visible:outline-blue-500"
      >
        <span aria-hidden="true" className="text-2xl leading-none">←</span> Voltar
      </button>

      {!open && (
        <>
          <h1 className="text-3xl font-extrabold tracking-tight">Compras anteriores</h1>
          {purchases === null ? null : purchases.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-white p-5 text-lg text-stone-600">
              Ainda não há compras guardadas. Quando você iniciar uma nova compra do mês, a lista
              anterior aparece aqui.
            </p>
          ) : (
            <ul className="mt-5 space-y-3">
              {purchases.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setOpen(p)}
                    className="flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-left shadow-sm active:bg-stone-50 focus-visible:outline-4 focus-visible:outline-blue-500"
                  >
                    <span className="text-lg font-semibold">{longDate(p.date)}</span>
                    <span className="shrink-0 text-stone-600">{count(p.items.length)} ›</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {open && (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight">Compra de {longDate(open.date)}</h1>
          <p className="mt-1 text-stone-600">{count(open.items.length)}</p>

          <ul className="mt-4 divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white">
            {open.items.map((it, i) => (
              <li key={i} className="px-4 py-3">
                <p className="break-words text-lg font-semibold">{it.name}</p>
                {it.qty && <p className="break-words text-stone-600">{it.qty}</p>}
              </li>
            ))}
          </ul>

          <div className="mt-6 space-y-3">
            <button type="button" className={btnBlue} onClick={() => exportAgain(open)}>
              GERAR ARQUIVO EXCEL
            </button>
            <button type="button" className={btnDark} onClick={() => listAgain(open)}>
              GERAR LISTA PARA IMPRIMIR
            </button>
            <button type="button" className={btnLink} onClick={() => setConfirmDelete(true)}>
              Apagar esta compra
            </button>
          </div>
        </>
      )}

      {open && confirmDelete && (
        <Modal title="Apagar esta compra?" onClose={() => setConfirmDelete(false)}>
          <p className="mb-5 text-lg text-stone-700">
            A lista de {longDate(open.date)} será apagada e não poderá ser recuperada.
          </p>
          <div className="space-y-3">
            <button type="button" className={btnDanger} onClick={() => remove(open)}>
              Sim, apagar
            </button>
            <button type="button" className={btnOutline} onClick={() => setConfirmDelete(false)}>
              Cancelar
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
