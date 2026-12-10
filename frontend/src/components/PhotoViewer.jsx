import { useEffect, useRef, useState } from 'react';
import { mediaUrl } from '../services/api.js';
import { formatDateShort } from '../utils/date.js';

export function PhotoViewer({ photos, initialIndex = 0, onClose }) {
  const dialog = useRef(null);
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);

  const photo = photos[index];

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();

    return () => {
      if (element?.open) element.close();
    };
  }, []);

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  });

  function move(direction) {
    if (!photos.length) return;
    setIndex((current) => (current + direction + photos.length) % photos.length);
    setZoom(1);
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await dialog.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      /* fullscreen dapat ditolak browser */
    }
  }

  if (!photo) return null;

  return (
    <dialog
      ref={dialog}
      className="photo-viewer"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <button
        type="button"
        className="viewer-close"
        aria-label="Tutup"
        onClick={onClose}
      >
        ×
      </button>

      <button
        type="button"
        className="viewer-nav viewer-prev"
        aria-label="Foto sebelumnya"
        onClick={() => move(-1)}
      >
        ‹
      </button>

      <div className="viewer-content">
        <div className="viewer-image-wrap">
          <img
            id="viewerImage"
            src={mediaUrl(photo.imagePath)}
            alt={photo.caption || 'Kenangan'}
            style={{ transform: `scale(${zoom})` }}
          />
        </div>

        <div className="viewer-caption">
          <div>
            <strong>{photo.caption || 'Momen untuk dikenang'}</strong>
            <small>
              {formatDateShort(photo.takenAt || photo.createdAt) || 'Tanpa tanggal'}
            </small>
          </div>

          <div className="viewer-tools">
            <button
              type="button"
              aria-label="Perkecil"
              onClick={() => setZoom((current) => Math.max(current - 0.2, 1))}
            >
              −
            </button>

            <button
              type="button"
              aria-label="Perbesar"
              onClick={() => setZoom((current) => Math.min(current + 0.2, 3))}
            >
              ＋
            </button>

            <button
              type="button"
              aria-label="Layar penuh"
              onClick={toggleFullscreen}
            >
              ⛶
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="viewer-nav viewer-next"
        aria-label="Foto berikutnya"
        onClick={() => move(1)}
      >
        ›
      </button>

      <span className="viewer-counter">
        {index + 1} / {photos.length}
      </span>
    </dialog>
  );
}
