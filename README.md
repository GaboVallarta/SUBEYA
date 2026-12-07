# Subeya

Aplicación móvil y web enfocada en el monitoreo de transporte público urbano (rutas en Guadalajara, como **Camión C-110** y **Camión C-72**). Permite a los pasajeros consultar en tiempo real el nivel de ocupación de una unidad, ubicar las paradas de su ruta en un mapa interactivo y compartir reportes o comentarios sobre el estado del servicio.

---

## Características principales

* **Autenticación y gestión de perfiles:** Registro e inicio de sesión mediante Supabase Auth, con creación automática de perfiles de usuario a través de triggers en PostgreSQL.
* **Consulta de ocupación en tiempo real:** Visualización clara del estado de capacidad de cada unidad en 5 niveles:
  * *Vacío*
  * *Disponibilidad alta*
  * *Disponibilidad media*
  * *Disponibilidad baja*
  * *Lleno*
* **Mapa interactivo y listado de paradas:** Integración con **Leaflet** y OpenStreetMap para visualizar los puntos de parada numerados en vista compacta y en pantalla completa (`<ion-modal>`), junto con el listado ordenado de paradas de la ruta.
* **Reportes y comentarios comunitarios:** Feed en tiempo real donde los pasajeros pueden publicar avisos sobre el servicio y eliminar sus propias publicaciones.
* **Panel de administración y moderación:** Herramientas exclusivas para administradores (`rol = 'admin'`) para listar usuarios registrados, aplicar o revertir bloqueos (`baneado`) y moderar comentarios.
* **Experiencia nativa móvil:** Navegación rápida mediante menú desplegable (`<ion-popover>`) y actualización de datos mediante gesto *Pull-to-Refresh* (`<ion-refresher>`).

---

## Stack Tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Frontend** | Ionic Framework + Angular (Standalone Components), TypeScript, HTML5, SCSS |
| **Backend / BaaS** | Supabase (PostgreSQL, Auth, Row-Level Security, Triggers, Funciones RPC) |
| **Mapas** | Leaflet (`L`) + OpenStreetMap Tiles |
| **Ecosistema IoT / Hardware** | Raspberry Pi 5, ESP8266 y Google Coral (prototipo de conteo de pasajeros) |

---

## Arquitectura y Seguridad en Base de Datos

La lógica de permisos y protección de datos está respaldada directamente en PostgreSQL mediante **Row-Level Security (RLS)**:

1. **Creación automática de perfiles:** Al registrarse un usuario con `supabase.auth.signUp()`, el trigger `handle_new_user()` inserta automáticamente su registro en `public.perfiles` con el rol por defecto `'usuario'`.
2. **Control de roles:** Los roles válidos del sistema son `'usuario'` y `'admin'`, validados en el servidor mediante la función `public.es_admin()`.
3. **Moderación y bloqueos:**
   * Los administradores gestionan el estado de bloqueo de cuentas mediante la función RPC `public.cambiar_estado_baneo_usuario`.
   * Las políticas `RESTRICTIVE` en la tabla `comentarios` impiden desde la API que usuarios marcados con `baneado = true` inserten o eliminen registros.

---

## Instalación y ejecución local

### Prerrequisitos
* [Node.js](https://nodejs.org/) (v18 o superior)
* [Ionic CLI](https://ionicframework.com/docs/cli):
  ```bash
  npm install -g @ionic/cli
