import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function NotFoundPage() {
  useDocumentTitle('Tidak ditemukan');

  return (
    <section className="page-intro narrow" style={{ textAlign: 'center' }}>
      <span className="eyebrow dark">HALAMAN TIDAK ADA</span>
      <h1>
        Yang kamu cari <em>tidak di sini.</em>
      </h1>
      <p>Mungkin halaman ini sudah berpindah, atau tautannya tidak lagi berlaku.</p>
      <div className="form-actions" style={{ justifyContent: 'center' }}>
        <Link className="pill-button dark" to="/">
          Kembali ke beranda <span>↗</span>
        </Link>
      </div>
    </section>
  );
}
