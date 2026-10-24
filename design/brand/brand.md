# Goat — Brand & Design Foundation

## 1. Qué es Goat

Un instrumento de registro para el gym, no un coach ni una red social.

**Posicionamiento:** la app que no te hace pensar entre series. Abrís, tocás dos
veces, seguís entrenando.

**Nombre:** GOAT = cabra + *greatest of all time*. El animal es terco, escala solo
y no necesita compañía. Ese es el tono: obstinado, sin épica de marketing.

## 2. Personalidad visual

**Dark energy con acento neón.** Fondo casi negro, un único verde lima eléctrico
que aparece poco y por eso golpea. La referencia mental no es una app de fitness
con gradientes: es un instrumento de medición con luces de tablero.

### Regla que gobierna todo lo demás

El neón es **acento, no contenido**:

| Permitido | Prohibido |
|---|---|
| Fondo de botón primario | Texto de párrafo en neón |
| Ícono activo, foco, indicador | Neón sobre `surface` a tamaño chico |
| Momento de PR, timer de descanso | Neón como color de datos del usuario |
| Contorno de 2px en estado activo | Gradientes neón o glow difuso |

Motivo: sobre `#0A0B0D` el lima da contraste altísimo y lastima al leer 20 series
seguidas. Como acento puntual, en cambio, es inconfundible.

## 3. Color

| Token | Hex | Uso |
|---|---|---|
| `bg` | `#0A0B0D` | Fondo de app |
| `surface` | `#131519` | Tarjetas |
| `surfaceRaised` | `#1B1E24` | Serie activa, modales |
| `border` | `#2A2E36` | Divisores |
| `ink` | `#F2F5F8` | Texto principal y **todos los números** |
| `inkSecondary` | `#98A1AD` | Metadatos |
| `inkMuted` | `#6B7480` | Solo decorativo o deshabilitado |
| `accent` | `#C6FF00` | Acento único |
| `accentPressed` | `#A8DB00` | Estado presionado |
| `danger` | `#FF4D4D` | Borrar sesión |
| `warning` | `#FFB020` | Datos incompletos |
| `success` | `#3DDC84` | Confirmaciones |

Nunca negro puro `#000000`: aplasta la elevación en OLED y hace que `surface` y
`bg` sean indistinguibles.

## 4. Tipografía

| Rol | Fuente | Peso | Uso |
|---|---|---|---|
| Display | Barlow Condensed | 700 / 600 | Títulos de pantalla, número héroe de PR, volumen total |
| UI | Inter | 400 / 500 / 600 | Todo lo demás |

**Regla crítica:** los números de series, pesos y reps van en **Inter con
`fontVariant: ['tabular-nums']`**, no en la condensada. Una columna de pesos tiene
que quedar alineada verticalmente; la condensada se reserva para un número grande
y solitario.

Escala (sp): 56 / 44 / 28 / 22 / 17 / 15 / 13 / 11.

## 5. Espaciado, radios y targets

- Grid de 4pt. Ningún valor fuera de la escala.
- Radios: 10 (chips), 14 (inputs), 20 (tarjetas), 999 (pills).
- **Hit target mínimo: 56px.** No es una sugerencia de accesibilidad, es el
  requisito real de una mano transpirada.
- Fila de serie: 64px de alto.

## 6. Logo

### Wordmark (decidido)

**GOAT** en Barlow Condensed Black (900), mayúsculas, tracking `+1` a 92px
equivalente. Fuente OFL, bundleable vía `expo-google-fonts`. Archivo de referencia:
`fonts/BarlowCondensed-Black.ttf`.

Nunca se usa Barlow Condensed Black por debajo de 20px: a ese tamaño los
contraforma se cierran.

### Símbolo (dos candidatos vivos)

| Candidato | Archivo | Lectura |
|---|---|---|
| **Espiral de cuerno** | `candidates/logo-horn.svg` | Cuerno de cabra en espiral. Se lee además como una **G**, que refuerza el nombre. Aguanta 24px con buena masa. |
| **Cabeza astada** | `candidates/logo-ram.svg` | Cabeza de rumiante geométrica. Muy fuerte a 24px, pero a tamaño grande se lee **toro**, no cabra. |

Comparativa renderizada: `comparison.png`.

### Reglas de uso

- Monocromo siempre. Neón sobre negro, o negro sobre neón. Sin excepciones.
- No se rota, no se le agregan sombras, no se le pone texto dentro.
- Area de resguardo: equivalente al radio del símbolo a cada lado.
- Tamaño mínimo: 24px de alto en pantalla, 32px en impresión.

El símbolo y el wordmark se componen por separado. Lockup horizontal de referencia:
`candidates/lockup-horn.svg` (símbolo a la izquierda, 20px de aire, wordmark
alineado ópticamente al centro del símbolo, no a su baseline).

## 7. Voz

- Español rioplatense neutro en la UI, directo, sin signos de admiración.
- Nunca felicitar por entrenar. Registrar no es un logro moral.
- Los PR sí se celebran, y una sola vez.
- Errores: qué pasó y qué hacer. Sin culpar al usuario.

Ejemplos:

| Contexto | Sí | No |
|---|---|---|
| Sesión vacía | "Todavía no hay series." | "¡Dale que podés!" |
| PR nuevo | "Récord: 120 kg" | "¡¡INCREÍBLE!! ¡Sos una bestia!" |
| Sin señal | (no mostrar nada — funciona igual) | "Reconectando..." |
