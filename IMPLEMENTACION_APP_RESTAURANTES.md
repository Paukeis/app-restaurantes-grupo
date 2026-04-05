# Implementacion App de Restaurantes del Grupo

## 1. Resumen

Aplicacion movil para grupos de amigos que salen a comer una vez al mes. En cada grupo, una ruleta elige a la persona encargada de seleccionar el restaurante del mes. Despues de la salida, los miembros registran resenas, fotos y eventualmente la division de la cuenta. Al final del ano, la app muestra ranking de restaurantes y estadisticas del grupo.

Stack base recomendado:

- Frontend: Expo + React Native
- Backend: Supabase
- Base de datos: Postgres (Supabase)
- Auth: Supabase Auth
- Storage: Supabase Storage

## 2. Alcance del MVP

El MVP debe incluir:

- Registro e inicio de sesion
- Perfil basico de usuario
- Creacion de grupos
- Union a grupos por link o codigo de invitacion
- Lista de grupos del usuario
- Vista de detalle de grupo
- Ruleta de miembros por grupo y por mes
- Manejo de disponibilidad mensual
- Registro del restaurante del mes
- Historial mensual por grupo
- Resenas por salida:
  - rating de 1 a 5
  - comentario
- Ranking anual basico

No incluir en MVP:

- OCR automatico de facturas
- Sistema avanzado de tags
- Impuestos y propina complejos
- Wrapped anual visual
- Integraciones de pago

## 3. Decisiones de producto cerradas

### 3.1 Invitaciones a grupos

Se usara invitacion por link o codigo.

Motivos:

- Menor friccion para grupos de amigos
- No depende de email invitation workflows
- Encaja bien con Supabase Auth
- Reduce complejidad del backend inicial

Flujo:

1. Un miembro crea el grupo.
2. El sistema genera un `invite_code` unico.
3. El creador comparte el codigo o un deep link.
4. El invitado inicia sesion o crea cuenta.
5. Ingresa el codigo o abre el link.
6. El sistema lo agrega al grupo.

### 3.2 Ruleta

- La ruleta elige a la persona del mes, no al restaurante.
- Todos los miembros del grupo pueden girarla.
- Solo se puede girar una vez por mes por grupo.
- Si ya existe una seleccion valida para ese mes, la UI solo muestra el seleccionado.
- No se puede rehacer manualmente.
- Solo se permite una nueva seleccion si la persona seleccionada pasa a estado `unavailable`.
- La ruleta solo considera miembros `available` para ese grupo, ese ano y ese mes.

### 3.3 Disponibilidad

La disponibilidad no debe ser global. Debe ser mensual por grupo.

Regla:

- Si no existe registro de disponibilidad mensual para un miembro, se asume `available`.
- Solo se crea registro cuando un miembro cambia su estado para ese mes.

## 4. User stories y criterios de aceptacion

### 4.1 Autenticacion

**Historia**
Como usuario, quiero crear una cuenta e iniciar sesion para acceder a mis grupos.

**Criterios de aceptacion**

- El usuario puede registrarse con email y password.
- El usuario puede iniciar sesion con credenciales validas.
- Al iniciar sesion por primera vez, se crea su perfil en `profiles`.
- El usuario autenticado puede cerrar sesion.

### 4.2 Crear grupo

**Historia**
Como usuario, quiero crear un grupo para organizar salidas con mis amigos.

**Criterios de aceptacion**

- El usuario puede crear un grupo indicando nombre.
- El creador queda registrado como `owner`.
- El sistema genera un `invite_code` unico para el grupo.
- El nuevo grupo aparece en la lista de grupos del creador.

### 4.3 Unirse a un grupo

**Historia**
Como usuario, quiero unirme a un grupo con un codigo o link para participar.

**Criterios de aceptacion**

- El usuario puede ingresar un codigo valido.
- El sistema lo agrega como `member`.
- Si el usuario ya pertenece al grupo, no se duplica la membresia.
- Si el codigo no existe o expiro, el sistema muestra error.

### 4.4 Ver mis grupos

**Historia**
Como usuario, quiero ver todos mis grupos para entrar rapidamente al que me interesa.

**Criterios de aceptacion**

- La pantalla lista solo grupos donde el usuario pertenece.
- Cada item muestra:
  - nombre del grupo
  - estado del mes actual
  - si ya hay persona seleccionada
  - si ya hay restaurante registrado

### 4.5 Marcar disponibilidad mensual

**Historia**
Como miembro del grupo, quiero indicar si estoy disponible este mes para no ser considerado por la ruleta si no asistire.

**Criterios de aceptacion**

- El usuario puede marcarse `available` o `unavailable` para el mes actual.
- El cambio solo afecta al grupo actual y al mes actual.
- Si un usuario no define estado, el sistema lo considera `available`.
- La vista del grupo muestra la disponibilidad de los miembros para ese mes.

### 4.6 Girar ruleta

**Historia**
Como miembro del grupo, quiero girar la ruleta del mes para elegir a la persona que seleccionara el restaurante.

**Criterios de aceptacion**

- Cualquier miembro del grupo puede iniciar el giro.
- Solo participan miembros activos y disponibles para ese mes.
- Si ya existe seleccion valida, no se permite otro giro.
- El resultado queda persistido en base de datos.
- El sistema muestra quien fue seleccionado y cuando.

### 4.7 Reemplazo por indisponibilidad

**Historia**
Como grupo, quiero volver a seleccionar a otra persona solo si la elegida ya no podra asistir.

**Criterios de aceptacion**

- Si la persona seleccionada pasa a `unavailable`, el sistema habilita una reseleccion.
- La nueva seleccion excluye a miembros `unavailable`.
- La nueva seleccion reemplaza la anterior.
- Debe quedar trazabilidad minima del reemplazo.

### 4.8 Registrar restaurante del mes

**Historia**
Como persona seleccionada, quiero registrar el restaurante del mes para que el grupo vea toda la informacion.

**Criterios de aceptacion**

- Se puede registrar:
  - nombre
  - URL de Instagram
  - URL del menu
  - ubicacion
  - notas
  - fecha de visita opcional
- Solo puede existir un restaurante por `grupo + ano + mes`.
- El restaurante queda asociado al usuario elegido por la ruleta.

### 4.9 Resenas

**Historia**
Como miembro del grupo, quiero calificar el restaurante y dejar comentario para construir el ranking anual.

**Criterios de aceptacion**

- Cada usuario puede dejar una sola resena por salida.
- El rating debe estar entre 1 y 5.
- El comentario es opcional.
- Las resenas son visibles para los miembros del grupo.

### 4.10 Ranking anual

**Historia**
Como miembro del grupo, quiero ver el ranking anual para saber cuales fueron los mejores restaurantes.

**Criterios de aceptacion**

- El ranking se filtra por grupo y ano.
- Se ordena por promedio de rating desc.
- Muestra numero de resenas y numero de visitas.
- Si no hay datos suficientes, se muestra estado vacio.

## 5. Modelo de datos

## 5.1 Tablas principales

### `profiles`

- `id`
- `display_name`
- `avatar_url`
- `created_at`

### `groups`

- `id`
- `name`
- `created_by`
- `invite_code`
- `created_at`

### `group_members`

- `group_id`
- `user_id`
- `role`
- `is_active`
- `joined_at`

### `member_monthly_availability`

- `group_id`
- `user_id`
- `year`
- `month`
- `status`
- `updated_at`

### `monthly_selections`

- `id`
- `group_id`
- `year`
- `month`
- `selected_user_id`
- `selected_at`
- `selection_source`
- `replaced_user_id`

### `restaurants`

- `id`
- `name`
- `instagram_url`
- `menu_url`
- `location_name`
- `address`
- `latitude`
- `longitude`
- `created_at`

### `restaurant_visits`

- `id`
- `group_id`
- `restaurant_id`
- `chosen_by_user_id`
- `year`
- `month`
- `visit_date`
- `notes`
- `created_at`

### `reviews`

- `id`
- `visit_id`
- `user_id`
- `rating`
- `comment`
- `created_at`

## 6. SQL inicial de Supabase

```sql
create extension if not exists pgcrypto;

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references profiles(id),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table group_members (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  is_active boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table member_monthly_availability (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  status text not null check (status in ('available', 'unavailable')),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id, year, month)
);

create table monthly_selections (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  selected_user_id uuid not null references profiles(id),
  selected_at timestamptz not null default now(),
  selection_source text not null default 'initial'
    check (selection_source in ('initial', 'replacement')),
  replaced_user_id uuid references profiles(id),
  unique (group_id, year, month)
);

create table restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  instagram_url text,
  menu_url text,
  location_name text,
  address text,
  latitude numeric,
  longitude numeric,
  created_at timestamptz not null default now()
);

create table restaurant_visits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  restaurant_id uuid not null references restaurants(id),
  chosen_by_user_id uuid not null references profiles(id),
  year int not null,
  month int not null check (month between 1 and 12),
  visit_date date,
  notes text,
  created_at timestamptz not null default now(),
  unique (group_id, year, month)
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references restaurant_visits(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (visit_id, user_id)
);
```

## 7. Helpers SQL recomendados

### 7.1 Generacion de invite code

```sql
create or replace function generate_invite_code()
returns text
language plpgsql
as $$
declare
  code text;
begin
  loop
    code := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
    exit when not exists (
      select 1 from groups where invite_code = code
    );
  end loop;

  return code;
end;
$$;
```

### 7.2 Trigger opcional para perfiles

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  );

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
```

## 8. Funcion backend clave: ruleta mensual

La ruleta debe implementarse en una funcion SQL RPC o en una Edge Function. Para el MVP, recomiendo RPC en Postgres porque:

- la logica es atomica
- evita race conditions
- simplifica el cliente
- mantiene la regla de "solo una vez al mes"

### Firma recomendada

```sql
spin_monthly_selector(p_group_id uuid, p_year int, p_month int)
```

### Reglas que debe validar

- el usuario autenticado pertenece al grupo
- si ya existe seleccion para ese mes y el seleccionado sigue disponible, no permitir nuevo giro
- si ya existe seleccion y el seleccionado esta `unavailable`, permitir reemplazo
- solo considerar miembros activos del grupo
- excluir miembros `unavailable`
- si no quedan candidatos, lanzar error controlado
- guardar resultado en `monthly_selections`

### Logica funcional

1. Verificar membresia del actor.
2. Buscar seleccion actual del mes.
3. Si existe:
   - revisar disponibilidad del `selected_user_id`
   - si sigue `available`, abortar
   - si esta `unavailable`, permitir reemplazo
4. Construir lista de candidatos:
   - miembros activos del grupo
   - estado mensual distinto de `unavailable`
5. Elegir uno aleatoriamente.
6. Insertar o actualizar `monthly_selections`.
7. Retornar usuario seleccionado.

### Implementacion base sugerida

```sql
create or replace function spin_monthly_selector(
  p_group_id uuid,
  p_year int,
  p_month int
)
returns monthly_selections
language plpgsql
security definer
as $$
declare
  v_actor uuid := auth.uid();
  v_existing monthly_selections;
  v_selected uuid;
  v_existing_status text;
begin
  if v_actor is null then
    raise exception 'Not authenticated';
  end if;

  if not exists (
    select 1
    from group_members gm
    where gm.group_id = p_group_id
      and gm.user_id = v_actor
      and gm.is_active = true
  ) then
    raise exception 'User is not a member of this group';
  end if;

  select *
  into v_existing
  from monthly_selections ms
  where ms.group_id = p_group_id
    and ms.year = p_year
    and ms.month = p_month;

  if found then
    select coalesce(mma.status, 'available')
    into v_existing_status
    from profiles p
    left join member_monthly_availability mma
      on mma.group_id = p_group_id
     and mma.user_id = v_existing.selected_user_id
     and mma.year = p_year
     and mma.month = p_month
    where p.id = v_existing.selected_user_id;

    if v_existing_status = 'available' then
      raise exception 'Monthly selection already exists';
    end if;
  end if;

  select candidate.user_id
  into v_selected
  from (
    select gm.user_id
    from group_members gm
    left join member_monthly_availability mma
      on mma.group_id = gm.group_id
     and mma.user_id = gm.user_id
     and mma.year = p_year
     and mma.month = p_month
    where gm.group_id = p_group_id
      and gm.is_active = true
      and coalesce(mma.status, 'available') = 'available'
      and (
        v_existing.id is null
        or gm.user_id <> v_existing.selected_user_id
      )
    order by random()
    limit 1
  ) candidate;

  if v_selected is null then
    raise exception 'No available members for this month';
  end if;

  if v_existing.id is null then
    insert into monthly_selections (
      group_id,
      year,
      month,
      selected_user_id,
      selection_source,
      replaced_user_id
    )
    values (
      p_group_id,
      p_year,
      p_month,
      v_selected,
      'initial',
      null
    )
    returning * into v_existing;
  else
    update monthly_selections
    set selected_user_id = v_selected,
        selected_at = now(),
        selection_source = 'replacement',
        replaced_user_id = v_existing.selected_user_id
    where id = v_existing.id
    returning * into v_existing;
  end if;

  return v_existing;
end;
$$;
```

## 9. Ranking anual

El ranking anual del MVP debe ser simple y estable.

### Formula

- promedio de rating
- cantidad de resenas
- cantidad de visitas

### Orden sugerido

1. `avg_rating desc`
2. `reviews_count desc`
3. `visits_count desc`
4. `restaurant_name asc`

### Vista SQL sugerida

```sql
create or replace view yearly_restaurant_rankings as
select
  rv.group_id,
  rv.year,
  r.id as restaurant_id,
  r.name as restaurant_name,
  round(avg(rev.rating)::numeric, 2) as avg_rating,
  count(rev.id) as reviews_count,
  count(distinct rv.id) as visits_count
from restaurant_visits rv
join restaurants r on r.id = rv.restaurant_id
left join reviews rev on rev.visit_id = rv.id
group by rv.group_id, rv.year, r.id, r.name;
```

## 10. RLS recomendada

### Principio general

Todo acceso debe estar restringido a miembros del grupo.

### Tablas con RLS obligatoria

- `profiles`
- `groups`
- `group_members`
- `member_monthly_availability`
- `monthly_selections`
- `restaurant_visits`
- `reviews`

### Reglas

#### `profiles`

- un usuario puede leer su propio perfil
- un usuario puede actualizar su propio perfil
- un usuario puede leer perfiles de personas que compartan grupo con el

#### `groups`

- un usuario solo puede leer grupos donde sea miembro
- solo miembros autenticados pueden crear grupos

#### `group_members`

- un usuario solo puede ver membresias de grupos donde pertenezca
- el owner puede agregar miembros al grupo
- un usuario no debe poder asignarse owner arbitrariamente

#### `member_monthly_availability`

- un miembro del grupo puede leer disponibilidades del grupo
- un usuario puede crear o actualizar solo su propia disponibilidad mensual

#### `monthly_selections`

- miembros del grupo pueden leer la seleccion del mes
- la insercion/actualizacion idealmente pasa solo por RPC controlada

#### `restaurant_visits`

- miembros del grupo pueden leer visitas del grupo
- solo el miembro seleccionado o un owner deberia crear la visita mensual

#### `reviews`

- miembros del grupo pueden leer reviews del grupo
- cada usuario crea o actualiza solo su review

## 11. Buckets de Storage

Para el MVP inicial no son obligatorios, pero conviene reservarlos:

- `avatars`
- `visit-photos`
- `receipts`

## 12. Estructura de proyecto sugerida

```text
src/
  app/
    (auth)/
    (tabs)/
  features/
    auth/
    groups/
    availability/
    roulette/
    restaurants/
    visits/
    reviews/
    rankings/
  components/
  lib/
    supabase/
  hooks/
  types/
```

## 13. Pantallas MVP

### Login

- email
- password
- CTA de login
- CTA a signup

### Signup

- display name
- email
- password

### Mis grupos

- lista de grupos
- CTA crear grupo
- CTA unirse por codigo

### Crear grupo

- nombre del grupo
- submit

### Unirse a grupo

- input de codigo
- submit

### Detalle de grupo

- nombre
- invite code
- lista de miembros
- estado mensual
- disponibilidad de miembros
- persona seleccionada del mes
- CTA girar ruleta
- CTA registrar restaurante
- acceso al historial
- acceso al ranking anual

### Disponibilidad mensual

- toggle de `available` o `unavailable`
- aplica a mes y ano actual

### Registrar restaurante del mes

- nombre
- instagram_url
- menu_url
- location_name
- address
- notes
- visit_date

### Detalle de salida

- restaurante
- links
- mapa o direccion
- elegido por
- reseñas

### Ranking anual

- selector de ano
- lista ordenada de restaurantes
- promedio
- cantidad de reseñas
- cantidad de visitas

## 14. Orden de implementacion

### Fase 1

- configurar proyecto Expo
- configurar cliente Supabase
- login/signup
- trigger de `profiles`

### Fase 2

- crear grupo
- join by invite code
- lista de grupos
- detalle de grupo

### Fase 3

- disponibilidad mensual
- RPC `spin_monthly_selector`
- UI de ruleta
- persistencia de seleccionado

### Fase 4

- crear restaurante
- crear visita mensual
- detalle de salida

### Fase 5

- reviews
- ranking anual

## 15. Riesgos y mitigaciones

### Condiciones de carrera al girar ruleta

Mitigacion:

- mover logica al backend con RPC o Edge Function
- usar constraint unica por `group_id + year + month`

### Disponibilidad mal modelada

Mitigacion:

- guardar disponibilidad por grupo y por mes, no global

### Duplicidad de visitas mensuales

Mitigacion:

- constraint unica por `group_id + year + month` en `restaurant_visits`

### Permisos inconsistentes

Mitigacion:

- RLS desde el inicio
- no confiar en restricciones del frontend

## 16. Pendientes deliberadamente fuera de esta version

- sistema final de tags
- modelo de impuestos y propina
- OCR de ticket
- galeria avanzada
- estadisticas anuales tipo wrapped

## 17. Siguiente paso recomendado

El siguiente paso correcto de implementacion es:

1. crear las migraciones SQL en Supabase
2. levantar la app Expo
3. implementar auth y grupos
4. implementar la RPC de ruleta
5. construir la UI del detalle de grupo

Si este documento se toma como base, ya se puede empezar a desarrollar el MVP sin redefinir reglas centrales.
