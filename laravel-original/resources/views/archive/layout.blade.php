<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', '506') · 506</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/archive.css') }}">
</head>
<body class="site-body">
    <div class="site-shell">
        <header class="topbar">
            <a class="brand" href="{{ route('home') }}" aria-label="506 — beranda"><span class="brand-mark">✳</span><span class="brand-word">506</span></a>
            <nav class="main-nav" aria-label="Menu utama">
                <a href="{{ route('home') }}" class="{{ request()->routeIs('home') ? 'active' : '' }}">Beranda</a>
                <a href="{{ route('albums.index') }}" class="{{ request()->routeIs('albums.*') ? 'active' : '' }}">Album</a>
                <a href="{{ route('timeline') }}" class="{{ request()->routeIs('timeline') ? 'active' : '' }}">Timeline</a>
            </nav>
            <div class="top-actions">
                <span class="private-label"><span></span> privat</span>
                @auth
                    <form method="POST" action="{{ route('logout') }}">@csrf<button class="top-pill" type="submit">Keluar</button></form>
                @endauth
            </div>
        </header>

        @if(session('success'))
            <div class="flash">{{ session('success') }}</div>
        @endif
        @if($errors->any())
            <div class="flash flash-error">{{ $errors->first() }}</div>
        @endif

        <main>@yield('content')</main>

        <footer class="footer">
            <span>Dibuat dari momen, disimpan dekat.</span>
            <span>506 · hanya kita berdua</span>
        </footer>
    </div>
    @include('archive.partials.confirm-modal')
    @stack('scripts')
</body>
</html>
