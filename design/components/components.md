# Goat — Especificación de Componentes Base

Catálogo normativo de las 6 primitivas de UI para el MVP de Goat. Cada medida, color, tipografía, radio y duración referencia exclusivamente tokens definidos en `design/tokens/tokens.ts` (re-exportados por `src/ui/theme.ts`).

## Resumen rápido

| Componente | Rol principal | Superficie / Fondo | Altura / Target mín. | Regla crítica |
|---|---|---|---|---|
| `Button` | Acciones primarias, secundarias y destructivas | `color.accent` / transparente | `size.touchMin` (`56px`) | Destructivo usa texto `color.danger`, nunca relleno rojo |
| `Card` | Contenedor de ejercicio, resumen o bloque | `color.surface` (`#131519`) | Dinámica, padding `space.md` (`16px`) | Radio `radius.lg` (`20px`), borde `1px` `color.border` opcional |
| `Stepper` | Ajuste sin teclado (`-2.5/+2.5` kg, `-1/+1` reps) | `color.surfaceRaised` (`#1B1E24`) | `size.touchMin` × `size.touchMin` (`56×56px`) | Números en `color.ink` con `fontVariant: ['tabular-nums']` |
| `SetRow` | Fila interactiva de serie en sesión activa | `color.surface` / `color.surfaceRaised` | `size.setRow` (`64px`) | Activa lleva barra izquierda `2px` `color.accent`; check `56×56px` |
| `RestTimer` | Barra flotante inferior de descanso | `color.surfaceRaised` (`#1B1E24`) | Controles `size.touchMin` (`56px`) | Auto-inicia al completar serie; progreso en `color.accent` |
| `PRBadge` | Insignia compacta de récord personal | `color.accentSubtle` (`#1E2A00`) | Pill `radius.pill` (`999px`) | Borde `1px` `color.accent`, 1 haptic, cero confetti |

---

## 1. `Button`

Control de acción de un toque pensado para uso con una mano en el gym.

| Variante | Fondo | Borde | Texto / Ícono | Estado presionado |
|---|---|---|---|---|
| `primary` | `color.accent` (`#C6FF00`) | Ninguno | `color.bg` (`#0A0B0D`), `font.bodySemibold`, `fontSize.body` (`17px`) | `color.accentPressed` (`#A8DB00`) |
| `secondary` | Transparente | `1px` `color.border` (`#2A2E36`) | `color.ink` (`#F2F5F8`), `font.bodyMedium`, `fontSize.body` (`17px`) | Relleno `color.surfaceRaised` (`#1B1E24`) |
| `destructive` | Transparente | `1px` `color.border` (`#2A2E36`) o sin borde en sheet | `color.danger` (`#FF4D4D`), `font.bodySemibold`, `fontSize.body` (`17px`) | Relleno `color.surfaceRaised` (`#1B1E24`), **nunca relleno rojo** |

- **Dimensiones y espaciado:** altura mínima `size.touchMin` (`56px`), padding horizontal `space.lg` (`20px`), gap entre ícono y etiqueta `space.xs` (`8px`), radio `radius.md` (`14px`).
- **Estado deshabilitado:** texto e ícono en `color.inkMuted` (`#6B7480`), fondo `color.surface` (`#131519`) sin borde activo.
- **Transición:** `motion.quick` (`160ms`).

---

## 2. `Card`

Superficie base para agrupar ejercicios, bloques de historial o resúmenes sobre `color.bg` (`#0A0B0D`).

| Propiedad | Token | Valor |
|---|---|---|
| Fondo | `color.surface` | `#131519` |
| Radio | `radius.lg` | `20px` |
| Padding interno | `space.md` | `16px` |
| Separación interna entre bloques | `space.sm` | `12px` |
| Borde (opcional) | `color.border` | `1px solid #2A2E36` |
| Título de tarjeta | `font.bodySemibold` + `fontSize.headline` / `lineHeight.headline` | `22px` / `28px` en `color.ink` (`#F2F5F8`) |
| Subtítulo / metadatos | `font.body` + `fontSize.caption` / `lineHeight.caption` | `13px` / `18px` en `color.inkSecondary` (`#98A1AD`) |

---

## 3. `Stepper`

Control incremental para modificar peso (`-2.5` / `+2.5` kg) y repeticiones (`-1` / `+1` reps) sin abrir el teclado del sistema.

| Elemento | Token | Especificación |
|---|---|---|
| Botones `-` / `+` | `size.touchMin` × `size.touchMin` | Mínimo `56×56px` de área táctil cada uno |
| Superficie de botón | `color.surfaceRaised` | `#1B1E24`, radio `radius.md` (`14px`), borde `1px` `color.border` (`#2A2E36`) |
| Ícono / signo `-` y `+` | `color.ink` / `size.icon` | `#F2F5F8`, `24px` |
| Valor numérico central | `color.ink` + `font.bodySemibold` | `#F2F5F8`, `fontSize.headline` (`22px`), `lineHeight.headline` (`28px`), `fontVariant: ['tabular-nums']` |
| Unidad / etiqueta (`kg`, `reps`) | `color.inkSecondary` + `font.body` | `#98A1AD`, `fontSize.caption` (`13px`), `lineHeight.caption` (`18px`) |
| Espaciado entre controles | `space.xs` | `8px` |
| Paso por defecto | Dominio (en `kg`) | Peso: `-2.5` / `+2.5` kg; repeticiones: `-1` / `+1` reps |

- **Regla de interacción:** no requiere teclado en ningún flujo estándar de sesión; mantiene pulsación rápida con feedback `motion.quick` (`160ms`).

---

## 4. `SetRow`

Fila de serie dentro de la sesión activa. Se toca decenas de veces por entrenamiento y concentra la regla de "dos toques por serie".

| Propiedad / Elemento | Token | Especificación |
|---|---|---|
| Altura de fila | `size.setRow` | `64px` |
| Padding horizontal | `space.md` | `16px` |
| Gap entre columnas | `space.xs` | `8px` |
| Radio de fila | `radius.md` | `14px` |
| Número de serie | `font.bodySemibold` + `fontSize.callout` | `15px` (`lineHeight.callout` `20px`), `color.inkSecondary` (`#98A1AD`), `fontVariant: ['tabular-nums']` |
| Peso y reps pre-cargados | `font.bodySemibold` + `fontSize.body` | `17px` (`lineHeight.body` `24px`), `color.ink` (`#F2F5F8`), `fontVariant: ['tabular-nums']`, pre-llenados desde la última sesión |
| Steppers inline | `Stepper` compacto | Botones táctiles de `size.touchMin` (`56×56px`) sobre `color.surfaceRaised` (`#1B1E24`) |
| Botón de completar (check) | `size.touchMin` × `size.touchMin` | `56×56px`, radio `radius.sm` (`10px`), ícono `size.icon` (`24px`) |

### Estados de `SetRow`

| Estado | Fondo | Indicador lateral | Texto de datos | Botón de check |
|---|---|---|---|---|
| **Pendiente** | `color.surface` (`#131519`) | Transparente (`2px`) | `color.ink` (`#F2F5F8`) | Borde `1px` `color.border` (`#2A2E36`), ícono `color.inkSecondary` (`#98A1AD`) |
| **Activa (en foco)** | `color.surfaceRaised` (`#1B1E24`) | Barra izquierda `2px` en `color.accent` (`#C6FF00`) | `color.ink` (`#F2F5F8`) | Borde `1px` `color.accent` (`#C6FF00`), ícono `color.ink` (`#F2F5F8`) |
| **Completada** | `color.surface` (`#131519`) | Transparente (`2px`) | Se atenúa a `color.inkSecondary` (`#98A1AD`) | Ícono check en `color.accent` (`#C6FF00`) sobre `color.accentSubtle` (`#1E2A00`), transición `motion.quick` (`160ms`) |

---

## 5. `RestTimer`

Barra flotante inferior que se inicia automáticamente al marcar una serie como completada.

| Propiedad / Elemento | Token | Especificación |
|---|---|---|
| Superficie contenedor | `color.surfaceRaised` | `#1B1E24` con borde `1px` `color.border` (`#2A2E36`) |
| Radio y posición | `radius.lg` / `space.md` | Radio `20px`, margen exterior `space.md` (`16px`), padding interno `space.sm` (`12px`) horizontal `space.md` (`16px`) |
| Cuenta regresiva | `color.ink` + `font.bodySemibold` | `#F2F5F8`, `fontSize.title` (`28px`), `lineHeight.title` (`32px`), `fontVariant: ['tabular-nums']` |
| Etiqueta secundaria | `color.inkSecondary` + `font.body` | `#98A1AD`, `fontSize.caption` (`13px`), `lineHeight.caption` (`18px`) |
| Indicador de progreso | `color.accent` sobre `color.border` | Barra/trazo activo en `#C6FF00`, pista en `#2A2E36`, altura `space.xxs` (`4px`), pulso `motion.slow` (`400ms`) |
| Botones `+15s` y `Skip` | `size.touchMin` | Altura y ancho mínimos `56px` (`56×56px` o `height: 56px` con padding `space.md` `16px`), texto `color.ink` (`#F2F5F8`), borde `1px` `color.border` (`#2A2E36`), radio `radius.sm` (`10px`) |

---

## 6. `PRBadge`

Píldora compacta para señalar un récord personal (peso máximo, reps a peso o 1RM estimado) sin ruido visual.

| Propiedad / Elemento | Token | Especificación |
|---|---|---|
| Fondo | `color.accentSubtle` | `#1E2A00` |
| Borde | `color.accent` | `1px solid #C6FF00` |
| Radio | `radius.pill` | `999px` |
| Padding | `space.xxs` / `space.sm` | Vertical `4px` (`space.xxs`), horizontal `12px` (`space.sm`), gap interno `space.xxs` (`4px`) |
| Ícono (cuerno / trofeo) | `color.accent` | `#C6FF00`, `16px` (`space.md`) |
| Texto / valor numérico | `color.ink` + `font.bodySemibold` | `#F2F5F8`, `fontSize.caption` (`13px`), `lineHeight.caption` (`18px`), `fontVariant: ['tabular-nums']` |
| Feedback y animación | `motion.quick` | Entrada en `160ms` + **un único haptic** (`expo-haptics`); prohibido usar confetti o animaciones bloqueantes |

---

## Checklist de verificación para implementación (`src/ui/components/`)

- [ ] Todos los imports de estilo provienen de `src/ui/theme.ts` (`design/tokens/tokens.ts`), con cero hexadecimales o píxeles literales en los componentes.
- [ ] Ningún control interactivo (`Button`, `Stepper`, check de `SetRow`, `+15s`/`Skip` de `RestTimer`) mide menos de `size.touchMin` (`56px`).
- [ ] Todos los valores de peso, repeticiones y tiempo usan `color.ink` (`#F2F5F8`) con `fontVariant: ['tabular-nums']`.
- [ ] `color.accent` (`#C6FF00`) nunca se utiliza como color de texto de datos ni relleno de gran superficie fuera del `Button` primario.
