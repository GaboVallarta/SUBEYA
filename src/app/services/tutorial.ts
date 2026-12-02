import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface PasoTutorial {
  id: string;
  ruta: string;
  selectorId: string;
  titulo: string;
  descripcion: string;
  permitirClickElemento?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TutorialService {
  private readonly STORAGE_KEY = 'subeya_tutorial_completado_v1';

  readonly pasos: PasoTutorial[] = [
    {
      id: 'elegir-ruta',
      ruta: '/select-unit',
      selectorId: 'tutorial-rutas-lista',
      titulo: '1. Elige tu ruta',
      descripcion: 'Aquí seleccionas el camión que vas a tomar. Toca una unidad para continuar.',
      permitirClickElemento: true
    },
    {
      id: 'cambiar-unidad',
      ruta: '/select-unit',
      selectorId: 'seccion-unidad',
      titulo: '2. Cambia de camión',
      descripcion: 'Si necesitas ver otra unidad, toca este botón amarillo para cambiar de ruta rápidamente.'
    },
    {
      id: 'capacidad',
      ruta: '/select-unit',
      selectorId: 'seccion-capacidad',
      titulo: '3. Capacidad en tiempo real',
      descripcion: 'Aquí te mostramos qué tan lleno viene el camión (Vacío, Disponibilidad alta, media, baja o Lleno).'
    },
    {
      id: 'mapa-paradas',
      ruta: '/select-unit',
      selectorId: 'seccion-mapa',
      titulo: '4. Mapa y paradas',
      descripcion: 'Revisa los puntos de parada en el mapa, ábrelo en pantalla completa o consulta el orden de paradas.'
    },
    {
      id: 'comentarios',
      ruta: '/select-unit',
      selectorId: 'seccion-comentarios',
      titulo: '5. Comentarios de pasajeros',
      descripcion: 'Entérate si el camión viene cerca o comparte cómo viene el servicio con otros usuarios.'
    },
    {
      id: 'menu-nav',
      ruta: '/select-unit',
      selectorId: 'btn-menu-nav',
      titulo: '6. Menú rápido',
      descripcion: 'Desde aquí puedes navegar directo a cualquier sección o cerrar tu sesión.'
    }
  ];

  private pasoActualSubject = new BehaviorSubject<number | null>(null);
  pasoActual$ = this.pasoActualSubject.asObservable();

  iniciarSiEsPrimeraVez() {
    const yaVisto = localStorage.getItem(this.STORAGE_KEY);
    if (!yaVisto) {
      this.iniciarTutorial();
    }
  }

  iniciarTutorial() {
    this.pasoActualSubject.next(0);
  }

  getIndiceActual(): number | null {
    return this.pasoActualSubject.value;
  }

  getPasoActual(): PasoTutorial | null {
    const idx = this.pasoActualSubject.value;
    if (idx === null || idx < 0 || idx >= this.pasos.length) return null;
    return this.pasos[idx];
  }

  siguientePaso() {
    const idx = this.pasoActualSubject.value;
    if (idx === null) return;

    if (idx + 1 < this.pasos.length) {
      this.pasoActualSubject.next(idx + 1);
    } else {
      this.finalizarTutorial();
    }
  }

  finalizarTutorial() {
    localStorage.setItem(this.STORAGE_KEY, 'true');
    this.pasoActualSubject.next(null);
  }
}