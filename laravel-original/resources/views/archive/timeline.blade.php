@extends('archive.layout')
@section('title', 'Timeline')
@section('content')
<section class="page-intro"><span class="eyebrow dark">TANPA URUTAN KHUSUS</span><h1>Waktu, <em>pelan-pelan.</em></h1><p>Jejak hari-hari yang kita simpan.</p></section>
@if($photos->isEmpty())
    <div class="empty-state"><span class="empty-symbol">✳</span><h3>Timeline kita dimulai dari satu kenangan.</h3><p>Tambahkan foto ke album untuk melihatnya di sini.</p><a class="pill-button dark" href="{{ route('albums.create') }}">Buat album <span>＋</span></a></div>
@else
    @foreach($photos as $year => $items)
        <section class="timeline-year"><h2>{{ $year }}</h2><div class="photo-grid">
            @foreach($items as $photo)
                <a class="timeline-photo" href="{{ route('albums.show', $photo->album) }}"><img src="{{ $photo->url }}" alt="{{ $photo->caption ?? 'Kenangan' }}"><span>{{ $photo->caption ?: $photo->album->title }}<small>{{ $photo->taken_at?->locale('id')->translatedFormat('d M Y') ?? $photo->created_at->locale('id')->translatedFormat('d M Y') }}</small></span></a>
            @endforeach
        </div></section>
    @endforeach
@endif
@endsection
