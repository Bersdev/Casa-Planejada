-- Repetição da conta: a cada quantos meses ela vence (1 = todo mês, 12 = todo ano)
alter table bills add column every_months smallint not null default 1 check (every_months between 1 and 12);
update bills set every_months = 12 where recurrence = 'yearly';
