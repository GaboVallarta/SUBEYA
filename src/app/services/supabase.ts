import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseKey);
  }

  getUnidades() {
    return this.supabase.from('unidades').select('*');
  }

  // Buscar la unidad y su ruta relacionada usando el código (ej. 'C110' o 'B72')
  async getUnidadPorNumero(numeroEconomico: string) {
    // Limpiamos el texto para que 'C-110' busque 'C110' o similar de forma flexible
    const codigoBusqueda = numeroEconomico.replace(/-/g, '').trim(); // Convierte 'C-110' en 'C110'

    const { data, error } = await this.supabase
      .from('unidades')
      .select(`
        id,
        numero_economico,
        estado_actual,
        rutas!inner (
          id,
          codigo,
          descripcion
        )
      `)
      .ilike('rutas.codigo', `%${codigoBusqueda}%`); // Buscamos dentro de la tabla de rutas asociada

    if (error) {
      console.error('Error al obtener unidad:', error);
      return null;
    }

    if (data && data.length > 0) {
      return data[0]; // Devolvemos el primer resultado encontrado
    }
    
    return null;
  }

  async getUltimaOcupacion(unidadId: string) {
    const { data, error } = await this.supabase
      .from('registros_ocupacion')
      .select('pasajeros_totales, fecha_hora')
      .eq('unidad_id', unidadId)
      .order('fecha_hora', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      return { pasajeros_totales: 0 };
    }
    return data;
  }

 async getParadasPorRuta(rutaId: string) {
  const { data, error } = await this.supabase
    .from('paradas')
    .select('*')
    .eq('ruta_id', rutaId)
    .order('orden', { ascending: true });

  if (error) {
    console.error('❌ Error al obtener paradas:', error);
    return [];
  }

  return data || [];
}

  async getUltimaUbicacion(unidadId: string) {
    const { data, error } = await this.supabase
      .from('registros_ubicacion')
      .select(`
        fecha_hora,
        paradas (
          nombre_parada,
          orden
        )
      `)
      .eq('unidad_id', unidadId)
      .order('fecha_hora', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      return null;
    }
    return data;
  }

  // Registrar usuario con correo, contraseña y crear su perfil
  async registrarUsuario(email: string, password: string, nombre: string) {
    const nombreLimpio = nombre.trim();

    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nombre: nombreLimpio
        }
      }
    });

    if (error) throw error;

    if (data.user) {
      const { error: perfilError } = await this.supabase
        .from('perfiles')
        .upsert(
          [
            {
              id: data.user.id,
              nombre: nombreLimpio,
              email: email,
              rol: 'pasajero'
            }
          ],
          { onConflict: 'id' }
        );

      if (perfilError) {
        console.error('Error al crear/actualizar perfil:', perfilError);
        throw perfilError;
      }
    }

    return data;
  }

  // Iniciar sesión clásico con correo y contraseña
  async iniciarSesion(email: string, password: string) {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  }

  // Cerrar sesión
  async cerrarSesion() {
    await this.supabase.auth.signOut();
  }

  // Obtener usuario actual
  async getUsuarioActual() {
    const { data } = await this.supabase.auth.getUser();
    return data.user;
  }


  // Obtener comentarios de una ruta específica (con nombre del autor si hay relación con perfiles)
  async getComentariosPorRuta(rutaId: string) {
    const { data: comentariosData, error } = await this.supabase
      .from('comentarios')
      .select('id, usuario_id, ruta_id, contenido, creado_en')
      .eq('ruta_id', rutaId)
      .order('creado_en', { ascending: false });

    if (error || !comentariosData) {
      console.error('❌ Error al obtener comentarios:', error);
      return [];
    }

    const userIds = [...new Set(comentariosData.map((c) => c.usuario_id).filter(Boolean))];
    let mapaNombres: Record<string, string> = {};

    if (userIds.length > 0) {
      const { data: perfilesData, error: rpcError } = await this.supabase
        .rpc('obtener_nombres_perfiles', { p_ids: userIds });

      if (rpcError) {
        console.error('❌ Error al obtener nombres de perfiles:', rpcError);
      } else if (perfilesData) {
        mapaNombres = Object.fromEntries(
          perfilesData.map((p: any) => [p.id, p['nombre']])
        );
      }
    }

    return comentariosData.map((c) => ({
      ...c,
      autor_nombre: mapaNombres[c.usuario_id] || 'Usuario'
    }));
  }

  // Publicar un nuevo comentario ligado a ruta_id y al usuario autenticado
 // Publicar un nuevo comentario ligado a ruta_id y al usuario autenticado
  async crearComentario(rutaId: string, contenido: string) {
    const { data: authData, error: authError } = await this.supabase.auth.getUser();
    if (authError || !authData?.user) {
      throw new Error('Debes iniciar sesión para comentar.');
    }

    const user = authData.user;

    const { data, error } = await this.supabase
      .from('comentarios')
      .insert([
        {
          usuario_id: user.id,
          ruta_id: rutaId,
          contenido: contenido.trim()
        }
      ])
      .select('id, usuario_id, ruta_id, contenido, creado_en')
      .single();

    if (error) {
      console.error('❌ Error al crear comentario:', error);
      throw error;
    }

    // Buscar el nombre en 'perfiles' por el id del usuario autenticado
    const { data: perfilData } = await this.supabase
      .from('perfiles')
      .select('nombre')
      .eq('id', user.id)
      .single();

    return {
      ...data,
      autor_nombre: perfilData?.['nombre'] || user.user_metadata?.['nombre'] || user.email || 'Usuario'
    };
  }
  // Verificar si el usuario actual tiene rol 'admin'
  async esUsuarioAdmin(): Promise<boolean> {
    const user = await this.getUsuarioActual();
    if (!user) return false;

    const { data, error } = await this.supabase
      .from('perfiles')
      .select('rol')
      .eq('id', user.id)
      .single();

    if (error || !data) return false;
    return data['rol'] === 'admin';
  }

  // 1. Borrar cualquier comentario (admin o propio según RLS)
  async eliminarComentario(comentarioId: string) {
    const { error } = await this.supabase
      .from('comentarios')
      .delete()
      .eq('id', comentarioId);

    if (error) throw error;
  }

  // 2. Agregar una nueva ruta
  async crearRuta(codigo: string, descripcion: string) {
    const { data, error } = await this.supabase
      .from('rutas')
      .insert([{ codigo: codigo.trim(), descripcion: descripcion.trim() }])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // 3. Eliminar una ruta
  async eliminarRuta(rutaId: string) {
    const { error } = await this.supabase
      .from('rutas')
      .delete()
      .eq('id', rutaId);

    if (error) throw error;
  }

  // 4. Obtener lista de usuarios (solo funciona si es admin por RLS)
  async getTodosLosPerfiles() {
    const { data, error } = await this.supabase
      .from('perfiles')
      .select('id, nombre, email, rol, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // 5. Banear / eliminar usuario mediante RPC
  async banearUsuario(usuarioId: string) {
    const { error } = await this.supabase
      .rpc('eliminar_usuario_admin', { target_user_id: usuarioId });

    if (error) throw error;
  }
  async getEstadoBaneoActual(): Promise<boolean> {
    const user = await this.getUsuarioActual();
    if (!user) return false;

    const { data, error } = await this.supabase
      .from('perfiles')
      .select('baneado')
      .eq('id', user.id)
      .maybeSingle();

    if (error || !data) return false;
    return Boolean(data['baneado']);
  }

  async getUsuariosParaAdmin() {
    const { data, error } = await this.supabase
      .from('perfiles')
      .select('id, nombre, email, rol, baneado, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async setEstadoBaneoUsuario(usuarioId: string, baneado: boolean) {
    const { error } = await this.supabase
      .rpc('cambiar_estado_baneo_usuario', {
        target_user_id: usuarioId,
        nuevo_estado: baneado
      });

    if (error) throw error;
  }


}