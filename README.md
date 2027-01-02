<div align="center">
  <img src="docs/assets/logo.svg" width="96" alt="Logo de JornalCheck" />
  <h1>JornalCheck</h1>
  <p><b>Asistencia con foto y ubicación, adelantos firmados y planilla semanal para cuadrillas de obra, sin internet.</b></p>
  <img src="https://img.shields.io/badge/estado-en%20desarrollo-orange?style=for-the-badge" alt="estado en desarrollo" />
  <img src="https://img.shields.io/badge/Expo-58-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/NativeWind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="NativeWind 4" />
  <img src="https://img.shields.io/badge/SQLite-local-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite local" />
  <img src="https://img.shields.io/github/actions/workflow/status/Luiss2080/JornalCheck/ci.yml?branch=main&style=for-the-badge&label=CI" alt="Estado de CI" />
  <img src="https://img.shields.io/badge/licencia-MIT-green?style=for-the-badge" alt="licencia MIT" />
  <img src="https://img.shields.io/github/last-commit/Luiss2080/JornalCheck?style=for-the-badge&color=0ea5e9" alt="Último commit" />
  <p>
    <a href="#-inicio-rápido">Inicio rápido</a> ·
    <a href="#-características">Características</a> ·
    <a href="#️-arquitectura">Arquitectura</a> ·
    <a href="#-pruebas">Pruebas</a> ·
    <a href="#-lo-que-todavía-no-existe">Limitaciones</a> ·
    <a href="#-contribuir">Contribuir</a>
  </p>
</div>

**JornalCheck** es una app móvil para Android e iOS que funciona sin conexión: los datos quedan en el teléfono.

**Para:** contratistas y agroempresas · **Estado:** funcional y probado en el navegador (celular y tablet, también sin conexión); falta la prueba en un teléfono Android real y el piloto con clientes.

## 🎬 Vista rápida

<p align="center">
  <img src="docs/screenshots/inicio.png" width="38%" alt="Pantalla de inicio de JornalCheck con el total a pagar de la semana en Bs, presentes de hoy, accesos a obras, cuadrillas y adelantos, y la asistencia de hoy por cuadrilla" />
</p>

<sub>Capturas reales de la app en su versión web de Expo (`npx expo start --web`), a 390×844 con doble densidad y datos de demostración ficticios.</sub>

| Asistencia con foto y ubicación | Planilla semanal |
|---|---|
| <img src="docs/screenshots/asistencia.png" width="300" alt="Asistencia diaria con filtros por cuadrilla y obra, evidencia de foto de la cuadrilla y botón para marcar trabajadores" /> | <img src="docs/screenshots/planilla.png" width="300" alt="Planilla semanal con total a pagar en Bs, jornales, extras, adelantos, botones PDF y CSV y detalle por trabajador" /> |
| **Adelantos firmados** | **Personal y cuadrillas** |
| <img src="docs/screenshots/adelantos.png" width="300" alt="Adelantos con el total de la semana en Bs, botón para registrar adelanto y lista de movimientos con su firma" /> | <img src="docs/screenshots/trabajadores.png" width="300" alt="Personal con buscador, filtros por cuadrilla y lista de trabajadores con oficio y jornal diario en Bs" /> |
| **Estadísticas** | **Avisos** |
| <img src="docs/screenshots/estadisticas.png" width="300" alt="Estadísticas de la semana con jornales, porcentaje de asistencia, horas extra, asistencia por día y costo por obra" /> | <img src="docs/screenshots/avisos.png" width="300" alt="Avisos con filtros por tipo y lista de recordatorios de asistencia y adelantos registrados" /> |

**Más pantallas del celular (390×844)**

| Acceso | Ajustes | Centro de ayuda |
|---|---|---|
| <img src="docs/screenshots/movil-acceso.png" width="260" alt="Inicio de sesión con usuario, contraseña, recordarme y acceso rápido de prueba por rol" /> | <img src="docs/screenshots/movil-ajustes.png" width="260" alt="Ajustes con perfil, preferencias, cambio de contraseña y datos de la empresa" /> | <img src="docs/screenshots/movil-ayuda.png" width="260" alt="Centro de ayuda con preguntas frecuentes desplegables" /> |

**En modo oscuro**

<table>
 <tr>
  <td align="center" valign="top"><img src="docs/capturas/celular-inicio-oscuro.png" width="190" alt="Inicio, tema oscuro"><br><sub>Inicio</sub></td>
  <td align="center" valign="top"><img src="docs/capturas/celular-asistencia-oscuro.png" width="190" alt="Asistencia diaria, tema oscuro"><br><sub>Asistencia diaria</sub></td>
  <td align="center" valign="top"><img src="docs/capturas/celular-planilla-oscuro.png" width="190" alt="Planilla semanal, tema oscuro"><br><sub>Planilla semanal</sub></td>
  <td align="center" valign="top"><img src="docs/capturas/celular-avisos-oscuro.png" width="190" alt="Avisos, tema oscuro"><br><sub>Avisos</sub></td>
 </tr>
</table>

**En tablet**

<table>
 <tr>
  <td align="center" valign="top"><img src="docs/capturas/tablet-nuevo-trabajador.png" width="420" alt="Nuevo trabajador en tablet"><br><sub>Nuevo trabajador</sub></td>
  <td align="center" valign="top"><img src="docs/capturas/tablet-nuevo-adelanto.png" width="420" alt="Nuevo adelanto en tablet"><br><sub>Nuevo adelanto</sub></td>
 </tr>
 <tr>
  <td align="center" valign="top"><img src="docs/capturas/tablet-ajustes.png" width="420" alt="Ajustes en tablet"><br><sub>Ajustes</sub></td>
  <td align="center" valign="top"><img src="docs/capturas/tablet-perfil.png" width="420" alt="Perfil en tablet"><br><sub>Perfil</sub></td>
 </tr>
</table>

Flujo principal:

```text
Obras y trabajadores → asistencia diaria → adelantos → planilla semanal → PDF o CSV
```

## ✨ Características

- **Cuentas locales** de contratista y capataz (contraseña con sal y hash, límite de 5 intentos), acceso rápido
  de prueba en desarrollo.
- **Trabajadores y cuadrillas** con oficio, jornal, carnet sin repetir y consentimiento al dar de alta; baja,
  borrado y «Borrar sus datos personales».
- **Asistencia** por cuadrilla con foto, hora y ubicación; sin permiso se marca «sin ubicación» y sin cámara
  «sin foto»; no se marca dos veces el mismo día.
- **Horas extra** con el factor de Ajustes; la semana cerrada guarda su factor.
- **Adelantos con firma** dibujada con el dedo y descuentos con motivo.
- **Planilla semanal**: jornales + extras − adelantos − saldo anterior, cierre, PDF y CSV.
- **Avisos** dentro de la app (leído por usuario) y **recordatorios del teléfono** (asistencia y cierre del viernes).
- **Estadísticas, historial, favoritos, centro de ayuda** con reportes, perfil y preferencias.
- **Tema claro, oscuro o del sistema** y tamaño del texto, guardados por usuario.
- **Respaldo** en un archivo JSON con las fotos incluidas, y restauración.
- **Responsive**: en tablet las listas y los formularios se reparten en dos columnas.

## 🏗️ Arquitectura

```mermaid
flowchart LR
    P["Pantallas<br/>app/ (Expo Router)"] --> C["Componentes y reglas<br/>src/components y src/lib"]
    C --> D["Consultas y migraciones<br/>src/db"]
    D --> S[("SQLite<br/>en el dispositivo")]
```

| Capa | Tecnología |
|---|---|
| App | React Native + Expo SDK 58 (TypeScript) |
| Estilos | NativeWind (Tailwind), tema oscuro con `dark:` |
| Navegación | Expo Router con rutas protegidas por rol |
| Datos | SQLite local (expo-sqlite; OPFS en web) |
| Íconos | @expo/vector-icons (Ionicons, FontAwesome 6) |
| Pruebas | Jest (jest-expo) con SQLite en memoria |

<details>
<summary>Estructura de carpetas</summary>

```text
JornalCheck/
├── app/        # Pantallas y rutas (Expo Router)
├── src/        # Base de datos, componentes y lógica
├── docs/       # Propuesta, planes, capturas y estado
└── .github/    # CI y plantillas
```

</details>

## 🚀 Inicio rápido

| Requisito | Versión |
|---|---|
| Node.js | 20 o superior |
| Teléfono o emulador | Expo Go, o un emulador de Android o iOS |

1. Clona el repositorio e instala las dependencias.
   ```bash
   git clone https://github.com/Luiss2080/JornalCheck.git
   cd JornalCheck
   npm install
   ```
2. Levanta la app y escanea el código QR con Expo Go. La base local se crea sola en el primer arranque.
   ```bash
   npx expo start
   ```
3. O mírala en el navegador (tarda en el primer arranque mientras compila).
   ```bash
   npx expo start --web --port 8086
   ```
4. Para generar el APK de Android en local: `npm run build:apk` (requiere EAS CLI y el SDK de Android).

Cuentas de prueba (solo en desarrollo): [docs/CREDENCIALES.md](docs/CREDENCIALES.md).

## 🧪 Pruebas

```bash
npm test
npm run typecheck
npm run lint
```

**116 pruebas en 20 suites** pasan con Jest (`npm test`); `npm run typecheck` y `npm run lint` terminan sin errores. Las pruebas cubren las reglas, las consultas sobre SQLite en memoria, las migraciones, el respaldo y el tema.

## 🔒 Seguridad

- Los datos se guardan solo en el dispositivo (SQLite): no hay servidor ni cuentas en la nube.
- Las contraseñas locales se guardan con sal y hash. Protegen la entrada a la app, pero no reemplazan el bloqueo del teléfono.
- El respaldo se hace a mano: si se pierde el teléfono sin haber guardado uno, se pierden los datos.
- Los problemas de seguridad se informan según la [política de seguridad](SECURITY.md).

## 🚧 Lo que todavía no existe

- Prueba completa en un teléfono Android real.
- Piloto con clientes.
- Sincronización entre dispositivos: no hay servidor.

📋 [Propuesta](docs/PROPUESTA.md) · [Especificación base](docs/SPEC.md) · [Plan](docs/PLAN.md) · [Planning](docs/PLANNING.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) · [Estado del código](docs/ESTADO.md) · [Auditoría](docs/AUDITORIA.md)

## 🤝 Contribuir

¡Las contribuciones son bienvenidas! Lee la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md) antes de abrir un pull request. Para errores o ideas abre un [issue](../../issues/new); los problemas de seguridad se informan según la [política de seguridad](SECURITY.md). Ayuda en [SUPPORT.md](SUPPORT.md) y cambios en el [CHANGELOG](CHANGELOG.md).

## 📄 Licencia

Distribuido bajo la licencia **MIT**. Ver [LICENSE](LICENSE).

<div align="center">
  <sub>Hecho por Luiss2080 · JornalCheck</sub>
</div>
