import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const resolver = useRef(null);
  const dialog = useRef(null);

  const open = useCallback((options) => {
    return new Promise((resolve) => {
      resolver.current = resolve;
      setState(options);
    });
  }, []);

  const confirm = useCallback(
    (options) => open({ ...options, alertOnly: false }),
    [open],
  );

  const alert = useCallback(
    (options) => open({ ...options, alertOnly: true }),
    [open],
  );

  const close = useCallback((result) => {
    setState(null);
    if (resolver.current) {
      resolver.current(result);
      resolver.current = null;
    }
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!state || !element) return;

    if (!element.open) element.showModal();

    return () => {
      if (element.open) element.close();
    };
  }, [state]);

  const value = useMemo(() => ({ confirm, alert }), [confirm, alert]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {state ? (
        <dialog
          ref={dialog}
          className="modal confirm-modal"
          aria-labelledby="confirmTitle"
          onCancel={(event) => {
            event.preventDefault();
            close(false);
          }}
          onClick={(event) => {
            if (event.target === dialog.current) close(false);
          }}
        >
          <div className="modal-card">
            <button
              type="button"
              className="modal-close"
              aria-label="Tutup"
              onClick={() => close(false)}
            >
              ×
            </button>

            <span className="eyebrow dark">
              {state.eyebrow || (state.alertOnly ? 'PERHATIAN' : 'KONFIRMASI')}
            </span>

            <h2 id="confirmTitle">{state.title || 'Yakin?'}</h2>

            <p>{state.message}</p>

            <div className="delete-modal-actions">
              {!state.alertOnly ? (
                <button
                  type="button"
                  className="pill-button outline"
                  onClick={() => close(false)}
                >
                  Batal
                </button>
              ) : null}

              <button
                type="button"
                className={`pill-button ${
                  !state.alertOnly && state.danger ? 'danger-button' : 'light'
                }`}
                onClick={() => close(true)}
              >
                {state.ok || (state.alertOnly ? 'Mengerti' : 'Ya, lanjutkan')}
              </button>
            </div>
          </div>
        </dialog>
      ) : null}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm harus digunakan di dalam ConfirmProvider.');
  return context;
}
