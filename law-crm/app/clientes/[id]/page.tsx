import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, Phone, Mail, MapPin, FileText, Plus } from "lucide-react";
import Badge, { areaLabel, areaVariant, statusLabel, statusVariant } from "@/components/Badge";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ClienteDetailPage({ params }: Props) {
  const { id } = await params;
  const cliente = await prisma.cliente.findUnique({
    where: { id },
    include: {
      processos: {
        include: {
          _count: { select: { prazos: true, tarefas: true } },
        },
        orderBy: { criadoEm: "desc" },
      },
    },
  });

  if (!cliente) notFound();

  return (
    <div className="p-8 max-w-5xl">
      <Link href="/clientes" className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar para Clientes
      </Link>

      <div className="grid grid-cols-3 gap-6">
        {/* Info Card */}
        <div className="col-span-1">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <span className="text-blue-600 text-2xl font-bold">{cliente.nome[0].toUpperCase()}</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mb-1">{cliente.nome}</h1>
            {cliente.cpf && <p className="text-slate-400 text-sm mb-4">CPF: {cliente.cpf}</p>}

            <div className="space-y-2.5 text-sm">
              {cliente.telefone && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="w-4 h-4 text-slate-400" /> {cliente.telefone}
                </div>
              )}
              {cliente.email && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="w-4 h-4 text-slate-400" /> {cliente.email}
                </div>
              )}
              {(cliente.cidade || cliente.estado) && (
                <div className="flex items-center gap-2 text-slate-600">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {cliente.cidade}{cliente.cidade && cliente.estado ? "/" : ""}{cliente.estado}
                </div>
              )}
            </div>

            {cliente.obs && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-1">Observações</p>
                <p className="text-sm text-slate-600">{cliente.obs}</p>
              </div>
            )}

            <p className="text-xs text-slate-400 mt-4 pt-4 border-t border-slate-100">
              Cliente desde {format(new Date(cliente.criadoEm), "MMM yyyy", { locale: ptBR })}
            </p>
          </div>
        </div>

        {/* Processos */}
        <div className="col-span-2">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                Processos ({cliente.processos.length})
              </h2>
              <Link
                href={`/processos?clienteId=${cliente.id}`}
                className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Novo Processo
              </Link>
            </div>

            {cliente.processos.length === 0 ? (
              <div className="p-10 text-center">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-400 text-sm">Nenhum processo cadastrado.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {cliente.processos.map(proc => (
                  <Link
                    key={proc.id}
                    href={`/processos/${proc.id}`}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 truncate">{proc.titulo}</p>
                      {proc.numero && <p className="text-xs text-slate-400">{proc.numero}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge label={areaLabel(proc.area)} variant={areaVariant(proc.area)} />
                      <Badge label={statusLabel(proc.status)} variant={statusVariant(proc.status)} />
                    </div>
                    <div className="text-xs text-slate-400 flex-shrink-0 text-right">
                      <p>{proc._count.prazos} prazo{proc._count.prazos !== 1 ? "s" : ""}</p>
                      <p>{proc._count.tarefas} tarefa{proc._count.tarefas !== 1 ? "s" : ""}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
