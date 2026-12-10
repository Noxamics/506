import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · 506` : 'Ruang Kita · 506';
  }, [title]);
}
