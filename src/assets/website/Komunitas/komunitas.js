// ============================================
// COMMUNITY TABS FUNCTIONALITY
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const tabItems = document.querySelectorAll('.tab-item');
    const tabContents = {
        'daftar': document.getElementById('tab-daftar'),
        'profil': document.getElementById('tab-profil'),
        'forum': document.getElementById('tab-forum'),
        'kisah': document.getElementById('tab-kisah'),
        'event': document.getElementById('tab-event')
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
        const contentSection = document.querySelector('.community-content-section');
        if (contentSection) {
            const navbarHeight = document.querySelector('.community-nav-section')?.offsetHeight || 70;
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
// REGISTER FORM
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const submitBtn = this.querySelector('.btn-submit');
            const originalText = submitBtn.innerHTML;
            
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memproses...';
            submitBtn.disabled = true;
            
            setTimeout(() => {
                submitBtn.innerHTML = '<i class="fas fa-check-circle"></i> Pendaftaran Berhasil!';
                submitBtn.style.background = 'var(--primary-light)';
                submitBtn.style.borderColor = 'var(--primary-light)';
                
                // Reset form
                setTimeout(() => {
                    this.reset();
                    submitBtn.innerHTML = originalText;
                    submitBtn.style.background = '';
                    submitBtn.style.borderColor = '';
                    submitBtn.disabled = false;
                    
                    // Tampilkan alert sukses
                    alert('🎉 Selamat! Pendaftaran berhasil. Tim kami akan menghubungi Anda.');
                }, 3000);
            }, 2000);
        });
    }
});

// ============================================
// MEMBER SEARCH & FILTER
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('memberSearch');
    const filterSelect = document.getElementById('memberFilter');
    const memberCards = document.querySelectorAll('.member-card');
    
    function filterMembers() {
        const searchTerm = searchInput.value.toLowerCase();
        const filterValue = filterSelect.value;
        
        memberCards.forEach(card => {
            const name = card.getAttribute('data-name')?.toLowerCase() || '';
            const desa = card.getAttribute('data-desa')?.toLowerCase() || '';
            const komoditas = card.getAttribute('data-komoditas') || '';
            
            const matchSearch = name.includes(searchTerm) || desa.includes(searchTerm);
            const matchFilter = filterValue === 'all' || komoditas === filterValue;
            
            if (matchSearch && matchFilter) {
                card.style.display = 'block';
                card.style.animation = 'fadeInUp 0.3s ease';
            } else {
                card.style.display = 'none';
            }
        });
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', filterMembers);
    }
    
    if (filterSelect) {
        filterSelect.addEventListener('change', filterMembers);
    }
});

// ============================================
// VIEW PROFILE (Modal/Demo)
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.view-profile').forEach(btn => {
        btn.addEventListener('click', function() {
            const name = this.getAttribute('data-name');
            alert(`👤 Profil Anggota: ${name}\n\nFitur ini akan menampilkan detail profil lengkap anggota. (Demo)`);
        });
    });
});

// ============================================
// NEW THREAD MODAL
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const submitThread = document.getElementById('submitThread');
    if (submitThread) {
        submitThread.addEventListener('click', function() {
            const modal = bootstrap.Modal.getInstance(document.getElementById('newThreadModal'));
            const form = document.getElementById('threadForm');
            
            // Validasi sederhana
            const inputs = form.querySelectorAll('input, select, textarea');
            let valid = true;
            inputs.forEach(input => {
                if (input.hasAttribute('required') && !input.value.trim()) {
                    valid = false;
                    input.style.borderColor = 'red';
                } else {
                    input.style.borderColor = '';
                }
            });
            
            if (!valid) {
                alert('⚠️ Harap isi semua field yang wajib diisi!');
                return;
            }
            
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengirim...';
            this.disabled = true;
            
            setTimeout(() => {
                this.innerHTML = '<i class="fas fa-check-circle"></i> Terkirim!';
                this.style.background = 'var(--primary-light)';
                this.style.borderColor = 'var(--primary-light)';
                
                setTimeout(() => {
                    form.reset();
                    modal.hide();
                    this.innerHTML = '<i class="fas fa-paper-plane"></i> Kirim Thread';
                    this.style.background = '';
                    this.style.borderColor = '';
                    this.disabled = false;
                    alert('✅ Thread berhasil dibuat!');
                }, 1500);
            }, 1500);
        });
    }
});

// ============================================
// LOAD MORE MEMBERS
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const loadMoreBtn = document.querySelector('.load-more-members');
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', function() {
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memuat...';
            this.disabled = true;
            
            setTimeout(() => {
                // Tambah member baru (demo)
                const grid = document.getElementById('memberGrid');
                const newMembers = [
                    { name: 'Rina Dewi', desa: 'Cibodas', komoditas: 'sayuran', role: 'Petani Sayuran', tahun: '6 bulan' },
                    { name: 'Tono Hartono', desa: 'Karanganyar', komoditas: 'buah', role: 'Petani Buah', tahun: '1 tahun' },
                    { name: 'Nina Suryani', desa: 'Puncak', komoditas: 'sayuran', role: 'Petani Sayuran', tahun: '8 bulan' }
                ];
                
                newMembers.forEach((member, index) => {
                    const div = document.createElement('div');
                    div.className = 'member-card';
                    div.setAttribute('data-name', member.name);
                    div.setAttribute('data-desa', member.desa);
                    div.setAttribute('data-komoditas', member.komoditas);
                    div.style.animation = `fadeInUp 0.4s ease ${index * 0.1}s`;
                    div.innerHTML = `
                        <div class="member-avatar">
                            <img src="https://picsum.photos/seed/member${Date.now() + index}/200/200" alt="${member.name}" />
                            <span class="member-badge">Baru</span>
                        </div>
                        <div class="member-info">
                            <h5>${member.name}</h5>
                            <span class="member-role">${member.role}</span>
                            <p><i class="fas fa-map-marker-alt"></i> ${member.desa}</p>
                            <div class="member-stats">
                                <span><i class="fas fa-calendar-alt"></i> ${member.tahun}</span>
                                <span><i class="fas fa-leaf"></i> ${member.komoditas}</span>
                            </div>
                            <button class="btn btn-outline-primary btn-sm view-profile" data-name="${member.name}">
                                <i class="fas fa-eye"></i> Lihat Profil
                            </button>
                        </div>
                    `;
                    grid.appendChild(div);
                });
                
                // Re-attach view profile
                document.querySelectorAll('.view-profile').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const name = this.getAttribute('data-name');
                        alert(`👤 Profil Anggota: ${name}\n\nFitur ini akan menampilkan detail profil lengkap anggota. (Demo)`);
                    });
                });
                
                this.innerHTML = '<i class="fas fa-check-circle"></i> Semua anggota dimuat!';
                this.style.background = 'var(--primary-lightest)';
                this.style.color = 'var(--primary)';
                this.style.borderColor = 'var(--primary)';
            }, 1500);
        });
    }
});

// ============================================
// PAGINATION
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.page-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            if (this.innerHTML.includes('fa-arrow-right')) {
                return;
            }
            document.querySelectorAll('.page-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });
});

console.log('🌾 Halaman Komunitas & Anggota - Petani Indonesia');