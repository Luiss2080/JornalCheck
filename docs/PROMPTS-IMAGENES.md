# Prompts de imágenes — JornalCheck

> Prompts para generar con Codex los recursos gráficos del **login** y del **inicio**. Referencia de estilo: pantallas con ilustración de cabecera, tarjetas blancas con esquinas muy redondeadas, botones con degradado y barra inferior oscura.

## Identidad visual

| Elemento | Valor |
|---|---|
| Color primario (ámbar) | `#f59e0b` |
| Color secundario (ámbar oscuro) | `#b45309` |
| Degradado de botones | `#b45309` → `#f59e0b` |
| Texto / barra inferior | `#0f172a` (azul pizarra casi negro) |
| Fondo de pantallas | `#f8fafc` |
| Acento de apoyo | `#fde68a` (ámbar claro) |
| Concepto | Obra de construcción, cuadrilla, planilla y casco de seguridad |

**Evitá en todas las imágenes:** texto largo, marcas o logos reales, rostros realistas identificables, fondos negros y verdes (son de otra app).

**Guarda los archivos en** `assets/images/` con los nombres indicados. Si Codex los genera en `docs/`, muévelos ahí antes de usarlos.

---

## 1. Logo / ícono de la app

- **Archivo:** `assets/images/icon.png` (1024×1024, sin transparencia) y `docs/assets/logo.svg` como referencia vectorial.
- **Uso:** ícono de Android y logo en el login.

```
Diseñá un ícono de aplicación móvil moderno y limpio para "JornalCheck", una app para maestros de obra que controla la asistencia y el pago semanal de obreros. Un casco de construcción amarillo-ámbar visto de frente, con una marca de verificación (check) blanca integrada en el frente del casco. Estilo plano con degradados suaves y una sombra interior sutil, esquinas de un cuadrado redondeado tipo ícono de iOS/Android. Fondo con degradado diagonal de #b45309 (abajo-izquierda) a #f59e0b (arriba-derecha). Casco en #fde68a y #f59e0b con reflejos suaves. Sin texto, sin letras, centrado, con margen del 12% alrededor. Formato cuadrado 1024x1024, composición simple que se lea bien en tamaño pequeño.
```

---

## 2. Cabecera del login

- **Archivo:** `assets/images/login-hero.png` (1080×900, parte superior de la pantalla, la parte inferior se funde con el fondo `#f8fafc`).
- **Uso:** banner superior de la pantalla de inicio de sesión, con el logo y el nombre encima.

```
Ilustración de cabecera para la pantalla de inicio de sesión de una app móvil de control de obreros de construcción. Escena panorámica al atardecer de una obra moderna: una grúa torre amarilla, un edificio en construcción con andamios y estructura de hormigón, un camión mezclador y una pequeña cuadrilla de obreros con cascos y chalecos reflectivos vistos de lejos y estilizados (sin rostros detallados). Cielo con degradado cálido de ámbar #f59e0b a durazno claro, con nubes suaves y destellos de luz dorada. Estilo ilustración 3D semirrealista, moderna y limpia, colores cálidos dominantes en ámbar y naranja quemado #b45309 con detalles en azul pizarra #0f172a. En la esquina superior izquierda deja un espacio libre y despejado de unos 400x250 px para colocar un logo encima. La parte inferior de la imagen se desvanece suavemente a blanco #f8fafc con una curva ondulada, como una ola, para continuar con una tarjeta blanca. Sin texto, sin marcas de agua, sin logos. Formato 1080x900 px, vertical-horizontal, alta nitidez.
```

---

## 3. Cabecera del inicio

- **Archivo:** `assets/images/home-hero.png` (1080×620).
- **Uso:** fondo detrás del saludo («Buenas tardes, Luis») y los botones de actualizar y salir.

```
Banner de cabecera para la pantalla principal de una app móvil para maestros de obra. Vista lateral de una obra de construcción de edificios al amanecer: grúa torre amarilla, estructura de un edificio de varios pisos con andamios, una excavadora y obreros con casco amarillo caminando, todo estilizado y a distancia. Cielo con degradado de ámbar #f59e0b a crema #fef3c7, luz dorada suave. Estilo ilustración moderna semirrealista con volumen suave, paleta cálida de ámbar y naranja quemado #b45309, con siluetas en azul pizarra #0f172a. El lado izquierdo debe ser más despejado y claro (para colocar un saludo y un avatar), y los elementos de la obra se concentran en el lado derecho. El borde inferior queda en blanco-grisáceo #f8fafc con una curva suave para que una tarjeta blanca se superponga encima. Sin texto, sin logos, sin marcas de agua. Formato 1080x620 px.
```

---

## 4. Fondo decorativo de las tarjetas (opcional)

- **Archivo:** `assets/images/card-curve.png` (1000×400, fondo transparente).
- **Uso:** esquina decorativa con curvas de las tarjetas blancas (resumen y accesos rápidos).

```
Elemento decorativo para tarjetas de interfaz móvil: ondas curvas suaves y elegantes que salen de la esquina inferior derecha, en degradado de #f59e0b a #b45309, con transparencia gradual hacia el centro y borde brillante sutil. Fondo completamente transparente (PNG con alfa). Estilo vectorial limpio, sin texto, sin ruido. Formato 1000x400 px.
```

---

## 5. Pantalla de carga (splash)

- **Archivo:** `assets/images/splash.png` (1284×2778, vertical).
- **Uso:** pantalla de arranque de la app.

```
Pantalla de carga vertical para la app "JornalCheck". Fondo con degradado diagonal suave de #b45309 (abajo) a #f59e0b (arriba), con ondas curvas sutiles y luces tenues. En el centro, un casco de construcción amarillo-ámbar con un check blanco, estilo plano con degradados, con un halo de luz suave detrás. Debajo, un espacio libre para el nombre de la app (no escribas texto). En la parte inferior, la silueta muy tenue de una obra con grúas en un tono ámbar más oscuro y transparente. Formato vertical 1284x2778 px, minimalista y elegante.
```

---

## 6. Ilustraciones de estado vacío

- **Archivos:** `assets/images/vacio-obras.png`, `vacio-trabajadores.png`, `vacio-asistencia.png`, `vacio-adelantos.png`, `vacio-planilla.png` (600×600 cada una, fondo transparente).
- **Uso:** listas sin datos («Todavía no hay nada aquí. Toca «+» para empezar»).

Generá una por una cambiando `{ESCENA}`:

```
Ilustración de estado vacío para una app móvil, estilo plano moderno con degradados suaves y volumen ligero, paleta ámbar #f59e0b, naranja quemado #b45309, crema #fef3c7 y azul pizarra #0f172a. Escena: {ESCENA}. Composición centrada, simple, amigable, sin texto, sin rostros detallados. Fondo transparente (PNG con alfa). Formato 600x600 px.
```

| Archivo | `{ESCENA}` |
|---|---|
| `vacio-obras.png` | una grúa torre amarilla pequeña junto a un plano de construcción enrollado y un casco |
| `vacio-trabajadores.png` | tres siluetas de obreros con cascos y chalecos, una de ellas con un signo + |
| `vacio-asistencia.png` | una lista de chequeo en un tablero con casillas vacías y un lápiz de carpintero |
| `vacio-adelantos.png` | un billete y unas monedas con una flecha pequeña que sale hacia una mano |
| `vacio-planilla.png` | una hoja de planilla con filas y un sello de check, junto a una calculadora |

---

## Pantallas que usan estos recursos

### Login (`app/login.tsx`)

- `login-hero.png` arriba, con el logo (`icon.png`) y el texto «JornalCheck» + eslogan «Tu cuadrilla, tu planilla, sin cuaderno».
- Tarjeta blanca redondeada con título «Iniciar sesión», campos Usuario y Contraseña (con ojo para mostrar), «Recordarme» y botón **Entrar** con degradado `#b45309 → #f59e0b`.
- La app es offline y sin cuentas (ver [SPEC.md](SPEC.md)): el login puede ser un **PIN o contraseña local** para proteger los datos del teléfono, sin servidor. Los botones de Google y Facebook de la referencia **no aplican** en el MVP.

### Inicio (`app/index.tsx`)

- `home-hero.png` de fondo con saludo («Buenas tardes · Luis») y botones de actualizar y salir.
- Tarjeta de resumen: obras activas, presentes hoy, total adelantado de la semana.
- Tres accesos rápidos grandes: **Asistencia de hoy**, **Adelantos**, **Planilla**.
- Lista «Últimas asistencias» con «Ver todas».
- Barra inferior oscura `#0f172a`: Inicio, Obras, Trabajadores, Planilla.

## Checklist al recibir las imágenes

- [x] Los colores coinciden con la paleta (ámbar y azul pizarra, sin verdes).
- [x] No hay texto, logos ni marcas de agua dentro de las imágenes.
- [x] Los tamaños respetan lo indicado y pesan menos de 500 KB cada una (optimizar si hace falta).
- [x] El espacio libre para logo o saludo está despejado.
