# Propuesta — Hoy con historial, y sesiones revisables

Fecha: 2026-11-04. Estado: **propuesta**, no aprobada. Todavía no hay código.
Si se aprueba, se convierte en `odd/tasks/phase-9-hoy-sessions.md`, en inglés, con `S#`.

## Lo que pediste

1. Que un entrenamiento quede guardado desde que arranca, sin haberlo finalizado.
2. Que los entrenamientos aparezcan en una fila en la vista Hoy, en orden.
3. Que un entrenamiento terminado se pueda volver a abrir para revisarlo.

## Lo que encontré en el código

**El punto 1 ya está resuelto en la base.** `startSession()` inserta la fila de sesión al tocar "Empezar", y cada serie se persiste al confirmarla (`logSet`). No hay nada que agregar en datos.

**El punto 2 y 3 son solo UI.** `app/(tabs)/index.tsx:30` pide `listRecentSessions(5)` y después **descarta todo menos el primer id** (`index.tsx:33-34`): las sesiones terminadas nunca se dibujan. No hay lista, no hay tarjeta, no hay navegación.

**No hay ruta de detalle de sesión.** `app/session/[id].tsx` no existe. Las únicas rutas son `(tabs)`, `workout/[id]`, `exercise/[id]`, `exercise-picker` y `gallery`.

**Y no hace falta un método nuevo de repositorio.** `listRecentSessions` llama a `hydrateSessions` (`session.repository.impl.ts:50`), que ya trae los ejercicios y todas las series de cada sesión. El objeto `WorkoutSession` que ya está en memoria tiene todo lo necesario para dibujar el detalle. El `getDetail` que la pantalla de historial busca con duck-typing (`history-screen.tsx:82`) **no existe en ningún lado** — es código muerto, y hoy cae al fallback sin romperse.

**Hay un bug de honestidad.** La tarjeta `Todavía no hay series` (`index.tsx:124-130`) se dibuja siempre que no hay sesión activa, **aunque tengas 40 entrenamientos**. Es la check #12 del design review: *nothing lies*. Es probablemente lo que viste como "no aparece para revisar".

## Propuesta

### H1 — Ruta de detalle de sesión (lectura)

`app/session/[id].tsx` + `SessionDetailScreen`.

- Muestra: fecha y hora de inicio, duración real (`sessionDurationMinutes`), series totales, volumen (`sessionVolume`), y por ejercicio su lista de `weightKg × reps` con la marca de PR si corresponde.
- Solo lectura. Sin editar ni borrar series de una sesión cerrada: eso abre otra conversación sobre integridad de PRs.
- Back siempre visible: es una ruta apilada, no un dead end.
- Los números van con `tabular-nums` en `ink`, nunca en acento.
- Cero datos nuevos: consume `listRecentSessions` o el `WorkoutSession` ya hidratado.

### H2 — Hoy con dos listas

Tres bloques, en este orden:

1. **CTA primario**: `Empezar entrenamiento` o `Continuar entrenamiento`. No cambia.
2. **En curso**: si hay sesión abierta, una tarjeta con hora de inicio y series registradas. Tocar = continuar. Si no hay, el bloque no existe (nada de "sin sesión activa" en gris).
3. **Recientes**: las últimas 5 sesiones terminadas, una por fila. Cada fila: fecha corta, duración, series y volumen. Tocar = detalle (H1). Un botón secundario por fila o dentro del detalle para `Repetir`.

**Estado vacío real:** la tarjeta `Todavía no hay series` solo aparece si no hay **ninguna** sesión, abierta ni cerrada. Si hay historial, se muestran las filas.

**Una decisión abierta para vos:** hoy el modelo permite más de una sesión abierta en la base, pero `getActiveSession()` devuelve una y la UI ofrece continuar una sola. Con una lista, hay dos caminos:

- **(a) Una sola sesión abierta** — al tocar "Empezar" con una abierta, se continúa esa. Es lo que pasa hoy y es lo más simple. La lista "En curso" tiene 0 o 1 elementos.
- **(b) Varias sesiones abiertas** — podés dejar una sesión de la mañana abierta y arrancar otra a la tarde. Requiere reglas de cierre distintas y complica el banner y el rest timer.

Recomiendo **(a)** para esta slice. Si querés (b), es una slice aparte en `pi` porque toca el ciclo de sesión que acabamos de cerrar en la fase 8.

### H3 — Detalle alcanzable desde Historial

El historial ya tiene el detalle expandible inline. Con H1, conviene que la tarjeta navegue a la misma pantalla en vez de duplicar el render. Es un cambio de una línea por tarjeta y elimina el `getDetail` muerto.

## Alcance y riesgos

- **Datos:** ninguno. No hay migración, no hay método nuevo de repositorio, no se toca `settings`.
- **Riesgo:** `none`. Todo es lectura y navegación. Los dos toques para loggear una serie no se tocan.
- **Tamaño estimado:** H1 medio, H2 medio, H3 chico.
- **Quién:** H1 y H2 en `agy` (`src/features/**`); la ruta `app/session/[id].tsx` la cablea `OC`; H3 en `agy`.

## Fuera de alcance, a propósito

- Editar o borrar series de una sesión terminada.
- Borrar sesiones.
- Comparar sesiones entre sí o gráficos de progreso.
- Múltiples sesiones abiertas (si elegís (a)).
- Notas por sesión: la columna `notes` existe, pero pedir texto en el gym va contra la regla de no escribir.

## Lo que falta decidir

1. **(a) una sola sesión abierta** o **(b) varias**.
2. Si `Repetir` vive en la fila de Hoy, dentro del detalle, o en los dos lados.
3. Si H1 y H2 van en una sola slice o en dos PRs separados. Mi recomendación: dos, porque H1 se puede usar desde Historial el mismo día y no depende del rediseño de Hoy.
