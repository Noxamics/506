@extends('archive.layout')
@section('title', 'Beranda')
@section('content')

{{-- HERO: gelap, sinematik, kartu album berbaris miring (referensi 4) --}}
<section class="hero">
    <div class="hero-glow"></div>
    <div class="hero-copy">
        <span class="hero-badge"><span class="badge-dot"></span> Mei dan Juni <i>—</i> dua hari lahir, satu cerita</span>

        <span class="name-tag tag-her"><b>Mei</b></span>
        <span class="name-tag tag-me"><b>Juni</b></span>

        <h1>
            <span class="h1-line">Two birthdays,</span>
            <span class="h1-line h1-grad">one <em>little world.</em></span>
        </h1>
        <p class="hero-description">Lima dan enam — dua bulan lahir, satu tempat untuk menyimpan foto dan hari yang tak ingin hilang.</p>
    </div>

    @if($albums->isEmpty())
        <div class="empty-state on-dark"><span class="empty-symbol">✳</span><h3>Bab pertama kita dimulai di sini.</h3><p>Mulai dari satu album, lalu isi dengan foto yang ingin kamu simpan.</p><a class="pill-button light" href="{{ route('albums.create') }}">Buat album <span>＋</span></a></div>
    @else
        @php
            $n = $albums->count();
            $center = intdiv($n - 1, 2);
        @endphp
        <div class="fan" style="--n: {{ $n }}">
            @foreach($albums as $i => $album)
                @php $d = $i - $center; @endphp
                <a class="fan-card tone-{{ $i % 5 }} {{ $d === 0 ? 'is-center' : '' }}"
                   href="{{ route('albums.show', $album) }}"
                   style="--r: {{ $d * 6 }}deg; --y: {{ abs($d) * 22 }}px; --z: {{ 10 - abs($d) }}">
                    <div class="fan-image">
                        @if($album->cover_url)<img src="{{ $album->cover_url }}" alt="{{ $album->title }}">@else<div class="image-placeholder"><span>✳</span></div>@endif
                    </div>
                    <div class="fan-title">
                        <h3>{{ $album->title }}</h3>
                        <p>{{ $album->memory_date?->locale('id')->translatedFormat('d M Y') ?? $album->photos_count . ' foto' }}</p>
                    </div>
                    @if($d === 0)<span class="fan-open">Buka album <span>↗</span></span>@endif
                </a>
            @endforeach
        </div>
    @endif
</section>

{{-- DUA BULAN, TIGA KARTU: kartu tengah menyala (referensi 1) --}}
<section class="section-block duo-section">
    <div class="section-heading">
        <div>
            <span class="eyebrow-light"><span class="badge-dot"></span> Tentang kita</span>
            <h2>Dua bulan,<br>satu arsip kecil kita.</h2>
        </div>
        <a class="pill-button ghost" href="{{ route('albums.index') }}">Semua album <span>↗</span></a>
    </div>

    <div class="duo-grid">
        <article class="duo-card">
            <div class="duo-photo">
                @if($recentPhotos->get(0))<img src="{{ $recentPhotos->get(0)->url }}" alt="">@else<div class="image-placeholder"><span>5</span></div>@endif
            </div>
            <h3>Mei, bulan kelima</h3>
            <p>Bulan lahirmu. Awal dari semua hal yang ingin kusimpan dekat.</p>
            <a class="duo-link" href="{{ route('timeline') }}">Lihat timeline <span>→</span></a>
        </article>

        <article class="duo-card duo-hot">
            <h3>Yang sudah kita simpan</h3>
            <div class="duo-stats">
                <div><strong>{{ str_pad($albumCount, 2, '0', STR_PAD_LEFT) }}</strong><span>album</span></div>
                <div><strong>{{ str_pad($photoCount, 2, '0', STR_PAD_LEFT) }}</strong><span>momen</span></div>
            </div>
            <p>Tidak semua hal butuh alasan. Beberapa hal memang pantas disimpan.</p>
            <a class="duo-link" href="{{ route('albums.index') }}">Jelajahi album <span>→</span></a>
        </article>

        <article class="duo-card">
            <div class="duo-photo">
                @if($recentPhotos->get(1))<img src="{{ $recentPhotos->get(1)->url }}" alt="">@else<div class="image-placeholder"><span>6</span></div>@endif
            </div>
            <h3>Juni, bulan keenam</h3>
            <p>Bulan lahirku. Bulan yang akhirnya punya seseorang untuk dirayakan.</p>
            <a class="duo-link" href="{{ route('timeline') }}">Lihat timeline <span>→</span></a>
        </article>
    </div>
</section>

{{-- COLLAGE terbaru: bentuk organik + lencana berputar (referensi 2) --}}
@if($recentPhotos->isNotEmpty())
<section class="collage-section">
    <div class="collage-copy">
        <span class="eyebrow-dark"><span class="badge-dot"></span> Baru ditambahkan</span>
        <h2>Hal-hal kecil yang <br>ikut tinggal.</h2>
        <p>Potongan hari-hari terbaru dari album kita, disusun apa adanya.</p>
        <div class="collage-actions">
            <a class="pill-button dark" href="{{ route('timeline') }}">Buka timeline <span>↗</span></a>
            <a class="under-link" href="{{ route('albums.index') }}">Semua album</a>
        </div>
    </div>

    <div class="collage">
        @foreach($recentPhotos->take(4) as $k => $photo)
            <a href="{{ route('albums.show', $photo->album) }}" class="collage-tile tile-{{ $k }}" title="{{ $photo->caption ?: $photo->album->title }}">
                <img src="{{ $photo->url }}" alt="{{ $photo->caption ?? 'Kenangan' }}">
            </a>
        @endforeach
        <div class="collage-badge" aria-hidden="true">
            <svg viewBox="0 0 120 120"><defs><path id="ring" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"/></defs><text><textPath href="#ring">506 · mei &amp; juni · 506 · mei &amp; juni · </textPath></text></svg>
            <b>✳</b>
        </div>
    </div>
</section>
@endif

<section class="quote-band">
    <p>“Some days pass. Some days <em>stay.</em>”</p>
    <span class="quote-foot">— 5 &amp; 6</span>
</section>
@endsection