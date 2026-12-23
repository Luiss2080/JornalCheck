# Credenciales de prueba — JornalCheck

Las cuentas de demostración se crean solas en **modo desarrollo** (`__DEV__`) la primera vez que se abre la app
(`src/db/preparar.ts`). En una compilación de producción no existen. Todas viven solo en el teléfono (o en el
navegador, en la versión web): la contraseña se guarda con sal y hash SHA-256.

| Usuario | Contraseña | Nombre | Rol | Empresa | Para qué sirve |
|---|---|---|---|---|---|
| `contratista` | `obra2026` | Rodrigo Suárez | Contratista (administrador) | Constructora Suárez y Asociados (`demo`) | Ve todo: obras, cuadrillas, personal, planilla, capataces, ajustes y respaldo |
| `capataz` | `obra2026` | Marcos Choque | Capataz | La misma empresa `demo` | Marca asistencia de hoy con foto y ubicación, registra adelantos firmados y ve el personal |
| `nuevo` | `obra2026` | Elena Rojas | Contratista | Empresa vacía (`vacia`) | Recorrer todos los estados vacíos (sin obras, sin trabajadores, sin adelantos) |

## Acceso rápido en el login

Debajo de «Recordarme / ¿Olvidaste tu contraseña?» aparece la fila **«Acceso rápido de prueba»** (ícono de rayo)
con un chip por cuenta. Al tocar un chip se **rellenan** usuario y contraseña y el chip queda marcado; después se
toca **«Iniciar sesión»**. La fila solo se muestra en desarrollo.

## Datos de la empresa de demostración

- 2 obras en Santa Cruz (Edificio Mirador Norte y Condominio Jardines del Urubó).
- 3 cuadrillas (Estructura, Albañilería, Acabados) y 10 trabajadores activos con oficio, carnet y teléfono, más
  uno dado de baja (Hugo Salvatierra) con saldo pendiente.
- Dos semanas cerradas y la semana actual abierta. Hoy solo está marcada la cuadrilla Estructura: las otras dos
  quedan pendientes para probar el marcado con foto.
- Adelantos con firma y un descuento («Casco extraviado»).

Si la siembra se interrumpe (por ejemplo, al recargar la página mientras se crea), se repite completa la próxima
vez que se abre la empresa.

## Otras cuentas

- **Crear cuenta** en el login registra un contratista nuevo con su propia empresa vacía.
- El contratista crea capataces desde **Ajustes → Capataces**.
- Para empezar de cero en la web, borra los datos del sitio `localhost:8086` en el navegador.

## Límite de intentos

Tras **5 contraseñas incorrectas seguidas** para un mismo usuario hay que esperar **60 segundos** («Demasiados
intentos. Espera N s y vuelve a probar»). El contador se guarda en el teléfono y se limpia al entrar bien.
