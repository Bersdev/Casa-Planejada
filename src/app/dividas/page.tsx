"use client";
import { Plus } from "lucide-react";
import { useHouse } from "@/lib/store";
import { billActive, installmentsLeft } from "@/lib/engine";
import { brl, MONTHS, pad } from "@/lib/format";
import type { Bill } from "@/lib/types";
import { Card, Check, Dot, Empty, Money } from "@/components/ui";
import { DEBT_LABEL, DebtForm, debtKindOf, type DebtKind } from "@/components/forms";

const GROUPS: { kind: DebtKind; icon: string; hint: string }[] = [
  { kind: "consignado", icon: "💳", hint: "Descontado do benefício. Veja no Meu INSS, em Extrato de empréstimos." },
  { kind: "emprestimo", icon: "🏦", hint: "Pessoal ou de banco." },
  { kind: "crediario", icon: "🛍️", hint: "Prestações em loja (crediário ou carnê)." },
  { kind: "atraso", icon: "⚠️", hint: "Aparece nas contas de todo mês até você marcar como paga." },
];

export default function Dividas() {
  const { data, sum, view, month, open, togglePaid, member, userId } = useHouse();
  const visible = (b: Bill) => view === "house" || b.scope === "house" || b.owner_id === view;
  const debts = data.bills.filter((b) => (b.debt_type || b.recurrence === "yearly") && visible(b));
  const payableOf = (b: Bill) => sum.payables.find((p) => p.key === `bill:${b.id}`);
  const amountOf = (b: Bill) => payableOf(b)?.amount ?? Number(b.amount);

  const loans = debts.filter((b) => b.debt_type && b.debt_type !== "atraso" && billActive(b, month, data) || (b.debt_type && b.debt_type !== "atraso" && b.end_month && b.end_month >= month));
  const monthlyTotal = debts.filter((b) => b.debt_type && b.debt_type !== "atraso" && billActive(b, month, data)).reduce((s, b) => s + amountOf(b), 0);
  const balanceTotal = debts.filter((b) => b.debt_type && billActive(b, month, data)).reduce((s, b) => s + Number(b.balance ?? 0), 0);
  const overdue = debts.filter((b) => b.debt_type === "atraso" && billActive(b, month, data));
  const overdueTotal = overdue.reduce((s, b) => s + amountOf(b), 0);

  const annual = debts.filter((b) => b.recurrence === "yearly" && !b.debt_type && b.kind === "recurring" && !b.end_month);
  const annualTotal = annual.reduce((s, b) => s + Number(b.amount), 0);
  const nextDate = (b: Bill) => {
    const mm = b.start_month.slice(5), y = Number(month.slice(0, 4));
    return `${month.slice(5) > mm ? y + 1 : y}-${mm}`;
  };

  const Row = ({ b }: { b: Bill }) => {
    const p = payableOf(b);
    const kind = debtKindOf(b);
    const left = installmentsLeft(data, b, month);
    return (
      <div className="row">
        {p ? <Check on={p.paid} onClick={() => togglePaid(p)} label={`Marcar ${b.name} como paga`} /> : <span className="w-[22px]" />}
        <button className="min-w-0 flex-1 text-left" onClick={() => open(<DebtForm bill={b} />)}>
          <span className={`block truncate font-medium ${p?.paid ? "text-mut line-through" : ""}`}>{b.name}</span>
          <span className="block truncate text-xs text-mut">
            {kind === "atraso" ? `desde ${pad(Number(b.start_month.slice(5)))}/${b.start_month.slice(2, 4)}` : `dia ${pad(b.due_day)} · ${left > 0 ? `${left} parcela${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""}` : "quitada"}`}
            {b.balance ? ` · saldo ${brl(Number(b.balance))}` : ""}
          </span>
        </button>
        <span className="flex items-center gap-1 text-xs text-mut"><Dot color={member(b.owner_id ?? b.payer_id)?.color} />{member(b.owner_id ?? b.payer_id)?.name}</span>
        <span className="font-semibold">{brl(amountOf(b))}</span>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-start">
      <div className="space-y-4 lg:col-span-2">
        {GROUPS.map((g) => {
          const items = g.kind === "atraso" ? overdue : loans.filter((b) => b.debt_type === g.kind);
          return (
            <Card key={g.kind} title={<span>{g.icon} {DEBT_LABEL[g.kind]}</span>}
              right={<button onClick={() => open(<DebtForm kind={g.kind} />)} className="btn btn-sm"><Plus size={14} />Adicionar</button>}>
              <p className="mb-2 text-xs text-mut">{g.hint}</p>
              {items.map((b) => <Row key={b.id} b={b} />)}
              {!items.length && <Empty>Nada cadastrado aqui.</Empty>}
            </Card>
          );
        })}
      </div>

      <div className="space-y-4">
        <Card title="Resumo" icon="contas">
          <p className="text-xs text-mut">Parcelas de dívidas neste mês</p>
          <Money v={monthlyTotal} />
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-soft px-3 py-2"><p className="text-mut">Saldo devedor informado</p><p className="text-sm font-bold">{brl(balanceTotal)}</p></div>
            <div className="rounded-xl bg-soft px-3 py-2"><p className="text-mut">Em atraso</p><p className={`text-sm font-bold ${overdueTotal ? "text-bad" : ""}`}>{brl(overdueTotal)}</p></div>
          </div>
        </Card>

        <Card title="Contas anuais" right={<button onClick={() => open(<DebtForm kind="anual" />)} className="btn btn-sm"><Plus size={14} />Adicionar</button>}>
          <p className="mb-2 text-xs text-mut">IPTU, IPVA e seguros. Guarde por mês: <b className="text-ink">{brl(annualTotal / 12)}</b></p>
          {annual.sort((a, b) => nextDate(a).localeCompare(nextDate(b))).map((b) => (
            <button key={b.id} className="row w-full text-left" onClick={() => open(<DebtForm bill={b} />)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{b.name}</span>
                <span className="block text-xs text-mut">{MONTHS[Number(b.start_month.slice(5)) - 1]} · dia {pad(b.due_day)} · {brl(Number(b.amount) / 12)}/mês</span>
              </span>
              <span className="font-semibold">{brl(Number(b.amount))}</span>
            </button>
          ))}
          {!annual.length && <Empty>Nenhuma conta anual cadastrada.</Empty>}
        </Card>
      </div>
    </div>
  );
}
