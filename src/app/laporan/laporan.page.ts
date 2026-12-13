import { environment } from '../../environments/environment';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../app/services/api';

@Component({
  selector: 'app-laporan',
  templateUrl: './laporan.page.html',
  styleUrls: ['./laporan.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class LaporanPage implements OnInit {
  konsumenData: any[] = [];
  filteredData: any[] = [];
  isLoading: boolean = false;

  // ===== FILTER =====
  filterStatus: string = 'semua';
  filterPeriode: string = 'semua';
  searchTerm: string = '';

  // ===== STATISTIK =====
  totalKonsumen: number = 0;
  totalPenjualan: number = 0;
  totalTransaksi: number = 0;
  totalKg: number = 0;

  // ===== IMAGE =====
  isImageModalOpen: boolean = false;
  previewImageUrl: string | null = null;

  // ===== DATE =====
  today: Date = new Date();

  apiBaseUrl: string = environment.backendUrl;

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.loadData();
  }

  // ============================================
  // LOAD DATA
  // ============================================
  loadData() {
    this.isLoading = true;
    console.log('📤 Admin - Memuat data konsumen...');
    
    this.apiService.getKonsumenWithTransaksi().subscribe({
      next: (res: any) => {
        console.log('✅ Admin - Data konsumen:', res);
        if (res.status === 'success') {
          this.konsumenData = res.data || [];
          this.applyFilters();
          this.calculateStats();
        }
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('❌ Admin - Gagal memuat data:', err);
        this.isLoading = false;
        this.setDummyData();
      }
    });
  }

  // ============================================
  // CALCULATE STATS
  // ============================================
  calculateStats() {
    // Hitung total konsumen unik
    const uniqueKonsumen = new Set(this.konsumenData.map((item: any) => item.nama));
    this.totalKonsumen = uniqueKonsumen.size;
    this.totalTransaksi = this.konsumenData.length;
    this.totalPenjualan = this.konsumenData.reduce((sum: number, item: any) => sum + (item.total_harga || 0), 0);
    this.totalKg = this.konsumenData.reduce((sum: number, item: any) => sum + (item.jumlah_kg || 0), 0);
  }

  // ============================================
  // FILTER
  // ============================================
  applyFilters() {
    let data = [...this.konsumenData];

    // Filter status
    if (this.filterStatus !== 'semua') {
      data = data.filter((t: any) => t.status === this.filterStatus);
    }

    // Filter periode
    if (this.filterPeriode !== 'semua') {
      const now = new Date();
      if (this.filterPeriode === 'hari') {
        const today = now.toISOString().split('T')[0];
        data = data.filter((t: any) => t.tanggal === today);
      } else if (this.filterPeriode === 'minggu') {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        const weekEnd = new Date(now);
        weekEnd.setDate(now.getDate() + (6 - now.getDay()));
        data = data.filter((t: any) => {
          const date = new Date(t.tanggal);
          return date >= weekStart && date <= weekEnd;
        });
      } else if (this.filterPeriode === 'bulan') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        data = data.filter((t: any) => {
          const date = new Date(t.tanggal);
          return date >= monthStart && date <= monthEnd;
        });
      }
    }

    // Filter search
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase().trim();
      data = data.filter((t: any) =>
        t.nama.toLowerCase().includes(term) ||
        t.produk.toLowerCase().includes(term) ||
        (t.alamat && t.alamat.toLowerCase().includes(term))
      );
    }

    this.filteredData = data;
  }

  searchKonsumen() {
    this.applyFilters();
  }

  // ============================================
  // IMAGE LIGHTBOX
  // ============================================
  viewImage(url: string) {
    if (!url) return;
    this.previewImageUrl = this.apiBaseUrl + url;
    this.isImageModalOpen = true;
  }

  closeImageModal() {
    this.isImageModalOpen = false;
    this.previewImageUrl = null;
  }

  // ============================================
  // EXPORT
  // ============================================
  exportData() {
    console.log('📤 Export data...');
    // Implementasi export ke CSV/Excel
    alert('Fitur Export akan segera hadir!');
  }

  // ============================================
  // NAVIGASI
  // ============================================
  goBack() {
    this.router.navigate(['/dashboard']);
  }

  // ============================================
  // DATA DUMMY
  // ============================================
  setDummyData() {
    this.konsumenData = [
      {
        id: 1,
        nama: 'Budi Santoso',
        no_telepon: '08123456789',
        alamat: 'Jl. Raya No. 123, Jakarta',
        produk: 'Padi',
        jumlah_kg: 100,
        harga_per_kg: 12000,
        total_harga: 1200000,
        tanggal: new Date().toISOString().split('T')[0],
        status: 'selesai',
        keterangan: 'Pembelian rutin',
        bukti_gambar: null
      },
      {
        id: 2,
        nama: 'Siti Rahayu',
        no_telepon: '08123456788',
        alamat: 'Jl. Mangga No. 45, Bandung',
        produk: 'Jagung',
        jumlah_kg: 50,
        harga_per_kg: 8000,
        total_harga: 400000,
        tanggal: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        status: 'pending',
        keterangan: '',
        bukti_gambar: null
      },
      {
        id: 3,
        nama: 'Ahmad Zaki',
        no_telepon: '08123456787',
        alamat: 'Jl. Melati No. 7, Surabaya',
        produk: 'Kedelai',
        jumlah_kg: 75,
        harga_per_kg: 10000,
        total_harga: 750000,
        tanggal: new Date(Date.now() - 172800000).toISOString().split('T')[0],
        status: 'selesai',
        keterangan: 'Pesanan pertama',
        bukti_gambar: null
      }
    ];
    this.applyFilters();
    this.calculateStats();
  }
}