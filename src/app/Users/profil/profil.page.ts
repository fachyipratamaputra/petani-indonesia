import { Component, OnInit } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profil-users',
  templateUrl: './profil.page.html',
  styleUrls: ['./profil.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class ProfilUsersPage implements OnInit {
  profile = {
    nama: '-',
    role: '-',
    avatar: ''
  };

  personalInfo: any[] = [];

  settings = [
    { 
      icon: 'lock-closed-outline', 
      label: 'Ubah Password', 
      color: 'linear-gradient(135deg, #bf360c, #ff6d00)',
      action: () => this.changePassword() 
    },
    { 
      icon: 'notifications-outline', 
      label: 'Notifikasi', 
      value: 'Aktif',
      color: 'linear-gradient(135deg, #0d47a1, #1e88e5)',
      toggle: true,
      isActive: true,
      action: () => this.toggleNotification() 
    },
    { 
      icon: 'shield-checkmark-outline', 
      label: 'Keamanan', 
      value: 'Terlindungi',
      color: 'linear-gradient(135deg, #1b5e20, #43a047)',
      action: () => this.securitySettings() 
    },
    { 
      icon: 'language-outline', 
      label: 'Bahasa', 
      value: 'Indonesia',
      color: 'linear-gradient(135deg, #4a148c, #7b1fa2)',
      action: () => this.languageSettings() 
    },
    { 
      icon: 'moon-outline', 
      label: 'Mode Gelap', 
      color: 'linear-gradient(135deg, #37474f, #78909c)',
      toggle: true,
      isActive: false,
      action: () => this.toggleDarkMode() 
    },
    { 
      icon: 'information-circle-outline', 
      label: 'Tentang Aplikasi', 
      value: 'v1.0.0',
      color: 'linear-gradient(135deg, #455a64, #90a4ae)',
      action: () => this.aboutApp() 
    },
  ];

  iconColors = [
    'linear-gradient(135deg, #2e7d32, #4caf50)',
    'linear-gradient(135deg, #1565c0, #42a5f5)',
    'linear-gradient(135deg, #6a1b9a, #ab47bc)',
    'linear-gradient(135deg, #c62828, #ef5350)',
    'linear-gradient(135deg, #e65100, #ff9800)',
    'linear-gradient(135deg, #00695c, #26a69a)',
  ];

  constructor(private router: Router) {}

  ngOnInit() {
    this.loadUserData();
  }

  get avatarUrl(): string {
    if (this.profile.avatar) return this.profile.avatar;
    const nama = encodeURIComponent(this.profile.nama || 'User');
    return `https://ui-avatars.com/api/?name=${nama}&background=2e7d32&color=fff&size=200&bold=true`;
  }

  getIconColor(index: number): string {
    return this.iconColors[index % this.iconColors.length];
  }

  loadUserData() {
    const userData = localStorage.getItem('user');
    if (!userData) {
      console.warn('Tidak ada data user di localStorage');
      return;
    }

    let user: any;
    try {
      user = JSON.parse(userData);
    } catch (e) {
      console.error('Gagal parse data user:', e);
      return;
    }

    this.profile = {
      ...this.profile,
      nama: user.nama || '-',
      role: this.formatRole(user.role),
      avatar: user.foto || ''
    };

    this.personalInfo = [
      { icon: 'person-outline', label: 'Nama Lengkap', value: user.nama || '-' },
      { icon: 'at-outline', label: 'Username', value: user.username || '-' },
      { icon: 'mail-outline', label: 'Email', value: user.email || '-' },
      { icon: 'call-outline', label: 'No. Telepon', value: user.no_telepon || user.no_telp || '-' },
      { icon: 'location-outline', label: 'Alamat', value: user.alamat || '-' },
      { icon: 'calendar-outline', label: 'Bergabung Sejak', value: user.created_at ? new Date(user.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : '-' },
    ];
  }

  formatRole(role: string): string {
    if (!role) return '-';
    const roleMap: any = {
      admin: 'Administrator',
      petani: 'Petani',
      pekerja: 'Pekerja',
      user: 'Pemilik Lahan'
    };
    return roleMap[role] || role;
  }

  goBack() {
    this.router.navigate(['/user-dashboard']);
  }

  editProfile() {
    console.log('Edit profile clicked');
  }

  changeAvatar() {
    console.log('Change avatar clicked');
  }

  editField(info: any) {
    console.log('Edit field:', info.label);
  }

  changePassword() {
    console.log('Change password clicked');
  }

  toggleNotification() {
    console.log('Toggle notification');
  }

  securitySettings() {
    console.log('Security settings clicked');
  }

  languageSettings() {
    console.log('Language settings clicked');
  }

  toggleDarkMode() {
    console.log('Toggle dark mode');
  }

  aboutApp() {
    console.log('About app clicked');
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}