// ============================================
// 🔥 KONFIGURASI API
// ============================================
const API_BASE = (location.hostname === 'localhost' ? 'http://localhost:3000' : 'https://petani-backend.vercel.app') + '/api';
const API_ROOT = (location.hostname === 'localhost' ? 'http://localhost:3000' : 'https://petani-backend.vercel.app');
const PLACEHOLDER_IMAGE = 'https://placehold.co/600x400/e8f5e9/2e7d32?text=Petani+Indonesia';

// ============================================
// 🔥 FETCH & RENDER BERITA DARI BACKEND
// ============================================
document.addEventListener('DOMContentLoaded', function () {
  loadBeritaFromApi();
});

function loadBeritaFromApi() {
  const newsGrid = document.getElementById('newsGrid');
  const featuredContainer = document.querySelector('.featured-news .row.g-4');

  if (newsGrid) {
    newsGrid.innerHTML = `
      <div class="text-center w-100 py-5">
        <i class="fas fa-spinner fa-spin fa-2x" style="color:#2e7d32;"></i>
        <p style="margin-top:12px; color:#888;">Memuat berita...</p>
      </div>
    `;
  }

  fetch(`${API_BASE}/berita/public`)
    .then((res) => {
      if (!res.ok) throw new Error('Gagal mengambil data berita');
      return res.json();
    })
    .then((response) => {
      const beritaList = response?.data || response || [];
      renderBerita(beritaList);
    })
    .catch((err) => {
      console.error('❌ Gagal memuat berita:', err);
      if (newsGrid) {
        newsGrid.innerHTML = `
          <div class="text-center w-100 py-5">
            <i class="fas fa-exclamation-triangle fa-2x" style="color:#f57c00;"></i>
            <p style="margin-top:12px; color:#888;">Gagal memuat berita. Coba refresh halaman.</p>
          </div>
        `;
      }
    });
}

function renderBerita(beritaList) {
  const newsGrid = document.getElementById('newsGrid');
  const featuredContainer = document.querySelector('.featured-news .row.g-4');

  if (!beritaList || beritaList.length === 0) {
    if (featuredContainer) featuredContainer.innerHTML = '';
    if (newsGrid) {
      newsGrid.innerHTML = `
        <div class="text-center w-100 py-5">
          <i class="fas fa-newspaper fa-2x" style="color:#c8e6c9;"></i>
          <p style="margin-top:12px; color:#888;">Belum ada berita yang dipublikasikan.</p>
        </div>
      `;
    }
    return;
  }

  const sorted = [...beritaList].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const featured = sorted.slice(0, 2);
  const rest = sorted.slice(2);

  // ===== RENDER FEATURED =====
  // 🔥 FIX: href sekarang mengarah ke halaman detail berita (dengan id asli),
  // bukan "#" lagi. Gambar juga dibungkus link yang sama supaya bisa diklik.
  if (featuredContainer) {
    featuredContainer.innerHTML = featured
      .map(
        (item, index) => `
      <div class="col-lg-6">
        <div class="featured-news-card">
          <a href="../beritadetail/berita-detail.html?id=${item.id}" class="featured-news-image">
            <img src="${getGambarUrl(item.gambar)}" alt="${escapeHtml(item.judul)}" />
            <span class="featured-badge">${index === 0 ? 'Terbaru' : 'Featured'}</span>
          </a>
          <div class="featured-news-body">
            <span class="news-category">${escapeHtml(item.kategori || 'Umum')}</span>
            <h3><a href="../beritadetail/berita-detail.html?id=${item.id}">${escapeHtml(item.judul)}</a></h3>
            <p>${escapeHtml(truncate(item.deskripsi, 140))}</p>
            <div class="news-meta">
              <span><i class="far fa-calendar-alt"></i> ${formatTanggal(item.created_at)}</span>
              <span><i class="far fa-user"></i> Admin</span>
            </div>
          </div>
        </div>
      </div>
    `
      )
      .join('');
  }

  // ===== RENDER GRID =====
  if (newsGrid) {
    if (rest.length === 0) {
      newsGrid.innerHTML = '';
    } else {
      newsGrid.innerHTML = rest
        .map(
          (item) => `
        <div class="news-card-item" data-category="${slugify(item.kategori || 'umum')}">
          <a href="../beritadetail/berita-detail.html?id=${item.id}" class="news-card-image">
            <img src="${getGambarUrl(item.gambar)}" alt="${escapeHtml(item.judul)}" />
          </a>
          <div class="news-card-body">
            <span class="news-category">${escapeHtml(item.kategori || 'Umum')}</span>
            <h5><a href="../beritadetail/berita-detail.html?id=${item.id}">${escapeHtml(item.judul)}</a></h5>
            <p>${escapeHtml(truncate(item.deskripsi, 100))}</p>
            <div class="news-meta">
              <span><i class="far fa-calendar-alt"></i> ${formatTanggal(item.created_at)}</span>
            </div>
          </div>
        </div>
      `
        )
        .join('');
    }
  }

  buildCategoryFilters(sorted);
}

// ============================================
// FILTER KATEGORI (dibangun otomatis dari data asli)
// ============================================
function buildCategoryFilters(beritaList) {
  const filterWrapper = document.querySelector('.news-filter');
  if (!filterWrapper) return;

  const kategoriUnik = [...new Set(beritaList.map((b) => b.kategori || 'Umum'))];

  const filterLabel = filterWrapper.querySelector('.filter-label');
  filterWrapper.innerHTML = '';
  if (filterLabel) filterWrapper.appendChild(filterLabel);
  else {
    const label = document.createElement('span');
    label.className = 'filter-label';
    label.innerHTML = '<i class="fas fa-filter"></i> Kategori:';
    filterWrapper.appendChild(label);
  }

  const allBtn = document.createElement('button');
  allBtn.className = 'filter-btn active';
  allBtn.setAttribute('data-filter', 'all');
  allBtn.textContent = 'Semua';
  filterWrapper.appendChild(allBtn);

  kategoriUnik.forEach((kat) => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn';
    btn.setAttribute('data-filter', slugify(kat));
    btn.textContent = kat;
    filterWrapper.appendChild(btn);
  });

  attachFilterListeners();
}

function attachFilterListeners() {
  const filterBtns = document.querySelectorAll('.news-filter .filter-btn');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', function () {
      filterBtns.forEach((b) => b.classList.remove('active'));
      this.classList.add('active');

      const filterValue = this.getAttribute('data-filter');

      document.querySelectorAll('.news-card-item').forEach((item) => {
        if (filterValue === 'all' || item.getAttribute('data-category') === filterValue) {
          item.style.display = 'block';
          item.style.animation = 'fadeInUp 0.4s ease';
        } else {
          item.style.display = 'none';
        }
      });
    });
  });
}

// ============================================
// HELPER FUNCTIONS
// ============================================
function getGambarUrl(gambar) {
  return gambar ? `${API_ROOT}${gambar}` : PLACEHOLDER_IMAGE;
}

function truncate(text, length) {
  if (!text) return '';
  return text.length > length ? text.substring(0, length) + '...' : text;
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

function slugify(text) {
  return (text || '').toString().toLowerCase().trim().replace(/\s+/g, '-');
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================
// NEWS & GALLERY TABS FUNCTIONALITY
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const tabItems = document.querySelectorAll('.tab-item');
    const tabContents = {
        'berita': document.getElementById('tab-berita'),
        'galeri': document.getElementById('tab-galeri')
    };

    function switchTab(tabId) {
        tabItems.forEach(item => item.classList.remove('active'));
        Object.values(tabContents).forEach(content => {
            if (content) content.classList.remove('active');
        });

        const activeTab = document.querySelector(`.tab-item[data-tab="${tabId}"]`);
        if (activeTab) activeTab.classList.add('active');

        const activeContent = tabContents[tabId];
        if (activeContent) activeContent.classList.add('active');

        const contentSection = document.querySelector('.news-content-section');
        if (contentSection) {
            const navbarHeight = document.querySelector('.news-nav-section')?.offsetHeight || 70;
            const offset = contentSection.getBoundingClientRect().top + window.pageYOffset - navbarHeight - 20;
            window.scrollTo({
                top: offset,
                behavior: 'smooth'
            });
        }
    }

    tabItems.forEach(item => {
        item.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            if (tabId) {
                history.pushState(null, null, `#${tabId}`);
                switchTab(tabId);
            }
        });
    });

    const hash = window.location.hash.replace('#', '');
    if (hash && tabContents[hash]) {
        setTimeout(() => {
            switchTab(hash);
        }, 100);
    } else {
        const firstTab = document.querySelector('.tab-item');
        if (firstTab) {
            const defaultTab = firstTab.getAttribute('data-tab');
            if (defaultTab) {
                switchTab(defaultTab);
            }
        }
    }

    window.addEventListener('hashchange', function() {
        const newHash = window.location.hash.replace('#', '');
        if (newHash && tabContents[newHash]) {
            switchTab(newHash);
        }
    });
});

// ============================================
// GALLERY FILTER
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const galleryFilterBtns = document.querySelectorAll('.gallery-filter .filter-btn');
    const galleryItems = document.querySelectorAll('.gallery-item');

    galleryFilterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            galleryFilterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            const filterValue = this.getAttribute('data-filter');

            galleryItems.forEach(item => {
                if (filterValue === 'all' || item.getAttribute('data-type') === filterValue) {
                    item.style.display = 'block';
                    item.style.animation = 'zoomIn 0.4s ease';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    });
});

// ============================================
// GALLERY LIGHTBOX
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.gallery-item').forEach(item => {
        item.addEventListener('click', function() {
            const imgSrc = this.querySelector('img').src;
            const title = this.querySelector('.gallery-title')?.textContent || 'Galeri';
            const isVideo = this.getAttribute('data-type') === 'video';

            const overlay = document.createElement('div');
            overlay.style.cssText = `
                position: fixed;
                top: 0; left: 0; right: 0; bottom: 0;
                background: rgba(0,0,0,0.92);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                z-index: 9999;
                cursor: pointer;
                padding: 20px;
            `;

            overlay.innerHTML = `
                ${isVideo ? `
                    <div style="position:relative; width:80%; max-width:800px;">
                        <div style="background:#000; border-radius:12px; aspect-ratio:16/9; display:flex; align-items:center; justify-content:center; color:white; font-size:4rem;">
                            <i class="fas fa-play-circle" style="cursor:pointer;"></i>
                            <span style="position:absolute; bottom:20px; right:20px; font-size:0.9rem; background:rgba(0,0,0,0.7); padding:4px 16px; border-radius:20px;">Video</span>
                        </div>
                    </div>
                ` : `
                    <img src="${imgSrc}" style="max-width: 90%; max-height: 80%; border-radius: 8px; box-shadow: 0 20px 60px rgba(0,0,0,0.6);" />
                `}
                <p style="color:white; margin-top:16px; font-size:1rem; font-weight:600;">${title}</p>
                <button style="position: absolute; top: 20px; right: 30px; background: none; border: none; color: white; font-size: 2.5rem; cursor: pointer; opacity:0.7; transition:0.3s;">&times;</button>
                <span style="position: absolute; bottom: 20px; color: rgba(255,255,255,0.3); font-size:0.8rem;">Klik untuk menutup</span>
            `;

            overlay.addEventListener('click', function(e) {
                if (e.target.closest('.fa-play-circle')) {
                    alert('🎬 Video akan diputar. (Fitur demo)');
                    return;
                }
                document.body.removeChild(overlay);
            });

            overlay.querySelector('button').addEventListener('click', function(e) {
                e.stopPropagation();
                document.body.removeChild(overlay);
            });

            document.body.appendChild(overlay);
        });
    });
});

// ============================================
// LOAD MORE BUTTON (Galeri - masih demo)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const loadMoreBtn = document.querySelector('.load-more-btn');
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', function() {
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memuat...';
            this.disabled = true;

            setTimeout(() => {
                this.innerHTML = '<i class="fas fa-check-circle"></i> Semua sudah dimuat!';
                this.style.background = 'var(--primary-lightest)';
                this.style.color = 'var(--primary)';
                this.style.borderColor = 'var(--primary)';
            }, 1500);
        });
    }
});

// ============================================
// PAGINATION (statis - belum terhubung backend)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const pageBtns = document.querySelectorAll('.page-btn');
    pageBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            if (this.innerHTML.includes('fa-arrow-right')) {
                document.querySelector('.news-content-section').scrollIntoView({ behavior: 'smooth' });
                return;
            }

            pageBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            document.querySelector('.news-grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
});

// ============================================
// KEYBOARD NAVIGATION
// ============================================
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const overlay = document.querySelector('div[style*="position: fixed"][style*="z-index: 9999"]');
        if (overlay) {
            document.body.removeChild(overlay);
        }
    }
});

console.log('🌾 Halaman Berita & Galeri - Petani Indonesia (terhubung ke backend)');