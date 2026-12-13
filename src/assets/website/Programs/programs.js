// ============================================
// PROGRAM TABS FUNCTIONALITY
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const tabItems = document.querySelectorAll('.tab-item');
    const tabContents = {
        'pelatihan': document.getElementById('tab-pelatihan'),
        'pasar-tani': document.getElementById('tab-pasar-tani'),
        'pupuk-benih': document.getElementById('tab-pupuk-benih'),
        'petani-muda': document.getElementById('tab-petani-muda'),
        'kalender': document.getElementById('tab-kalender')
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

        // Scroll ke konten (dengan offset navbar)
        const contentSection = document.querySelector('.program-content-section');
        if (contentSection) {
            const navbarHeight = document.querySelector('.program-nav-section')?.offsetHeight || 70;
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
                // Update URL hash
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
        // Default: aktifkan tab pertama (pelatihan)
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
// ANIMATED COUNTER FOR STATS
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    function animateStatsCounter() {
        const counters = document.querySelectorAll('.stats-number[data-count]');
        counters.forEach(counter => {
            const target = parseInt(counter.getAttribute('data-count'));
            const duration = 2000;
            const step = Math.max(1, Math.floor(target / (duration / 16)));
            let current = 0;
            const increment = () => {
                current += step;
                if (current >= target) {
                    counter.textContent = target + '+';
                    return;
                }
                counter.textContent = current + '+';
                requestAnimationFrame(increment);
            };
            increment();
        });
    }

    // Run counter when in view
    const statsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateStatsCounter();
                statsObserver.disconnect();
            }
        });
    }, { threshold: 0.3 });

    const statsSection = document.querySelector('.program-stats');
    if (statsSection) {
        statsObserver.observe(statsSection);
    }
});

// ============================================
// SMOOTH SCROLL FOR NAVIGATION
// ============================================
document.querySelectorAll('.program-tabs .tab-item').forEach(item => {
    item.addEventListener('click', function() {
        // Highlight animation
        this.style.transition = 'all 0.2s';
        this.style.transform = 'scale(0.95)';
        setTimeout(() => {
            this.style.transform = 'scale(1)';
        }, 200);
    });
});

console.log('🌾 Halaman Program & Kegiatan - Petani Indonesia');