import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonInput,
  IonButton
} from '@ionic/angular';
import { SupabaseService } from '../../services/supabase';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonInput,
    IonButton
  ]
})
export class LoginPage {
  esRegistro: boolean = false;
  nombre: string = '';
  email: string = '';
  password: string = '';
  mensajeError: string = '';
  mensajeExito: string = '';
  cargando: boolean = false;
  mostrarPassword = false;

  toggleMostrarPassword() {
    this.mostrarPassword = !this.mostrarPassword;
  }
  constructor(
    private supabaseService: SupabaseService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  alternarModo() {
    this.esRegistro = !this.esRegistro;
    this.mensajeError = '';
    this.mensajeExito = '';
  }

  async procesarFormulario() {
    this.mensajeError = '';
    this.mensajeExito = '';

    if (!this.email.trim() || !this.password.trim() || (this.esRegistro && !this.nombre.trim())) {
      this.mensajeError = 'Por favor llena todos los campos.';
      return;
    }

    this.cargando = true;
    this.cdr.detectChanges();

    console.log('⏳ [AUTH] Iniciando proceso...', { esRegistro: this.esRegistro, email: this.email.trim() });

    try {
      if (this.esRegistro) {
        const res = await this.supabaseService.registrarUsuario(
          this.email.trim(),
          this.password,
          this.nombre.trim()
        );
        console.log('✅ [AUTH] Registro completado:', res);
        this.mensajeExito = '¡Cuenta creada! Ya puedes iniciar sesión.';
        this.esRegistro = false;
        this.password = '';
      } else {
        const res = await this.supabaseService.iniciarSesion(this.email.trim(), this.password);
        console.log('✅ [AUTH] Sesión iniciada:', res);
        this.router.navigate(['/home']);
      }
    } catch (error: any) {
      console.error('❌ [AUTH] Error en procesarFormulario:', error);
      this.mensajeError = error?.message || 'Ocurrió un error al procesar la solicitud.';
    } finally {
      this.cargando = false;
      this.cdr.detectChanges();
      console.log('🏁 [AUTH] Proceso finalizado, cargando =', this.cargando);
    }
  }
}