# App Restaurantes del Grupo

Base inicial del MVP descrito en [IMPLEMENTACION_APP_RESTAURANTES.md](/Users/pau/dev/IMPLEMENTACION_APP_RESTAURANTES.md).

## Incluye

- Proyecto Expo + TypeScript con `expo-router`
- Cliente compartido de Supabase
- Flujo de auth: login, signup y logout
- Grupos: crear, unirse por codigo y listar
- Detalle de grupo con ruleta mensual y disponibilidad
- Registro de restaurante del mes
- Reseñas por salida
- Ranking anual
- Migracion SQL inicial con tablas, RPCs, vista y RLS base

## Variables de entorno

1. Copia `.env.example` a `.env`
2. Define:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## Ejecutar

```bash
npm install
npm run start
```

## Supabase

Aplica la migracion en [supabase/migrations/0001_initial_schema.sql](/Users/pau/dev/supabase/migrations/0001_initial_schema.sql).

## Notas

- La UI queda enfocada en el MVP funcional, no en estados avanzados ni componentes finales de produccion.
