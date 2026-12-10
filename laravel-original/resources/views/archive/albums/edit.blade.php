@extends('archive.layout')
@section('title', 'Sunting album')
@section('content')
<section class="page-intro narrow"><span class="eyebrow dark">UBAH CERITA</span><h1>Sunting <em>bab ini.</em></h1><p>Perbarui cerita album ini.</p></section>
<form method="POST" action="{{ route('albums.update', $album) }}" novalidate
      data-confirm="Perubahan pada album ini akan disimpan."
      data-confirm-title="Simpan <em>perubahan?</em>"
      data-confirm-eyebrow="SIMPAN PERUBAHAN"
      data-confirm-ok="Simpan perubahan">@csrf @method('PUT') @include('archive.albums._form', ['submitLabel' => 'Simpan perubahan'])</form>
@endsection
