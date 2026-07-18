import { Component, signal, ViewChild, ElementRef, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { GRAFANA_CONFIG } from './grafana.config';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit, OnDestroy {
  protected readonly title = signal('center-pokemon');
  
  isLoading = signal(true);
  isRefreshing = signal(false);
  isMusicPlaying = signal(false);
  activeTab = signal<'main' | 'secondary'>('main');
  showSplash = signal(true);

  @ViewChild('bgMusic') bgMusicRef!: ElementRef<HTMLAudioElement>;
  
  // URL centralizada desde grafana.config.ts
  baseGrafanaUrl = GRAFANA_CONFIG.mainDashboardUrl;
  iframeSrc!: SafeResourceUrl;
  
  private mediaQueryList!: MediaQueryList;
  private themeListener!: (e: MediaQueryListEvent) => void;

  constructor(private sanitizer: DomSanitizer) {}

  ngOnInit() {
    // Splash screen timeout
    setTimeout(() => {
      this.showSplash.set(false);
    }, 4500);

    // Verificar que estamos en el navegador (no en SSR)
    if (typeof window !== 'undefined') {
      this.mediaQueryList = window.matchMedia('(prefers-color-scheme: dark)');
      this.themeListener = (e) => this.updateIframeTheme();
      
      this.mediaQueryList.addEventListener('change', this.themeListener);
      this.updateIframeTheme();
    } else {
      // Default SSR fallback
      const url = `${this.baseGrafanaUrl}?theme=dark&kiosk`;
      this.iframeSrc = this.sanitizer.bypassSecurityTrustResourceUrl(url);
      this.simulateLoading();
    }
  }

  ngOnDestroy() {
    if (typeof window !== 'undefined' && this.mediaQueryList && this.themeListener) {
      this.mediaQueryList.removeEventListener('change', this.themeListener);
    }
  }

  updateIframeTheme() {
    if (typeof window !== 'undefined') {
      // Usando el link exacto tal como lo compartiste sin parámetros extra
      const url = this.baseGrafanaUrl;
      this.iframeSrc = this.sanitizer.bypassSecurityTrustResourceUrl(url);
      this.simulateLoading();
    }
  }

  setTab(tab: 'main' | 'secondary') {
    this.activeTab.set(tab);
    if (tab === 'main') {
      this.baseGrafanaUrl = GRAFANA_CONFIG.mainDashboardUrl;
    } else {
      this.baseGrafanaUrl = GRAFANA_CONFIG.secondaryDashboardUrl;
    }
    this.refreshData();
  }

  refreshData() {
    this.isRefreshing.set(true);
    
    // Usando el link exacto tal cual
    const url = this.baseGrafanaUrl;
    
    // Forzar recarga del iframe
    this.iframeSrc = this.sanitizer.bypassSecurityTrustResourceUrl('about:blank');
    
    setTimeout(() => {
      this.iframeSrc = this.sanitizer.bypassSecurityTrustResourceUrl(url);
      this.simulateLoading();
      setTimeout(() => this.isRefreshing.set(false), 1500);
    }, 50);
  }

  onIframeLoad() {
    if (this.iframeSrc && this.iframeSrc.toString() !== 'about:blank') {
      this.isLoading.set(false);
    }
  }

  private simulateLoading() {
    this.isLoading.set(true);
    setTimeout(() => {
      this.isLoading.set(false);
    }, 1500);
  }

  toggleMusic() {
    const audio = this.bgMusicRef.nativeElement;
    if (this.isMusicPlaying()) {
      audio.pause();
      this.isMusicPlaying.set(false);
    } else {
      audio.volume = 0.1;
      audio.play().then(() => {
        this.isMusicPlaying.set(true);
      }).catch(err => {
        console.error('Autoplay de audio bloqueado:', err);
      });
    }
  }
}
