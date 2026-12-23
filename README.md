<div align="center">

<img src="docs/assets/logo.svg" alt="JornalCheck" width="96" height="96"/>

# JornalCheck

**Asistencia con foto y ubicación, adelantos firmados y planilla semanal.**

<p>
<img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo" alt="Expo"/>
<img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react" alt="React_Native"/>
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript"/>
<img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite" alt="SQLite"/>
<img src="https://img.shields.io/badge/Licencia-MIT-green?style=for-the-badge" alt="Licencia-MIT"/>
</p>

[Propuesta](#propuesta) · [Características](#características) · [Stack](#stack) · [Documentos](#documentos) · [Estructura](#estructura) · [Configuración](#configuración) · [Pruebas](#pruebas) · [Contribuir](#contribuir) · [Licencia](#licencia)

</div>

---

## Propuesta

Asistencia con foto y ubicación, adelantos firmados y planilla semanal.

**Para:** Contratistas y agroempresas · **Estado:** funcional y probado en el navegador (celular y tablet, también
sin conexión); falta la prueba en un teléfono Android real y el piloto con clientes.

<p align="center">
<img src="docs/capturas/celular-inicio-desplazado.png" alt="Inicio" width="200"/>
<img src="docs/capturas/celular-inicio-oscuro.png" alt="Inicio en tema oscuro" width="200"/>
<img src="docs/capturas/celular-asistencia-oscuro.png" alt="Asistencia en tema oscuro" width="200"/>
</p>
<p align="center">
<img src="docs/capturas/tablet-nuevo-trabajador.png" alt="Nuevo trabajador en tablet" width="300"/>
<img src="docs/capturas/tablet-nuevo-trabajador-oscuro.png" alt="Nuevo trabajador en tablet, tema oscuro" width="300"/>
</p>

## Características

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

## Stack

| Capa | Tecnología |
|---|---|
| App | React Native + Expo SDK 58 (TypeScript) |
| Estilos | NativeWind (Tailwind), tema oscuro con `dark:` |
| Navegación | Expo Router con rutas protegidas por rol |
| Datos | SQLite local (expo-sqlite; OPFS en web) |
| Íconos | @expo/vector-icons (Ionicons, FontAwesome 6) |
| Pruebas | Jest (jest-expo) con SQLite en memoria |

## Documentos

[Propuesta](docs/PROPUESTA.md) · [Especificación base](docs/SPEC.md) · [Plan](docs/PLAN.md) · [Planning](docs/PLANNING.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) · [Estado del código](docs/ESTADO.md) · [Auditoría y cumplimiento](docs/AUDITORIA.md) · [Credenciales de prueba](docs/CREDENCIALES.md)

## Estructura

```
JornalCheck/
├── app/        # Pantallas y rutas
├── src/        # Base de datos, componentes y lógica
├── docs/       # Propuesta, planes y estado
└── .github/    # CI y plantillas
```

## Configuración

Requisitos: Node.js 20+ y Expo Go o un emulador.

```bash
git clone https://github.com/Luiss2080/JornalCheck.git
cd JornalCheck
npm install
npx expo start                      # teléfono con Expo Go o build de desarrollo
npx expo start --web --port 8086    # vista rápida en el navegador
```

Cuentas de prueba (solo en desarrollo): `contratista`, `capataz` y `nuevo`, con la contraseña `obra2026`.

## Pruebas

```bash
npm test            # reglas, consultas sobre SQLite en memoria, migraciones, respaldo y tema
npx tsc --noEmit
npx expo lint
```

## Contribuir

Leé la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Seguridad: [SECURITY.md](SECURITY.md). Ayuda: [SUPPORT.md](SUPPORT.md).

## Licencia

Licencia MIT. Ver [LICENSE](LICENSE).

---

<div align="center">

Hecho por [Luiss2080](https://github.com/Luiss2080)

</div>
