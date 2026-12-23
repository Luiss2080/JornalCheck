# Imágenes para generar con Codex — JornalCheck

> Objetivo: que JornalCheck tenga el mismo acabado visual que **CrucePass**: logo 3D con escena, cabecera de login con escena a la derecha y zona libre a la izquierda, pie de login con ola oscura y cabecera de inicio con curva.
>
> Este archivo reemplaza a [PROMPTS-IMAGENES.md](PROMPTS-IMAGENES.md) como lista de trabajo. Las ilustraciones de vacío y la curva de tarjetas actuales se mantienen.

## Cómo usar este archivo

1. Copia cada prompt (bloque de código) tal cual en Codex.
2. Genera con el **tamaño de generación** indicado y recorta o redimensiona al **tamaño final**.
3. Guarda con el nombre exacto en `assets/images/`. Optimiza para que pese menos de 500 KB (PNG con `pngquant`, o WebP con calidad 85).
4. Revisa la lista de control del final antes de hacer commit.

## La fórmula CrucePass, adaptada

| Pieza en CrucePass | Medida | Equivalente en JornalCheck |
|---|---|---|
| `logo.png` (bus 3D en cuadrado redondeado, arco verde) | 512×512 | `icon.png`: casco con check sobre la obra, arco ámbar |
| `cabecera_login.png` (escena a la derecha, marca a la izquierda, base blanca con curva verde) | 841×535 | `cabecera-login.png` |
| `pie_login.png` (ola petróleo con skyline tenue) | 841×255 | `pie-login.png` |
| `cabecera_estudiante.png` (escena a la derecha, izquierda libre, curva inferior) | 841×375 | `cabecera-inicio.png` |

**Diferencia con CrucePass:** CrucePass tiene el nombre y el eslogan dibujados dentro de la imagen. Aquí **las imágenes no llevan texto**: `NOMBRE` y `ESLOGAN` de `src/theme.ts` los pone el código, así no hay faltas de ortografía generadas por la IA.

## Paleta (de `src/theme.ts`)

| Token | Hex | Uso en las imágenes |
|---|---|---|
| `primario` | `#F59E0B` | Ámbar principal: cascos, grúa, luz |
| `secundario` | `#B45309` | Naranja quemado: sombras cálidas, inicio del degradado |
| `claro` | `#FDE68A` | Brillos |
| `crema` | `#FEF3C7` | Cielo cálido claro |
| `oscuro` | `#0F172A` | Azul pizarra: olas oscuras y siluetas (es el equivalente del petróleo de CrucePass) |
| `fondo` | `#F8FAFC` | Color al que se funden las curvas inferiores |

**Concepto visual:** obra de construcción de edificios en una ciudad latinoamericana, grúa torre, andamios, cuadrilla con cascos y chalecos (de lejos, sin rostros), planilla y casco con check. La luz es de amanecer o atardecer dorado.

**Evita en todas las imágenes:** texto, letras o números; logos o marcas reales (ni en cascos, máquinas ni camiones); rostros realistas identificables; marcas de agua; verde como color dominante (es el de CrucePass y el de éxito).

---

## Inventario actual (diciembre 2026): todas generadas e integradas

Las imágenes están en `assets/images/<tipo>/` y se usan solo a través del catálogo `src/ui/imagenes.ts`
(nunca con `require` sueltos en las pantallas). Cada una entró en su propio commit «Imagen: <nombre>».

| Carpeta | Archivos | Dónde se usan |
|---|---|---|
| `marca/` | `icon.png`, `adaptive-icon.png` (fondo `#B45309`), `splash.png` (fondo `#D97706`), `favicon.png`, `planilla-marca.png` | `app.json` (ícono, Android, splash, web), logo del login e Inicio |
| `cabeceras/` | `cabecera-login.png` (1536×977), `pie-login.png` (1536×466), `cabecera-inicio.png` (1536×685) | Login (arriba y pie), `EncabezadoApp` de todas las pantallas |
| `decor/` | `card-curve.png` | Curva decorativa de la `Hoja` con resumen (Inicio, Ficha, Planilla, Adelantos) |
| `vacios/` | `vacio-obras`, `vacio-trabajadores`, `vacio-asistencia`, `vacio-adelantos`, `vacio-planilla`, `vacio-cuadrillas`, `vacio-busqueda`, `vacio-fotos`, `vacio-usuarios`, `vacio-avisos`, `vacio-favoritos`, `vacio-ayuda` | Componente `Aviso` en cada estado vacío (los tres últimos: Avisos, Favoritos y Reportes del Centro de ayuda) |
| `bienvenida/` | `bienvenida-asistencia`, `bienvenida-adelantos`, `bienvenida-planilla` (800×800, transparentes; sección 11) | Pantalla de bienvenida de 3 pasos (`app/bienvenida.tsx`) |
| `oficios/` | `albanil`, `ayudante`, `armador`, `carpintero`, `electricista`, `plomero`, `pintor`, `operador` | Catálogo de oficios del formulario de trabajador, listas de Personal, Asistencia, Adelanto y Ficha |
| `ilustraciones/` | `marcado-camara`, `firma-adelanto`, `respaldo`, `planilla-cerrada` | Evidencia de asistencia, firma del adelanto, pantalla de Respaldo y semana cerrada |

Las imágenes nuevas de `vacios/`, `oficios/` e `ilustraciones/` siguen la plantilla de la sección 9 (objeto 3D
suave, paleta ámbar y pizarra, fondo transparente, sin texto ni marcas). La cabecera de Inicio tenía bandas en el
cielo y se suavizó con un desenfoque gaussiano en esa zona.

Las imágenes viejas (`icon.png`, `splash.png`, `login-hero.png`, `home-hero.png` en la raíz de `assets/images/`)
se borraron.

---

## 1. Logo e ícono de la app

- **Archivo:** `assets/images/icon.png`
- **Generación:** 1024×1024 · **Final:** 1024×1024 · **Fondo:** opaco, sin transparencia
- **Uso:** ícono de la tienda y del teléfono, y logo del login y de Inicio (`Logo.tsx`)

```
Ícono de aplicación móvil para "JornalCheck", una app para maestros de obra que controla la asistencia, los adelantos y el pago semanal de su cuadrilla. Estilo ilustración 3D semirrealista, brillante y limpio, como un ícono premium de iOS/Android.

Composición: cuadrado con esquinas muy redondeadas (radio ~22%) que ocupa todo el lienzo. En primer plano y centrado, un casco de construcción ámbar #F59E0B visto de frente y apenas desde arriba, con reflejos brillantes #FDE68A y una marca de verificación (check) blanca y gruesa en el frente. Detrás del casco, en segundo plano y más pequeña, la estructura de un edificio en obra con andamios y una grúa torre ámbar a la derecha, en tonos naranja quemado.

Fondo del cuadrado: degradado diagonal de naranja quemado #B45309 (abajo a la izquierda) a ámbar #F59E0B (arriba a la derecha), con un brillo suave arriba y un cielo cálido #FEF3C7 detrás de la obra. Un arco grueso en azul pizarra #0F172A con un filo brillante ámbar claro recorre el borde inferior izquierdo y sube por la derecha, como el arco del logo de CrucePass. Abajo, un piso de obra claro que sale hacia el espectador.

Iluminación de estudio suave desde arriba a la izquierda. Se tiene que entender bien a 48 px: el casco con el check es lo principal, el resto se ve como fondo.

Sin texto, sin letras, sin números, sin marcas ni logos en el casco o la grúa, sin personas. Alta definición.
```

---

## 2. Cabecera del login

- **Archivo:** `assets/images/cabecera-login.png`
- **Generación:** 1536×1024 · **Final:** recortar a 1536×977 (proporción 841:535 de CrucePass) · **Fondo:** opaco
- **Uso:** parte superior de `app/login.tsx`. El logo, «JornalCheck» y el eslogan «Tu cuadrilla, tu planilla, sin cuaderno» van encima, a la izquierda, desde el código.

```
Ilustración de cabecera horizontal para la pantalla de inicio de sesión de una app móvil de control de obreros de construcción, estilo fotografía semirrealista muy pulida, como un render publicitario.

Mitad derecha: un edificio de hormigón de 6 pisos en construcción con andamios metálicos, mallas de seguridad naranjas y una grúa torre ámbar #F59E0B alta que cruza el cielo, vista en ligero ángulo desde abajo. Al pie, un camión mezclador de hormigón genérico (sin marca) y, de lejos y pequeños, dos o tres obreros con cascos ámbar y chalecos reflectivos, de espaldas o de perfil, sin rostros visibles. Atardecer dorado con el sol entrando desde la derecha y polvo en el aire iluminado.

Mitad izquierda: casi vacía. Cielo cálido en degradado de crema #FEF3C7 a blanco, con la silueta muy tenue de la ciudad al fondo. Esta zona se reserva para el logo, el nombre y el eslogan, así que no debe haber objetos ahí.

Parte inferior (25% de la altura): una curva diagonal amplia de blanco #FFFFFF que sube de izquierda a derecha y tapa la base de la escena. Sobre el borde de esa curva, una franja fina ámbar #F59E0B y otra en naranja quemado #B45309, con brillo, como la cinta de color de CrucePass.

Paleta dominante: ámbar, naranja quemado, crema y blanco, con siluetas en azul pizarra #0F172A. Nítida, cálida y profesional.

Sin texto, sin letras, sin números, sin logos ni marcas reales (tampoco en el camión ni en la grúa), sin rostros, sin marca de agua.
```

---

## 3. Pie del login

- **Archivo:** `assets/images/pie-login.png`
- **Generación:** 1536×1024 · **Final:** recortar a 1536×466 (proporción 841:255) usando la franja inferior · **Fondo:** opaco
- **Uso:** borde inferior de `app/login.tsx`, debajo de la fila de redes sociales (`<Redes />`).

```
Banda decorativa horizontal para el pie de una pantalla móvil, estilo gráfico vectorial pulido con volumen suave.

Arriba de la banda: blanco puro #FFFFFF. Desde la izquierda nace una ola amplia y elegante que baja y llena la parte inferior con un degradado de azul pizarra casi negro #0F172A (abajo a la izquierda) a #1E293B (derecha). Sobre el borde superior de la ola corren dos líneas curvas finas y brillantes: una en ámbar #F59E0B y otra en naranja quemado #B45309.

Dentro de la ola, en la parte derecha, una silueta muy tenue y semitransparente de una ciudad en construcción: dos grúas torre y edificios con andamios, en ámbar con un 20% de opacidad, como un skyline lejano.

En el centro de la zona oscura dejar un espacio liso y despejado para un eslogan en blanco que se pondrá desde el código.

Sin texto, sin letras, sin logos, sin personas, sin marca de agua. Proporción final muy panorámica (aprox. 3,3:1), así que mantener todo lo importante en la franja central horizontal.
```

---

## 4. Cabecera de Inicio y de las secciones

- **Archivo:** `assets/images/cabecera-inicio.png`
- **Generación:** 1536×1024 · **Final:** recortar a 1536×685 (proporción 841:375) · **Fondo:** opaco
- **Uso:** `src/components/Marco.tsx` (Obras, Trabajadores, Asistencia, Adelantos, Planilla y Ajustes) y `app/index.tsx`, detrás del saludo, el avatar y los botones redondos oscuros. Encima se monta la hoja blanca con 30 px de solape.

```
Banner horizontal para la cabecera de la pantalla principal de una app móvil para maestros de obra, estilo fotografía semirrealista muy pulida.

Lado derecho (40% del ancho): vista lateral de una obra al amanecer: estructura de un edificio de varios pisos con columnas de hormigón y andamios, una grúa torre ámbar #F59E0B, una excavadora genérica (sin marca) y, pequeños y lejanos, obreros con casco ámbar caminando de perfil. Luz dorada suave y algo de polvo iluminado.

Lado izquierdo y centro (60%): cielo amplio y limpio en degradado de ámbar #F59E0B (arriba a la izquierda) a crema #FEF3C7 hacia la derecha, sin objetos, para que quepan el saludo, el nombre y dos botones redondos oscuros encima. El cielo debe tener contraste suficiente con texto azul pizarra #0F172A y con botones oscuros.

Borde inferior: una curva suave y amplia en color #F8FAFC que sube levemente hacia la derecha, para que una hoja blanca se monte encima. Sobre la curva, una línea fina en naranja quemado #B45309.

Paleta: ámbar, crema y naranja quemado dominantes, con siluetas en azul pizarra #0F172A.

Sin texto, sin letras, sin números, sin logos, sin rostros, sin marca de agua.
```

---

## 5. Primer plano del ícono adaptable (Android)

- **Archivo:** `assets/images/adaptive-icon.png`
- **Generación:** 1024×1024 · **Final:** 1024×1024 · **Fondo:** **transparente** (PNG con alfa)
- **Uso:** `app.json` → `android.adaptiveIcon.foregroundImage`, con `backgroundColor: "#B45309"`.

```
El mismo símbolo del ícono de JornalCheck: un casco de construcción ámbar #F59E0B visto de frente, con reflejos #FDE68A y una marca de verificación blanca y gruesa en el frente, estilo 3D semirrealista brillante.

Fondo completamente transparente (PNG con canal alfa): sin cuadrado, sin degradado, sin obra detrás, sin sombra de fondo. El casco centrado ocupa como máximo el 60% central del lienzo (zona segura de los íconos adaptables de Android), con margen amplio y parejo alrededor.

Sin texto, sin letras, sin marcas.
```

---

## 6. Pantalla de carga (splash)

- **Archivo:** `assets/images/splash.png`
- **Generación:** 1024×1536 · **Final:** 1284×2778 (agrandar el fondo; el logo queda centrado) · **Fondo:** opaco
- **Uso:** `app.json` → `splash.image` (fondo `#E8780F`). Generar **después** del ícono nuevo para que el casco sea igual.

```
Pantalla de carga vertical para la app móvil "JornalCheck". Fondo en degradado vertical de naranja quemado #B45309 (abajo) a ámbar #F59E0B (arriba), con ondas curvas muy sutiles y un brillo cálido en el centro.

En el centro exacto, el ícono de la app: un cuadrado redondeado con un casco de construcción ámbar con check blanco delante de un edificio en obra con grúa, estilo 3D brillante, con un halo de luz crema #FEF3C7 detrás. Debajo del ícono dejar espacio libre (no escribir nada).

En el tercio inferior, una silueta muy tenue y semitransparente de una ciudad en obra con dos grúas torre, en un tono ámbar más oscuro que el fondo, y una línea curva fina en azul pizarra #0F172A que cruza de lado a lado.

Minimalista y elegante. Sin texto, sin letras, sin logos reales.
```

---

## 7. Favicon (web)

- **Archivo:** `assets/images/favicon.png`
- **No se genera con Codex:** se deriva del ícono nuevo.

```bash
npx sharp-cli -i assets/images/icon.png -o assets/images/favicon.png resize 48 48
```

---

## 8. Marca para la planilla semanal (PDF)

- **Archivo:** `assets/images/planilla-marca.png`
- **Generación:** 1536×1024 · **Final:** 1200×300 · **Fondo:** **transparente**
- **Uso:** encabezado del PDF de la planilla semanal que se genera en `app/planilla.tsx`.

```
Franja decorativa horizontal muy ancha para el encabezado de una planilla de pagos impresa o en PDF. Estilo vectorial limpio y sobrio.

A la izquierda, un espacio libre para el logo, el nombre de la obra y la semana. En la mitad derecha, ondas curvas suaves superpuestas que entran desde el borde derecho: una en ámbar #F59E0B, una en naranja quemado #B45309 con transparencia y una línea fina en azul pizarra #0F172A. Detrás de las ondas, el contorno lineal muy tenue de una grúa torre y un edificio con andamios en crema #FEF3C7.

Fondo completamente transparente (PNG con alfa). Tiene que verse bien impreso en blanco y negro (contraste suficiente). Sin texto, sin letras, sin números, sin marcas.
```

---

## 9. Plantilla para nuevos estados vacíos (solo si se agrega una pantalla)

- **Archivo:** `assets/images/vacio-<nombre>.png`
- **Generación:** 1024×1024 · **Final:** 600×600 · **Fondo:** **transparente**
- **Uso:** `src/components/Vacio.tsx`. Mantiene el mismo estilo que las 5 ilustraciones actuales.

```
Ilustración de estado vacío para una app móvil, estilo 3D suave de ícono (volumen redondeado, brillos sutiles, sin texturas), igual que una familia de ilustraciones que ya tiene: una grúa con un plano y un casco, siluetas de obreros, una lista de chequeo, billetes con monedas y una planilla con calculadora.

Paleta estricta: ámbar #F59E0B, naranja quemado #B45309, crema #FEF3C7, ámbar claro #FDE68A y azul pizarra #0F172A para los detalles oscuros.

Escena: {ESCENA}

Composición centrada con 12% de margen, amigable y simple, que se lea bien a 140 px. Fondo completamente transparente (PNG con alfa). Sin texto, sin letras, sin números, sin rostros detallados, sin marcas.
```

---

## 10. Mockup del login (opcional, para docs)

- **Archivo:** `docs/assets/mockups/login-v2.png`
- **Generación:** 1024×1536 · **Fondo:** opaco

```
Mockup de una pantalla de app móvil dentro de un iPhone moderno con Dynamic Island, sobre un fondo neutro gris oscuro #222. App "JornalCheck", pantalla de inicio de sesión.

Arriba (38%): cabecera ilustrada con un edificio en obra con andamios, una grúa torre ámbar y un camión mezclador a la derecha, en un atardecer dorado. A la izquierda, un ícono cuadrado redondeado con un casco ámbar con check, y el texto "JornalCheck" en azul pizarra #0F172A con "Check" en ámbar #F59E0B; debajo, más pequeño, "Tu cuadrilla, tu planilla, sin cuaderno". La cabecera termina con una curva diagonal blanca y una cinta fina ámbar y naranja quemado.

Centro: una tarjeta blanca con esquinas de 24 px y sombra suave. Título "Iniciar sesión" con una barra vertical ámbar a la izquierda, y el subtítulo "Entrá para ver tu cuadrilla". Dos campos píldora gris muy claro con un ícono a la izquierda: "Usuario" (persona) y "Contraseña" (candado, con un ojo a la derecha). Una casilla "Recordarme". Un botón píldora con degradado de #B45309 a #F59E0B y el texto "Entrar" en blanco.

Abajo: una fila de 4 botones redondos blancos de redes sociales con íconos genéricos y, debajo, una ola azul pizarra #0F172A con líneas finas ámbar y una silueta tenue de grúas.

Fondo de la pantalla #F8FAFC. Todos los textos en español y sin faltas. Sin marcas de agua.
```

---

## 11. Bienvenida y vacíos nuevos (segunda vuelta CrucePass)

Seis ilustraciones con la plantilla de la sección 9 (estilo 3D suave, paleta ámbar y pizarra, **PNG transparente**,
sin texto, letras, números, rostros detallados ni marcas). Generación 1024×1024.

| Archivo | Final | Escena |
|---|---|---|
| `assets/images/bienvenida/bienvenida-asistencia.png` | 800×800 | Un teléfono inclinado con la cámara apuntando a un casco ámbar, un pin de ubicación pizarra flotando a un lado y un check grande ámbar |
| `assets/images/bienvenida/bienvenida-adelantos.png` | 800×800 | Un fajo de billetes crema y monedas ámbar junto a una hoja con una línea de firma dibujada a mano y un bolígrafo pizarra |
| `assets/images/bienvenida/bienvenida-planilla.png` | 800×800 | Una planilla con filas (rayas, sin texto), una calculadora pizarra, un casco ámbar y un sello redondo con check |
| `assets/images/vacios/vacio-avisos.png` | 600×600 | Una campana ámbar en reposo con pequeñas estrellas de sueño alrededor, apoyada sobre un casco crema |
| `assets/images/vacios/vacio-favoritos.png` | 600×600 | Una estrella ámbar grande con brillo apoyada sobre un casco pizarra y una tarjeta de trabajador en blanco |
| `assets/images/vacios/vacio-ayuda.png` | 600×600 | Unos auriculares de soporte pizarra con micrófono alrededor de un casco ámbar y un salvavidas crema detrás |

---

## Lista de control al recibir las imágenes

- [ ] Los colores coinciden con la paleta: ámbar, naranja quemado, crema y azul pizarra, sin verdes dominantes.
- [ ] Las imágenes de la app no tienen texto, logos reales ni marcas de agua (revisar cascos, grúas y camiones).
- [ ] Las zonas libres (izquierda de las cabeceras, centro del pie) están despejadas.
- [ ] Las curvas inferiores terminan en `#F8FAFC` o en blanco, según la imagen.
- [ ] Los PNG transparentes (adaptive, planilla) tienen el fondo realmente transparente.
- [ ] El casco del splash es igual al del ícono nuevo.
- [ ] Cada archivo pesa menos de 500 KB.
- [ ] Hay un commit por cada imagen añadida o reemplazada, y otro por cada cambio de código que la use.
