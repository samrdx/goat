# Propuesta — Hoy con sesiones abiertas, borrado y detalle

Fecha: 2026-11-04. Estado: **propuesta revisada**, opción (b) elegida por el dueño.
Si se aprueba, se convierte en `odd/tasks/phase-9-*.md`, en inglés, con `S#`.

## Lo que pediste

1. Varias sesiones abiertas a la vez, no una sola.
2. Poder borrar una sesión completa desde Inicio, no solo terminarla.
3. Máximo cinco sesiones abiertas visibles en Inicio.
4. Que un entrenamiento terminado se pueda volver a abrir para revisarlo.
5. Ver en Inicio la sesión que quedó a medias, con la opción de retomarla o borrarla.

## Lo que ya está resuelto

- **La sesión se guarda desde el primer toque.** `startSession()` inserta la fila al arrancar y cada serie se persiste al confirmarla. No falta nada en datos.
- **`listRecentSessions` ya hidrata ejercicios y series** (`session.repository.impl.ts:50`), así que el detalle de una sesión no necesita consultas nuevas.
- **`closeAbandonedSessions`** cierra lo que quedó más de 12 h sin actividad, con `finished_at` en la última serie. Con varias sesiones abiertas sigue funcionando: cada una se juzga por su propia actividad.

## Tres bloqueantes que hay que resolver antes de la UI

### 1. La ruta de sesión ignora el id

`app/workout/[id].tsx` renderiza `<WorkoutScreen />` sin pasarle nada, y `WorkoutScreen()` no recibe props: llama a `getActiveSession()`. Con una sola sesión abierta alcanza; con varias, **tocar la sesión B abre la A**. Es el primer bloqueante y hay que arreglarlo antes que cualquier lista.

### 2. No existe `getById` ni `listOpenSessions`

`SessionRepository` tiene `getActiveSession()` y `deleteSet()`. Para (b) hacen falta tres métodos: cargar por id, listar las abiertas, y borrar una sesión.

### 3. Borrar una sesión borra PRs

`personal_records.set_id` apunta a `sets(id)` con `ON DELETE CASCADE` (`src/data/schema.ts:75-78`). Borrar una sesión encadena sesión → ejercicios → series → **récords**. Si borrás una sesión de relleno, podés perder el PR de press banca que salió de ahí, aunque tengas otra serie mejor en otra sesión.

La única forma honesta es **recalcular los PRs de los ejercicios afectados después de borrar**, dentro de la misma transacción. Si no queda ninguna serie que los sostenga, el PR desaparece; si queda una mejor, se recalcula. Eso no se puede improvisar en la UI: es una slice de `pi`.

## Slices propuestos

### P1 — `pi`: contrato y datos (bloqueante)

- `getById(sessionId): Promise<WorkoutSession | null>`
- `listOpenSessions(limit): Promise<WorkoutSession[]>` — solo `finished_at IS NULL`, más nuevas primero.
- `deleteSession(sessionId): Promise<{ deleted: boolean }>` — borra la fila y, en la misma transacción, recalcula `personal_records` de los `exerciseId` que participaban. Sin huérfanos, sin PRs fantasma.
- Tests: tres abiertas se listan en orden; `getById` devuelve la correcta y `null` para un id inexistente; borrar elimina sesión, ejercicios y series; el PR baja al siguiente mejor set; el PR desaparece si no queda ninguno; borrar una sesión inexistente no rompe.
- Riesgo: **item 1** (borra datos persistidos y recalcula récords).

### P2 — `agy` + ruta de `OC`: sesión por id

- `WorkoutScreen({ sessionId })` carga con `getById`, cae a `getActiveSession()` solo si no hay id.
- `app/workout/[id].tsx` pasa `useLocalSearchParams().id`.
- Test: dos sesiones abiertas, abrir la segunda muestra la segunda.
- Riesgo: **none**.

### P3 — `agy`: Inicio con dos listas y borrado

- **CTA primario:** siempre `Empezar entrenamiento`. Continuar deja de ser un botón global: se elige una fila. Si no hay ninguna abierta, el bloque "En curso" no existe.
- **En curso:** hasta **5** sesiones abiertas. Cada fila: hora de inicio, cantidad de ejercicios, cantidad de series. Tocar navega a `/workout/[id]`. Un control `⋯` de 56dp abre un sheet con `Eliminar entrenamiento`, que pide confirmación con números reales: "Se borran 5 ejercicios y 12 series. No se puede deshacer."
- **Recientes:** las últimas 5 terminadas, con fecha, duración, series y volumen. Tocar abre el detalle (P4).
- **Estado vacío real:** la tarjeta `Todavía no hay series` solo si no hay ninguna sesión. Hoy miente: aparece aunque tengas historial (`index.tsx:124`).
- Riesgo: **none** (UI), salvo por el uso de P1.

### P4 — `agy` + ruta de `OC`: detalle de sesión

- Ruta `app/session/[id]` y pantalla de solo lectura: fecha, duración real, series, volumen, y por ejercicio `peso × reps` con la marca de PR.
- Back siempre visible. Nada editable: cambiar series de una sesión cerrada reabre el problema de los PRs.
- Riesgo: **none**.

## Decisiones que quedan abiertas

1. **Más de 5 sesiones abiertas.** El tope de 5 es de la vista, no del modelo. Si hay 7, las dos más viejas no tendrían dónde verse, y eso es un dead end. Opciones: (a) mostrar `Ver todas (N)` que lleve a Historial con las abiertas arriba, o (b) aceptar el tope y dejar que el cierre por 12 h las limpie. Recomiendo (a): es una fila más, no una ruta nueva.
2. **Dónde vive `Repetir`.** Recomiendo en el detalle de la sesión, no en la fila de Inicio: la fila ya carga tres datos y un menú.
3. **Orden de merge.** P1 → P2 → P3/P4. P2 solo no se nota, pero sin P2 la lista de P3 abre la sesión equivocada.

## Fuera de alcance

- Editar o borrar series de una sesión terminada.
- Gráficos de progreso y comparación entre sesiones.
- Límite del modelo (solo el de la vista).
- Notas por sesión: `notes` existe, pero pedir texto en el gym va contra la regla de no escribir.
