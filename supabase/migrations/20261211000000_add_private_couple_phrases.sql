alter table public.love_couples
    add column if not exists pairing_phrase_hash text unique;

alter table public.love_couples
    alter column boy_token_hash drop not null,
    alter column boy_name drop not null,
    alter column invite_hash drop not null,
    alter column invite_expires_at drop not null;

do $migration$
declare
    constraint_row record;
begin
    for constraint_row in
        select conname
        from pg_constraint
        where conrelid = 'public.love_couples'::regclass
          and contype = 'c'
          and position('girl_token_hash' in pg_get_constraintdef(oid)) > 0
          and position('paired_at' in pg_get_constraintdef(oid)) > 0
    loop
        execute format(
            'alter table public.love_couples drop constraint %I',
            constraint_row.conname
        );
    end loop;
end
$migration$;

alter table public.love_couples
    add constraint love_couples_pairing_state_check
    check ((paired_at is null) = (boy_token_hash is null or girl_token_hash is null));
