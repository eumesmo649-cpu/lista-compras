import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { addItem, deleteItem, loadItems, startNewPurchase, updateItem, type Item } from './db';
import { exportToExcel } from './excel';
import { exportToPdf } from './pdf';
import History from './History';
import Modal from './Modal';
import { btnBlue, btnDanger, btnDark, btnGreen, btnLink, btnOutline, input } from './ui';

type Dialog = null | { kind: 'edit'; item: Item } | { kind: 'delete'; item: Item } | { kind: 'new' };
type Toast = { text: string; error: boolean } | null;

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

const count = (n: number) => `${n} ${n === 1 ? 'produto' : 'produtos'}`;

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-base font-semibold text-stone-800">{label}</span>
      {children}
    </label>
  );
}

// Janela para corrigir um produto
function EditForm({
  item,
  onSave,
  onCancel,
}: {
  item: Item;
  onSave: (name: string, qty: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [qty, setQty] = useState(item.qty);
  const [missing, setMissing] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setMissing(true);
      nameRef.current?.focus();
      return;
    }
    onSave(name.trim(), qty.trim());
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Nome do produto">
        <input
          ref={nameRef}
          className={input}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setMissing(false);
          }}
          autoComplete="off"
          enterKeyHint="next"
        />
        {missing && <span className="mt-1 block text-base font-semibold text-red-700">Digite o nome do produto</span>}
      </Field>
      <Field label="Quantidade">
        <input
          className={input}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          autoComplete="off"
          enterKeyHint="done"
        />
      </Field>
      <div className="space-y-3 pt-1">
        <button type="submit" className={btnGreen}>
          SALVAR
        </button>
        <button type="button" className={btnOutline} onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [view, setView] = useState<'main' | 'history'>('main');
  const [toast, setToast] = useState<Toast>(null);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const qtyRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const notify = useCallback((text: string, error = false) => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, error });
    toastTimer.current = window.setTimeout(() => setToast(null), error ? 4000 : 2200);
  }, []);

  // Abre o app: carrega a lista salva no aparelho
  useEffect(() => {
    loadItems()
      .then(setItems)
      .catch(() => notify('Não foi possível abrir a lista salva neste aparelho.', true))
      .finally(() => setLoaded(true));
    // Pede ao navegador para não apagar os dados sozinho
    navigator.storage?.persist?.().catch(() => undefined);
  }, [notify]);

  // Botão "Instalar aplicativo" (só aparece quando o navegador permite instalar)
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    setInstallEvent(null);
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const n = name.trim();
    const q = qty.trim();
    if (!n) {
      notify('Digite o nome do produto', true);
      nameRef.current?.focus();
      return;
    }
    // Limpa os campos e volta o cursor para o nome já agora (mantém o teclado aberto)
    setName('');
    setQty('');
    nameRef.current?.focus();
    try {
      const item = await addItem(n, q);
      setItems((prev) => [...prev, item]);
      notify('Produto adicionado!');
    } catch {
      setName(n);
      setQty(q);
      notify('Não foi possível salvar. Tente de novo.', true);
    }
  }

  async function handleSaveEdit(item: Item, newName: string, newQty: string) {
    const updated = { ...item, name: newName, qty: newQty };
    try {
      await updateItem(updated);
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
      setDialog(null);
      notify('Produto atualizado!');
    } catch {
      notify('Não foi possível salvar. Tente de novo.', true);
    }
  }

  async function handleDelete(item: Item) {
    try {
      await deleteItem(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setDialog(null);
      notify('Produto excluído.');
    } catch {
      notify('Não foi possível excluir. Tente de novo.', true);
    }
  }

  async function handleExport() {
    if (items.length === 0) {
      notify('Adicione produtos antes de gerar o arquivo.', true);
      return;
    }
    try {
      await exportToExcel(items);
      notify('Lista exportada com sucesso!');
    } catch {
      notify('Não foi possível gerar o arquivo. Tente de novo.', true);
    }
  }

  async function handleListPdf() {
    if (items.length === 0) {
      notify('Adicione produtos antes de gerar a lista.', true);
      return;
    }
    try {
      await exportToPdf(items);
      notify('Lista pronta! Abra o arquivo para imprimir.');
    } catch {
      notify('Não foi possível gerar a lista. Tente de novo.', true);
    }
  }

  function askNewPurchase() {
    if (items.length === 0) {
      notify('A lista já está vazia.');
      return;
    }
    setDialog({ kind: 'new' });
  }

  async function handleNewPurchase(withExport: boolean) {
    try {
      if (withExport) await exportToExcel(items); // se falhar, a lista não é limpa
      await startNewPurchase();
      setItems([]);
      setDialog(null);
      notify('Nova compra iniciada!');
      nameRef.current?.focus();
    } catch {
      notify('Não foi possível concluir. A lista continua guardada.', true);
    }
  }

  const closeDialog = useCallback(() => setDialog(null), []);

  const toastView = toast && (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed top-[max(1rem,env(safe-area-inset-top))] left-1/2 z-50 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full px-5 py-3 text-center text-base font-semibold text-white shadow-lg ${
        toast.error ? 'bg-red-700' : 'bg-stone-900'
      }`}
    >
      {toast.text}
    </div>
  );

  if (view === 'history') {
    return (
      <>
        <History onBack={() => setView('main')} notify={notify} />
        {toastView}
      </>
    );
  }

  return (
    <>
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-6">
        <header className="mb-5 flex items-start justify-between gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">Lista de Compras</h1>
          {installEvent && (
            <button
              type="button"
              onClick={install}
              className="shrink-0 rounded-xl border-2 border-green-700 px-3 py-2 text-base font-bold text-green-800 active:bg-green-50"
            >
              Instalar aplicativo
            </button>
          )}
        </header>

        <form onSubmit={handleAdd} className="space-y-4 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
          <Field label="Nome do produto">
            <input
              ref={nameRef}
              className={input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  qtyRef.current?.focus();
                }
              }}
              placeholder="Ex.: Arroz 5kg"
              autoComplete="off"
              autoCapitalize="sentences"
              enterKeyHint="next"
              autoFocus
            />
          </Field>
          <Field label="Quantidade">
            <input
              ref={qtyRef}
              className={input}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="Ex.: 20 unidades"
              autoComplete="off"
              enterKeyHint="done"
            />
          </Field>
          <button type="submit" className={btnGreen}>
            + ADICIONAR PRODUTO
          </button>
        </form>

        <section className="mt-7" aria-label="Produtos cadastrados">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-bold">{count(items.length)}</h2>
            {items.length > 0 && <p className="text-sm text-stone-600">Toque no produto para editar</p>}
          </div>

          {loaded && items.length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed border-stone-300 p-5 text-center text-lg text-stone-600">
              Nenhum produto ainda. Digite o primeiro acima.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {[...items].reverse().map((item) => (
                <li
                  key={item.id}
                  className="flex items-stretch gap-1 rounded-2xl border border-stone-200 bg-white shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setDialog({ kind: 'edit', item })}
                    className="min-h-16 min-w-0 flex-1 rounded-l-2xl px-4 py-3 text-left active:bg-stone-50 focus-visible:outline-4 focus-visible:outline-blue-500"
                    aria-label={`Editar ${item.name}`}
                  >
                    <span className="block break-words text-lg font-semibold leading-snug">{item.name}</span>
                    {item.qty && <span className="mt-0.5 block break-words text-stone-600">{item.qty}</span>}
                  </button>
                  <div className="flex items-center gap-1 pr-2">
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: 'edit', item })}
                      className="flex h-12 w-12 items-center justify-center rounded-xl text-stone-700 active:bg-stone-100 focus-visible:outline-4 focus-visible:outline-blue-500"
                      aria-label={`Editar ${item.name}`}
                      title="Editar"
                    >
                      <PencilIcon />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: 'delete', item })}
                      className="flex h-12 w-12 items-center justify-center rounded-xl text-red-700 active:bg-red-50 focus-visible:outline-4 focus-visible:outline-blue-500"
                      aria-label={`Excluir ${item.name}`}
                      title="Excluir"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-7 space-y-3">
          <button type="button" className={btnBlue} onClick={handleExport}>
            GERAR ARQUIVO EXCEL
          </button>
          <button type="button" className={btnDark} onClick={handleListPdf}>
            GERAR LISTA PARA IMPRIMIR
          </button>
          <button type="button" className={btnOutline} onClick={askNewPurchase}>
            NOVA COMPRA DO MÊS
          </button>
          <button type="button" className={btnLink} onClick={() => setView('history')}>
            Compras anteriores
          </button>
        </div>
      </main>

      {dialog?.kind === 'edit' && (
        <Modal title="Corrigir produto" onClose={closeDialog}>
          <EditForm
            item={dialog.item}
            onSave={(n, q) => handleSaveEdit(dialog.item, n, q)}
            onCancel={closeDialog}
          />
        </Modal>
      )}

      {dialog?.kind === 'delete' && (
        <Modal title="Excluir este produto?" onClose={closeDialog}>
          <p className="mb-5 break-words text-lg text-stone-700">
            <strong>{dialog.item.name}</strong>
            {dialog.item.qty ? ` — ${dialog.item.qty}` : ''}
          </p>
          <div className="space-y-3">
            <button type="button" className={btnDanger} onClick={() => handleDelete(dialog.item)}>
              Sim, excluir
            </button>
            <button type="button" className={btnOutline} onClick={closeDialog}>
              Cancelar
            </button>
          </div>
        </Modal>
      )}

      {dialog?.kind === 'new' && (
        <Modal title="Deseja realmente iniciar uma nova compra?" onClose={closeDialog}>
          <p className="mb-5 text-lg text-stone-700">
            A lista atual tem {count(items.length)}. Ela fica guardada em “Compras anteriores”, e a lista
            nova começa vazia.
          </p>
          <div className="space-y-3">
            <button type="button" className={btnBlue} onClick={() => handleNewPurchase(true)}>
              Gerar Excel e iniciar nova compra
            </button>
            <button type="button" className={btnOutline} onClick={() => handleNewPurchase(false)}>
              Iniciar sem gerar o Excel
            </button>
            <button type="button" className={btnLink} onClick={closeDialog}>
              Cancelar
            </button>
          </div>
        </Modal>
      )}

      {toastView}
    </>
  );
}
