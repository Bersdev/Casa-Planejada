-- Dívidas e parcelas, contas anuais e média mensal por categoria.
alter table bills add column debt_type text check (debt_type in ('consignado','emprestimo','crediario','atraso'));
alter table bills add column balance numeric(12,2);
alter table bills add column recurrence text not null default 'monthly' check (recurrence in ('monthly','yearly'));
alter table categories add column monthly_budget numeric(12,2);

insert into categories (household_id, name, emoji, sort)
select h.id, v.name, v.emoji, v.sort
from households h
cross join (values ('Whey','💪',10), ('Material de construção','🧱',11), ('Piscina','🏊',12)) as v(name, emoji, sort)
where not exists (select 1 from categories c where c.household_id = h.id and lower(c.name) = lower(v.name));
-- create_household também passou a criar essas categorias (ver schema.sql).
