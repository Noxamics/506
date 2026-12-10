<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Ruang Kita — 506</title>

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/archive.css') }}">
</head>
<body class="login-page">

    <main class="login-wrapper">

        <div class="login-brand">
            <span class="brand-symbol">✳</span>
            <span>506 — ARSIP KECIL KITA</span>
        </div>

        <section class="login-card">

            <div class="login-content">

                <span class="eyebrow">
                    <span class="status-dot"></span>
                    RUANG PRIVAT UNTUK BERDUA
                </span>

                <h1>
                    Tempat untuk<br>
                    <em>kenangan kita.</em>
                </h1>

                <p class="login-description">
                    Setiap foto menyimpan cerita.
                    Setiap momen layak dikenang.
                </p>

                @if ($errors->any())
                    <div class="login-error">
                        {{ $errors->first() }}
                    </div>
                @endif

                <form method="POST"
                      action="{{ route('login.authenticate') }}"
                      class="login-form">

                    @csrf

                    <div class="form-group">
                        <label for="email">ALAMAT EMAIL</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            placeholder="Email kamu"
                            value="{{ old('email') }}"
                            required
                        >
                    </div>

                    <div class="form-group">
                        <label for="password">KATA SANDI</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            placeholder="Kata sandi kamu"
                            required
                        >
                    </div>

                    <div class="remember-row">
                        <label>
                            <input type="checkbox" name="remember" value="1">
                            Ingat perangkat ini
                        </label>
                    </div>

                    <button type="submit" class="login-button">
                        <span>Masuk ke ruang kita</span>
                        <span>↗</span>
                    </button>

                </form>

                <div class="login-footer">
                    <span>DIBUAT DARI MOMEN KECIL</span>
                    <span>SEJAK 2026</span>
                </div>

            </div>

            <div class="login-decoration">
                <div class="decoration-circle circle-one"></div>
                <div class="decoration-circle circle-two"></div>

                <div class="decoration-text">
                    <span>01 — KOLEKSI KITA</span>
                    <h2>
                        Bukan sekadar<br>
                        foto, tapi<br>
                        <em>potongan waktu.</em>
                    </h2>
                    <span>CERITA KITA, DI SETIAP BINGKAI.</span>
                </div>

                <div class="decoration-number">506</div>
            </div>

        </section>

        <div class="login-bottom">
            <span>RUANG KECIL, HANYA UNTUK KITA.</span>
            <span>ARSIP PRIVAT © 2026</span>
        </div>

    </main>

</body>
</html>
