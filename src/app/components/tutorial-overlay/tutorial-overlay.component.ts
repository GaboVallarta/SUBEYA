import { Component, OnDestroy, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { IonButton } from '@ionic/angular';
import { TutorialService, PasoTutorial } from '../../services/tutorial';

@Component({
  selector: 'app-tutorial-overlay',
  standalone: true,
  imports: [CommonModule, IonButton],
  template: `
    <div *ngIf="pasoActual && rect" class="tutorial-root">
      <div class="tutorial-click-blocker"></div>

      <div
        class="tutorial-spotlight"
        [style.top.px]="rect.top - 6"
        [style.left.px]="rect.left - 6"
        [style.width.px]="rect.width + 12"
        [style.height.px]="rect.height + 12"
        [style.pointer-events]="pasoActual.permitirClickElemento ? 'none' : 'auto'">
      </div>

      <div
        class="tutorial-card"
        [style.top.px]="cardTop">
        <div class="tutorial-step-badge">
          Paso {{ indiceActual + 1 }} de {{ totalPasos }}
        </div>
        <h3>{{ pasoActual.titulo }}</h3>
        <p>{{ pasoActual.descripcion }}</p>

        <div class="tutorial-actions">
          <ion-button fill="clear" size="small" color="medium" (click)="saltar()">
            Saltar
          </ion-button>

          <ion-button
            *ngIf="!pasoActual.permitirClickElemento"
            size="small"
            shape="round"
            color="success"
            (click)="siguiente()">
            {{ indiceActual + 1 === totalPasos ? '¡Listo!' : 'Siguiente' }}
          </ion-button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .tutorial-root {
      position: fixed;
      inset: 0;
      z-index: 99999;
      pointer-events: none;
    }
    .tutorial-click-blocker {
      position: fixed;
      inset: 0;
      background: transparent;
      pointer-events: none;
    }
    .tutorial-spotlight {
      position: fixed;
      border-radius: 16px;
      box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.74), 0 0 0 3px #2dd36f;
      transition: all 0.28s ease;
      z-index: 100000;
    }
    .tutorial-card {
      position: fixed;
      left: 50%;
      transform: translateX(-50%);
      width: min(90vw, 360px);
      background: #ffffff;
      color: #1e293b;
      border-radius: 16px;
      padding: 16px;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
      pointer-events: auto;
      z-index: 100001;
      transition: top 0.28s ease;
    }
    .tutorial-step-badge {
      font-size: 11px;
      font-weight: 700;
      color: #16a34a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }
    .tutorial-card h3 {
      margin: 0 0 6px 0;
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
    }
    .tutorial-card p {
      margin: 0 0 14px 0;
      font-size: 13.5px;
      line-height: 1.45;
      color: #475569;
    }
    .tutorial-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  `]
})
export class TutorialOverlayComponent implements OnInit, OnDestroy {
  pasoActual: PasoTutorial | null = null;
  indiceActual = 0;
  totalPasos = 0;
  rect: DOMRect | null = null;
  cardTop = 120;

  private subs = new Subscription();
  private retryTimer: any;

  constructor(
    private tutorialService: TutorialService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.totalPasos = this.tutorialService.pasos.length;
  }

  ngOnInit() {
    this.subs.add(
      this.tutorialService.pasoActual$.subscribe((idx) => {
        if (idx === null) {
          this.pasoActual = null;
          this.rect = null;
          this.cdr.detectChanges();
          return;
        }
        this.indiceActual = idx;
        this.pasoActual = this.tutorialService.getPasoActual();
        this.ubicarElementoConReintentos();
      })
    );

    this.subs.add(
      this.router.events
        .pipe(filter((ev) => ev instanceof NavigationEnd))
        .subscribe(() => {
          if (this.pasoActual) {
            this.ubicarElementoConReintentos();
          }
        })
    );

    window.addEventListener('resize', this.recalcularPosicion);
    window.addEventListener('scroll', this.recalcularPosicion, true);
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
    clearTimeout(this.retryTimer);
    window.removeEventListener('resize', this.recalcularPosicion);
    window.removeEventListener('scroll', this.recalcularPosicion, true);
  }

  private ubicarElementoConReintentos(intentos = 0) {
    clearTimeout(this.retryTimer);
    if (!this.pasoActual) return;

    const el = document.getElementById(this.pasoActual.selectorId);
    if (!el) {
      if (intentos < 15) {
        this.retryTimer = setTimeout(() => this.ubicarElementoConReintentos(intentos + 1), 150);
      }
      return;
    }

    el.scrollIntoView({ behavior: 'smooth', block: 'center' });

    setTimeout(() => {
      this.recalcularPosicion();
    }, 320);
  }

  private recalcularPosicion = () => {
    if (!this.pasoActual) return;
    const el = document.getElementById(this.pasoActual.selectorId);
    if (!el) return;

    const r = el.getBoundingClientRect();
    this.rect = r;

    const cardHeightEst = 175;
    const espacioAbajo = window.innerHeight - r.bottom;
    if (espacioAbajo >= cardHeightEst + 24) {
      this.cardTop = r.bottom + 16;
    } else {
      this.cardTop = Math.max(16, r.top - cardHeightEst - 16);
    }

    this.cdr.detectChanges();
  };

  siguiente() {
    this.tutorialService.siguientePaso();
  }

  saltar() {
    this.tutorialService.finalizarTutorial();
  }
}