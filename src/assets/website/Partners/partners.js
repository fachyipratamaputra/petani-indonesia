// ============================================
// PARTNERS TABS FUNCTIONALITY
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const tabItems = document.querySelectorAll('.tab-item');
    const tabContents = {
        'logo-mitra': document.getElementById('tab-logo-mitra'),
        'kerjasama': document.getElementById('tab-kerjasama'),
        'ebook': document.getElementById('tab-ebook'),
        'video': document.getElementById('tab-video'),
        'link': document.getElementById('tab-link')
    };

    // Fungsi untuk switch tab
    function switchTab(tabId) {
        // Hapus active dari semua tab
        tabItems.forEach(item => item.classList.remove('active'));
        
        // Sembunyikan semua konten
        Object.values(tabContents).forEach(content => {
            if (content) content.classList.remove('active');
        });

        // Aktifkan tab yang dipilih
        const activeTab = document.querySelector(`.tab-item[data-tab="${tabId}"]`);
        if (activeTab) activeTab.classList.add('active');

        // Tampilkan konten yang dipilih
        const activeContent = tabContents[tabId];
        if (activeContent) activeContent.classList.add('active');

        // Scroll ke konten
        const contentSection = document.querySelector('.partners-content-section');
        if (contentSection) {
            const navbarHeight = document.querySelector('.partners-nav-section')?.offsetHeight || 70;
            const offset = contentSection.getBoundingClientRect().top + window.pageYOffset - navbarHeight - 20;
            window.scrollTo({
                top: offset,
                behavior: 'smooth'
            });
        }
    }

    // Event listener untuk setiap tab
    tabItems.forEach(item => {
        item.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            if (tabId) {
                history.pushState(null, null, `#${tabId}`);
                switchTab(tabId);
            }
        });
    });

    // Check URL hash on load
    const hash = window.location.hash.replace('#', '');
    if (hash && tabContents[hash]) {
        setTimeout(() => {
            switchTab(hash);
        }, 100);
    } else {
        // Default: aktifkan tab pertama
        const firstTab = document.querySelector('.tab-item');
        if (firstTab) {
            const defaultTab = firstTab.getAttribute('data-tab');
            if (defaultTab) {
                switchTab(defaultTab);
            }
        }
    }

    // Handle browser back/forward
    window.addEventListener('hashchange', function() {
        const newHash = window.location.hash.replace('#', '');
        if (newHash && tabContents[newHash]) {
            switchTab(newHash);
        }
    });
});

// ============================================
// PARTNER LOGO CLICK (Demo)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.partner-logo').forEach(logo => {
        logo.addEventListener('click', function() {
            const name = this.querySelector('.partner-name')?.textContent || 'Mitra';
            alert(`🤝 ${name}\n\nKlik untuk melihat detail kerjasama dengan mitra ini. (Demo)`);
        });
    });
});

// ============================================
// E-BOOK DOWNLOAD (Demo)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.ebook-card .btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const title = this.closest('.ebook-info').querySelector('h5')?.textContent || 'E-Book';
            
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengunduh...';
            this.disabled = true;
            
            setTimeout(() => {
                this.innerHTML = '<i class="fas fa-check-circle"></i> Terunduh!';
                this.style.background = 'var(--primary-lightest)';
                this.style.color = 'var(--primary)';
                this.style.borderColor = 'var(--primary)';
                
                setTimeout(() => {
                    this.innerHTML = '<i class="fas fa-download"></i> Download';
                    this.style.background = '';
                    this.style.color = '';
                    this.style.borderColor = '';
                    this.disabled = false;
                    alert(`📄 E-Book "${title}" berhasil diunduh! (Demo)`);
                }, 1500);
            }, 1500);
        });
    });
});

// ============================================
// VIDEO PLAY (Demo)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.video-card .video-play, .video-card .video-thumbnail').forEach(element => {
        element.addEventListener('click', function(e) {
            e.stopPropagation();
            const title = this.closest('.video-card').querySelector('.video-info h5')?.textContent || 'Video';
            
            // Simulasi play video
            const icon = this.querySelector('.video-play i');
            if (icon) {
                icon.className = 'fas fa-spinner fa-spin';
                icon.style.fontSize = '2.5rem';
                
                setTimeout(() => {
                    icon.className = 'fas fa-check-circle';
                    icon.style.color = '#4CAF50';
                    
                    setTimeout(() => {
                        icon.className = 'fas fa-play-circle';
                        icon.style.fontSize = '3.5rem';
                        icon.style.color = 'rgba(255,255,255,0.9)';
                        alert(`🎬 Memutar video: "${title}"\n\n(Fitur demo - video akan diputar di sini)`);
                    }, 1000);
                }, 1500);
            }
        });
    });
});

// ============================================
// LINK CARD CLICK (Demo)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.link-card h5 a, .link-card .link-url').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const title = this.closest('.link-card').querySelector('h5')?.textContent || 'Link';
            alert(`🔗 Membuka link: ${title}\n\n(Fitur demo - akan membuka website terkait)`);
        });
    });
});

// ============================================
// DOWNLOAD ALL BUTTON (Demo)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const downloadAllBtn = document.querySelector('.btn-primary .fa-download')?.closest('.btn');
    if (downloadAllBtn) {
        downloadAllBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengunduh...';
            this.disabled = true;
            
            setTimeout(() => {
                this.innerHTML = '<i class="fas fa-check-circle"></i> Selesai!';
                this.style.background = 'var(--primary-light)';
                this.style.borderColor = 'var(--primary-light)';
                
                setTimeout(() => {
                    this.innerHTML = '<i class="fas fa-download"></i> Download Semua';
                    this.style.background = '';
                    this.style.borderColor = '';
                    this.disabled = false;
                    alert('📚 Semua E-Book berhasil diunduh! (Demo)');
                }, 1500);
            }, 2000);
        });
    }
});

// ============================================
// YOUTUBE CHANNEL BUTTON (Demo)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const youtubeBtn = document.querySelector('.btn-primary .fa-youtube')?.closest('.btn');
    if (youtubeBtn) {
        youtubeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            alert('🎬 Membuka channel YouTube Petani Indonesia\n\n(Fitur demo - akan membuka channel YouTube)');
        });
    }
});

console.log('🌾 Halaman Mitra & Sumber Daya - Petani Indonesia');