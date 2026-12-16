create table users (
    id            integer generated always as identity primary key,
    username      text        not null check (username <> ''),
    password_hash text        not null check (password_hash <> ''),
    created_at    timestamptz not null default now()
);

-- ユーザー名は、大文字小文字を区別せずに重複を禁止する
create unique index users_username_lower_key on users (lower(username));
