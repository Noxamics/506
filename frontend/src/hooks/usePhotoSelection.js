import { useCallback, useEffect, useMemo, useState } from 'react';

export function usePhotoSelection(photos) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const photoIds = useMemo(() => photos.map((photo) => photo.id), [photos]);

  useEffect(() => {
    setSelectedIds((current) => {
      const valid = new Set([...current].filter((id) => photoIds.includes(id)));
      return valid.size === current.size ? current : valid;
    });
  }, [photoIds]);

  const startSelection = useCallback(() => setSelectionMode(true), []);

  const cancelSelection = useCallback(() => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  }, []);

  const toggle = useCallback((photoId) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(photoId)) next.delete(photoId);
      else next.add(photoId);
      return next;
    });
  }, []);

  const selectPhoto = useCallback((photoId) => {
    setSelectionMode(true);
    setSelectedIds((current) => {
      if (current.has(photoId)) return current;
      const next = new Set(current);
      next.add(photoId);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedIds((current) => {
      if (current.size === photoIds.length) return new Set();
      return new Set(photoIds);
    });
  }, [photoIds]);

  const selectedPhotos = useMemo(
    () => photos.filter((photo) => selectedIds.has(photo.id)),
    [photos, selectedIds],
  );

  return {
    selectionMode,
    selectedIds,
    selectedPhotos,
    startSelection,
    cancelSelection,
    toggle,
    selectPhoto,
    selectAll,
    setSelectionMode,
  };
}
