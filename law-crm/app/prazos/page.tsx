"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Check, Trash2, Calendar, CheckSquare, Clock, AlertTriangle } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Prazo {
  id: string;
  titulo: string;
  descricao?: string;
  dataVencimento: string;
  concluido: boolean;
  processo: { id: string; titulo: string; cliente: { nome: string } };
}

interface Tarefa {
  id: string;
  titulo: string;
  descricao?: string;
  dataVencimento?: string;
  concluida: boolean;
  prioridade: string;
  processo?: { id: string; titulo: string } | null;
}

interface Processo {
  id: string;
  titulo: string;
  cliente: { nome: string };
}

export default function PrazosPage() {
  const [tab, setTab] = useState<"prazos" | "tarefas">("prazos");
  const [prazos, setPrazos] = useState<Prazo[]>([]);
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [processos, setProcessos] = useState<Processo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"todos" | "pendentes" | "concluidos">("pendentes");

  const [prazoModal, setPrazoModal] = useState(false);
  const [prazoForm, setPrazoForm] = useState({ titulo: "", descricao: "", dataVencimento: "", processoId: "" });

  const [tarefaModal, setTarefaModal] = useState(false);
  const [tarefaForm, setTarefaForm] = useState({ titulo: "", descricao: "", dataVencimento: "", prioridade: "MEDIA", processoId: "" });

  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    const [prazRes, tarRes, procRes] = await Promise.all([
      fetch("/api/prazos"),
      fetch("/api/tarefas"),
      fetch("/api/processos"),
    ]);
    setPrazos(await prazRes.json());
    setTarefas(await tarRes.json());
    setProcessos(await procRes.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const togglePrazo = async (id: string, concluido: boolean) => {
    await fetch(`/api/prazos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ concluido: !concluido }),
    });
    fetchData();
  };

  const toggleTarefa = async (id: string, concluida: boolean) => {
    await fetch(`/api/tarefas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ concluida: !concluida }),
    });
    fetchData();
  };

  const deletePrazo = async (id: string) => {
    await fetch(`/api/prazos/${id}`, { method: "DELETE" });
    fetchData();
  };

  const deleteTarefa = async (id: string) => {
    await fetch(`/api/tarefas/${id}`, { method: "DELETE" });
    fetchData();
  };

  const savePrazo = async () => {
    if (!prazoForm.titulo || !prazoForm.dataVencimento || !prazoForm.processoId) return;
    setSaving(true);
    await fetch(`/api/processos/${prazoForm.processoId}/prazos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titulo: prazoForm.titulo, descricao: prazoForm.descricao, dataVencimento: prazoForm.dataVencimento }),
    });
    setPrazoModal(false);
    setPrazoForm({ titulo: "", descricao: "", dataVencimento: "", processoId: "" });
    setSaving(false);
    fetchData();
  };

  const saveTarefa = async () => {
    if (!tarefaForm.titulo) return;
    setSaving(true);
    const url = tarefaForm.processoId
      ? `/api/processos/${tarefaForm.processoId}/tarefas`
      : "/api/tarefas";
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titulo: tarefaForm.titulo,
        descricao: tarefaForm.descricao,
        dataVencimento: tarefaForm.dataVencimento || undefined,
        prioridade: tarefaForm.prioridade,
      }),
    });
    setTarefaModal(false);
    setTarefaForm({ titulo: "", descricao: "", dataVencimento: "", prioridade: "MEDIA", processoId: "" });
    setSaving(false);
    fetchData();
  };

  function daysDiff(date: string) {
    return Math.ceil((new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  }

  const filteredPrazos = prazos.filter(p => {
    if (filter === "pendentes") return !p.concluido;
    if (filter === "concluidos") return p.concluido;
    return true;
  });

  const filteredTarefas = tarefas.filter(t => {
    if (filter === "pendentes") return !t.concluida;
    if (filter === "concluidos") return t.concluida;
    return true;
  });

  const urgentCount = prazos.filter(p => !p.concluido && daysDiff(p.dataVencimento) <= 3).length;
  const pendenteTarefas = tarefas.filter(t => !t.concluida).length;

  const prioridadeColor: Record<string, string> = {
    ALTA: "text-red-500",
    MEDIA: "text-yellow-500",
    BAIXA: "text-slate-400",
  };
  const prioridadeLabel: Record<string, string> = {
    ALTA: "Alta",
    MEDIA: "Média",
    BAIXA: "Baixa",
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Prazos & Tarefas"
        subtitle={`${urgentCount} prazo${urgentCount !== 1 ? "s" : ""} urgente${urgentCount !== 1 ? "s" : ""} · ${pendenteTarefas} tarefa${pendenteTarefas !== 1 ? "s" : ""} pendente${pendenteTarefas !== 1 ? "s" : ""}`}
        action={
          <div className="flex gap-2">
            <button onClick={() => setPrazoModal(true)} className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors">
              <Calendar className="w-4 h-4" /> Novo Prazo
            </button>
            <button onClick={() => setTarefaModal(true)} className="flex items-center gap-1.5 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Plus className="w-4 h-4" /> Nova Tarefa
            </button>
          </div>
        }
      />

      {/* Tabs + Filter */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex border border-slate-200 rounded-lg overflow-hidden bg-white">
          <button
            onClick={() => setTab("prazos")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${tab === "prazos" ? "bg-blue-600 text-white" : "text-slate-600 hover:text-slate-800"}`}
          >
            <Calendar className="w-4 h-4" /> Prazos
            {prazos.filter(p => !p.concluido).length > 0 && (
              <span className={`text-xs rounded-full px-1.5 ${tab === "prazos" ? "bg-blue-500" : "bg-slate-200"}`}>
                {prazos.filter(p => !p.concluido).length}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab("tarefas")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${tab === "tarefas" ? "bg-blue-600 text-white" : "text-slate-600 hover:text-slate-800"}`}
          >
            <CheckSquare className="w-4 h-4" /> Tarefas
            {tarefas.filter(t => !t.concluida).length > 0 && (
              <span className={`text-xs rounded-full px-1.5 ${tab === "tarefas" ? "bg-blue-500" : "bg-slate-200"}`}>
                {tarefas.filter(t => !t.concluida).length}
              </span>
            )}
          </button>
        </div>
        <div className="flex gap-1">
          {(["pendentes", "todos", "concluidos"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${filter === f ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-700"}`}>
              {f === "pendentes" ? "Pendentes" : f === "todos" ? "Todos" : "Concluídos"}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center text-slate-400 text-sm py-12">Carregando...</div>
      ) : tab === "prazos" ? (
        <div className="space-y-2">
          {filteredPrazos.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Calendar className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              <p>Nenhum prazo encontrado.</p>
            </div>
          )}
          {filteredPrazos.map(p => {
            const dias = daysDiff(p.dataVencimento);
            const urgent = !p.concluido && dias <= 3;
            const overdue = !p.concluido && dias < 0;
            return (
              <div key={p.id} className={`flex items-center gap-4 p-4 bg-white rounded-xl border transition-colors ${overdue ? "border-red-200" : urgent ? "border-orange-200" : "border-slate-200"}`}>
                <button onClick={() => togglePrazo(p.id, p.concluido)}
                  className={`w-5 h-5 rounded flex items-center justify-center border flex-shrink-0 transition-colors ${p.concluido ? "bg-green-500 border-green-500" : "border-slate-300 hover:border-green-400"}`}>
                  {p.concluido && <Check className="w-3 h-3 text-white" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm ${p.concluido ? "line-through text-slate-400" : "text-slate-900"}`}>{p.titulo}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-slate-500">{p.processo.cliente.nome}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs text-slate-400 truncate">{p.processo.titulo}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {overdue && !p.concluido && (
                    <div className="flex items-center gap-1 text-red-600">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span className="text-xs font-semibold">Vencido</span>
                    </div>
                  )}
                  {urgent && !overdue && !p.concluido && (
                    <div className="flex items-center gap-1 text-orange-500">
                      <Clock className="w-3.5 h-3.5" />
                      <span className="text-xs font-semibold">{dias}d</span>
                    </div>
                  )}
                  <div className="text-right">
                    <p className="text-xs font-medium text-slate-600">
                      {format(new Date(p.dataVencimento), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                  <button onClick={() => deletePrazo(p.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredTarefas.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <CheckSquare className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              <p>Nenhuma tarefa encontrada.</p>
            </div>
          )}
          {filteredTarefas.map(t => (
            <div key={t.id} className={`flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-200 ${t.concluida ? "opacity-60" : ""}`}>
              <button onClick={() => toggleTarefa(t.id, t.concluida)}
                className={`w-5 h-5 rounded flex items-center justify-center border flex-shrink-0 transition-colors ${t.concluida ? "bg-green-500 border-green-500" : "border-slate-300 hover:border-green-400"}`}>
                {t.concluida && <Check className="w-3 h-3 text-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-sm ${t.concluida ? "line-through text-slate-400" : "text-slate-900"}`}>{t.titulo}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`text-xs font-medium ${prioridadeColor[t.prioridade]}`}>{prioridadeLabel[t.prioridade]}</span>
                  {t.processo && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs text-slate-400 truncate">{t.processo.titulo}</span>
                    </>
                  )}
                </div>
              </div>
              {t.dataVencimento && (
                <p className="text-xs text-slate-500 flex-shrink-0">
                  {format(new Date(t.dataVencimento), "dd/MM/yyyy", { locale: ptBR })}
                </p>
              )}
              <button onClick={() => deleteTarefa(t.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Prazo Modal */}
      <Modal open={prazoModal} onClose={() => setPrazoModal(false)} title="Novo Prazo" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Processo *</label>
            <select value={prazoForm.processoId} onChange={e => setPrazoForm(f => ({ ...f, processoId: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Selecione o processo...</option>
              {processos.map(p => <option key={p.id} value={p.id}>{p.cliente.nome} — {p.titulo}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Título *</label>
            <input value={prazoForm.titulo} onChange={e => setPrazoForm(f => ({ ...f, titulo: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Data de Vencimento *</label>
            <input type="date" value={prazoForm.dataVencimento} onChange={e => setPrazoForm(f => ({ ...f, dataVencimento: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
            <textarea value={prazoForm.descricao} onChange={e => setPrazoForm(f => ({ ...f, descricao: e.target.value }))} rows={2}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
        </div>
        <div className="flex gap-3 justify-end mt-6">
          <button onClick={() => setPrazoModal(false)} className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Cancelar</button>
          <button onClick={savePrazo} disabled={saving || !prazoForm.titulo || !prazoForm.dataVencimento || !prazoForm.processoId}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
            {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </Modal>

      {/* Tarefa Modal */}
      <Modal open={tarefaModal} onClose={() => setTarefaModal(false)} title="Nova Tarefa" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Título *</label>
            <input value={tarefaForm.titulo} onChange={e => setTarefaForm(f => ({ ...f, titulo: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Prioridade</label>
            <select value={tarefaForm.prioridade} onChange={e => setTarefaForm(f => ({ ...f, prioridade: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="ALTA">Alta</option>
              <option value="MEDIA">Média</option>
              <option value="BAIXA">Baixa</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Processo (opcional)</label>
            <select value={tarefaForm.processoId} onChange={e => setTarefaForm(f => ({ ...f, processoId: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Sem processo</option>
              {processos.map(p => <option key={p.id} value={p.id}>{p.cliente.nome} — {p.titulo}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Data de Vencimento</label>
            <input type="date" value={tarefaForm.dataVencimento} onChange={e => setTarefaForm(f => ({ ...f, dataVencimento: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
            <textarea value={tarefaForm.descricao} onChange={e => setTarefaForm(f => ({ ...f, descricao: e.target.value }))} rows={2}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
        </div>
        <div className="flex gap-3 justify-end mt-6">
          <button onClick={() => setTarefaModal(false)} className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Cancelar</button>
          <button onClick={saveTarefa} disabled={saving || !tarefaForm.titulo}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
            {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
