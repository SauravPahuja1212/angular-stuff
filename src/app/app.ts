import { Component, effect, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DecisionTableVisualizerComponent } from './tools/decision-table-visualizer/decision-table-visualizer.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, DecisionTableVisualizerComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('angular-stuff');

  // theme: 'dark' | 'light'
  protected readonly theme = signal<'dark' | 'light'>(this.getInitialTheme());

  constructor() {
    // react to theme changes and apply to document root
    effect(() => {
      const currentTheme = this.theme();
      const root = document.documentElement; // <html>
      root.setAttribute('data-theme', currentTheme);
      try {
        localStorage.setItem('theme', currentTheme);
      } catch {}
    });
  }

  toggleTheme(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
  }

  private getInitialTheme(): 'dark' | 'light' {
    try {
      const saved = localStorage.getItem('theme') as 'dark' | 'light' | null;
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    const prefersLight =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    return prefersLight ? 'light' : 'dark';
  }
}
