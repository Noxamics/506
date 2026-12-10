import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState, PageLoader } from '../components/Feedback.jsx';
import { PhotoUploadModal } from '../components/PhotoUploadModal.jsx';
import { PhotoViewer } from '../components/PhotoViewer.jsx';
import { useConfirm } from '../contexts/ConfirmContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { usePhotoSelection } from '../hooks/usePhotoSelection.js';
import { getAlbum } from '../services/albumService.js';
import { getErrorMessage, mediaUrl } from '../services/api.js';
import {
  bulkDeletePhotos,
  deletePhoto,
  downloadPhotos,
} from '../services/photoService.js';
import { formatDateLong, formatDateShort, padNumber } from '../utils/date.js';

export function AlbumShowPage() {
  const { albumId } = useParams();
  const { confirm } = useConfirm();
  const { toast } = useToast();

  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [busy, setBusy] = useState(false);

  useDocumentTitle(album?.title || 'Album');

  const photos = album?.photos || [];

  const selection = usePhotoSelection(photos);
  const {
    selectionMode,
    selectedIds,
    startSelection,
    cancelSelection,
    toggle,
    selectPhoto,
    selectAll,
  } = selection;

  const load = useCallback(
    async (withLoader = true) => {
      if (withLoader) setLoading(true);
      setError('');

      try {
        const data = await getAlbum(albumId);
        setAlbum(data);
        return data;
      } catch (requestError) {
        const message = getErrorMessage(requestError);
        if (withLoader) setError(message);
        else toast.error(message);
        return null;
      } finally {
        if (withLoader) setLoading(false);
      }
    },
    [albumId, toast],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!contextMenu) return undefined;

    function close() {
      setContextMenu(null);
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') close();
    }

    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    document.addEventListener('click', close);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [contextMenu]);

  async function handleDownload(photoIds) {
    if (!photoIds.length || busy) return;

    setBusy(true);
    try {
      await downloadPhotos(albumId, photoIds);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(photoIds) {
    if (!photoIds.length || busy) return;

    const approved = await confirm({
      eyebrow: 'HAPUS DARI KOLEKSI',
      title: (
        <>
          Hapus <em>momen ini?</em>
        </>
      ),
      message:
        photoIds.length === 1
          ? 'Foto ini akan dihapus secara permanen dari album.'
          : `${photoIds.length} foto yang dipilih akan dihapus secara permanen dari album.`,
      ok: 'Ya, hapus foto',
      danger: true,
    });

    if (!approved) return;

    setBusy(true);

    try {
      const result =
        photoIds.length === 1
          ? await deletePhoto(albumId, photoIds[0])
          : await bulkDeletePhotos(albumId, photoIds);

      toast.success(result.message);
      cancelSelection();
      setViewerIndex(null);
      await load(false);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function handleUploaded(result) {
    setUploadOpen(false);
    toast.success(result.message);
    await load(false);
  }

  function openContextMenu(event, photo) {
    event.preventDefault();

    const width = 205;
    const height = 235;
    const x = Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8));
    const y = Math.max(8, Math.min(event.clientY, window.innerHeight - height - 8));

    setContextMenu({ photo, x, y });
  }

  if (loading) return <PageLoader label="Memuat album..." />;
  if (error) return <ErrorState message={error} onRetry={() => load()} />;
  if (!album) return null;

  const allSelected = photos.length > 0 && selectedIds.size === photos.length;

  return (
    <>
      <section className="album-detail-head">
        <Link className="back-link" to="/albums">
          ← Semua album
        </Link>

        <div className="detail-title-row">
          <div>
            <span className="eyebrow dark">SATU BAB DARI CERITA KITA</span>

            <h1>
              {album.title}
              <em>.</em>
            </h1>

            <p>
              {formatDateLong(album.memoryDate) || 'Kumpulan momen'} · {photos.length} foto
            </p>
          </div>

          <div className="detail-actions">
            <button
              type="button"
              className="pill-button light"
              aria-haspopup="dialog"
              onClick={() => setUploadOpen(true)}
            >
              Tambah foto <span>＋</span>
            </button>

            <Link className="pill-button outline" to={`/albums/${album.id}/edit`}>
              Sunting album
            </Link>

            {photos.length > 0 ? (
              <>
                <button
                  type="button"
                  className="pill-button outline"
                  disabled={busy}
                  onClick={() => handleDownload(photos.map((photo) => photo.id))}
                >
                  Unduh semua
                </button>

                {!selectionMode ? (
                  <button
                    type="button"
                    className="pill-button outline"
                    onClick={startSelection}
                  >
                    Pilih foto
                  </button>
                ) : null}
              </>
            ) : null}

            {selectionMode ? (
              <button
                type="button"
                className="pill-button danger-button"
                disabled={selectedIds.size === 0 || busy}
                onClick={() => handleDelete([...selectedIds])}
              >
                Hapus <span>{selectedIds.size}</span>
              </button>
            ) : null}
          </div>
        </div>

        {album.description ? (
          <p className="album-description">{album.description}</p>
        ) : null}
      </section>

      {uploadOpen ? (
        <PhotoUploadModal
          albumId={album.id}
          onClose={() => setUploadOpen(false)}
          onUploaded={handleUploaded}
        />
      ) : null}

      <div className="gallery-heading">
        <span className="eyebrow dark">DINDING FOTO KITA</span>
        <span>{padNumber(photos.length)} FOTO</span>
      </div>

      {photos.length === 0 ? (
        <div className="empty-state compact">
          <span className="empty-symbol">✳</span>
          <h3>Album ini menunggu foto pertamanya.</h3>
          <p>Klik tombol “Tambah foto” untuk mengisinya.</p>
        </div>
      ) : (
        <>
          {selectionMode ? (
            <div className="photo-toolbar">
              <div className="photo-toolbar-info">
                <strong>{selectedIds.size} foto dipilih</strong>
                <span>Pilih foto untuk diunduh atau dihapus</span>
              </div>

              <div className="photo-toolbar-actions">
                <button
                  type="button"
                  className="text-button"
                  disabled={selectedIds.size === 0 || busy}
                  onClick={() => handleDownload([...selectedIds])}
                >
                  {selectedIds.size ? `Unduh (${selectedIds.size})` : 'Unduh'}
                </button>

                <button type="button" className="text-button" onClick={selectAll}>
                  {allSelected ? 'Batalkan semua' : 'Pilih semua'}
                </button>

                <button type="button" className="text-button" onClick={cancelSelection}>
                  Batal
                </button>
              </div>
            </div>
          ) : null}

          <div className="photo-grid">
            {photos.map((photo, index) => (
              <figure
                key={photo.id}
                className={`gallery-photo ${selectedIds.has(photo.id) ? 'is-selected' : ''}`}
                onContextMenu={(event) => openContextMenu(event, photo)}
              >
                <label className="photo-select" hidden={!selectionMode}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(photo.id)}
                    onChange={() => toggle(photo.id)}
                  />
                  <span />
                </label>

                <button
                  type="button"
                  className="photo-open"
                  aria-label="Lihat foto"
                  onClick={() => setViewerIndex(index)}
                >
                  <img
                    src={mediaUrl(photo.imagePath)}
                    alt={photo.caption || album.title}
                  />
                </button>

                <figcaption>
                  <span>
                    {photo.caption || 'Momen untuk dikenang'}
                    <small>
                      {formatDateShort(photo.takenAt || photo.createdAt) || ''}
                    </small>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}

      {contextMenu ? (
        <div
          className="photo-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              const index = photos.findIndex(
                (photo) => photo.id === contextMenu.photo.id,
              );
              setContextMenu(null);
              if (index >= 0) setViewerIndex(index);
            }}
          >
            <span>↗</span> Lihat foto
          </button>

          <button
            type="button"
            onClick={() => {
              selectPhoto(contextMenu.photo.id);
              setContextMenu(null);
            }}
          >
            <span>✓</span> Pilih foto
          </button>

          <button
            type="button"
            onClick={() => {
              const photoId = contextMenu.photo.id;
              setContextMenu(null);
              handleDownload([photoId]);
            }}
          >
            <span>↓</span> Unduh foto
          </button>

          <div className="context-divider" />

          <button
            type="button"
            className="context-danger"
            onClick={() => {
              const photoId = contextMenu.photo.id;
              setContextMenu(null);
              handleDelete([photoId]);
            }}
          >
            <span>×</span> Hapus foto
          </button>
        </div>
      ) : null}

      {viewerIndex !== null && photos[viewerIndex] ? (
        <PhotoViewer
          photos={photos}
          initialIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
        />
      ) : null}
    </>
  );
}
