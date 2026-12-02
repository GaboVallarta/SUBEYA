import { Component, OnInit, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import * as L from 'leaflet';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonButtons,
  IonIcon,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonModal,
  IonItem,
  IonInput,
  IonPopover,
  IonList,
  IonLabel,
  IonRefresher,
  IonRefresherContent
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  menuOutline,
  chevronDownOutline,
  chevronUpOutline,
  peopleOutline,
  mapOutline,
  locationOutline,
  expandOutline,
  closeOutline,
  chatbubbleEllipsesOutline,
  sendOutline
} from 'ionicons/icons';
import { SupabaseService } from '../../services/supabase';

@Component({
  selector: 'app-select-unit',
  templateUrl: './select-unit.page.html',
  styleUrls: ['./select-unit.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonButtons,
    IonIcon,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonModal,
    IonItem,
    IonInput,
    IonPopover,
    IonList,
    IonLabel,
    IonRefresher,
    IonRefresherContent

  ]
})
export class SelectUnitPage implements OnInit, AfterViewInit {
  private map: any;
  private markersLayer = L.layerGroup();

  private modalMap: any;
  private modalMarkersLayer = L.layerGroup();
  mapaCompletoAbierto: boolean = false;

  numeroCamion: string = '###';
  menuAbierto: boolean = false;
  estadoCapacidad: string = 'Vacío';
  ultimaUbicacionTexto: string = '';
  paradas: any[] = [];
  private ultimaUbicacionData: any = null;

  // Estado para comentarios de la ruta
  rutaActualId: string = '';
  comentarios: any[] = [];
  nuevoComentario: string = '';
  enviandoComentario: boolean = false;
  errorComentario: string = '';
  esAdmin = false;
  usuarioActualId: string | null = null;


  //baneando ando
  usuarioBaneado = false;
  modalUsuariosAbierto = false;
  cargandoUsuarios = false;
  usuariosLista: any[] = [];
  

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private supabaseService: SupabaseService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({
      menuOutline,
      chevronDownOutline,
      chevronUpOutline,
      peopleOutline,
      mapOutline,
      locationOutline,
      expandOutline,
      closeOutline,
      chatbubbleEllipsesOutline,
      sendOutline
    });
  }

  ngAfterViewInit() {
    this.initMap();
  }

  ionViewDidEnter() {
    if (this.map) {
      this.map.invalidateSize();
    }
  }

  initMap() {
    if (this.map) return;

    this.map = L.map('map').setView([20.6597, -103.3496], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(this.map);

    this.markersLayer.addTo(this.map);

    setTimeout(() => {
      this.map.invalidateSize();
    }, 100);
  }

  abrirMapaCompleto() {
    this.mapaCompletoAbierto = true;
  }


  private async cargarEstadoUsuario() {
    try {
      const user = await this.supabaseService.getUsuarioActual();
      this.usuarioActualId = user?.id || null;
      this.esAdmin = await this.supabaseService.esUsuarioAdmin();
      this.usuarioBaneado = await this.supabaseService.getEstadoBaneoActual();
      this.cdr.detectChanges();
    } catch (err) {
      console.error('❌ Error al cargar estado de usuario/admin:', err);
    }
  }

  onModalMapaAbierto() {
    if (!this.modalMap) {
      this.modalMap = L.map('map-modal').setView([20.6597, -103.3496], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      }).addTo(this.modalMap);
      this.modalMarkersLayer.addTo(this.modalMap);
    }

    setTimeout(() => {
      this.modalMap.invalidateSize();
      this.pintarEnMapa(this.modalMap, this.modalMarkersLayer, this.paradas, this.ultimaUbicacionData, this.numeroCamion);
    }, 100);
  }

  cerrarMapaCompleto() {
    this.mapaCompletoAbierto = false;
  }

  async ngOnInit() {
    await this.cargarEstadoUsuario();

    const idRuta = this.route.snapshot.paramMap.get('id');
    const nombreVisual = this.route.snapshot.queryParamMap.get('nombre');
    if (idRuta) {
      this.numeroCamion = nombreVisual ? nombreVisual.toUpperCase() : 'UNIDAD';
      await this.cargarDatosPorIdRuta(idRuta, this.numeroCamion);
    }

    this.cdr.detectChanges();
  }

  toggleMenu() {
    this.menuAbierto = !this.menuAbierto;
  }

  async seleccionarCamion(idRuta: string, nombreVisual: string) {
    this.numeroCamion = nombreVisual.toUpperCase();
    this.menuAbierto = false;

    await this.cargarDatosPorIdRuta(idRuta, this.numeroCamion);
    this.cdr.detectChanges();
  }

  async cargarDatosPorIdRuta(rutaId: string, nombreCamion: string) {
    console.log(`🔍 [DEBUG] Buscando unidad por ID de ruta: "${rutaId}"`);
    this.rutaActualId = rutaId;

    try {
      const { data: unidadData, error: errorUnidad } = await this.supabaseService.getUnidades()
        .eq('ruta_id', rutaId)
        .single();

      if (errorUnidad || !unidadData) {
        console.warn(`⚠️ [DEBUG] No se encontró unidad para el ID de ruta: "${rutaId}"`, errorUnidad);
        return;
      }

      const ocupacion = await this.supabaseService.getUltimaOcupacion(unidadData.id);
      const totalPasajeros = ocupacion?.pasajeros_totales || 0;
      this.estadoCapacidad = this.calcularEstadoCapacidad(totalPasajeros);

      const listaParadas = await this.supabaseService.getParadasPorRuta(rutaId);
      if (listaParadas.length > 0) {
        this.paradas = listaParadas;
      }

      const ultimaUbicacion = await this.supabaseService.getUltimaUbicacion(unidadData.id);
      this.ultimaUbicacionData = ultimaUbicacion;

      if (ultimaUbicacion && ultimaUbicacion.paradas) {
        const nombreParada = (ultimaUbicacion.paradas as any).nombre_parada;
        this.ultimaUbicacionTexto = `Última detección en: ${nombreParada}`;
      } else {
        this.ultimaUbicacionTexto = 'Sin registros recientes de ubicación';
      }

      this.actualizarMapaConRutaYParadas(this.paradas, this.ultimaUbicacionData, nombreCamion);

      // Cargar comentarios ligados a esta ruta
      this.comentarios = await this.supabaseService.getComentariosPorRuta(rutaId);

    } catch (err) {
      console.error('❌ [DEBUG] Excepción al buscar por ID:', err);
    }
  }

  async publicarComentario() {
    this.errorComentario = '';

    if (this.usuarioBaneado) {
      this.errorComentario = 'Tu cuenta tiene restringida la publicación de comentarios.';
      this.cdr.detectChanges();
      return;
    }

    if (!this.nuevoComentario.trim()) {
      this.errorComentario = 'Escribe algo antes de publicar.';
      return;
    }

    if (!this.rutaActualId) {
      this.errorComentario = 'No hay una ruta seleccionada.';
      return;
    }

    this.enviandoComentario = true;
    this.cdr.detectChanges();

    try {
      const creado = await this.supabaseService.crearComentario(
        this.rutaActualId,
        this.nuevoComentario
      );
      this.comentarios = [creado, ...this.comentarios];
      this.nuevoComentario = '';
    } catch (err: any) {
      this.errorComentario = err?.message || 'No se pudo guardar el comentario.';
    } finally {
      this.enviandoComentario = false;
      this.cdr.detectChanges();
    }
  }

  actualizarMapaConRutaYParadas(paradas: any[], ultimaUbicacion: any, nombreCamion: string) {
    if (this.map) {
      this.pintarEnMapa(this.map, this.markersLayer, paradas, ultimaUbicacion, nombreCamion);
    }
    if (this.modalMap && this.mapaCompletoAbierto) {
      this.pintarEnMapa(this.modalMap, this.modalMarkersLayer, paradas, ultimaUbicacion, nombreCamion);
    }
  }

  private pintarEnMapa(
    targetMap: any,
    targetLayer: L.LayerGroup,
    paradas: any[],
    ultimaUbicacion: any,
    nombreCamion: string
  ) {
    targetLayer.clearLayers();

    const colorRuta = nombreCamion.includes('110') ? '#3880ff' : '#eb444a';
    const latLngs: L.LatLngExpression[] = [];
    const ultimaParadaId = ultimaUbicacion?.parada_id || ultimaUbicacion?.paradas?.id;
    const ultimaParadaNombre = ultimaUbicacion?.paradas?.nombre_parada;

    paradas.forEach((parada, index) => {
      if (parada.latitud != null && parada.longitud != null) {
        const coord: [number, number] = [Number(parada.latitud), Number(parada.longitud)];
        latLngs.push(coord);

        const esUltima =
          (ultimaParadaId && parada.id === ultimaParadaId) ||
          (ultimaParadaNombre && parada.nombre_parada === ultimaParadaNombre);

        const iconoPin = L.divIcon({
          className: 'custom-pin',
          html: `<div style="background-color: ${esUltima ? '#ffc409' : colorRuta}; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 10px;">${parada.orden ?? index + 1}</div>`,
          iconSize: [24, 24]
        });

        const marker = L.marker(coord, { icon: iconoPin });

        if (esUltima) {
          marker.bindPopup(`<b>¡Última parada que tomó!</b><br>${parada.nombre_parada}`).openPopup();
        } else {
          marker.bindPopup(`<b>Parada:</b> ${parada.nombre_parada}`);
        }

        targetLayer.addLayer(marker);
      }
    });

    if (latLngs.length > 0) {
      const bounds = L.latLngBounds(latLngs);
      targetMap.fitBounds(bounds, { padding: [50, 50] });
    }
  }

  calcularEstadoCapacidad(pasajeros: number): string {
    if (pasajeros === 0) return 'Vacío';
    if (pasajeros <= 10) return 'Disponibilidad alta';
    if (pasajeros <= 20) return 'Disponibilidad media';
    if (pasajeros <= 30) return 'Disponibilidad baja';
    return 'Lleno';
  }

  obtenerEstiloEstado(estado: string) {
    switch (estado) {
      case 'Vacío':
        return { 'background': '#f1f5f9', 'color': '#475569', 'border': '1px solid #cbd5e1' };
      case 'Disponibilidad alta':
        return { 'background': '#dcfce7', 'color': '#166534', 'border': '1px solid #bbf7d0' };
      case 'Disponibilidad media':
        return { 'background': '#fef9c3', 'color': '#854d0e', 'border': '1px solid #fde047' };
      case 'Disponibilidad baja':
        return { 'background': '#ffedd5', 'color': '#9a3412', 'border': '1px solid #fed7aa' };
      case 'Lleno':
        return { 'background': '#fee2e2', 'color': '#991b1b', 'border': '1px solid #fecaca' };
      default:
        return { 'background': '#f1f5f9', 'color': '#475569', 'border': '1px solid #cbd5e1' };
    }
  }


  menuNavAbierto = false;
eventoMenuNav: any;

abrirMenuNavegacion(ev: Event) {
  this.eventoMenuNav = ev;
  this.menuNavAbierto = true;
}

irASeccion(seccion: 'unidad' | 'capacidad' | 'mapa' | 'comentarios') {
  this.menuNavAbierto = false;

  if (seccion === 'unidad') {
    this.menuAbierto = true;
  }

  setTimeout(() => {
    const el = document.getElementById(`seccion-${seccion}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 120);
}

async cerrarSesion() {
  this.menuNavAbierto = false;
  try {
    await this.supabaseService.cerrarSesion();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  } catch (error) {
    console.error('❌ Error al cerrar sesión:', error);
  }
}

  async borrarComentario(comentarioId: string) {
    const confirmar = window.confirm('¿Seguro que deseas eliminar este comentario?');
    if (!confirmar) return;

    try {
      await this.supabaseService.eliminarComentario(comentarioId);
      this.comentarios = this.comentarios.filter((c) => c.id !== comentarioId);
      this.cdr.detectChanges();
    } catch (error) {
      console.error('❌ Error al eliminar comentario:', error);
      alert('No se pudo eliminar el comentario.');
    }
  }


  async abrirModalUsuarios() {
    this.menuNavAbierto = false;
    this.modalUsuariosAbierto = true;
    await this.cargarUsuarios();
  }

  async cargarUsuarios() {
    this.cargandoUsuarios = true;
    this.cdr.detectChanges();
    try {
      this.usuariosLista = await this.supabaseService.getUsuariosParaAdmin();
    } catch (error) {
      console.error('❌ Error al cargar usuarios:', error);
    } finally {
      this.cargandoUsuarios = false;
      this.cdr.detectChanges();
    }
  }

  async toggleBanUsuario(usuario: any) {
    const nuevoEstado = !usuario.baneado;
    const accionTexto = nuevoEstado ? 'banear' : 'desbanear';
    const confirmar = window.confirm(
      `¿Seguro que deseas ${accionTexto} a ${usuario.nombre || usuario.email || 'este usuario'}?`
    );
    if (!confirmar) return;

    try {
      await this.supabaseService.setEstadoBaneoUsuario(usuario.id, nuevoEstado);
      usuario.baneado = nuevoEstado;
      this.cdr.detectChanges();
    } catch (error: any) {
      console.error(`❌ Error al ${accionTexto} usuario:`, error);
      alert(error?.message || `No se pudo ${accionTexto} al usuario.`);
    }
  }
  async refrescarPagina(event: any) {
    try {
      await this.cargarEstadoUsuario();

      const idRutaActual =
        this.rutaActualId || this.route.snapshot.paramMap.get('id');

      if (idRutaActual) {
        await this.cargarDatosPorIdRuta(idRutaActual, this.numeroCamion);
      }

      if (this.map) {
        this.map.invalidateSize();
      }

      this.cdr.detectChanges();
    } catch (error) {
      console.error('❌ Error al refrescar la página:', error);
    } finally {
      event?.target?.complete();
    }
  }




}