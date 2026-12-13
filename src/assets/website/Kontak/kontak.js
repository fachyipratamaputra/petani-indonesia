// ============================================
// CONTACT TABS FUNCTIONALITY
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const tabItems = document.querySelectorAll('.tab-item');
    const tabContents = {
        'formulir': document.getElementById('tab-formulir'),
        'alamat': document.getElementById('tab-alamat'),
        'faq': document.getElementById('tab-faq'),
        'maps': document.getElementById('tab-maps')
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
        const contentSection = document.querySelector('.contact-content-section');
        if (contentSection) {
            const navbarHeight = document.querySelector('.contact-nav-section')?.offsetHeight || 70;
            const offset = contentSection.getBoundingClientRect().top + window.pageYOffset - navbarHeight - 20;
            window.scrollTo({
                top: offset,
                behavior: 'smooth'
            });
        }

        // Jika tab maps, refresh peta
        if (tabId === 'maps' && map) {
            setTimeout(() => {
                map.invalidateSize();
            }, 300);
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
// CONTACT FORM
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const submitBtn = this.querySelector('.btn-submit');
            const originalText = submitBtn.innerHTML;
            
            // Validasi sederhana
            const name = document.getElementById('contactName');
            const email = document.getElementById('contactEmail');
            const subject = document.getElementById('contactSubject');
            const message = document.getElementById('contactMessage');
            const agree = document.getElementById('agreeContact');
            
            let valid = true;
            [name, email, subject, message].forEach(input => {
                if (!input.value.trim()) {
                    input.style.borderColor = 'red';
                    valid = false;
                } else {
                    input.style.borderColor = '';
                }
            });
            
            if (!agree.checked) {
                agree.closest('.form-check').style.border = '1px solid red';
                agree.closest('.form-check').style.borderRadius = '4px';
                valid = false;
            } else {
                agree.closest('.form-check').style.border = 'none';
            }
            
            if (!valid) {
                alert('⚠️ Harap isi semua field yang wajib diisi!');
                return;
            }
            
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengirim...';
            submitBtn.disabled = true;
            
            setTimeout(() => {
                submitBtn.innerHTML = '<i class="fas fa-check-circle"></i> Pesan Terkirim!';
                submitBtn.style.background = 'var(--primary-light)';
                submitBtn.style.borderColor = 'var(--primary-light)';
                
                setTimeout(() => {
                    this.reset();
                    submitBtn.innerHTML = originalText;
                    submitBtn.style.background = '';
                    submitBtn.style.borderColor = '';
                    submitBtn.disabled = false;
                    
                    alert('✅ Pesan Anda berhasil dikirim! Tim kami akan merespons dalam 1x24 jam.');
                }, 3000);
            }, 2000);
        });
    }
});

// ============================================
// FAQ ACCORDION
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const faqQuestions = document.querySelectorAll('.faq-question');
    
    faqQuestions.forEach(question => {
        question.addEventListener('click', function() {
            const faqItem = this.closest('.faq-item');
            const isActive = faqItem.classList.contains('active');
            
            // Tutup semua FAQ
            document.querySelectorAll('.faq-item').forEach(item => {
                item.classList.remove('active');
            });
            
            // Buka yang diklik jika belum active
            if (!isActive) {
                faqItem.classList.add('active');
            }
        });
    });
});

// ============================================
// MAP (Leaflet)
// ============================================
let map = null;

document.addEventListener('DOMContentLoaded', function() {
    // Tunggu hingga tab maps aktif
    const mapsTab = document.querySelector('.tab-item[data-tab="maps"]');
    if (mapsTab) {
        mapsTab.addEventListener('click', function() {
            setTimeout(initMap, 300);
        });
    }
    
    // Jika maps tab aktif saat load
    if (window.location.hash === '#maps' || document.querySelector('#tab-maps.active')) {
        setTimeout(initMap, 500);
    }
});

function initMap() {
    const mapContainer = document.getElementById('map');
    if (!mapContainer) return;
    
    // Jika map sudah ada, jangan init ulang
    if (map) {
        map.invalidateSize();
        return;
    }
    
    // Koordinat Jakarta Selatan (contoh)
    const lat = -6.2500;
    const lng = 106.8000;
    
    map = L.map('map').setView([lat, lng], 15);
    
    // Tile Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    
    // Custom Marker
    const customIcon = L.divIcon({
        html: `<div style="background: var(--primary); color: white; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; border: 3px solid white; box-shadow: 0 4px 15px rgba(0,0,0,0.3);"><i class="fas fa-home"></i></div>`,
        className: 'custom-marker',
        iconSize: [40, 40],
        iconAnchor: [20, 40],
        popupAnchor: [0, -45]
    });
    
    // Marker
    const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
    
    // Popup
    marker.bindPopup(`
        <div style="font-family: 'Inter', sans-serif; padding: 4px 0;">
            <strong style="color: #1B5E20; font-size: 1.1rem;">Petani Indonesia</strong><br />
            Jl. Pertanian No. 123, Jakarta Selatan<br />
            <span style="font-size: 0.85rem; color: #6C757D;">Senin - Jumat, 08:00 - 17:00</span>
        </div>
    `).openPopup();
    
    // Map Controls
    document.getElementById('zoomInBtn')?.addEventListener('click', () => {
        map.zoomIn();
    });
    
    document.getElementById('zoomOutBtn')?.addEventListener('click', () => {
        map.zoomOut();
    });
    
    document.getElementById('resetMapBtn')?.addEventListener('click', () => {
        map.setView([lat, lng], 15);
        setTimeout(() => {
            marker.openPopup();
        }, 300);
    });
}

// ============================================
// OPEN MAPS BUTTON (Alamat Tab)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const openMapsBtn = document.getElementById('openMapsBtn');
    if (openMapsBtn) {
        openMapsBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Switch ke tab maps
            const mapsTab = document.querySelector('.tab-item[data-tab="maps"]');
            if (mapsTab) {
                mapsTab.click();
            }
        });
    }
});

console.log('🌾 Halaman Hubungi Kami - Petani Indonesia');