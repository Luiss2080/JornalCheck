<div align="center">

<img src="docs/assets/logo.svg" alt="JornalCheck" width="96" height="96"/>

# JornalCheck

**Asistencia diaria, horas extra, adelantos y planilla semanal para cuadrillas de obra, sin internet.**

<p>
<img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo" alt="Expo"/>
<img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react" alt="React_Native"/>
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript"/>
<img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite" alt="SQLite"/>
<img src="https://img.shields.io/badge/Licencia-MIT-green?style=for-the-badge" alt="Licencia-MIT"/>
</p>

[💡 Propuesta](#-propuesta) · [📱 Capturas](#-capturas) · [🚀 Características](#-características) · [🧰 Stack](#-stack) · [📂 Estructura](#-estructura) · [🔧 Configuración](#-configuración) · [🧪 Pruebas](#-pruebas) · [🤝 Contribuir](#-contribuir) · [📄 Licencia](#-licencia)

</div>

---

## 💡 Propuesta

Asistencia con foto y ubicación, adelantos firmados y planilla semanal. La foto, la ubicación y la firma son parte de la propuesta y todavía no están programadas (ver [Planificado](#planificado)).

**Para:** Contratistas y agroempresas · **Estado:** en desarrollo (flujo principal programado y probado en navegador, sin probar en teléfono)

## 📱 Capturas

Capturas reales de la **versión web** de la app (390 × 844), con datos de ejemplo ficticios.

<table>
 <tr>
  <td align="center" valign="top"><img src="docs/screenshots/acceso.png" width="240" alt="Pantalla para crear el acceso con usuario y contraseña"><br><sub>Acceso local con contraseña</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/inicio.png" width="240" alt="Inicio con el total a pagar de la semana y accesos rápidos"><br><sub>Inicio: total a pagar y presentes de hoy</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/obras.png" width="240" alt="Lista de dos obras registradas"><br><sub>Obras</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/trabajadores.png" width="240" alt="Lista de cuatro trabajadores con su jornal diario"><br><sub>Personal y jornal diario</sub></td>
 </tr>
 <tr>
  <td align="center" valign="top"><img src="docs/screenshots/asistencia.png" width="240" alt="Asistencia del día con presente, medio día, falta y horas extra"><br><sub>Asistencia diaria con horas extra</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/adelantos.png" width="240" alt="Formulario e historial de adelantos y descuentos"><br><sub>Adelantos y descuentos</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/planilla.png" width="240" alt="Planilla semanal con total, botones de PDF y CSV y detalle por trabajador"><br><sub>Planilla semanal</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/ajustes.png" width="240" alt="Ajustes del factor de horas extra y de la contraseña"><br><sub>Ajustes</sub></td>
 </tr>
</table>

## 🚀 Características

### Ya programado
- Acceso local con usuario y contraseña (guardada con hash) e inicio con el resumen de la semana.
- Obras: alta, listado y borrado, con los presentes del día.
- Trabajadores: alta, edición, baja y borrado, con teléfono y jornal diario.
- Asistencia diaria por obra: presente, medio día o falta, y horas extra por trabajador.
- Adelantos y descuentos por trabajador, con nota e historial.
- Planilla semanal: días, horas extra, ganado, adelantos y total a pagar; cierre de la semana y exportación a PDF y CSV.
- Ajustes: factor de pago de las horas extra y cambio de contraseña.
- Base de datos local SQLite y validaciones con pruebas.

### Planificado
- [ ] Agrupar trabajadores en cuadrillas (el alta de trabajadores ya está)
- [ ] Foto y ubicación en la asistencia (la asistencia diaria ya está)
- [ ] Firma en los adelantos (el registro de adelantos ya está)
- [ ] Prueba completa en un teléfono

## 🧰 Stack

| Capa | Tecnología |
|---|---|
| App | React Native + Expo (TypeScript) |
| Navegación | Expo Router |
| Datos | SQLite local (expo-sqlite) |
| Planilla | PDF (expo-print), CSV y hoja de compartir (expo-sharing) |
| Pruebas | Jest |

## 🗺️ Roadmap

1. Completar la base (4 días)
2. Núcleo de la propuesta (9 días)
3. Diferenciador (6 días)
4. Piloto y lanzamiento (12 días)

📋 [Propuesta](docs/PROPUESTA.md) · [Especificación base](docs/SPEC.md) · [Plan](docs/PLAN.md) · [Planning](docs/PLANNING.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) · [Estado del código](docs/ESTADO.md)

## 📂 Estructura

```
JornalCheck/
├── app/        # Pantallas y rutas
├── src/        # Base de datos, componentes y lógica
├── docs/       # Propuesta, planes y estado
└── .github/    # CI y plantillas
```

## 🔧 Configuración

Requisitos: Node.js 20+ y Expo Go o un emulador.

```bash
git clone https://github.com/Luiss2080/JornalCheck.git
cd JornalCheck
npm install
npx expo start
```

## 🧪 Pruebas

```bash
npm test
npx tsc --noEmit
```

## 🤝 Contribuir

Leé la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Seguridad: [SECURITY.md](SECURITY.md). Ayuda: [SUPPORT.md](SUPPORT.md).

## 📄 Licencia

Licencia MIT. Ver [LICENSE](LICENSE).

---

<div align="center">

Hecho por [Luiss2080](https://github.com/Luiss2080)

</div>
