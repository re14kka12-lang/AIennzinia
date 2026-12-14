create table lists (
    id         integer generated always as identity primary key,
    title      text        not null check (title <> ''),
    position   integer     not null unique deferrable initially deferred,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table cards (
    id         integer generated always as identity primary key,
    list_id    integer     not null references lists (id) on delete cascade,
    text       text        not null check (text <> ''),
    position   integer     not null,
    priority   text        check (priority in ('high', 'medium', 'low')),
    due_date   date,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (list_id, position) deferrable initially deferred
);
