import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, PageLoader } from '../components/Feedback.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { getErrorMessage, mediaUrl } from '../services/api.js';
import { getTimeline } from '../services/memoryService.js';
import { formatDateShort } from '../utils/date.js';

export function TimelinePage() {
  useDocumentTitle('Timeline');

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getTimeline();
      setGroups(data.groups || []);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageLoader label="Menyusun timeline..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <>
      <section className="page-intro">
        <span className="eyebrow dark">TANPA URUTAN KHUSUS</span>
        <h1>
          Waktu, <em>pelan-pelan.</em>
        </h1>
        <p>Jejak hari-hari yang kita simpan.</p>
      </section>

      {groups.length === 0 ? (
        <div className="empty-state">
          <span className="empty-symbol">✳</span>
          <h3>Timeline kita dimulai dari satu kenangan.</h3>
          <p>Tambahkan foto ke album untuk melihatnya di sini.</p>
          <Link className="pill-button dark" to="/albums/create">
            Buat album <span>＋</span>
          </Link>
        </div>
      ) : (
        groups.map((group) => (
          <section className="timeline-year" key={group.year}>
            <h2>{group.year}</h2>

            <div className="photo-grid">
              {group.photos.map((photo) => (
                <Link
                  className="timeline-photo"
                  key={photo.id}
                  to={`/albums/${photo.albumId}`}
                >
                  <img
                    src={mediaUrl(photo.imagePath)}
                    alt={photo.caption || 'Kenangan'}
                  />
                  <span>
                    {photo.caption || photo.album?.title || 'Kenangan'}
                    <small>
                      {formatDateShort(photo.takenAt || photo.createdAt) || ''}
                    </small>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </>
  );
}
