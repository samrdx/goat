# Goat — App de gym personal

> Estado: plan inicial v1. Decisiones cerradas: stack, modelo de datos, perfil de uso.
> Pendiente: ver "Decisiones abiertas" al final.

## 1. Objetivo

Una app de gym **para uso personal**, con registro rápido de series y récords
personales como centro de gravedad. Debe funcionar perfecta sin señal, abrirse en
menos de un segundo y permitir cargar una serie en dos toques.

La app se diseña para que el día de mañana pueda publicarse como MVP, pero **no se
construye para eso**: se construye para usarse en el gym este mes.

## 2. Restricciones del entorno (reales, no ideales)

| Hecho | Consecuencia |
|---|---|
| El desarrollo es en Linux (CachyOS) | No hay Xcode. Compilar iOS localmente es imposible. |
| Hay emulador Android + un Android físico | **Target primario de build y test** vía `adb` y Expo Go / dev build local. |
| Hay un iPhone personal | **Dispositivo de validación diaria** con **Expo Go** (gratis, vía QR, sin build nativo). |
| Runtime de host: Node 26 (`npm` / `npx`) | Se usa `npm` / `npx` como gestor y runner (`bun` no está instalado actualmente en `PATH`). |
| Sin Apple Developer Program | Nada de HealthKit, widgets ni dev builds en iPhone. |
| Presupuesto: $0 | Free tier de todo. |

**Decisión derivada:** Expo + React Native + TypeScript. Es el único stack que
permite compilar/testear en Android como target primario e iterar a diario en el
iPhone físico vía Expo Go desde Linux sin pagar ni comprar hardware.

## 3. Stack

| Capa | Elección | Por qué |
|---|---|---|
| Runtime | Expo SDK 58 | Iteración instantánea en device, sin build nativo |
| Lenguaje | TypeScript `strict` | Red de seguridad en un proyecto de una sola persona |
| Navegación | Expo Router (file-based, typed routes) | Menos boilerplate, deep links gratis |
| Persistencia | `expo-sqlite` + Drizzle ORM | SQL real, migraciones versionadas, cero servidores |
| Estado UI | Zustand (solo sesión activa) + estado local | Evita Redux sin caer en prop drilling |
| Listas | FlashList | Rendimiento con historiales largos |
| Animación | Reanimated | Timer de descanso y transiciones |
| Feedback | `expo-haptics`, `expo-keep-awake` | Uso real en el gym: pantalla encendida, vibración |
| Notificaciones | `expo-notifications` (local) | Avisar fin de descanso con la app en background |
| Fechas | `date-fns` | Sin dependencias pesadas |
| Validación | Zod | Validar en bordes: formularios, import/export |
| Lint/format | Biome | Un solo binario, rápido, sin configurar dos herramientas |
| Testing | Jest + React Native Testing Library | Unitarios de lógica y componentes |
| E2E | Maestro (fase 5) | Corre en emulador Android local, gratis |
| Package manager | `npm` / `npx` (Node 26) | Node 26 está instalado en el host (`bun` no está actualmente en `PATH`) |

**Descartado a propósito:** NativeWind (suma una capa de build por poco beneficio
en una app de 6 pantallas), Supabase (agrega red y auth a un problema que es
offline), Redux (no hay estado global complejo), Flutter (no compila iOS desde Linux).

## 4. Arquitectura

Organización por **feature**, no por tipo de archivo. La regla es una sola: la UI
no sabe que existe SQLite.

```text
app/                        # rutas de Expo Router
  (tabs)/
    index.tsx               # Hoy
    history.tsx             # Historial
    settings.tsx            # Ajustes
  workout/[id].tsx          # Sesión activa
  exercise/[id].tsx         # Detalle de ejercicio + PRs
src/
  features/
    workout/                # pantallas, hooks y lógica de sesión
    exercises/
    history/
    settings/
  domain/                   # lógica pura, sin React ni SQL
    pr.ts                   # cálculo de récords y 1RM estimado
    volume.ts               # volumen por grupo muscular
    types.ts
  data/
    db.ts                   # conexión SQLite + migraciones Drizzle
    schema.ts               # tablas
    repositories/
      session.repository.ts # interfaz: la UI solo ve esto
      exercise.repository.ts
      pr.repository.ts
  ui/                       # design system mínimo
    theme.ts                # tokens: color, spacing, tipografía
    components/             # SetRow, RestTimer, Stepper, Button, Card, PRBadge
```

**Contrato clave:** `repositories` expone interfaces async. Hoy resuelven contra
SQLite; mañana un adapter remoto se enchufa sin tocar pantallas. Esa es toda la
preparación para escalar que necesitamos hoy.

## 4.1 Arquitectura Agéntica y Worktrees (OpenCode + Pi + Antigravity)

El desarrollo se coordina entre tres agentes residentes en Orca sobre git worktrees independientes, divididos por fronteras de Clean Architecture (nunca por sistema operativo iOS vs Android, ya que Expo comparte el ~98% del código y dividir por plataforma produciría conflictos continuos en `src/ui/` y `app/`):

| Agente | Worktree en Orca | Rama / Slice | Superficie de edición permitida | Rol principal |
|---|---|---|---|---|
| `opencode` | `/home/samrdx/orca/projects/goat` | `main` / integración | `PLAN.md`, `AGENTS.md`, `odd/**`, `app/**`, `package.json`, `src/data/repositories/*.ts` (interfaces), flujos E2E | Coordinador e integrador: congela contratos de repositorios y tema en `main`, conecta rutas de Expo Router en `app/**`, integra las ramas de `pi` y `antigravity`, y ejecuta la verificación en Android (`adb`/emulador) e iPhone (Expo Go) |
| `pi` | `/home/samrdx/orca/workspaces/goat/pi` | `samrdx/pi` (`feat/data-*`) | `src/domain/**`, `src/data/**`, `drizzle/**`, `__tests__/domain/**`, `__tests__/data/**` | Backend local y dominio: lógica pura en TypeScript (`pr.ts`, `volume.ts`), schema y migraciones Drizzle sobre SQLite, implementaciones de repositorios y tests unitarios en memoria. Sin edición de UI |
| `antigravity` | `/home/samrdx/orca/workspaces/goat/agy` | `samrdx/agy` (`feat/ui-*`) | `design/**`, `src/ui/**`, `src/features/**` (componentes presentacionales y hooks) | Sistema de diseño y UI móvil: implementa las 6 primitivas (`Button`, `Card`, `Stepper`, `SetRow`, `RestTimer`, `PRBadge`), micro-interacciones con Reanimated y vistas de features consumiendo interfaces de repositorios. Sin acceso directo a SQLite |

**Skills del proyecto (`.agents/skills/`):** todos los skills viven unificados como archivos reales bajo `.agents/skills/` para compartirse entre los tres worktrees sin enlaces simbólicos rotos (`goat-design`, `design-mobile-apps`, `brainstorming`, `vercel-react-native-skills`, `animate-expo`, `expo-ui`, `expo-native-ui`, `expo-router`, `expo-dev-client`, `expo-examples`, `drizzle-orm-patterns`, `react-native-testing`, `limrun-maestro-testing`, `agent-browser`, `find-skills`). Ver `AGENTS.md` para la matriz de activación por agente.

## 5. Modelo de datos

```sql
exercises            id, name, primary_muscle, equipment, is_custom, created_at
sessions             id, started_at, finished_at, notes
session_exercises    id, session_id, exercise_id, position, notes
sets                 id, session_exercise_id, set_number, weight_kg, reps,
                     rir, is_warmup, completed_at
personal_records     id, exercise_id, kind, value, set_id, achieved_at
settings             key, value
```

Notas de diseño:

- **Pesos siempre en kg en la base.** La UI convierte a lb si el usuario lo pide.
  Guardar la unidad de origen genera bugs silenciosos de conversión.
- **`personal_records` es materializada**, no calculada en cada render. Se
  recalcula al cerrar una sesión. Tipos: `max_weight`, `max_reps_at_weight`,
  `best_1rm_estimate` (Epley: `w * (1 + reps/30)`).
- **La sesión activa se persiste en SQLite desde el primer set**, no en memoria.
  Si el sistema mata la app, al volver el entrenamiento sigue ahí.
- **Métricas de crecimiento:** `sets` es la tabla que va a crecer. Índice en
  `session_exercise_id` y en `completed_at`.

## 6. Alcance del MVP

### Dentro

1. **Hoy** — botón grande "Empezar", último entrenamiento, PRs recientes.
2. **Selector de ejercicio** — búsqueda, filtro por músculo, recientes primero.
3. **Sesión activa** — agregar/quitar ejercicios, series con stepper de peso y
   reps, marcar completada, temporizador de descanso automático, repetir el
   último entrenamiento con un toque.
4. **Detalle de ejercicio** — historial de series, PRs, mejor 1RM estimado.
5. **Historial** — sesiones pasadas, volumen total, duración.
6. **Ajustes** — unidad fija en kg, duración de descanso por defecto,
   export/import JSON.
7. **Explorador de programas** — catálogo de programas y días, rutinas
   guardadas, arrancar un día en la sesión activa. El catálogo es dato, no
   código: agregar un programa no toca la UI.

### Fuera (a propósito)

Mesociclos y progresión planificada, gráficos avanzados, fotos de progreso,
medidas corporales, cuentas de usuario, sync, HealthKit, social, suscripciones,
tema oscuro configurable (arranca oscuro y listo).

Cada cosa de esta lista se puede agregar después sin reescribir el núcleo.

## 7. Detalles de UX que definen si la app sirve o no

Estos no son "nice to have", son el producto:

- **Dos toques por serie.** El peso y las reps se pre-cargan con lo de la última
  sesión del mismo ejercicio. El usuario solo confirma.
- **Steppers, no teclado.** En el gym, con una mano y transpiración, el teclado
  es una trampa. `-2.5 / +2.5` y `-1 / +1`.
- **Timer de descanso automático** al completar la serie, con vibración y
  notificación local para cuando la pantalla está bloqueada.
- **`keep-awake`** mientras hay sesión activa.
- **Botones de 56px mínimo**, targets grandes, alto contraste.
- **Cero spinners bloqueantes.** Todo lectura local, todo instantáneo.

## 8. Fases

| Fase | Entregable | Criterio de terminado |
|---|---|---|
| 0 | **Design Foundation & estructura base** (`brand.md`, logo espiral de cuerno `logo-mark.svg`, `tokens.ts`, `components.md`, skill `goat-design`, esqueleto de carpetas y `src/ui/theme.ts`) | **Completada** — identidad visual, tokens, especificación de 6 primitivas y estructura base en el repo |
| 1 | Proyecto Expo + TS + Biome + Router + Drizzle + tema | Corre en Android (target primario) e iPhone (Expo Go), lint y tests verdes |
| 2 | Schema, migraciones, repositorios, catálogo base (~60 ejercicios) | Tests de repos contra SQLite en memoria |
| 3 | Sesión activa + logging + timer de descanso | **Una sesión real completa en el gym, sin tocar la compu** |
| 4 | Historial + PRs + detalle de ejercicio | PRs correctos verificados contra un cálculo manual |
| 5 | Pulido: haptics, export/import, Maestro E2E | Flujo completo automatizado en emulador |
| 6 | (Escala) sync, catálogo ampliado, publicación | Solo si el MVP se usa 8 semanas seguidas |

La Fase 3 es el punto de no retorno: si a las dos semanas no estás registrando
tus entrenamientos reales con esto, el diseño está mal y hay que simplificar.

## 9. Estrategia de testing

- **Unitario (Jest):** `domain/pr.ts`, `domain/volume.ts`, formatters de unidad,
  repositorios contra SQLite en memoria. Es donde vive el riesgo real.
- **Componentes (RNTL):** `SetRow`, `RestTimer`, formulario de serie.
- **Device:** Android (emulador + dispositivo físico vía `adb`) es el **target
  primario de build y test**; el iPhone personal es el **dispositivo de
  validación diaria** vía Expo Go (gratis, usando `npx expo start --tunnel` si la
  red del gym aísla clientes).
- **Tooling de ejecución:** `npm` y `npx` sobre Node 26 instalado en el host
  (`bun` no está instalado actualmente en `PATH`).
- **E2E (Maestro, fase 5):** flujo "empezar sesión → 3 series → cerrar → ver PR".

Nota: `adb` no respondió en el entorno actual; hay que instalar
`android-platform-tools` antes de la Fase 1.

## 10. Costos reales

| Ítem | Costo | Cuándo |
|---|---|---|
| Expo Go, Expo SDK, EAS free tier | $0 | Siempre |
| Google Play Console | $25 único | Solo al publicar |
| Apple Developer Program | $99/año | **No hace falta** en este plan |

## 11. Riesgos

| Riesgo | Mitigación |
|---|---|
| Sobrediseñar la UI antes de usarla | Fase 3 usable en ~2 semanas y probarla en el gym real |
| Catálogo de ejercicios pobre | Curación manual de 60 ejercicios propios; sin APIs pagas |
| Migraciones Drizzle con datos reales | Nunca editar una migración aplicada; migraciones aditivas |
| Abandono del proyecto | Scope cerrado, sin backend, sin auth, sin features de marketing |

## 12. Decisiones abiertas

1. ~~kg o lb~~ → **kg**. La base guarda kg, la UI no necesita selector de unidad
   en v1. Si algún día se agrega lb, es solo una capa de presentación.
2. ¿Hace falta un catálogo de ejercicios amplio o alcanza con tus ~30 de siempre?
3. ¿"Repetir último entrenamiento" es must-have de Fase 3 o puede ir a Fase 4?
