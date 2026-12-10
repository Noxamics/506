
@extends('archive.layout')

@section('title', $album->title)

@section('content')

{{-- ==========================================
     ALBUM HEADER
========================================== --}}
<section class="album-detail-head">
    <a class="back-link" href="{{ route('albums.index') }}">← Semua album</a>

    <div class="detail-title-row">
        <div>
            <span class="eyebrow dark">SATU BAB DARI CERITA KITA</span>

            <h1>{{ $album->title }}<em>.</em></h1>

            <p>
                {{ $album->memory_date?->locale('id')->translatedFormat('d F Y') ?? 'Kumpulan momen' }}
                · {{ $album->photos->count() }} foto
            </p>
        </div>

        <div class="detail-actions">
            <button type="button"
                    class="pill-button light"
                    id="openUpload"
                    aria-haspopup="dialog">
                Tambah foto <span>＋</span>
            </button>

            <a class="pill-button outline" href="{{ route('albums.edit', $album) }}">
                Sunting album
            </a>

            @if($album->photos->isNotEmpty())
                <button type="button"
                        class="pill-button outline"
                        id="downloadAlbum">
                    Unduh semua
                </button>

                <button type="button"
                        class="pill-button outline"
                        id="startSelection">
                    Pilih foto
                </button>
            @endif

            {{-- HAPUS FOTO TERPILIH --}}
            <button type="button"
                    class="pill-button danger-button"
                    id="openDeleteSelected"
                    hidden
                    disabled>
                Hapus
                <span id="deleteSelectedCount">0</span>
            </button>
        </div>
    </div>

    @if($album->description)
        <p class="album-description">{{ $album->description }}</p>
    @endif
</section>


{{-- ==========================================
     UPLOAD PHOTO MODAL
========================================== --}}
<dialog class="modal" id="uploadModal" aria-labelledby="uploadTitle">
    <div class="modal-card">

        <button type="button"
                class="modal-close"
                id="closeUpload"
                aria-label="Tutup">
            ×
        </button>

        <div class="upload-head">
            <span class="eyebrow dark">TAMBAH KE KOLEKSI</span>

            <h2 id="uploadTitle">
                Simpan satu <em>momen lagi.</em>
            </h2>

            <p>
                JPG, PNG, atau WEBP · Maksimal 10 MB per foto
                · Hingga 30 foto sekali unggah
            </p>
        </div>

        <form method="POST"
              action="{{ route('albums.photos.store', $album) }}"
              enctype="multipart/form-data"
              class="upload-form-dnd"
              novalidate
              id="uploadForm">

            @csrf

            <input type="file"
                   name="photos[]"
                   id="photos"
                   accept="image/jpeg,image/png,image/webp"
                   multiple
                   required>

            <label for="photos"
                   class="dropzone"
                   id="dropzone"
                   tabindex="0">

                <span class="dz-icon">＋</span>
                <strong>Tarik foto ke sini</strong>

                <span class="dz-sub">
                    atau klik untuk memilih dari perangkat
                </span>
            </label>

            <p class="dz-error" id="dzError" role="alert" hidden></p>

            <div class="dz-preview" id="dzPreview" hidden></div>

            <div class="dz-bar" id="dzBar" hidden>
                <span id="dzCount"></span>

                <div class="dz-bar-actions">
                    <button type="button"
                            class="text-button"
                            id="dzClear">
                        Kosongkan
                    </button>

                    <button class="pill-button dark"
                            type="submit"
                            id="dzSubmit">
                        Unggah foto <span>↗</span>
                    </button>
                </div>
            </div>
        </form>
    </div>
</dialog>


{{-- ==========================================
     PHOTO GALLERY HEADING
========================================== --}}
<div class="gallery-heading">
    <span class="eyebrow dark">DINDING FOTO KITA</span>

    <span>
        {{ str_pad($album->photos->count(), 2, '0', STR_PAD_LEFT) }}
        FOTO
    </span>
</div>


@if($album->photos->isEmpty())

    <div class="empty-state compact">
        <span class="empty-symbol">✳</span>

        <h3>Album ini menunggu foto pertamanya.</h3>

        <p>Klik tombol “Tambah foto” untuk mengisinya.</p>
    </div>

@else

    {{-- ==========================================
         PHOTO TOOLBAR
    ========================================== --}}
    <div class="photo-toolbar" id="photoToolbar" hidden>

        <div class="photo-toolbar-info">
            <strong id="selectedCount">0 foto dipilih</strong>

            <span>
                Pilih foto untuk diunduh atau dihapus
            </span>
        </div>

        <div class="photo-toolbar-actions">

            <button type="button"
                    class="text-button"
                    id="downloadSelected"
                    disabled>
                Unduh
            </button>

            <button type="button"
                    class="text-button"
                    id="selectAllPhotos">
                Pilih semua
            </button>

            <button type="button"
                    class="text-button"
                    id="cancelSelection"
                    hidden>
                Batal
            </button>
        </div>
    </div>


    {{-- ==========================================
         PHOTO GRID
    ========================================== --}}
    <form id="bulkDeleteForm"
          method="POST"
          action="{{ route('albums.photos.bulk-destroy', $album) }}">

        @csrf
        @method('DELETE')

        <div class="photo-grid">

            @foreach($album->photos as $photo)

                <figure class="gallery-photo"
                        data-photo-id="{{ $photo->id }}"
                        data-photo-url="{{ $photo->url }}"
                        data-photo-caption="{{ $photo->caption ?? 'Momen untuk dikenang' }}"
                        data-photo-date="{{ $photo->taken_at?->locale('id')->translatedFormat('d M Y') ?? $photo->created_at->locale('id')->translatedFormat('d M Y') }}">

                    {{-- CHECKBOX PILIH FOTO --}}
                    <label class="photo-select" hidden>
                        <input type="checkbox"
                               name="photo_ids[]"
                               value="{{ $photo->id }}">

                        <span></span>
                    </label>

{{-- FOTO --}}
                    <button type="button"
                            class="photo-open"
                            aria-label="Lihat foto">

                        <img src="{{ $photo->url }}"
                             alt="{{ $photo->caption ?? $album->title }}">
                    </button>


                    {{-- CAPTION --}}
                    <figcaption>
                        <span>
                            {{ $photo->caption ?: 'Momen untuk dikenang' }}

                            <small>
                                {{ $photo->taken_at?->locale('id')->translatedFormat('d M Y') ?? $photo->created_at->locale('id')->translatedFormat('d M Y') }}
                            </small>
                        </span>
                    </figcaption>

                </figure>

            @endforeach

        </div>
    </form>

    <form id="bulkDownloadForm"
          method="POST"
          action="{{ route('albums.photos.download', $album) }}"
          hidden>
        @csrf
    </form>

@endif


{{-- ==========================================
     PHOTO CONTEXT MENU
========================================== --}}
<div class="photo-context-menu"
     id="photoContextMenu"
     hidden>

    <button type="button" data-action="view">
        <span>↗</span> Lihat foto
    </button>

    <button type="button" data-action="select">
        <span>✓</span> Pilih foto
    </button>

    <button type="button" data-action="download">
        <span>↓</span> Unduh foto
    </button>

    <div class="context-divider"></div>

    <button type="button"
            class="context-danger"
            data-action="delete">
        <span>×</span> Hapus foto
    </button>

</div>

<style>
    /* Context menu: hanya tampil setelah klik kanan pada foto */
    .photo-context-menu[hidden] {
        display: none !important;
    }

    .photo-context-menu {
        position: fixed;
        z-index: 99999;
        display: flex;
        flex-direction: column;
        width: 205px;
        padding: 7px;
        background: #1b2633;
        border: 1px solid rgba(255, 255, 255, .12);
        border-radius: 12px;
        box-shadow: 0 14px 38px rgba(0, 0, 0, .42);
    }

    .photo-context-menu button {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 11px 12px;
        border: 0;
        border-radius: 7px;
        background: transparent;
        color: #e8edf3;
        font: inherit;
        font-size: 13px;
        text-align: left;
        cursor: pointer;
    }

    .photo-context-menu button:hover {
        background: rgba(255, 255, 255, .09);
    }

    .photo-context-menu button span {
        display: inline-flex;
        width: 17px;
        justify-content: center;
        flex-shrink: 0;
    }

    .photo-context-menu .context-danger {
        color: #ff8585;
    }

    .photo-context-menu .context-divider {
        height: 1px;
        margin: 5px 0;
        background: rgba(255, 255, 255, .12);
    }
</style>


{{-- ==========================================
     PHOTO VIEWER
========================================== --}}
<dialog class="photo-viewer" id="photoViewer">

    <button type="button"
            class="viewer-close"
            id="closeViewer"
            aria-label="Tutup">
        ×
    </button>

    <button type="button"
            class="viewer-nav viewer-prev"
            id="viewerPrev"
            aria-label="Foto sebelumnya">
        ‹
    </button>

    <div class="viewer-content">

        <div class="viewer-image-wrap">
            <img id="viewerImage" src="" alt="">
        </div>

        <div class="viewer-caption">

            <div>
                <strong id="viewerCaption"></strong>
                <small id="viewerDate"></small>
            </div>

            <div class="viewer-tools">

                <button type="button"
                        id="zoomOut"
                        aria-label="Perkecil">
                    −
                </button>

                <button type="button"
                        id="zoomIn"
                        aria-label="Perbesar">
                    ＋
                </button>

                <button type="button"
                        id="viewerFullscreen"
                        aria-label="Layar penuh">
                    ⛶
                </button>

            </div>
        </div>

    </div>

    <button type="button"
            class="viewer-nav viewer-next"
            id="viewerNext"
            aria-label="Foto berikutnya">
        ›
    </button>

    <span class="viewer-counter" id="viewerCounter"></span>

</dialog>


{{-- ==========================================
     DELETE PHOTO CONFIRMATION MODAL
========================================== --}}
<dialog class="modal delete-photo-modal"
        id="deletePhotoModal">

    <div class="modal-card">

        <button type="button"
                class="modal-close"
                id="closeDeleteModal"
                aria-label="Tutup">
            ×
        </button>

        <span class="eyebrow dark">
            HAPUS DARI KOLEKSI
        </span>

        <h2>
            Hapus <em>momen ini?</em>
        </h2>

        <p id="deletePhotoMessage">
            Foto yang dipilih akan dihapus dari album ini.
        </p>

        <div class="delete-modal-actions">

            <button type="button"
                    class="pill-button outline"
                    id="cancelDelete">
                Batal
            </button>

            <button type="submit"
                    form="bulkDeleteForm"
                    class="pill-button danger-button"
                    id="confirmDelete">
                Ya, hapus foto
            </button>

        </div>

    </div>
</dialog>

@endsection


@push('scripts')
<script>
(function () {

    /* ==========================================
       UPLOAD PHOTO
    ========================================== */

    const MAX_FILES = 30;
    const MAX_SIZE = 10 * 1024 * 1024;

    const TYPES = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    const uploadModal = document.getElementById('uploadModal');
    const openUpload = document.getElementById('openUpload');
    const closeUpload = document.getElementById('closeUpload');

    const uploadForm = document.getElementById('uploadForm');
    const input = document.getElementById('photos');
    const zone = document.getElementById('dropzone');

    const preview = document.getElementById('dzPreview');
    const bar = document.getElementById('dzBar');
    const count = document.getElementById('dzCount');
    const errorBox = document.getElementById('dzError');

    const submitUpload = document.getElementById('dzSubmit');
    const clearBtn = document.getElementById('dzClear');

    let files = [];


    if (uploadModal && openUpload) {

        openUpload.addEventListener('click', () => {
            uploadModal.showModal();
        });

        closeUpload.addEventListener('click', () => {
            uploadModal.close();
        });

        uploadModal.addEventListener('click', event => {
            if (event.target === uploadModal) {
                uploadModal.close();
            }
        });

    }


    function showUploadError(message) {
        errorBox.textContent = message || '';
        errorBox.hidden = !message;
    }


    function syncFiles() {
        const dataTransfer = new DataTransfer();

        files.forEach(file => {
            dataTransfer.items.add(file);
        });

        input.files = dataTransfer.files;

        renderPreview();
    }


    function renderPreview() {

        preview.innerHTML = '';

        files.forEach((file, index) => {

            const item = document.createElement('div');
            item.className = 'dz-item';

            const img = document.createElement('img');

            const objectUrl = URL.createObjectURL(file);

            img.alt = file.name;
            img.src = objectUrl;

            img.onload = () => {
                URL.revokeObjectURL(objectUrl);
            };

            const remove = document.createElement('button');

            remove.type = 'button';
            remove.className = 'dz-remove';
            remove.setAttribute('aria-label', 'Hapus ' + file.name);
            remove.textContent = '×';

            remove.addEventListener('click', () => {
                files.splice(index, 1);
                syncFiles();
            });

            item.append(img, remove);

            preview.append(item);

        });

        const hasFiles = files.length > 0;

        preview.hidden = !hasFiles;
        bar.hidden = !hasFiles;

        count.textContent = files.length + ' foto siap diunggah';

    }


    function addFiles(fileList) {

        const problems = [];

        Array.from(fileList).forEach(file => {

            if (!TYPES.includes(file.type)) {
                problems.push(file.name + ' bukan JPG/PNG/WEBP');
                return;
            }

            if (file.size > MAX_SIZE) {
                problems.push(file.name + ' lebih dari 10 MB');
                return;
            }

            const duplicate = files.some(existing =>
                existing.name === file.name &&
                existing.size === file.size &&
                existing.lastModified === file.lastModified
            );

            if (duplicate) return;

            if (files.length >= MAX_FILES) {
                problems.push('Maksimal ' + MAX_FILES + ' foto sekali unggah');
                return;
            }

            files.push(file);

        });

        showUploadError(
            problems.length
                ? [...new Set(problems)].join(' · ')
                : ''
        );

        syncFiles();

    }


    if (input) {

        input.addEventListener('change', () => {
            addFiles(input.files);
        });

    }


    if (zone) {

        ['dragenter', 'dragover'].forEach(eventName => {

            zone.addEventListener(eventName, event => {
                event.preventDefault();
                zone.classList.add('is-over');
            });

        });


        ['dragleave', 'drop'].forEach(eventName => {

            zone.addEventListener(eventName, event => {
                event.preventDefault();
                zone.classList.remove('is-over');
            });

        });


        zone.addEventListener('drop', event => {

            if (event.dataTransfer) {
                addFiles(event.dataTransfer.files);
            }

        });


        zone.addEventListener('keydown', event => {

            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                input.click();
            }

        });

    }


    ['dragover', 'drop'].forEach(eventName => {

        window.addEventListener(eventName, event => {

            if (zone && !zone.contains(event.target)) {
                event.preventDefault();
            }

        });

    });


    if (clearBtn) {

        clearBtn.addEventListener('click', () => {

            files = [];

            showUploadError('');

            syncFiles();

        });

    }


    if (uploadForm) {

        uploadForm.addEventListener('submit', event => {

            if (!files.length) {

                event.preventDefault();

                showUploadError('Pilih minimal satu foto.');

                return;

            }

            submitUpload.disabled = true;
            submitUpload.textContent = 'Mengunggah…';

        });

    }



    /* ==========================================
       PHOTO GALLERY
    ========================================== */

    const gallery = document.querySelector('.photo-grid');

    const photoCards = [
        ...document.querySelectorAll('.gallery-photo')
    ];

    if (!gallery || !photoCards.length) return;


    const contextMenu = document.getElementById('photoContextMenu');

    const photoToolbar = document.getElementById('photoToolbar');
    let selectionMode = false;

    const selectedCount = document.getElementById('selectedCount');
    const deleteSelectedCount = document.getElementById('deleteSelectedCount');

    const selectAllBtn = document.getElementById('selectAllPhotos');
    const cancelSelectionBtn = document.getElementById('cancelSelection');
    const deleteSelectedBtn = document.getElementById('openDeleteSelected');

    const bulkDeleteForm = document.getElementById('bulkDeleteForm');
    const bulkDownloadForm = document.getElementById('bulkDownloadForm');

    const downloadSelectedBtn = document.getElementById('downloadSelected');
    const downloadAlbumBtn = document.getElementById('downloadAlbum');
    const startSelectionBtn = document.getElementById('startSelection');

    const deleteModal = document.getElementById('deletePhotoModal');
    const deleteMessage = document.getElementById('deletePhotoMessage');
    const confirmDelete = document.getElementById('confirmDelete');

    const viewer = document.getElementById('photoViewer');
    const viewerImage = document.getElementById('viewerImage');
    const viewerCaption = document.getElementById('viewerCaption');
    const viewerDate = document.getElementById('viewerDate');
    const viewerCounter = document.getElementById('viewerCounter');


    let activeCard = null;
    let currentViewerIndex = 0;
    let zoomLevel = 1;


    function getCheckbox(card) {
        return card.querySelector('input[type="checkbox"]');
    }


    function getSelectedCards() {
        return photoCards.filter(card => getCheckbox(card).checked);
    }


    function downloadPhotos(cards) {

        if (!cards.length || !bulkDownloadForm) return;

        bulkDownloadForm
            .querySelectorAll('input[name="photo_ids[]"]')
            .forEach(input => input.remove());

        cards.forEach(card => {

            const input = document.createElement('input');

            input.type = 'hidden';
            input.name = 'photo_ids[]';
            input.value = card.dataset.photoId;

            bulkDownloadForm.appendChild(input);

        });

        bulkDownloadForm.submit();

    }


    /* ==========================================
       MULTI SELECT
    ========================================== */

    function updateSelection() {

        const selected = getSelectedCards();
        const total = selected.length;

        selectedCount.textContent = total + ' foto dipilih';

        photoToolbar.hidden = !selectionMode;

        photoCards.forEach(card => {
            const selector = card.querySelector('.photo-select');
            if (selector) selector.hidden = !selectionMode;
        });

        deleteSelectedCount.textContent = total;

        deleteSelectedBtn.hidden = !selectionMode;
        deleteSelectedBtn.disabled = total === 0;

        if (downloadSelectedBtn) {
            downloadSelectedBtn.disabled = total === 0;
            downloadSelectedBtn.textContent = total
                ? 'Unduh (' + total + ')'
                : 'Unduh';
        }

        if (startSelectionBtn) {
            startSelectionBtn.hidden = selectionMode;
        }

        cancelSelectionBtn.hidden = !selectionMode;

        selectAllBtn.textContent =
            total === photoCards.length
                ? 'Batalkan semua'
                : 'Pilih semua';

        photoCards.forEach(card => {

            card.classList.toggle(
                'is-selected',
                getCheckbox(card).checked
            );

        });

    }


    photoCards.forEach(card => {

        const checkbox = getCheckbox(card);

        checkbox.addEventListener('change', updateSelection);


        // Klik kanan
        card.addEventListener('contextmenu', event => {

            event.preventDefault();

            openContextMenu(
                card,
                event.clientX,
                event.clientY
            );

        });

// Klik foto untuk membuka viewer
        card.querySelector('.photo-open')
            .addEventListener('click', () => {

                openViewer(photoCards.indexOf(card));

            });

    });


    selectAllBtn.addEventListener('click', () => {

        const allSelected =
            getSelectedCards().length === photoCards.length;

        photoCards.forEach(card => {

            getCheckbox(card).checked = !allSelected;

        });

        updateSelection();

    });


    cancelSelectionBtn.addEventListener('click', () => {

        photoCards.forEach(card => {
            getCheckbox(card).checked = false;
        });

        selectionMode = false;
        updateSelection();

    });



    /* ==========================================
       CONTEXT MENU
    ========================================== */

    function openContextMenu(card, x, y) {

        activeCard = card;

        contextMenu.hidden = false;

        const menuWidth = contextMenu.offsetWidth;
        const menuHeight = contextMenu.offsetHeight;

        const left = Math.max(
            8,
            Math.min(x, window.innerWidth - menuWidth - 8)
        );

        const top = Math.max(
            8,
            Math.min(y, window.innerHeight - menuHeight - 8)
        );

        contextMenu.style.left = left + 'px';
        contextMenu.style.top = top + 'px';

    }


    function closeContextMenu() {

        contextMenu.hidden = true;

        activeCard = null;

    }


    contextMenu.addEventListener('click', event => {

        const button = event.target.closest('[data-action]');

        if (!button || !activeCard) return;

        const action = button.dataset.action;

        const card = activeCard;

        const index = photoCards.indexOf(card);

        closeContextMenu();


        if (action === 'view') {

            openViewer(index);

        }


        if (action === 'select') {

            selectionMode = true;

            const checkbox = getCheckbox(card);

            checkbox.checked = true;

            updateSelection();

        }


        if (action === 'download') {

            downloadPhotos([card]);

        }


        if (action === 'delete') {

            getCheckbox(card).checked = true;

            updateSelection();

            openDeleteConfirmation();

        }

    });


    document.addEventListener('click', event => {

        if (!contextMenu.contains(event.target)) {
            closeContextMenu();
        }

    });


    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            closeContextMenu();
        }
    });


    window.addEventListener('scroll', closeContextMenu, true);

    window.addEventListener('resize', closeContextMenu);



    /* ==========================================
       DELETE PHOTO MODAL
    ========================================== */

    function openDeleteConfirmation() {

        const total = getSelectedCards().length;

        if (!total) return;

        deleteMessage.textContent =
            total === 1
                ? 'Foto ini akan dihapus secara permanen dari album.'
                : total + ' foto yang dipilih akan dihapus secara permanen dari album.';

        confirmDelete.textContent = 'Ya, hapus foto';

        confirmDelete.disabled = false;

        deleteModal.showModal();

    }


    deleteSelectedBtn.addEventListener('click', openDeleteConfirmation);


    if (downloadSelectedBtn) {

        downloadSelectedBtn.addEventListener('click', () => {

            downloadPhotos(getSelectedCards());

        });

    }


    if (downloadAlbumBtn) {

        downloadAlbumBtn.addEventListener('click', () => {

            downloadPhotos(photoCards);

        });

    }


    if (startSelectionBtn) {

        startSelectionBtn.addEventListener('click', () => {

            selectionMode = true;

            updateSelection();

        });

    }


    document.getElementById('closeDeleteModal')
        .addEventListener('click', () => {
            deleteModal.close();
        });


    document.getElementById('cancelDelete')
        .addEventListener('click', () => {
            deleteModal.close();
        });


    deleteModal.addEventListener('click', event => {

        if (event.target === deleteModal) {
            deleteModal.close();
        }

    });


    bulkDeleteForm.addEventListener('submit', event => {

        if (!getSelectedCards().length) {

            event.preventDefault();

            deleteModal.close();

            return;

        }

        confirmDelete.disabled = true;

        confirmDelete.textContent = 'Menghapus...';

    });



    /* ==========================================
       PHOTO VIEWER
    ========================================== */

    function openViewer(index) {

        currentViewerIndex = index;

        zoomLevel = 1;

        renderViewer();

        viewer.showModal();

    }


    function renderViewer() {

        const card = photoCards[currentViewerIndex];

        if (!card) return;

        viewerImage.src = card.dataset.photoUrl;

        viewerImage.alt = card.dataset.photoCaption;

        viewerImage.style.transform =
            'scale(' + zoomLevel + ')';

        viewerCaption.textContent =
            card.dataset.photoCaption;

        viewerDate.textContent =
            card.dataset.photoDate;

        viewerCounter.textContent =
            (currentViewerIndex + 1) + ' / ' + photoCards.length;

    }


    function moveViewer(direction) {

        currentViewerIndex =
            (currentViewerIndex + direction + photoCards.length)
            % photoCards.length;

        zoomLevel = 1;

        renderViewer();

    }


    document.getElementById('closeViewer')
        .addEventListener('click', () => {
            viewer.close();
        });


    document.getElementById('viewerPrev')
        .addEventListener('click', () => {
            moveViewer(-1);
        });


    document.getElementById('viewerNext')
        .addEventListener('click', () => {
            moveViewer(1);
        });


    document.getElementById('zoomIn')
        .addEventListener('click', () => {

            zoomLevel = Math.min(zoomLevel + 0.2, 3);

            viewerImage.style.transform =
                'scale(' + zoomLevel + ')';

        });


    document.getElementById('zoomOut')
        .addEventListener('click', () => {

            zoomLevel = Math.max(zoomLevel - 0.2, 1);

            viewerImage.style.transform =
                'scale(' + zoomLevel + ')';

        });


    document.getElementById('viewerFullscreen')
        .addEventListener('click', async () => {

            if (!document.fullscreenElement) {

                await viewer.requestFullscreen?.();

            } else {

                await document.exitFullscreen?.();

            }

        });


    viewer.addEventListener('click', event => {

        if (event.target === viewer) {
            viewer.close();
        }

    });


    document.addEventListener('keydown', event => {

        if (!viewer.open) return;

        if (event.key === 'ArrowRight') {
            moveViewer(1);
        }

        if (event.key === 'ArrowLeft') {
            moveViewer(-1);
        }

    });


    // Inisialisasi
    updateSelection();

})();
</script>
@endpush
