@extends('archive.layout')
@section('title', 'Album baru')
@section('content')
<section class="page-intro narrow"><span class="eyebrow dark">BAB BARU</span><h1>Buat <em>album.</em></h1><p>Beri nama untuk kumpulan kecil ini.</p></section>
<form method="POST" action="{{ route('albums.store') }}" novalidate
      data-confirm="Album baru akan disimpan ke koleksi."
      data-confirm-title="Simpan <em>album ini?</em>"
      data-confirm-eyebrow="SIMPAN ALBUM"
      data-confirm-ok="Simpan album">@csrf @include('archive.albums._form', ['submitLabel' => 'Simpan album'])</form>
@endsection
