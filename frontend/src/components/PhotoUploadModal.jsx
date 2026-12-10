import { useEffect, useRef, useState } from 'react';
import { uploadPhotos } from '../services/photoService.js';
import { getErrorMessage } from '../services/api.js';
import { MAX_FILES, validateFiles } from '../utils/validation.js';

export function PhotoUploadModal({ albumId, onClose, onUploaded }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();

    return () => {
      if (element?.open) element.close();
    };
  }, []);

  useEffect(() => {
    const list = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPreviews(list);

    return () => {
      list.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [files]);

  function addFiles(fileList) {
    const result = validateFiles(fileList, files);
    setFiles((current) => [...current, ...result.files]);
    setError(result.problems.join(' · '));
  }

  function removeFile(index) {
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setError('');
  }

  function clearFiles() {
    setFiles([]);
    setError('');
    if (input.current) input.current.value = '';
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!files.length) {
      setError('Pilih minimal satu foto.');
      return;
    }

    setError('');
    setUploading(true);
    setProgress(0);

    try {
      const result = await uploadPhotos(albumId, files, setProgress);
      onUploaded(result);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setUploading(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby="uploadTitle"
      onCancel={(event) => {
        event.preventDefault();
        if (!uploading) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current && !uploading) onClose();
      }}
    >
      <div className="modal-card">
        <button
          type="button"
          className="modal-close"
          aria-label="Tutup"
          disabled={uploading}
          onClick={onClose}
        >
          ×
        </button>

        <div className="upload-head">
          <span className="eyebrow dark">TAMBAH KE KOLEKSI</span>
          <h2 id="uploadTitle">
            Simpan satu <em>momen lagi.</em>
          </h2>
          <p>
            JPG, PNG, atau WEBP · Maksimal 10 MB per foto · Hingga {MAX_FILES} foto
            (total 60 MB) sekali unggah
          </p>
        </div>

        <form className="upload-form-dnd" onSubmit={handleSubmit} noValidate>
          <input
            ref={input}
            type="file"
            name="photos"
            id="photos"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = '';
            }}
          />

          <label
            htmlFor="photos"
            className={`dropzone ${dragOver ? 'is-over' : ''}`}
            tabIndex="0"
            onDragEnter={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragOver(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              addFiles(event.dataTransfer.files);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                input.current?.click();
              }
            }}
          >
            <span className="dz-icon">＋</span>
            <strong>Tarik foto ke sini</strong>
            <span className="dz-sub">atau klik untuk memilih dari perangkat</span>
          </label>

          {error ? (
            <p className="dz-error" role="alert">
              {error}
            </p>
          ) : null}

          {previews.length ? (
            <div className="dz-preview">
              {previews.map((preview, index) => (
                <div className="dz-item" key={`${preview.file.name}-${index}`}>
                  <img src={preview.url} alt={preview.file.name} />
                  <button
                    type="button"
                    className="dz-remove"
                    aria-label={`Hapus ${preview.file.name}`}
                    onClick={() => removeFile(index)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {files.length ? (
            <div className="dz-bar">
              <span>
                {files.length} foto siap diunggah
                {uploading ? ` · ${progress}%` : ''}
              </span>

              <div className="dz-bar-actions">
                <button
                  type="button"
                  className="text-button"
                  onClick={clearFiles}
                  disabled={uploading}
                >
                  Kosongkan
                </button>

                <button
                  className="pill-button dark"
                  type="submit"
                  disabled={uploading}
                >
                  {uploading ? 'Mengunggah...' : 'Unggah foto'} <span>↗</span>
                </button>
              </div>
            </div>
          ) : null}
        </form>
      </div>
    </dialog>
  );
}
