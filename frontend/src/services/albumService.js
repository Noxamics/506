import { api } from './api.js';

export async function listAlbums() {
  const { data } = await api.get('/albums');
  return data;
}

export async function getAlbum(albumId) {
  const { data } = await api.get(`/albums/${albumId}`);
  return data.album;
}

export async function createAlbum(payload) {
  const { data } = await api.post('/albums', payload);
  return data;
}

export async function updateAlbum(albumId, payload) {
  const { data } = await api.put(`/albums/${albumId}`, payload);
  return data;
}

export async function deleteAlbum(albumId) {
  const { data } = await api.delete(`/albums/${albumId}`);
  return data;
}
