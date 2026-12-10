import { api, filenameFromDisposition, saveBlob } from './api.js';

export async function uploadPhotos(albumId, files, onProgress) {
  const formData = new FormData();
  files.forEach((file) => formData.append('photos', file));

  const { data } = await api.post(`/albums/${albumId}/photos`, formData, {
    onUploadProgress(event) {
      if (!onProgress || !event.total) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });

  return data;
}

export async function downloadPhotos(albumId, photoIds) {
  const response = await api.post(
    `/albums/${albumId}/photos/download`,
    { photoIds },
    { responseType: 'blob' },
  );

  const filename = filenameFromDisposition(
    response.headers['content-disposition'],
    photoIds.length > 1 ? 'album-506.zip' : 'foto-506',
  );

  saveBlob(response.data, filename);
}

export async function deletePhoto(albumId, photoId) {
  const { data } = await api.delete(`/albums/${albumId}/photos/${photoId}`);
  return data;
}

export async function bulkDeletePhotos(albumId, photoIds) {
  const { data } = await api.delete(`/albums/${albumId}/photos/bulk`, {
    data: { photoIds },
  });
  return data;
}
