import {
  createAlbum,
  deleteAlbum,
  getOwnedAlbum,
  listAlbums,
  updateAlbum,
} from '../services/albumService.js';
import { serializeAlbum, serializeAlbumDetail } from '../utils/serializers.js';

export async function index(req, res) {
  const { albums, featured } = await listAlbums(req.user.id);

  res.json({
    albums: albums.map(serializeAlbum),
    featured: featured ? serializeAlbum(featured) : null,
  });
}

export async function show(req, res) {
  const album = await getOwnedAlbum(req.params.albumId, req.user.id, true);
  res.json({ album: serializeAlbumDetail(album) });
}

export async function store(req, res) {
  const album = await createAlbum(req.user.id, req.body);

  res.status(201).json({
    message: 'Album berhasil dibuat.',
    album: serializeAlbumDetail(album),
  });
}

export async function update(req, res) {
  const album = await updateAlbum(req.params.albumId, req.user.id, req.body);

  res.json({
    message: 'Album berhasil diperbarui.',
    album: serializeAlbum(album),
  });
}

export async function destroy(req, res) {
  await deleteAlbum(req.params.albumId, req.user.id);

  res.json({ message: 'Album dan foto di dalamnya berhasil dihapus.' });
}
