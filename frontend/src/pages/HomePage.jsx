import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageLoader, ErrorState } from '../components/Feedback.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { getErrorMessage, mediaUrl } from '../services/api.js';
import { getHome } from '../services/memoryService.js';
import { formatDateShort, padNumber } from '../utils/date.js';

export function HomePage() {
  useDocumentTitle('Beranda');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setData(await getHome());
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const albums = data?.albums || [];
  const recentPhotos = data?.recentPhotos || [];
  const albumCount = data?.albumCount || 0;
  const photoCount = data?.photoCount || 0;
  const center = Math.floor((albums.length - 1) / 2);

  return (
    <>
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-copy">
          <span className="hero-badge">
            <span className="badge-dot" /> Mei dan Juni <i>—</i> dua hari lahir, satu cerita
          </span>

          <span className="name-tag tag-her">
            <b>Mei</b>
          </span>
          <span className="name-tag tag-me">
            <b>Juni</b>
          </span>

          <h1>
            <span className="h1-line">Two birthdays,</span>
            <span className="h1-line h1-grad">
              one <em>little world.</em>
            </span>
          </h1>
          <p className="hero-description">
            Lima dan enam — dua bulan lahir, satu tempat untuk menyimpan foto dan hari
            yang tak ingin hilang.
          </p>
        </div>

        {albums.length === 0 ? (
          <div className="empty-state on-dark">
            <span className="empty-symbol">✳</span>
            <h3>Bab pertama kita dimulai di sini.</h3>
            <p>Mulai dari satu album, lalu isi dengan foto yang ingin kamu simpan.</p>
            <Link className="pill-button light" to="/albums/create">
              Buat album <span>＋</span>
            </Link>
          </div>
        ) : (
          <div className="fan" style={{ '--n': albums.length }}>
            {albums.map((album, index) => {
              const distance = index - center;
              const isCenter = distance === 0;

              return (
                <Link
                  key={album.id}
                  className={`fan-card tone-${index % 5} ${isCenter ? 'is-center' : ''}`}
                  to={`/albums/${album.id}`}
                  style={{
                    '--r': `${distance * 6}deg`,
                    '--y': `${Math.abs(distance) * 22}px`,
                    '--z': 10 - Math.abs(distance),
                  }}
                >
                  <div className="fan-image">
                    {album.coverImagePath ? (
                      <img src={mediaUrl(album.coverImagePath)} alt={album.title} />
                    ) : (
                      <div className="image-placeholder">
                        <span>✳</span>
                      </div>
                    )}
                  </div>
                  <div className="fan-title">
                    <h3>{album.title}</h3>
                    <p>
                      {formatDateShort(album.memoryDate) || `${album.photosCount} foto`}
                    </p>
                  </div>
                  {isCenter ? (
                    <span className="fan-open">
                      Buka album <span>↗</span>
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="section-block duo-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow-light">
              <span className="badge-dot" /> Tentang kita
            </span>
            <h2>
              Dua bulan,
              <br />
              satu arsip kecil kita.
            </h2>
          </div>
          <Link className="pill-button ghost" to="/albums">
            Semua album <span>↗</span>
          </Link>
        </div>

        <div className="duo-grid">
          <article className="duo-card">
            <div className="duo-photo">
              {recentPhotos[0] ? (
                <img src={mediaUrl(recentPhotos[0].imagePath)} alt="" />
              ) : (
                <div className="image-placeholder">
                  <span>5</span>
                </div>
              )}
            </div>
            <h3>Mei, bulan kelima</h3>
            <p>Bulan lahirmu. Awal dari semua hal yang ingin kusimpan dekat.</p>
            <Link className="duo-link" to="/timeline">
              Lihat timeline <span>→</span>
            </Link>
          </article>

          <article className="duo-card duo-hot">
            <h3>Yang sudah kita simpan</h3>
            <div className="duo-stats">
              <div>
                <strong>{padNumber(albumCount)}</strong>
                <span>album</span>
              </div>
              <div>
                <strong>{padNumber(photoCount)}</strong>
                <span>momen</span>
              </div>
            </div>
            <p>Tidak semua hal butuh alasan. Beberapa hal memang pantas disimpan.</p>
            <Link className="duo-link" to="/albums">
              Jelajahi album <span>→</span>
            </Link>
          </article>

          <article className="duo-card">
            <div className="duo-photo">
              {recentPhotos[1] ? (
                <img src={mediaUrl(recentPhotos[1].imagePath)} alt="" />
              ) : (
                <div className="image-placeholder">
                  <span>6</span>
                </div>
              )}
            </div>
            <h3>Juni, bulan keenam</h3>
            <p>Bulan lahirku. Bulan yang akhirnya punya seseorang untuk dirayakan.</p>
            <Link className="duo-link" to="/timeline">
              Lihat timeline <span>→</span>
            </Link>
          </article>
        </div>
      </section>

      {recentPhotos.length > 0 ? (
        <section className="collage-section">
          <div className="collage-copy">
            <span className="eyebrow-dark">
              <span className="badge-dot" /> Baru ditambahkan
            </span>
            <h2>
              Hal-hal kecil yang <br />
              ikut tinggal.
            </h2>
            <p>Potongan hari-hari terbaru dari album kita, disusun apa adanya.</p>
            <div className="collage-actions">
              <Link className="pill-button dark" to="/timeline">
                Buka timeline <span>↗</span>
              </Link>
              <Link className="under-link" to="/albums">
                Semua album
              </Link>
            </div>
          </div>

          <div className="collage">
            {recentPhotos.slice(0, 4).map((photo, index) => (
              <Link
                key={photo.id}
                to={`/albums/${photo.albumId}`}
                className={`collage-tile tile-${index}`}
                title={photo.caption || photo.album?.title || 'Kenangan'}
              >
                <img
                  src={mediaUrl(photo.imagePath)}
                  alt={photo.caption || 'Kenangan'}
                />
              </Link>
            ))}
            <div className="collage-badge" aria-hidden="true">
              <svg viewBox="0 0 120 120">
                <defs>
                  <path
                    id="ring"
                    d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"
                  />
                </defs>
                <text>
                  <textPath href="#ring">
                    506 · mei &amp; juni · 506 · mei &amp; juni ·{' '}
                  </textPath>
                </text>
              </svg>
              <b>✳</b>
            </div>
          </div>
        </section>
      ) : null}

      <section className="quote-band">
        <p>
          “Some days pass. Some days <em>stay.</em>”
        </p>
        <span className="quote-foot">— 5 &amp; 6</span>
      </section>
    </>
  );
}
