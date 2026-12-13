# Estado del código

## Ya funciona
- Listado y alta de trabajador: `app/index.tsx`, `app/nuevo.tsx`.
- Detalle con asistencias, adelantos y "saldo por pagar": `app/detalle/[id].tsx`.
- Validación de formularios con pruebas: `src/lib/modelo.ts`.
- Formularios y consultas de esta app: `src/config.ts`.

Falta probarlo en un teléfono o emulador. Todavía no se puede editar ni borrar.

## Siguiente (ver [PLAN.md](PLAN.md))
- [ ] Editar y borrar registros
- [ ] Trabajadores y cuadrillas
- [ ] Asistencia con foto y ubicación
- [ ] Horas extra
- [ ] Adelantos con firma
- [ ] Planilla semanal

## Cómo empezar
```bash
npm install
npx expo start
```
