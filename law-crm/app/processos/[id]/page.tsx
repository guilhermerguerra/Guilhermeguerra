import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft } from "lucide-react";
import Badge, { areaLabel, areaVariant, statusLabel, statusVariant, pagamentoStatusLabel, pagamentoStatusVariant } from "@/components/Badge";
import ProcessoActions from "./ProcessoActions";

interface Props {
  params: Promise<{ id: string }>;
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function tipoLabel(tipo: string) {
  return tipo === "INICIAL" ? "Honorário Inicial" : tipo === "EXITO" ? "Êxito" : "Mensalidade";
}

function prioridadeLabel(p: string) {
  return p === "ALTA" ? "Alta" : p === "MEDIA" ? "Média" : "Baixa";
}

export default async function ProcessoDetailPage({ params }: Props) {
  const { id } = await params;
  const processo = await prisma.processo.findUnique({
    where: { id },
    include: {
      cliente: true,
      honorarios: { include: { pagamentos: { orderBy: { dataPrevista: "asc" } } } },
      prazos: { orderBy: { dataVencimento: "asc" } },
      tarefas: { orderBy: { criadoEm: "desc" } },
      anotacoes: { orderBy: { criadoEm: "desc" } },
    },
  });

  if (!processo) notFound();

  return (
    <div className="p-8">
      <Link href="/processos" className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar para Processos
      </Link>

      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-1">{processo.titulo}</h1>
            {processo.numero && <p className="text-slate-500 text-sm mb-3">Nº {processo.numero}</p>}
            <div className="flex items-center gap-2 flex-wrap">
              <Badge label={areaLabel(processo.area)} variant={areaVariant(processo.area)} />
              <Badge label={statusLabel(processo.status)} variant={statusVariant(processo.status)} />
              {processo.vara && <span className="text-xs text-slate-500">{processo.vara}</span>}
              {processo.comarca && <span className="text-xs text-slate-500">· {processo.comarca}</span>}
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xs text-slate-400 mb-1">Cliente</p>
            <Link href={`/clientes/${processo.cliente.id}`} className="font-semibold text-blue-600 hover:underline text-sm">
              {processo.cliente.nome}
            </Link>
            <p className="text-xs text-slate-400 mt-2">
              Abertura: {format(new Date(processo.dataAbertura), "dd/MM/yyyy", { locale: ptBR })}
            </p>
          </div>
        </div>
        {processo.descricao && (
          <p className="text-slate-600 text-sm mt-4 pt-4 border-t border-slate-100">{processo.descricao}</p>
        )}
      </div>

      {/* Interactive sections */}
      <ProcessoActions
        processo={{
          id: processo.id,
          honorarios: processo.honorarios.map(h => ({
            ...h,
            pagamentos: h.pagamentos.map(p => ({
              ...p,
              dataPrevista: p.dataPrevista.toISOString(),
              dataPago: p.dataPago?.toISOString() ?? null,
              criadoEm: p.criadoEm.toISOString(),
            })),
            criadoEm: h.criadoEm.toISOString(),
          })),
          prazos: processo.prazos.map(p => ({
            ...p,
            dataVencimento: p.dataVencimento.toISOString(),
            criadoEm: p.criadoEm.toISOString(),
          })),
          tarefas: processo.tarefas.map(t => ({
            ...t,
            dataVencimento: t.dataVencimento?.toISOString() ?? null,
            criadoEm: t.criadoEm.toISOString(),
          })),
          anotacoes: processo.anotacoes.map(a => ({
            ...a,
            criadoEm: a.criadoEm.toISOString(),
          })),
        }}
        formatMoney={formatMoney}
        tipoLabel={tipoLabel}
        prioridadeLabel={prioridadeLabel}
      />
    </div>
  );
}
