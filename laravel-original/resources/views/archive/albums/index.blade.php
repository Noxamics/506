@extends('archive.layout')
@section('title', 'Album')
@section('content')
<section class="page-intro">
    <span class="eyebrow dark">KOLEKSI KITA</span>
    <div class="page-title-row"><h1>Album <em>kita.</em></h1><a class="pill-button dark" href="{{ route('albums.create') }}">Album baru <span>＋</span></a></div>
    <p>Bab-bab kecil, disimpan di satu tempat.</p>
</section>
@if($albums->isEmpty())
    <div class="empty-state"><span class="empty-symbol">✳</span><h3>Belum ada album di sini.</h3><p>Album pertama bisa dimulai dari satu foto sederhana.</p><a class="pill-button dark" href="{{ route('albums.create') }}">Buat album <span>＋</span></a></div>
@else
    <div class="album-grid album-grid-page">
        @foreach($albums as $i => $album)
            <div class="album-item">
                <a class="album-card" href="{{ route('albums.show', $album) }}">
                    <div class="album-image">
                        @if($album->cover_url)<img src="{{ $album->cover_url }}" alt="{{ $album->title }}">@else<div class="image-placeholder"><span>✳</span></div>@endif
                        <span class="image-count">{{ str_pad($album->photos_count, 2, '0', STR_PAD_LEFT) }} FOTO</span>
                    </div>
                    <div class="album-meta"><div><h3>{{ $album->title }}</h3><p>{{ $album->memory_date?->locale('id')->translatedFormat('d M Y') ?? 'Kumpulan momen' }}</p></div><span class="arrow-circle">↗</span></div>
                </a>

                {{-- form berada di luar <a> agar HTML valid --}}
                <form class="album-delete" method="POST" action="{{ route('albums.destroy', $album) }}"
                      data-confirm="Album &quot;{{ $album->title }}&quot; beserta semua fotonya akan dihapus permanen."
                      data-confirm-title="Hapus <em>album ini?</em>"
                      data-confirm-eyebrow="HAPUS ALBUM"
                      data-confirm-ok="Ya, hapus album"
                      data-confirm-danger="true">
                    @csrf @method('DELETE')
                    <button type="submit" class="album-delete-btn" title="Hapus album" aria-label="Hapus album {{ $album->title }}">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>
                    </button>
                </form>
            </div>
        @endforeach
    </div>
@endif
@endsection