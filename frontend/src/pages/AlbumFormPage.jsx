import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState, PageLoader } from '../components/Feedback.jsx';
import { useConfirm } from '../contexts/ConfirmContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import {
  createAlbum,
  getAlbum,
  updateAlbum,
} from '../services/albumService.js';
import { getErrorMessage } from '../services/api.js';
import { validationMessage } from '../utils/validation.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  memoryDate: '',
  isFeatured: false,
};

export function AlbumFormPage({ mode = 'create' }) {
  const isEdit = mode === 'edit';
  useDocumentTitle(isEdit ? 'Sunting album' : 'Album baru');

  const { albumId } = useParams();
  const navigate = useNavigate();
  const formRef = useRef(null);
  const { confirm, alert } = useConfirm();
  const { toast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!isEdit) return;

    setLoading(true);
    setLoadError('');

    try {
      const album = await getAlbum(albumId);
      setForm({
        title: album.title || '',
        description: album.description || '',
        memoryDate: album.memoryDate || '',
        isFeatured: Boolean(album.isFeatured),
      });
    } catch (requestError) {
      setLoadError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [albumId, isEdit]);

  useEffect(() => {
    load();
  }, [load]);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const formElement = formRef.current;

    if (formElement && !formElement.checkValidity()) {
      await alert({
        eyebrow: 'LENGKAPI ISIAN',
        title: (
          <>
            Ada yang <em>kurang.</em>
          </>
        ),
        message: validationMessage(formElement),
        ok: 'Mengerti',
      });
      return;
    }

    const approved = await confirm(
      isEdit
        ? {
            eyebrow: 'SIMPAN PERUBAHAN',
            title: (
              <>
                Simpan <em>perubahan?</em>
              </>
            ),
            message: 'Perubahan pada album ini akan disimpan.',
            ok: 'Simpan perubahan',
          }
        : {
            eyebrow: 'SIMPAN ALBUM',
            title: (
              <>
                Simpan <em>album ini?</em>
              </>
            ),
            message: 'Album baru akan disimpan ke koleksi.',
            ok: 'Simpan album',
          },
    );

    if (!approved) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      memoryDate: form.memoryDate || null,
      isFeatured: form.isFeatured,
    };

    setSaving(true);

    try {
      const result = isEdit
        ? await updateAlbum(albumId, payload)
        : await createAlbum(payload);

      toast.success(result.message);
      navigate(`/albums/${result.album.id}`);
    } catch (requestError) {
      const message = getErrorMessage(requestError);
      setServerError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageLoader label="Memuat album..." />;

  if (loadError) {
    return <ErrorState message={loadError} onRetry={load} />;
  }

  return (
    <>
      <section className="page-intro narrow">
        <span className="eyebrow dark">{isEdit ? 'UBAH CERITA' : 'BAB BARU'}</span>
        <h1>
          {isEdit ? (
            <>
              Sunting <em>bab ini.</em>
            </>
          ) : (
            <>
              Buat <em>album.</em>
            </>
          )}
        </h1>
        <p>
          {isEdit
            ? 'Perbarui cerita album ini.'
            : 'Beri nama untuk kumpulan kecil ini.'}
        </p>
      </section>

      {serverError ? <div className="flash flash-error">{serverError}</div> : null}

      <form ref={formRef} method="POST" onSubmit={handleSubmit} noValidate>
        <div className="form-card">
          <label>
            Judul album
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={(event) => setField('title', event.target.value)}
              placeholder="mis. Sehari di tepi laut"
              required
              maxLength="120"
              data-error="Beri album ini sebuah judul."
            />
          </label>

          <label>
            Sedikit cerita
            <textarea
              name="description"
              rows="4"
              maxLength="2000"
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
              placeholder="Beberapa kata tentang album ini..."
            />
          </label>

          <label>
            Tanggal kenangan
            <input
              type="date"
              name="memoryDate"
              value={form.memoryDate}
              onChange={(event) => setField('memoryDate', event.target.value)}
            />
          </label>

          <label className="check-line">
            <input
              type="checkbox"
              name="isFeatured"
              checked={form.isFeatured}
              onChange={(event) => setField('isFeatured', event.target.checked)}
            />
            Tampilkan album ini di halaman utama
          </label>

          <div className="form-actions">
            <button className="pill-button dark" type="submit" disabled={saving}>
              {saving
                ? 'Menyimpan...'
                : isEdit
                  ? 'Simpan perubahan'
                  : 'Simpan album'}{' '}
              <span>↗</span>
            </button>
            <Link
              className="under-link"
              to={isEdit ? `/albums/${albumId}` : '/albums'}
            >
              Batal
            </Link>
          </div>
        </div>
      </form>
    </>
  );
}
