-- Каталог и правила уровней как серверная конфигурация.
-- Применять после 001_initial_schema.sql из предыдущего стартового архива.
create table if not exists public.game_catalog (
  id text primary key,
  kind text not null check (kind in ('crop','animal')),
  name text not null,
  emoji text not null default '🌱',
  price integer not null check (price >= 0),
  required_level integer not null default 1 check (required_level >= 1),
  config jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.game_catalog enable row level security;
drop policy if exists "catalog readable by authenticated" on public.game_catalog;
create policy "catalog readable by authenticated" on public.game_catalog
  for select to authenticated using (active = true);
-- Заполнение каталога. Повторный запуск безопасен.
insert into public.game_catalog(id,kind,name,emoji,price,required_level,config) values
('wheat','crop','Пшеница','🌾',4,1,'{"grow_seconds":25,"yield":3,"sell_price":3,"category":"Зерновые"}'),
('corn','crop','Кукуруза','🌽',6,1,'{"grow_seconds":35,"yield":3,"sell_price":4,"category":"Зерновые"}'),
('cotton','crop','Хлопок','☁️',9,2,'{"grow_seconds":50,"yield":3,"sell_price":7,"category":"Технические"}'),
('strawberry','crop','Клубника','🍓',12,2,'{"grow_seconds":60,"yield":4,"sell_price":8,"category":"Ягоды"}'),
('chicken','animal','Курица','🐔',35,1,'{"base_limit":2,"product":"Яйца"}'),
('cow','animal','Корова','🐄',120,1,'{"base_limit":1,"product":"Молоко"}'),
('sheep','animal','Овца','🐑',95,1,'{"base_limit":1,"product":"Шерсть"}'),
('goat','animal','Коза','🐐',85,1,'{"base_limit":1,"product":"Козье молоко"}'),
('duck','animal','Утка','🦆',140,3,'{"base_limit":0,"product":"Утиные яйца"}'),
('pig','animal','Свинья','🐖',220,5,'{"base_limit":0,"product":"Продукция свиноводства"}')
on conflict (id) do update set kind=excluded.kind,name=excluded.name,emoji=excluded.emoji,
 price=excluded.price,required_level=excluded.required_level,config=excluded.config;
-- Важно: серверные функции покупки/посадки должны повторно проверять level,
-- баланс, лимиты и доступность товара. Клиентские проверки не являются защитой.
