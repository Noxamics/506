import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, PageLoader } from '../components/Feedback.jsx';
import { useConfirm } from '../contexts/ConfirmContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { deleteAlbum, listAlbums } from '../services/albumService.js';
import { getErrorMessage, mediaUrl } from '../services/api.js';
import { formatDateShort, padNumber } from '../utils/date.js';

export function AlbumsPage() {
  useDocumentTitle('Album');

  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const { confirm } = useConfirm();
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await listAlbums();
      setAlbums(data.albums);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(album) {
    const approved = await confirm({
      eyebrow: 'HAPUS ALBUM',
      title: (
        <>
          Hapus <em>album ini?</em>
        </>
      ),
      message: `Album "${album.title}" beserta semua fotonya akan dihapus permanen.`,
      ok: 'Ya, hapus album',
      danger: true,
    });

    if (!approved) return;

    setDeletingId(album.id);

    try {
      await deleteAlbum(album.id);
      setAlbums((current) => current.filter((item) => item.id !== album.id));
      toast.success('Album dan foto di dalamnya berhasil dihapus.');
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <PageLoader label="Memuat album..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <>
      <section className="page-intro">
        <span className="eyebrow dark">KOLEKSI KITA</span>
        <div className="page-title-row">
          <h1>
            Album <em>kita.</em>
          </h1>
          <Link className="pill-button dark" to="/albums/create">
            Album baru <span>＋</span>
          </Link>
        </div>
        <p>Bab-bab kecil, disimpan di satu tempat.</p>
      </section>

      {albums.length === 0 ? (
        <div className="empty-state">
          <span className="empty-symbol">✳</span>
          <h3>Belum ada album di sini.</h3>
          <p>Album pertama bisa dimulai dari satu foto sederhana.</p>
          <Link className="pill-button dark" to="/albums/create">
            Buat album <span>＋</span>
          </Link>
        </div>
      ) : (
        <div className="album-grid album-grid-page">
          {albums.map((album) => (
            <div className="album-item" key={album.id}>
              <Link className="album-card" to={`/albums/${album.id}`}>
                <div className="album-image">
                  {album.coverImagePath ? (
                    <img src={mediaUrl(album.coverImagePath)} alt={album.title} />
                  ) : (
                    <div className="image-placeholder">
                      <span>✳</span>
                    </div>
                  )}
                  <span className="image-count">
                    {padNumber(album.photosCount)} FOTO
                  </span>
                </div>
                <div className="album-meta">
                  <div>
                    <h3>{album.title}</h3>
                    <p>{formatDateShort(album.memoryDate) || 'Kumpulan momen'}</p>
                  </div>
                  <span className="arrow-circle">↗</span>
                </div>
              </Link>

              <div className="album-delete">
                <button
                  type="button"
                  className="album-delete-btn"
                  title="Hapus album"
                  aria-label={`Hapus album ${album.title}`}
                  disabled={deletingId === album.id}
                  onClick={() => handleDelete(album)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="15"
                    height="15"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
