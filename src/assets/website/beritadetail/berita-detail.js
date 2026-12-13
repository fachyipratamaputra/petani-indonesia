// ============================================
// 🔥 KONFIGURASI API (samakan dengan berita.js)
// ============================================
const API_BASE = (location.hostname === 'localhost' ? 'http://localhost:3000' : 'https://petani-backend.vercel.app') + '/api';
const API_ROOT = (location.hostname === 'localhost' ? 'http://localhost:3000' : 'https://petani-backend.vercel.app');
const PLACEHOLDER_IMAGE = 'https://placehold.co/900x500/e8f5e9/2e7d32?text=Petani+Indonesia';

// ============================================
// FUNGSI MENGAMBIL PARAMETER URL
// ============================================
function getParameterByName(name) {
    const url = window.location.href;
    const params = new URLSearchParams(new URL(url).search);
    return params.get(name);
}

// ============================================
// HELPER (disamakan dengan berita.js)
// ============================================
function getGambarUrl(gambar) {
    return gambar ? `${API_ROOT}${gambar}` : PLACEHOLDER_IMAGE;
}

function formatTanggal(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    const bulan = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `${date.getDate()} ${bulan[date.getMonth()]} ${date.getFullYear()}`;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Ubah newline jadi <br> supaya paragraf di deskripsi tetap kebaca rapi
function nl2br(text) {
    return escapeHtml(text).replace(/\n/g, '<br>');
}

// ============================================
// 🔥 AMBIL DETAIL BERITA DARI BACKEND
// Backend cuma punya endpoint list (/berita/public), jadi kita ambil
// semua berita publik lalu cari yang id-nya cocok dengan parameter URL.
// ============================================
function tampilkanBerita() {
    const id = getParameterByName('id');
    const container = document.getElementById('beritaDetailContent');

    if (!id) {
        container.innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-circle"></i> ID Berita tidak ditemukan.
                <a href="../Berita/index.html" class="btn btn-primary btn-sm ms-3">Kembali ke Beranda</a>
            </div>
        `;
        return;
    }

    fetch(`${API_BASE}/berita/public`)
        .then((res) => {
            if (!res.ok) throw new Error('Gagal mengambil data berita');
            return res.json();
        })
        .then((response) => {
            const beritaList = response?.data || response || [];
            const data = beritaList.find((item) => String(item.id) === String(id));

            if (!data) {
                container.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i> Berita tidak ditemukan.
                        <a href="../Berita/index.html" class="btn btn-primary btn-sm ms-3">Kembali ke Beranda</a>
                    </div>
                `;
                return;
            }

            renderBeritaDetail(data);
        })
        .catch((err) => {
            console.error('❌ Gagal memuat detail berita:', err);
            container.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-triangle"></i> Gagal memuat berita. Coba refresh halaman.
                    <a href="../Berita/index.html" class="btn btn-primary btn-sm ms-3">Kembali ke Beranda</a>
                </div>
            `;
        });
}

// ============================================
// RENDER DETAIL BERITA (data ASLI dari database)
// ============================================
function renderBeritaDetail(data) {
    const container = document.getElementById('beritaDetailContent');

    // Ubah title tab browser
    document.title = data.judul + ' - Petani Indonesia';

    container.innerHTML = `
        <div class="berita-header">
            <img src="${getGambarUrl(data.gambar)}" alt="${escapeHtml(data.judul)}" class="berita-gambar" />
            <span class="berita-kategori">${escapeHtml(data.kategori || 'Umum')}</span>
            <h1 class="berita-judul">${escapeHtml(data.judul)}</h1>
            <div class="berita-meta">
                <span><i class="far fa-calendar-alt"></i> ${formatTanggal(data.created_at)}</span>
                <span><i class="far fa-user"></i> Admin</span>
            </div>
        </div>
        <div class="berita-body">
            <p>${nl2br(data.deskripsi)}</p>
            <div class="berita-footer">
                <p class="text-muted fst-italic">
                    — Komunitas Petani Indonesia, untuk kedaulatan pangan dan kesejahteraan petani.
                </p>
                <div class="berita-share">
                    <span>Bagikan:</span>
                    <a href="#" class="share-link"><i class="fab fa-facebook"></i></a>
                    <a href="#" class="share-link"><i class="fab fa-twitter"></i></a>
                    <a href="#" class="share-link"><i class="fab fa-whatsapp"></i></a>
                    <a href="#" class="share-link"><i class="fab fa-telegram"></i></a>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// JALANKAN SAAT HALAMAN LOAD
// ============================================
document.addEventListener('DOMContentLoaded', function () {
    tampilkanBerita();
});