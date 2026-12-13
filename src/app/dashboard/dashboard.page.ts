import { Component, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class DashboardPage implements OnInit, AfterViewInit {
  @ViewChild('panenChart') panenChartRef!: ElementRef;

  isSidebarOpen: boolean = false;
  activeMenu: string = 'beranda';
  todayDate: string = '';
  
  user: any = {};
  isLoading: boolean = true;
  pendingCount: number = 0;
  
  // Semua nilai awal 0, bukan angka dummy. Diisi dari loadDashboard().
  totalPekerja: number = 0;
  pekerjaAktif: number = 0;
  totalKehadiran: number = 0;
  kehadiranHadir: number = 0;
  // 🔥 FIX: 3 property ini belum ada sebelumnya, padahal sudah dipakai
  // di dashboard.page.html (baris ~368-380) untuk menghitung persentase
  // izin/sakit/alpha -> menyebabkan error compile TS2339.
  kehadiranIzin: number = 0;
  kehadiranSakit: number = 0;
  kehadiranAlpha: number = 0;

  totalPembayaran: number = 0;
  pembayaranBerhasil: number = 0;
  totalLahan: number = 0;
  totalLuasLahan: number = 0;
  totalTanaman: number = 0;
  // Catatan: tabel `tanaman` tidak punya kolom status aktif/nonaktif,
  // jadi untuk sementara disamakan dengan totalTanaman.
  tanamanAktif: number = 0;
  totalPanen: number = 0;
  totalProduksiPanen: number = 0;

  activities: any[] = [];

  popularPlants: any[] = [];
  // 🔥 Sekarang diisi dari data.tanaman_populer (query agregasi backend),
  // bukan array statis lagi.

  tips = [
    { icon: 'water-outline', title: 'Irigasi Tetes Hemat Air', description: 'Sistem irigasi tetes dapat menghemat air hingga 60%' },
    { icon: 'leaf-outline', title: 'Pupuk Organik untuk Hasil Panen', description: 'Gunakan pupuk organik untuk meningkatkan kualitas tanah' },
    { icon: 'bug-outline', title: 'Pengendalian Hama Alami', description: 'Manfaatkan predator alami untuk mengendalikan hama' }
  ];

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {
    const now = new Date();
    this.todayDate = now.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  ngOnInit() {
    const token = localStorage.getItem('token');
    if (!token) {
      this.router.navigate(['/login'], { replaceUrl: true });
      return;
    }
    
    this.user = JSON.parse(localStorage.getItem('user') || '{}');
    this.loadDashboard();
    this.loadPendingCount();
  }

  ngAfterViewInit() {
    this.initChart();
  }

  initChart() {
    if (this.panenChartRef) {
      const ctx = this.panenChartRef.nativeElement.getContext('2d');
      
      new Chart(ctx, {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'],
          datasets: [
            {
              label: 'Hasil Panen (kg)',
              data: [120, 190, 170, 220, 280, 250],
              borderColor: '#2e7d32',
              backgroundColor: 'rgba(46, 125, 50, 0.1)',
              fill: true,
              tension: 0.4,
              pointBackgroundColor: '#2e7d32',
              pointBorderColor: '#ffffff',
              pointBorderWidth: 2,
              pointRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: {
                display: false
              },
              ticks: {
                font: { size: 10 },
                color: '#999'
              }
            },
            x: {
              grid: {
                display: false
              },
              ticks: {
                font: { size: 10 },
                color: '#999'
              }
            }
          }
        }
      });
    }
  }

  loadDashboard() {
    this.isLoading = true;
    
    this.apiService.getDashboard().subscribe({
      next: (response: any) => {
        console.log('✅ Dashboard data:', response);
        this.isLoading = false;
        
        if (response?.status === 'success') {
          const data = response.data || {};

          this.totalPekerja = data.total_pekerja || 0;
          this.pekerjaAktif = data.pekerja_aktif || 0;

          this.totalKehadiran = data.total_kehadiran || 0;
          this.kehadiranHadir = data.kehadiran_hadir || 0;
          // 🔥 FIX: mapping field yang sebelumnya belum dibaca sama sekali,
          // padahal backend (dashboard.js) sudah mengirimnya untuk setiap
          // status di array ['hadir','izin','sakit','alpha'].
          this.kehadiranIzin = data.kehadiran_izin || 0;
          this.kehadiranSakit = data.kehadiran_sakit || 0;
          this.kehadiranAlpha = data.kehadiran_alpha || 0;

          this.totalPembayaran = data.total_pembayaran || 0;
          this.pembayaranBerhasil = data.pembayaran_berhasil || 0;

          // Field ini sudah dikirim backend tapi sebelumnya tidak pernah dibaca
          this.totalLahan = data.total_lahan || 0;
          this.totalLuasLahan = data.total_luas_lahan || 0;
          this.totalTanaman = data.total_tanaman || 0;
          this.tanamanAktif = this.totalTanaman;
          this.totalPanen = data.total_panen || 0;
          this.totalProduksiPanen = data.total_produksi_panen || 0;

          this.activities = (data.aktivitas_terbaru || []).map((item: any) => ({
            icon: this.getActivityIcon(item.status),
            type: this.getActivityType(item.status),
            text: `${item.nama || 'Pekerja'} - ${this.getActivityText(item.status)}`,
            time: this.formatWaktuRelatif(item.created_at)
          }));

          // 🔥 Tanaman Populer: dari query agregasi backend (data.tanaman_populer)
          const tanamanPopuler = data.tanaman_populer || [];
          const maxProduksi = Math.max(...tanamanPopuler.map((t: any) => Number(t.total_produksi) || 0), 1);
          const palet = [
            'linear-gradient(135deg, #2e7d32, #66bb6a)',
            'linear-gradient(135deg, #f57c00, #ffb74d)',
            'linear-gradient(135deg, #c62828, #ef5350)',
            'linear-gradient(135deg, #4a148c, #7b1fa2)',
            'linear-gradient(135deg, #0277bd, #4fc3f7)'
          ];
          this.popularPlants = tanamanPopuler.map((t: any, i: number) => {
            const produksi = Number(t.total_produksi) || 0;
            const progress = Math.round((produksi / maxProduksi) * 100);
            return {
              name: t.nama_tanaman,
              detail: `${t.total_luas || 0} hektar • ${t.lama_panen || '-'} hari`,
              color: palet[i % palet.length],
              progress: progress,
              produksi: produksi
            };
          });
        }
      },
      error: (error: any) => {
        console.error('❌ Dashboard error:', error);
        this.isLoading = false;
      }
    });
  }

  getActivityIcon(status: string): string {
    const icons: { [key: string]: string } = {
      hadir: 'checkmark-circle-outline',
      izin: 'document-text-outline',
      sakit: 'medkit-outline',
      alpha: 'close-circle-outline'
    };
    return icons[status] || 'time-outline';
  }

  getActivityType(status: string): string {
    const types: { [key: string]: string } = {
      hadir: 'harvest',
      izin: 'tip',
      sakit: 'pest',
      alpha: 'pest'
    };
    return types[status] || 'plant';
  }

  getActivityText(status: string): string {
    const texts: { [key: string]: string } = {
      hadir: 'melakukan absen hadir',
      izin: 'mengajukan izin',
      sakit: 'melaporkan sakit',
      alpha: 'tidak hadir tanpa keterangan'
    };
    return texts[status] || 'melakukan aktivitas';
  }

  formatWaktuRelatif(dateStr: string): string {
    if (!dateStr) return '-';
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) return `${diffDays} hari lalu`;
    if (diffHours > 0) return `${diffHours} jam lalu`;
    return 'Baru saja';
  }

  loadPendingCount() {
    this.apiService.getCountNotifikasiPending().subscribe({
      next: (res: any) => {
        this.pendingCount = res.data?.total || 0;
      },
      error: (err: any) => {
        console.error(err);
      }
    });
  }

  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  goToBeranda() {
    this.activeMenu = 'beranda';
    if (window.innerWidth < 1024) {
      this.isSidebarOpen = false;
    }
  }

  goToLahan() {
    this.router.navigate(['/lahan']);
  }

  goToTanaman() {
    this.router.navigate(['/tanaman']);
  }

  goToPanen() {
    this.router.navigate(['/panen']);
  }

  goToKehadiran() {
    this.router.navigate(['/kehadiran']);
  }

  goToPekerja() {
    this.router.navigate(['/pekerja']);
  }

  goToPembayaran() {
    this.router.navigate(['/pembayaran']);
  }

  goToProfile() {
    this.router.navigate(['/profile']);
  }

  goToBerita() {
    this.router.navigate(['/admin-berita']);
  }

  goToKategori() {
    this.router.navigate(['/kategori']);
  }

  goToNotifikasi() {
    this.router.navigate(['/admin-notifikasi']);
  }
  
  goToLaporan() {
    this.router.navigate(['/laporan']);
  }

  setActiveMenu(menu: string) {
    this.activeMenu = menu;
    if (window.innerWidth < 1024) {
      this.isSidebarOpen = false;
    }
  }

  getPageTitle(): string {
    const titles: { [key: string]: string } = {
      'beranda': 'Beranda',
      'profil': 'Profil',
      'lahan': 'Lahan Pertanian',
      'tanaman': 'Tanaman',
      'panen': 'Panen',
      'kehadiran': 'Kehadiran',
      'pekerja': 'Pekerja',
      'pembayaran': 'Pembayaran',
      'berita': 'Berita',
      'kategori': 'Kategori',
      'notifikasi': 'Notifikasi',
      'bantuan': 'Bantuan',
      'pengaturan': 'Pengaturan'
    };
    return titles[this.activeMenu] || 'Beranda';
  }

  getPageSubtitle(): string {
    const subtitles: { [key: string]: string } = {
      'beranda': 'Kelola aktivitas pertanian Anda',
      'profil': 'Informasi profil petani',
      'lahan': 'Kelola data lahan pertanian',
      'tanaman': 'Kelola data tanaman',
      'panen': 'Catat hasil panen',
      'kehadiran': 'Pantau kehadiran pekerja',
      'pekerja': 'Kelola data pekerja',
      'pembayaran': 'Kelola penggajian karyawan',
      'berita': 'Kelola berita dan informasi',
      'kategori': 'Kelola kategori untuk berita',
      'notifikasi': 'Kelola permintaan dari pengguna',
      'bantuan': 'Pusat bantuan',
      'pengaturan': 'Pengaturan aplikasi'
    };
    return subtitles[this.activeMenu] || '';
  }

  getMenuIcon(): string {
    const icons: { [key: string]: string } = {
      'profil': 'person-outline',
      'lahan': 'map-outline',
      'tanaman': 'leaf-outline',
      'panen': 'checkmark-done-outline',
      'kehadiran': 'calendar-outline',
      'pekerja': 'people-outline',
      'pembayaran': 'wallet-outline',
      'berita': 'newspaper-outline',
      'kategori': 'pricetags-outline',
      'notifikasi': 'notifications-outline',
      'bantuan': 'help-circle-outline',
      'pengaturan': 'settings-outline'
    };
    return icons[this.activeMenu] || 'home-outline';
  }

  logout() {
    this.apiService.clearToken();
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    this.router.navigate(['/login'], { replaceUrl: true });
    setTimeout(() => {
      window.history.pushState(null, '', window.location.href);
    }, 100);
  }
}