# LagunaBus Front

Aplicación web de LagunaBus. Este repositorio contiene únicamente el frontend; la documentación académica del proyecto permanece en la carpeta workspace madre.

## Requisitos

- Node.js 24
- npm 11

## Desarrollo local

```powershell
npm ci
npm run dev
```

La consulta y gestión de rutas usa `VITE_API_URL` como origen del backend (por ejemplo, `http://localhost:3000`; no agregues `/api/v1`). La interfaz concatena las rutas reales bajo `/api/v1/rutas`. El servicio de autenticación existente usa `VITE_API_BASE_URL` y, si no se define, apunta a `http://localhost:3000/api/v1`. Las variables `VITE_*` son públicas y nunca deben contener secretos.

Para desarrollo local, copia `.env.example` a `.env.local` y ajusta las URLs si el backend escucha en otro origen.

Para desplegar esta SPA en Vercel, `vercel.json` reescribe las rutas del cliente a `index.html`, de modo que React Router funcione al abrir o recargar rutas directamente.

## Consulta y gestión de rutas (CM-28)

- `/rutas`: catálogo público conectado a `GET /api/v1/rutas?activo=true` y `GET /api/v1/rutas/:id`; solo solicita rutas activas.
- `/admin/rutas`: requiere una sesión válida con rol `admin` (incluye `route_admin` según el rol principal del backend); sin sesión válida o sin el rol, redirige a `/login`. El directorio consulta `GET /api/v1/rutas` sin filtro para mostrar rutas activas e inactivas y permite crear (`POST`), editar (`PATCH`) y desactivar (`DELETE`) rutas con los campos que valida el backend.
- Las vistas omiten campos vacíos, UUID y fecha de creación de las fichas visibles al usuario; mientras esperan respuestas muestran skeletons con shimmer.
- Las escrituras requieren token Bearer y autorización `route_admin` en el backend. `DELETE` realiza una desactivación lógica (`activo: false`), no un borrado físico.
- El contrato de rutas no incluye zona, paradas, teléfonos ni unidades; esas secciones de demostración se retiraron en lugar de presentarlas como datos reales.
- Configura `VITE_API_URL` con el origen del backend y permite el origen del Front en `CORS_ORIGIN`. No se añade fallback a datos mock si la API falla.

## Módulo de unidades admin (CM-35)

- `/admin/camiones` y la vista de usuario usan el mismo visor 3D; carga las texturas de piso, placas y sillas de `public/models/autobus` y renderiza los vidrios translúcidos. El color de ruta solo modifica el material de carrocería configurable.
- Guardar actualiza `color_hex` y `texto_frente_1`, `texto_frente_2`, `texto_lado_izq` y `texto_lado_der` mediante `PATCH /api/v1/rutas/:id`; son datos de configuración asociados a la ruta, no un registro independiente de unidades.
- `/admin/camiones` carga los cuatro textos al cambiar de ruta y los guarda junto con el color. `Camion.jsx` y `Detalle.jsx` pasan los valores a `BusViewer.jsx`, que los dibuja con `CanvasTexture` en el frente y los dos costados del modelo.

## Desvíos temporales (CM-38)

- `/admin/rutas`: el administrador puede registrar un desvío de una ruta activa indicando motivo, fechas de inicio/fin y geometría alterna GeoJSON `LineString`. Las fechas se envían en ISO 8601 con zona UTC; el backend valida el rol, la propiedad de la ruta y los periodos solapados.
- `/rutas` y `/detalle`: muestran un aviso para las rutas cuyo backend entrega `desvio_temporal` vigente, incluyendo motivo y fechas. El Front no calcula ni publica rutas alternas automáticamente.
- La geometría base se conserva; si una ruta aún no tiene geometría, se debe agregar en el formulario de edición antes de programar un desvío.


## Módulo de paradas (CM-29)

La implementación está publicada en la rama `CM-29-modulo-de-paradas` (commit `4a118ce`); aún no está integrada en `devl`. Incluye el listado y búsqueda de paradas, alta, edición, activación/desactivación y eliminación; también permite consultar las paradas de una ruta, asignarlas por sentido y ordenarlas. El Front consume `/api/v1/paradas` y las relaciones `/api/v1/rutas/:id/paradas`.

La disponibilidad local de estas pantallas depende de usar la rama CM-29 y ejecutar el backend desde su rama correspondiente. No se documenta como parte de `devl` hasta integrar ambos cambios.

## Alertas administrativas (CM-37)

- `/admin/alertas` muestra alertas de las rutas asignadas, permite filtrar por estado y ofrece únicamente las transiciones válidas de revisión.
- El dashboard resume las alertas activas. La API valida en servidor el rol `route_admin` y la asignación de ruta; el Front no publica avisos a pasajeros.
- La generación se basa en cuatro reportantes distintos dentro de una ventana configurable de 60 minutos. La llamada de CM-36 al guardar reportes todavía es necesaria para activar el cálculo automáticamente.

## Gestión SuperAdmin (CM-49)

- `/superadmin` es una pantalla independiente del panel de rutas, protegida por el rol exacto `application_admin`; inicia sesión sin cargar la navegación administrativa de rutas.
- Permite buscar/filtrar cuentas, registrar usuarios y administradores de rutas, editar nombre/usuario, activar/desactivar y eliminar cuentas con confirmación.
- `/admin` requiere `route_admin` exacto y excluye explícitamente a `application_admin`, incluso si una cuenta tuviera ambos roles. El API aplica su propia autorización. El Front no permite asignar ni editar el rol `application_admin`.
- El primer SuperAdmin y las cuentas adicionales se aprovisionan con `npm run bootstrap:superadmin` desde Back; después inician sesión para acceder a `/superadmin`. Las contraseñas se solicitan en la terminal, no en esta pantalla.

## Reportes ciudadanos (CM-36)

- `/reportar` está disponible dentro de la sesión de usuario.
- Permite elegir tipo, ruta y/o parada, coordenadas aproximadas opcionales y descripción de hasta 2000 caracteres.
- El límite de cinco reportes por día se aplica en el backend, no solo en la interfaz.
- El formulario no confirma un incidente ni publica una alerta; ambos estados quedan sujetos a revisión administrativa.

## Comprobación

```powershell
npm test
npm run build
```

GitHub Actions ejecuta la compilación en cada pull request dirigido a `devl` o `prod` y en cada push a esas ramas.

## Ramas y primer push

- `devl`: rama de integración para cambios generales.
- `prod`: rama estable y base para despliegues.
- Flujo recomendado: ramas de tarea hacia `devl`; PR de `devl` hacia `prod` para liberar una versión.

Después de crear un repositorio remoto vacío en GitHub y copiar su URL:

```powershell
git remote add origin <URL_DEL_REPO>
git add .
git commit -m "chore: scaffold frontend"
git push -u origin prod
git switch -c devl
git push -u origin devl
```

Selecciona `prod` como rama predeterminada en GitHub. El commit inicial lo hará una persona del equipo; este repo local todavía no tiene commits.

## Protección de `prod`

El workflow solo publica un resultado de CI; no activa protecciones por sí mismo. En GitHub, una persona administradora debe configurar una regla para `prod` que exija pull request, al menos una aprobación, aprobación de Code Owners cuando se haya completado `.github/CODEOWNERS`, resolución de conversaciones y el chequeo `build`. Activa también **Require approval of the most recent reviewable push**. GitHub no cuenta la autoaprobación de quien abrió el PR. Conviene proteger también `devl` con PR y CI. Las opciones pueden variar según plan y tipo de repositorio.

## Crear el equipo de Code Owners

En una organización, abre **Organization → Teams → New team**, crea el equipo de revisores, agrega integrantes y dale permiso de escritura (`Write`) en este repositorio. En `.github/CODEOWNERS`, usa `* @organizacion/slug-del-equipo`. En una cuenta personal no hay equipos de organización: usa `* @usuario-github` y dale permiso de escritura a esa cuenta. Cambia los ejemplos antes de activar la exigencia de Code Owners.
