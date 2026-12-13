import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

// 🔥 FIX: bundling SEMUA ikon Ionicons langsung ke JS bundle,
// jadi ion-icon gak perlu fetch SVG dari CDN (unpkg.com) tiap kali render.
import { addIcons } from 'ionicons';
import * as allIcons from 'ionicons/icons';
addIcons(allIcons);

bootstrapApplication(AppComponent, appConfig)