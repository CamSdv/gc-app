# GC App — Reporte de Incidentes Viales

Aplicación móvil para que usuarios en zonas rurales reporten incidentes viales (huecos, animales sueltos, fugas de agua, árboles caídos) **sin necesidad de conexión a internet**, con sincronización automática cuando la señal regresa.

**Stack:** Ionic 8 · Angular 20 · Capacitor 8 · Firebase JS SDK v11 · SQLite (`@capacitor-community/sqlite`)

---

## Índice

1. [Requisitos previos](#1-requisitos-previos)
2. [Instalación y ejecución](#2-instalación-y-ejecución)
3. [Configuración de Firebase](#3-configuración-de-firebase)
4. [Configuración de SQLite](#4-configuración-de-sqlite)
5. [Build y despliegue en Android](#5-build-y-despliegue-en-android)
6. [Publicación en Google Play (.aab)](#6-publicación-en-google-play-aab)
7. [Publicación en App Store (iOS)](#7-publicación-en-app-store-ios)
8. [Estrategia offline](#8-estrategia-offline)
9. [Checklist de permisos](#9-checklist-de-permisos)
10. [Limitación: Firebase Storage](#10-limitación-firebase-storage)
11. [Tiempo invertido](#11-tiempo-invertido)
12. [Pruebas manuales](#12-pruebas-manuales)

---

## 1. Requisitos previos

| Herramienta | Versión mínima |
|---|---|
| Node.js | 18 LTS |
| npm | 9+ |
| Angular CLI | 20 (`npm i -g @angular/cli`) |
| Ionic CLI | 7+ (`npm i -g @ionic/cli`) |
| Capacitor CLI | 8 (incluido como devDependency) |
| Android Studio | Hedgehog o superior |
| JDK | 17 |
| Xcode (solo iOS) | 15+ |

---

## 2. Instalación y ejecución

```bash
# Clonar el repositorio
git clone <url-del-repo>
cd gc-app

# Instalar dependencias
npm install

# Ejecutar en el navegador (modo desarrollo web)
npm start
# o
ionic serve
```

> **Nota:** En el navegador, SQLite usa `jeep-sqlite` como adaptador web. Las funciones de cámara y geolocalización requieren un dispositivo físico o emulador.

---

## 3. Configuración de Firebase

### 3.1 Crear el proyecto Firebase

1. Ir a [https://console.firebase.google.com](https://console.firebase.google.com) y crear un nuevo proyecto.
2. En **Project settings → General → Your apps**, registrar una app web (`</>`).
3. Copiar el objeto `firebaseConfig` que Firebase proporciona.

### 3.2 Configurar las credenciales en el proyecto

Editar `src/environments/environment.ts` con los valores de tu proyecto:

```typescript
export const environment = {
  production: false,
  databaseName: 'gc_app.db',
  databaseVersion: 1,
  databaseTables: { reports: 'reports' },
  weather: {
    apiUrl: 'https://api.open-meteo.com/v1/forecast',
  },
  firebase: {
    apiKey: 'TU_API_KEY',
    authDomain: 'TU_PROYECTO.firebaseapp.com',
    projectId: 'TU_PROYECTO',
    storageBucket: 'TU_PROYECTO.firebasestorage.app',
    messagingSenderId: 'TU_SENDER_ID',
    appId: 'TU_APP_ID',
  },
};
```

### 3.3 Habilitar Authentication

1. En Firebase Console → **Authentication → Sign-in method**.
2. Activar **Email/Password**.

### 3.4 Crear la base de datos Firestore

1. En Firebase Console → **Firestore Database → Create database**.
2. Elegir modo producción (se configurarán las reglas a continuación).

### 3.5 Reglas de seguridad de Firestore

En **Firestore → Rules**, publicar las siguientes reglas para que cada usuario solo pueda leer y escribir sus propios reportes:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /reports/{reportId} {
      allow read, write: if request.auth != null
                         && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null
                    && request.auth.uid == request.resource.data.userId;
    }
  }
}
```

---

## 4. Configuración de SQLite

La app usa `@capacitor-community/sqlite` para persistencia local y `jeep-sqlite` como adaptador web.

### 4.1 Adaptador web (ya configurado)

En `src/index.html` debe existir el custom element:

```html
<jeep-sqlite></jeep-sqlite>
```

En `src/main.ts` debe estar la inicialización:

```typescript
import { defineCustomElements as jeepSqlite } from 'jeep-sqlite/loader';
jeepSqlite(window);
```

### 4.2 Android

No requiere configuración adicional. El plugin usa la implementación nativa de SQLite incluida en Android.

Al agregar la plataforma Android por primera vez:

```bash
npx cap add android
```

### 4.3 iOS

Instalar el pod de SQLite antes de compilar:

```bash
npx cap add ios
cd ios/App
pod install
cd ../..
```

### 4.4 Base de datos

La base de datos se llama `gc_app.db` y se crea automáticamente al iniciar la app. Contiene la tabla `reports` con el siguiente esquema:

```sql
CREATE TABLE IF NOT EXISTS reports (
  id          TEXT PRIMARY KEY,
  userId      TEXT NOT NULL,
  title       TEXT NOT NULL,
  description TEXT,
  photoLocalPath TEXT NOT NULL,
  photoRemoteUrl TEXT,
  latitude    REAL NOT NULL,
  longitude   REAL NOT NULL,
  weather     TEXT,
  createdAt   INTEGER NOT NULL,
  updatedAt   INTEGER NOT NULL,
  syncStatus  TEXT NOT NULL DEFAULT 'PENDING',
  status      TEXT NOT NULL DEFAULT 'ACTIVE'
);
```

---

## 5. Build y despliegue en Android

```bash
# 1. Compilar la app web
ionic build

# 2. Sincronizar con Android
npx cap sync android

# 3. Abrir en Android Studio
npx cap open android
```

En Android Studio: **Run → Run 'app'** para instalar en dispositivo o emulador.

Para compilar desde línea de comandos sin Android Studio:

```bash
cd android
./gradlew assembleDebug
# El APK queda en: android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 6. Publicación en Google Play (.aab)

### 6.1 Generar keystore (solo una vez)

```bash
keytool -genkey -v \
  -keystore gc-app-release.keystore \
  -alias gc-app \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### 6.2 Configurar firma en Android Studio

1. **Build → Generate Signed Bundle / APK**.
2. Seleccionar **Android App Bundle (.aab)**.
3. Seleccionar el keystore creado y completar las credenciales.
4. Elegir variante **release**.
5. El `.aab` queda en `android/app/release/app-release.aab`.

Alternativamente, con Gradle:

```bash
cd android
./gradlew bundleRelease
# Archivo: android/app/build/outputs/bundle/release/app-release.aab
```

### 6.3 Subir a Google Play Console

1. Ir a [https://play.google.com/console](https://play.google.com/console).
2. Crear una nueva app o seleccionar la existente.
3. En **Release → Production → Create new release**.
4. Subir el `.aab`.
5. Completar las notas de la versión y enviar a revisión.

---

## 7. Publicación en App Store (iOS)

> Requiere Mac con Xcode 15+ y cuenta de Apple Developer.

### 7.1 Build de release

```bash
ionic build --prod
npx cap sync ios
npx cap open ios
```

En Xcode:

1. Seleccionar el target **App**.
2. En **Signing & Capabilities**, seleccionar el Team y el Provisioning Profile de distribución (App Store).
3. Cambiar el scheme a **Release**.
4. **Product → Archive** para generar el `.xcarchive`.

### 7.2 Subir a App Store Connect

1. Desde el Organizer de Xcode (**Window → Organizer**), seleccionar el archive y clic en **Distribute App**.
2. Elegir **App Store Connect → Upload**.
3. Seguir el asistente (se sube automáticamente a [https://appstoreconnect.apple.com](https://appstoreconnect.apple.com)).
4. En App Store Connect, ir a **TestFlight** para probar antes de publicar, o ir a **App Store → Submit for Review**.

### 7.3 Configuración de permisos en Info.plist

Xcode/Capacitor agrega automáticamente las entradas necesarias. Verificar que existan en `ios/App/App/Info.plist`:

```xml
<key>NSCameraUsageDescription</key>
<string>Se necesita acceso a la cámara para fotografiar el incidente.</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>Se necesita la ubicación para registrar el lugar del incidente.</string>

<key>NSPhotoLibraryUsageDescription</key>
<string>Se necesita acceso a la galería para adjuntar una foto al reporte.</string>
```

---

## 8. Estrategia offline

La app opera con arquitectura **offline-first**: SQLite es la fuente de verdad principal y Firestore actúa como backend de sincronización.

### Flujo de creación de reporte sin internet

1. El usuario completa el formulario (foto desde cámara, GPS, sin clima disponible).
2. El reporte se guarda en SQLite con `syncStatus: PENDING`.
3. La foto se almacena localmente en `files/reports/{id}.jpeg` (almacenamiento interno de la app).
4. Cuando el dispositivo recupera conexión, `SyncService` detecta el cambio de red y ejecuta la sincronización automáticamente.

### Sincronización automática

`SyncService.startListening()` se suscribe al observable de red de `@capacitor/network`. Al detectar conexión:

1. **Upload:** busca todos los reportes con `syncStatus: PENDING` o `ERROR` y los sube a Firestore. Mientras sube, el estado es `SYNCING`. Al terminar, pasa a `SYNCED`.
2. **Download:** descarga reportes remotos del usuario y los compara con los locales.

### Resolución de conflictos

Estrategia **last-write-wins** basada en `updatedAt`:

- Si el reporte local está en `PENDING` o `SYNCING`, **no se sobreescribe** (prioridad offline — el usuario tiene cambios no sincronizados).
- Si el remoto tiene `updatedAt` más reciente, se actualiza el local.
- Si el remoto no existe localmente, se crea.

### Estados de sincronización

| Estado | Significado | Ícono |
|---|---|---|
| `PENDING` | Creado/editado offline, esperando sync | ☁️ (nube con flecha) |
| `SYNCING` | Subiendo a Firestore ahora | 🔄 (spinner) |
| `SYNCED` | Sincronizado con éxito | ✅ |
| `ERROR` | Falló la sincronización | ⚠️ |

Los reportes en estado `ERROR` se reintentan automáticamente al reconectar. También pueden reintentarse manualmente desde la pantalla de detalle.

### Datos climáticos offline

El clima se consulta a `open-meteo.com` al crear el reporte. Si no hay conexión, el campo queda vacío (`Sin datos de clima`). Al editar el reporte **con conexión**, la app reintenta la consulta automáticamente usando las coordenadas GPS ya guardadas.

---

## 9. Checklist de permisos

### Android (`AndroidManifest.xml`)

| Permiso | Propósito |
|---|---|
| `INTERNET` | Firebase, sincronización, API clima |
| `CAMERA` | Tomar fotos del incidente |
| `ACCESS_FINE_LOCATION` | GPS de alta precisión |
| `ACCESS_COARSE_LOCATION` | GPS de baja precisión (fallback) |
| `READ_EXTERNAL_STORAGE` | Leer fotos (Android ≤ 12) |
| `WRITE_EXTERNAL_STORAGE` | Guardar fotos (Android ≤ 9, `maxSdkVersion="29"`) |

### iOS (`Info.plist`)

| Clave | Propósito |
|---|---|
| `NSCameraUsageDescription` | Acceso a la cámara |
| `NSLocationWhenInUseUsageDescription` | Ubicación GPS |
| `NSPhotoLibraryUsageDescription` | Acceso a galería |

---

## 10. Limitación: Firebase Storage

El proyecto usa el plan **Spark (gratuito)** de Firebase, que **no incluye Firebase Storage**. Por esta razón, las fotos de los reportes no se suben a la nube.

**Solución implementada:** la ruta local de la foto (`photoLocalPath`) se guarda directamente en el documento de Firestore. Esto permite que la sincronización de metadatos funcione completamente. La foto en sí vive en el almacenamiento interno del dispositivo en `files/reports/{reportId}.jpeg`.

**Implicación:** si el usuario desinstala la app o cambia de dispositivo, las fotos se pierden (los metadatos del reporte se conservan en Firestore). Para una versión de producción, se debería migrar a un plan Blaze o usar un servicio de almacenamiento alternativo (Cloudinary, Supabase Storage, etc.).

---

## 11. Tiempo invertido

| Fase | Descripción | Tiempo estimado |
|---|---|---|
| Arquitectura y setup | Estructura de carpetas, Capacitor, Firebase, SQLite, jeep-sqlite | 3h |
| Autenticación | Login, registro, guard, AuthService | 2h |
| Capa de datos | SqliteReportRepository, SyncService, FirestoreService | 4h |
| Servicios de infraestructura | Camera, Geolocation, Weather, Storage, Network | 2h |
| Pantallas | Lista, crear, detalle, editar (con skeleton loader y estados de sync) | 5h |
| Sincronización offline | Lógica de sync, resolución de conflictos, reintentos | 3h |
| Depuración | Permisos Android, `convertFileSrc`, `undefined` en Firestore, caché de páginas Ionic | 3h |
| README y documentación | Este documento | 1h |
| **Total** | | **~23h** |

---

## 12. Pruebas manuales

Las pruebas se ejecutaron manualmente en dispositivo físico Android y en navegador (modo web con jeep-sqlite). No se implementaron pruebas automatizadas con Jasmine/Karma.

### Casos de prueba ejecutados

| # | Escenario | Pasos | Resultado esperado | Estado |
|---|-----------|-------|--------------------|--------|
| 1 | Registro de usuario nuevo | Completar formulario con email y contraseña válidos | Redirige a lista de reportes y crea cuenta en Firebase Auth | ✅ |
| 2 | Registro con email ya existente | Ingresar email de cuenta existente | Muestra mensaje "Ya existe una cuenta con ese correo" | ✅ |
| 3 | Login con credenciales incorrectas | Ingresar contraseña incorrecta | Muestra mensaje "Credenciales inválidas" sin crashear | ✅ |
| 4 | Login con credenciales correctas | Email y contraseña válidos | Redirige a lista de reportes | ✅ |
| 5 | Crear reporte con conexión | Tomar foto, capturar GPS, guardar | Reporte aparece en lista con estado "Sincronizado" | ✅ |
| 6 | Crear reporte sin conexión | Desactivar datos/WiFi, crear reporte | Se guarda localmente con estado "Pendiente de sync" | ✅ |
| 7 | Sincronización automática al reconectar | Crear reporte offline, activar conexión | Estado cambia a "Sincronizado" sin intervención del usuario | ✅ |
| 8 | Pull-to-refresh en lista | Deslizar hacia abajo en la pantalla de reportes | Dispara sync con Firestore y recarga la lista | ✅ |
| 9 | Ver detalle de reporte | Tocar un reporte en la lista | Muestra foto, clima, mapa OpenStreetMap y estado de sync | ✅ |
| 10 | Editar reporte sin conexión | Editar título/descripción offline y guardar | Cambios guardados en SQLite con estado "Pendiente de sync" | ✅ |
| 11 | Editar reporte online — auto-fetch clima | Editar reporte que no tenía clima, con conexión activa | El campo clima se rellena automáticamente antes de guardar | ✅ |
| 12 | Cambiar foto en edición | Tomar nueva foto al editar un reporte existente | La nueva foto reemplaza la anterior sin perder la ruta | ✅ |
| 13 | Eliminar reporte | Confirmar eliminación desde el detalle | Reporte desaparece de la lista (soft delete sincronizado) | ✅ |
| 14 | Reintentar sync con error manual | Forzar error de Firestore, luego reintentar desde detalle | El botón "Reintentar" vuelve a intentar la sincronización | ✅ |
| 15 | Modo oscuro automático | Configurar preferencia oscura en el SO, abrir la app | La app inicia en modo oscuro sin necesidad de tocar el toggle | ✅ |
| 16 | Toggle de modo oscuro/claro | Tocar el ícono de luna/sol en la barra superior | Cambia el tema y persiste la preferencia al cerrar y reabrir | ✅ |
| 17 | Skeleton loader en carga | Abrir la lista de reportes | Se muestran placeholders animados mientras cargan los datos | ✅ |
| 18 | Validación de formulario — campos requeridos | Intentar guardar sin título | El campo se marca en rojo y no permite guardar | ✅ |
| 19 | Sesión persistente | Cerrar y reabrir la app | El usuario sigue autenticado sin volver a hacer login | ✅ |
| 20 | Indicador de conexión | Desactivar WiFi/datos en la pantalla de lista | Aparece chip "Sin conexión" en la barra superior | ✅ |
