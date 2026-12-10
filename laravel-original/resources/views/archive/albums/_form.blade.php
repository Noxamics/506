<div class="form-card">
    <label>Judul album <input type="text" name="title" value="{{ old('title', $album->title ?? '') }}" placeholder="mis. Sehari di tepi laut" required maxlength="120" data-error="Beri album ini sebuah judul."></label>
    <label>Sedikit cerita <textarea name="description" rows="4" maxlength="2000" placeholder="Beberapa kata tentang album ini...">{{ old('description', $album->description ?? '') }}</textarea></label>
    <label>Tanggal kenangan <input type="date" name="memory_date" value="{{ old('memory_date', isset($album) && $album->memory_date ? $album->memory_date->format('Y-m-d') : '') }}"></label>
    <label class="check-line"><input type="checkbox" name="is_featured" value="1" @checked(old('is_featured', $album->is_featured ?? false))> Tampilkan album ini di halaman utama</label>
    <div class="form-actions"><button class="pill-button dark" type="submit">{{ $submitLabel }} <span>↗</span></button><a class="under-link" href="{{ isset($album) ? route('albums.show', $album) : route('albums.index') }}">Batal</a></div>
</div>
