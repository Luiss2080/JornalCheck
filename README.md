<div align="center">
  <img src="docs/assets/logo.svg" width="96" alt="Logo de JornalCheck" />
  <h1>JornalCheck</h1>
  <p><b>Asistencia diaria, horas extra, adelantos y planilla semanal para cuadrillas de obra, sin internet.</b></p>
  <img src="https://img.shields.io/badge/estado-en%20desarrollo-orange?style=for-the-badge" alt="Estado: en desarrollo" />
  <img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo" alt="Expo" />
  <img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react" alt="React_Native" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite" alt="SQLite" />
  <img src="https://img.shields.io/badge/Licencia-MIT-green?style=for-the-badge" alt="Licencia-MIT" />
  <img src="https://img.shields.io/github/last-commit/Luiss2080/JornalCheck" alt="Último commit" />
  <img src="https://img.shields.io/badge/PRs-bienvenidos-brightgreen.svg" alt="PRs bienvenidos" />
  <p>
    <a href="#-inicio-rápido">Inicio rápido</a> ·
    <a href="#-características">Características</a> ·
    <a href="#️-arquitectura">Arquitectura</a> ·
    <a href="#-pruebas">Pruebas</a> ·
    <a href="#-lo-que-todavía-no-existe">Limitaciones</a> ·
    <a href="#-contribuir">Contribuir</a>
  </p>
</div>

Asistencia con foto y ubicación, adelantos firmados y planilla semanal. La foto, la ubicación y la firma son parte de la propuesta y todavía no están programadas (ver [limitaciones](#-lo-que-todavía-no-existe)).

**Para:** Contratistas y agroempresas · **Estado:** en desarrollo (flujo principal programado y probado en navegador, sin probar en teléfono)

## 🎬 Vista rápida

Capturas reales de la **versión web** de la app (390 × 844), con datos de ejemplo ficticios.

<table>
  <tr>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/acceso.png"><img src="docs/screenshots/acceso.png" width="100%" alt="Pantalla para crear el acceso con usuario y contraseña" /></a><br /><sub>Acceso local con contraseña</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/inicio.png"><img src="docs/screenshots/inicio.png" width="100%" alt="Inicio con el total a pagar de la semana y accesos rápidos" /></a><br /><sub>Inicio: total a pagar y presentes de hoy</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/obras.png"><img src="docs/screenshots/obras.png" width="100%" alt="Lista de dos obras registradas" /></a><br /><sub>Obras</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/trabajadores.png"><img src="docs/screenshots/trabajadores.png" width="100%" alt="Lista de cuatro trabajadores con su jornal diario" /></a><br /><sub>Personal y jornal diario</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/asistencia.png"><img src="docs/screenshots/asistencia.png" width="100%" alt="Asistencia del día con presente, medio día, falta y horas extra" /></a><br /><sub>Asistencia diaria con horas extra</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/adelantos.png"><img src="docs/screenshots/adelantos.png" width="100%" alt="Formulario e historial de adelantos y descuentos" /></a><br /><sub>Adelantos y descuentos</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/planilla.png"><img src="docs/screenshots/planilla.png" width="100%" alt="Planilla semanal con total, botones de PDF y CSV y detalle por trabajador" /></a><br /><sub>Planilla semanal</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/ajustes.png"><img src="docs/screenshots/ajustes.png" width="100%" alt="Ajustes del factor de horas extra y de la contraseña" /></a><br /><sub>Ajustes</sub></td>
  </tr>
</table>

Flujo principal:

```text
Obras y trabajadores → asistencia diaria → adelantos → planilla semanal → PDF o CSV
```

## ✨ Características

| Característica | Detalle |
|---|---|
| Acceso local con usuario y contraseña (guardada con hash) e inicio con el resumen de la semana | Programado |
| Obras | Alta, listado y borrado, con los presentes del día |
| Trabajadores | Alta, edición, baja y borrado, con teléfono y jornal diario |
| Asistencia diaria por obra | Presente, medio día o falta, y horas extra por trabajador |
| Adelantos y descuentos por trabajador, con nota e historial | Programado |
| Planilla semanal | Días, horas extra, ganado, adelantos y total a pagar; cierre de la semana y exportación a PDF y CSV |
| Ajustes | Factor de pago de las horas extra y cambio de contraseña |
| Base de datos local SQLite y validaciones con pruebas | Programado |

## 🏗️ Arquitectura

```mermaid
flowchart LR
    P["Pantallas<br/>app/ (Expo Router)"] --> C["Componentes y reglas<br/>src/components y src/lib"]
    C --> D["Consultas<br/>src/db"]
    D --> S[("SQLite<br/>en el dispositivo")]
```

| Capa | Tecnología |
|---|---|
| App | React Native + Expo (TypeScript) |
| Navegación | Expo Router |
| Datos | SQLite local (expo-sqlite) |
| Planilla | PDF (expo-print), CSV y hoja de compartir (expo-sharing) |
| Pruebas | Jest |

<details>
<summary>Estructura de carpetas</summary>

```text
JornalCheck/
├── app/        # Pantallas y rutas
├── src/        # Base de datos, componentes y lógica
├── docs/       # Propuesta, planes y estado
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
2. Levanta la app.
   ```bash
   npx expo start
   ```
3. Escanea el código QR con Expo Go, o abre un emulador desde la misma terminal.

## 🧪 Pruebas

```bash
npm test
npx tsc --noEmit
```

## 🔒 Seguridad

- Los datos se guardan solo en el dispositivo (SQLite): no hay servidor ni cuentas en la nube.
- La contraseña de acceso se guarda con hash. Protege la entrada a la app, pero no reemplaza el bloqueo del teléfono.
- No hay copia de seguridad automática. La planilla se puede exportar a PDF y CSV.
- Los problemas de seguridad se informan según la [política de seguridad](SECURITY.md).

## 🚧 Lo que todavía no existe

- Agrupar trabajadores en cuadrillas (el alta de trabajadores ya está).
- Foto y ubicación en la asistencia (la asistencia diaria ya está).
- Firma en los adelantos (el registro de adelantos ya está).
- Prueba completa en un teléfono.

### 🗺️ Roadmap

1. Completar la base (4 días)
2. Núcleo de la propuesta (9 días)
3. Diferenciador (6 días)
4. Piloto y lanzamiento (12 días)

📋 [Propuesta](docs/PROPUESTA.md) · [Especificación base](docs/SPEC.md) · [Plan](docs/PLAN.md) · [Planning](docs/PLANNING.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) · [Estado del código](docs/ESTADO.md)

## 🤝 Contribuir

Leé la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Seguridad: [SECURITY.md](SECURITY.md). Ayuda: [SUPPORT.md](SUPPORT.md).

## 📄 Licencia

Licencia MIT. Ver [LICENSE](LICENSE).

<div align="center">
  <sub>Hecho por Luiss2080 · Asistencia diaria, horas extra, adelantos y planilla semanal para cuadrillas de obra, sin internet</sub>
</div>
