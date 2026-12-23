# Changelog

Todos los cambios notables de este proyecto se documentan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado sigue [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Agregado (tercera vuelta)
- Tema oscuro Claro / Oscuro / Sistema con NativeWind (`dark:` y paleta `noche`), guardado por usuario.
- Recordatorios del teléfono con expo-notifications (asistencia 9:00, cierre del viernes 17:00).
- Respaldo v2 con las fotos de asistencia dentro del archivo.
- Límite de 5 intentos de acceso; carnet y obra sin repetir; consentimiento al dar de alta; borrar datos
  personales de un trabajador de baja y la cuenta de un capataz.
- Formularios en dos columnas en tablet; Personal se pinta de a 50.
- `docs/AUDITORIA.md` con los hallazgos y el cumplimiento de cada documento.

### Corregido (tercera vuelta)
- Cambiar una preferencia o el perfil devolvía al Inicio (la base se reabría en cada render).
- Los títulos de sección pasaban sobre la cabecera al desplazar: ahora la cabecera se va con el contenido.
- «Leído» de los avisos era compartido entre usuarios; el capataz veía avisos de cierre de semana.

### Agregado
- Estructura inicial del repositorio: licencia MIT, guía de contribución, código de conducta, política de seguridad, soporte, plantillas de issues y pull requests, CI y Dependabot.
- Proyecto Expo (TypeScript) con Expo Router, SQLite local con migraciones, tema, utilidades de formato y CSV, y pruebas.
- Documentación: README, arquitectura y modelo de datos.
- Acceso local con usuario y contraseña (con hash), pantalla de login e inicio con resumen del día.
- Obras, trabajadores (alta, edición, baja), asistencia diaria, adelantos y descuentos.
- Planilla semanal con reglas RN-01 a RN-08, cierre, PDF y CSV; jornal no retroactivo.
- Ajustes: factor de horas extra y cambio de contraseña.
- Ilustraciones, ícono y splash propios.
