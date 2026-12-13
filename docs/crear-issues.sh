#!/usr/bin/env bash
# Crea los issues del plan de JornalCheck. Ejecutar una sola vez dentro del repo.
set -e
gh issue create --title "[F1-T1] Probar la base en un teléfono" --body "Fase 1: Completar la base. Criterio: Creo y consulto registros en modo avión sin errores. Ver docs/PLANNING.md."
gh issue create --title "[F1-T2] Editar y borrar registros" --body "Fase 1: Completar la base. Criterio: Corrijo o elimino un registro, con confirmación antes de borrar. Ver docs/PLANNING.md."
gh issue create --title "[F2-T1] Trabajadores y cuadrillas" --body "Fase 2: Núcleo de la propuesta. Criterio: Marco la asistencia de una cuadrilla completa. Ver docs/PLANNING.md."
gh issue create --title "[F2-T2] Asistencia con foto y ubicación" --body "Fase 2: Núcleo de la propuesta. Criterio: Cada marca guarda foto, hora y ubicación con permiso. Ver docs/PLANNING.md."
gh issue create --title "[F2-T3] Horas extra" --body "Fase 2: Núcleo de la propuesta. Criterio: Las horas extra se pagan con la tarifa configurada. Ver docs/PLANNING.md."
gh issue create --title "[F3-T1] Adelantos con firma" --body "Fase 3: Diferenciador. Criterio: El adelanto guarda la firma y descuenta del saldo. Ver docs/PLANNING.md."
gh issue create --title "[F3-T2] Planilla semanal" --body "Fase 3: Diferenciador. Criterio: Jornales más extras menos adelantos igual al total. Ver docs/PLANNING.md."
gh issue create --title "[F4-T1] Piloto con 1 a 3 clientes" --body "Fase 4: Piloto y lanzamiento. Criterio: Usan la app dos semanas y anoto qué falta. Ver docs/PLANNING.md."
gh issue create --title "[F4-T2] APK y release v1.0.0" --body "Fase 4: Piloto y lanzamiento. Criterio: El APK instala y funciona en un teléfono limpio. Ver docs/PLANNING.md."
