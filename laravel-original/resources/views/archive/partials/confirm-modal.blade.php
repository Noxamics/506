{{-- Modal konfirmasi bersama untuk aksi hapus / simpan. --}}
<dialog class="modal confirm-modal" id="confirmModal" aria-labelledby="confirmTitle">
    <div class="modal-card">

        <button type="button"
                class="modal-close"
                id="confirmClose"
                aria-label="Tutup">
            ×
        </button>

        <span class="eyebrow dark" id="confirmEyebrow">KONFIRMASI</span>

        <h2 id="confirmTitle">Yakin?</h2>

        <p id="confirmMessage"></p>

        <div class="delete-modal-actions">
            <button type="button"
                    class="pill-button outline"
                    id="confirmCancel">
                Batal
            </button>

            <button type="button"
                    class="pill-button danger-button"
                    id="confirmOk">
                Ya, lanjutkan
            </button>
        </div>

    </div>
</dialog>

<script>
(function () {
    const modal = document.getElementById('confirmModal');

    if (!modal) return;

    const eyebrow = document.getElementById('confirmEyebrow');
    const title = document.getElementById('confirmTitle');
    const message = document.getElementById('confirmMessage');
    const okButton = document.getElementById('confirmOk');
    const cancelButton = document.getElementById('confirmCancel');
    const closeButton = document.getElementById('confirmClose');

    let pending = null;

    function open(config, target, options = {}) {
        const isAlert = options.alert === true;

        pending = target;

        eyebrow.textContent = config.eyebrow || (isAlert ? 'PERHATIAN' : 'KONFIRMASI');
        title.innerHTML = config.title || 'Yakin?';
        message.textContent = config.message || '';
        okButton.textContent = config.ok || (isAlert ? 'Mengerti' : 'Ya, lanjutkan');
        okButton.className = 'pill-button ' + (
            !isAlert && config.danger ? 'danger-button' : 'light'
        );
        cancelButton.hidden = isAlert;

        if (modal.open) {
            modal.close();
        }

        modal.showModal();
    }

    function dismiss() {
        pending = null;
        modal.close();
    }

    function confirm() {
        const target = pending;

        pending = null;
        modal.close();

        if (!target) return;

        if (target.type === 'form') {
            target.element.dataset.confirmed = 'true';

            if (typeof target.element.requestSubmit === 'function') {
                target.element.requestSubmit();
            } else {
                target.element.submit();
            }

            // Lepas penanda setelah submit diproses agar validasi gagal atau
            // submit berikutnya tetap menampilkan modal konfirmasi lagi.
            setTimeout(() => {
                delete target.element.dataset.confirmed;
            }, 0);

            return;
        }

        target.element.dataset.confirmed = 'true';
        target.element.click();
    }

    function readConfig(element) {
        return {
            eyebrow: element.dataset.confirmEyebrow,
            title: element.dataset.confirmTitle,
            message: element.dataset.confirm,
            ok: element.dataset.confirmOk,
            danger: element.dataset.confirmDanger === 'true'
        };
    }

    function validationMessage(form) {
        const field = form.querySelector(':invalid');

        if (!field) return 'Periksa kembali isian kamu.';

        if (field.dataset.error) return field.dataset.error;

        if (field.validity.valueMissing) return 'Kolom ini wajib diisi.';
        if (field.validity.tooLong) return 'Teks yang dimasukkan terlalu panjang.';
        if (field.validity.typeMismatch) return 'Format isian tidak valid.';

        return field.validationMessage || 'Periksa kembali isian kamu.';
    }

    okButton.addEventListener('click', confirm);
    cancelButton.addEventListener('click', dismiss);
    closeButton.addEventListener('click', dismiss);

    modal.addEventListener('click', event => {
        if (event.target === modal) {
            dismiss();
        }
    });

    modal.addEventListener('cancel', () => {
        pending = null;
    });

    document.addEventListener('click', event => {
        const element = event.target.closest('[data-confirm]');

        if (!element || element.tagName === 'FORM') return;

        if (element.dataset.confirmed === 'true') {
            delete element.dataset.confirmed;
            return;
        }

        event.preventDefault();

        open(readConfig(element), { type: 'element', element: element });
    });

    document.addEventListener('submit', event => {
        const form = event.target.closest('form[data-confirm]');

        if (!form || form.dataset.confirmed === 'true') return;

        if (!form.checkValidity()) {
            event.preventDefault();

            open({
                eyebrow: 'LENGKAPI ISIAN',
                title: 'Ada yang <em>kurang.</em>',
                message: validationMessage(form),
                ok: 'Mengerti'
            }, null, { alert: true });

            return;
        }

        event.preventDefault();

        open(readConfig(form), { type: 'form', element: form });
    });
})();
</script>
