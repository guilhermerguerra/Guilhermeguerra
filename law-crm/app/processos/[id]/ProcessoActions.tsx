"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Plus, Check, Trash2, DollarSign, Calendar, CheckSquare, FileText, ChevronDown, ChevronUp } from "lucide-react";
import Modal from "@/components/Modal";
import Badge, { pagamentoStatusLabel, pagamentoStatusVariant } from "@/components/Badge";

interface Pagamento {
  id: string;
  valor: number;
  dataPrevista: string;
  dataPago: string | null;
  status: string;
  obs: string | null;
}

interface Honorario {
  id: string;
  tipo: string;
  descricao: string | null;
  valorTotal: number;
  parcelas: number;
  percentualExito: number | null;
  valorExito: number | null;
  criadoEm: string;
  pagamentos: Pagamento[];
}

interface Prazo {
  id: string;
  titulo: string;
  descricao: string | null;
  dataVencimento: string;
  concluido: boolean;
  criadoEm: string;
}

interface Tarefa {
  id: string;
  titulo: string;
  descricao: string | null;
  dataVencimento: string | null;
  concluida: boolean;
  prioridade: string;
  criadoEm: string;
}

interface Anotacao {
  id: string;
  conteudo: string;
  criadoEm: string;
}

interface Props {
  processo: {
    id: string;
    honorarios: Honorario[];
    prazos: Prazo[];
    tarefas: Tarefa[];
    anotacoes: Anotacao[];
  };
  formatMoney: (v: number) => string;
  tipoLabel: (t: string) => string;
  prioridadeLabel: (p: string) => string;
}

export default function ProcessoActions({ processo, formatMoney, tipoLabel, prioridadeLabel }: Props) {
  const router = useRouter();
  const [data, setData] = useState(processo);
  const [activeTab, setActiveTab] = useState<"honorarios" | "prazos" | "tarefas" | "anotacoes">("honorarios");

  // Honorario Modal
  const [honorModal, setHonorModal] = useState(false);
  const [honorForm, setHonorForm] = useState({ tipo: "INICIAL", descricao: "", valorTotal: "", parcelas: "1", percentualExito: "", valorExito: "" });

  // Prazo Modal
  const [prazoModal, setPrazoModal] = useState(false);
  const [prazoForm, setPrazoForm] = useState({ titulo: "", descricao: "", dataVencimento: "" });

  // Tarefa Modal
  const [tarefaModal, setTarefaModal] = useState(false);
  const [tarefaForm, setTarefaForm] = useState({ titulo: "", descricao: "", dataVencimento: "", prioridade: "MEDIA" });

  // Anotacao
  const [anotacaoText, setAnotacaoText] = useState("");
  const [savingAnnotation, setSavingAnnotation] = useState(false);

  const [saving, setSaving] = useState(false);
  const [expandedHonorario, setExpandedHonorario] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/processos/${processo.id}`);
    const updated = await res.json();
    setData({
      id: updated.id,
      honorarios: updated.honorarios || [],
      prazos: updated.prazos || [],
      tarefas: updated.tarefas || [],
      anotacoes: updated.anotacoes || [],
    });
  }, [processo.id]);

  const saveHonorario = async () => {
    if (!honorForm.valorTotal) return;
    setSaving(true);
    await fetch(`/api/processos/${processo.id}/honorarios`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...honorForm,
        valorTotal: parseFloat(honorForm.valorTotal),
        parcelas: parseInt(honorForm.parcelas),
        percentualExito: honorForm.percentualExito ? parseFloat(honorForm.percentualExito) : null,
        valorExito: honorForm.valorExito ? parseFloat(honorForm.valorExito) : null,
      }),
    });
    setHonorModal(false);
    setHonorForm({ tipo: "INICIAL", descricao: "", valorTotal: "", parcelas: "1", percentualExito: "", valorExito: "" });
    setSaving(false);
    refresh();
  };

  const savePrazo = async () => {
    if (!prazoForm.titulo || !prazoForm.dataVencimento) return;
    setSaving(true);
    await fetch(`/api/processos/${processo.id}/prazos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(prazoForm),
    });
    setPrazoModal(false);
    setPrazoForm({ titulo: "", descricao: "", dataVencimento: "" });
    setSaving(false);
    refresh();
  };

  const saveTarefa = async () => {
    if (!tarefaForm.titulo) return;
    setSaving(true);
    await fetch(`/api/processos/${processo.id}/tarefas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tarefaForm),
    });
    setTarefaModal(false);
    setTarefaForm({ titulo: "", descricao: "", dataVencimento: "", prioridade: "MEDIA" });
    setSaving(false);
    refresh();
  };

  const saveAnotacao = async () => {
    if (!anotacaoText.trim()) return;
    setSavingAnnotation(true);
    await fetch(`/api/processos/${processo.id}/anotacoes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conteudo: anotacaoText }),
    });
    setAnotacaoText("");
    setSavingAnnotation(false);
    refresh();
  };

  const togglePrazo = async (id: string, concluido: boolean) => {
    await fetch(`/api/prazos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ concluido: !concluido }),
    });
    refresh();
  };

  const toggleTarefa = async (id: string, concluida: boolean) => {
    await fetch(`/api/tarefas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ concluida: !concluida }),
    });
    refresh();
  };

  const marcarPago = async (pagId: string) => {
    await fetch(`/api/pagamentos/${pagId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAGO", dataPago: new Date().toISOString() }),
    });
    refresh();
  };

  const deletePrazo = async (id: string) => {
    await fetch(`/api/prazos/${id}`, { method: "DELETE" });
    refresh();
  };

  const deleteTarefa = async (id: string) => {
    await fetch(`/api/tarefas/${id}`, { method: "DELETE" });
    refresh();
  };

  const tabs = [
    { key: "honorarios", label: "Honorários", icon: DollarSign, count: data.honorarios.length },
    { key: "prazos", label: "Prazos", icon: Calendar, count: data.prazos.filter(p => !p.concluido).length },
    { key: "tarefas", label: "Tarefas", icon: CheckSquare, count: data.tarefas.filter(t => !t.concluida).length },
    { key: "anotacoes", label: "Anotações", icon: FileText, count: data.anotacoes.length },
  ] as const;

  return (
    <div className="bg-white rounded-xl border border-slate-200">
      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        {tabs.map(({ key, label, icon: Icon, count }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === key
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
            {count > 0 && (
              <span className={`text-xs rounded-full px-1.5 py-0.5 ${activeTab === key ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-500"}`}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="p-6">
        {/* HONORÁRIOS */}
        {activeTab === "honorarios" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-slate-900">Honorários e Pagamentos</h3>
              <button onClick={() => setHonorModal(true)} className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium px-3 py-1.5 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors">
                <Plus className="w-3.5 h-3.5" /> Novo Honorário
              </button>
            </div>
            {data.honorarios.length === 0 && (
              <p className="text-slate-400 text-sm text-center py-6">Nenhum honorário cadastrado.</p>
            )}
            <div className="space-y-3">
              {data.honorarios.map(h => (
                <div key={h.id} className="border border-slate-200 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setExpandedHonorario(expandedHonorario === h.id ? null : h.id)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                  >
                    <div>
                      <span className="font-medium text-sm text-slate-900">{tipoLabel(h.tipo)}</span>
                      {h.descricao && <span className="text-slate-500 text-xs ml-2">— {h.descricao}</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-700">{formatMoney(h.valorTotal)}</span>
                      {expandedHonorario === h.id ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </div>
                  </button>
                  {expandedHonorario === h.id && (
                    <div className="px-4 py-3">
                      <p className="text-xs text-slate-500 mb-3">{h.parcelas} parcela{h.parcelas !== 1 ? "s" : ""} · Total: {formatMoney(h.valorTotal)}</p>
                      <div className="space-y-2">
                        {h.pagamentos.map((pag, idx) => (
                          <div key={pag.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                            <div>
                              <p className="text-sm text-slate-700">Parcela {idx + 1} — {formatMoney(pag.valor)}</p>
                              <p className="text-xs text-slate-400">
                                Venc.: {format(new Date(pag.dataPrevista), "dd/MM/yyyy", { locale: ptBR })}
                                {pag.dataPago && ` · Pago: ${format(new Date(pag.dataPago), "dd/MM/yyyy", { locale: ptBR })}`}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge label={pagamentoStatusLabel(pag.status)} variant={pagamentoStatusVariant(pag.status)} />
                              {pag.status !== "PAGO" && (
                                <button onClick={() => marcarPago(pag.id)}
                                  className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1 px-2 py-1 border border-green-200 rounded hover:bg-green-50 transition-colors">
                                  <Check className="w-3 h-3" /> Pago
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRAZOS */}
        {activeTab === "prazos" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-slate-900">Prazos Processuais</h3>
              <button onClick={() => setPrazoModal(true)} className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium px-3 py-1.5 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors">
                <Plus className="w-3.5 h-3.5" /> Novo Prazo
              </button>
            </div>
            {data.prazos.length === 0 && <p className="text-slate-400 text-sm text-center py-6">Nenhum prazo cadastrado.</p>}
            <div className="space-y-2">
              {data.prazos.map(p => {
                const dias = Math.ceil((new Date(p.dataVencimento).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                const urgent = !p.concluido && dias <= 3;
                return (
                  <div key={p.id} className={`flex items-center gap-3 p-3 rounded-lg border ${p.concluido ? "border-slate-100 bg-slate-50" : urgent ? "border-red-200 bg-red-50" : "border-slate-200"}`}>
                    <button onClick={() => togglePrazo(p.id, p.concluido)}
                      className={`w-5 h-5 rounded flex items-center justify-center border flex-shrink-0 transition-colors ${p.concluido ? "bg-green-500 border-green-500" : "border-slate-300 hover:border-green-400"}`}>
                      {p.concluido && <Check className="w-3 h-3 text-white" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${p.concluido ? "line-through text-slate-400" : "text-slate-900"}`}>{p.titulo}</p>
                      {p.descricao && <p className="text-xs text-slate-500 truncate">{p.descricao}</p>}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`text-xs font-medium ${urgent ? "text-red-600" : "text-slate-500"}`}>
                        {format(new Date(p.dataVencimento), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                      {!p.concluido && <p className={`text-xs ${urgent ? "text-red-500" : "text-slate-400"}`}>
                        {dias < 0 ? "Vencido" : dias === 0 ? "Hoje" : `${dias}d`}
                      </p>}
                    </div>
                    <button onClick={() => deletePrazo(p.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAREFAS */}
        {activeTab === "tarefas" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-slate-900">Tarefas</h3>
              <button onClick={() => setTarefaModal(true)} className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium px-3 py-1.5 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors">
                <Plus className="w-3.5 h-3.5" /> Nova Tarefa
              </button>
            </div>
            {data.tarefas.length === 0 && <p className="text-slate-400 text-sm text-center py-6">Nenhuma tarefa cadastrada.</p>}
            <div className="space-y-2">
              {data.tarefas.map(t => {
                const priorColor = t.prioridade === "ALTA" ? "text-red-500" : t.prioridade === "MEDIA" ? "text-yellow-500" : "text-slate-400";
                return (
                  <div key={t.id} className={`flex items-center gap-3 p-3 rounded-lg border ${t.concluida ? "border-slate-100 bg-slate-50" : "border-slate-200"}`}>
                    <button onClick={() => toggleTarefa(t.id, t.concluida)}
                      className={`w-5 h-5 rounded flex items-center justify-center border flex-shrink-0 transition-colors ${t.concluida ? "bg-green-500 border-green-500" : "border-slate-300 hover:border-green-400"}`}>
                      {t.concluida && <Check className="w-3 h-3 text-white" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${t.concluida ? "line-through text-slate-400" : "text-slate-900"}`}>{t.titulo}</p>
                      <p className={`text-xs ${priorColor} font-medium`}>{prioridadeLabel(t.prioridade)}</p>
                    </div>
                    {t.dataVencimento && (
                      <p className="text-xs text-slate-400 flex-shrink-0">
                        {format(new Date(t.dataVencimento), "dd/MM", { locale: ptBR })}
                      </p>
                    )}
                    <button onClick={() => deleteTarefa(t.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ANOTAÇÕES */}
        {activeTab === "anotacoes" && (
          <div>
            <h3 className="font-medium text-slate-900 mb-4">Anotações do Processo</h3>
            <div className="mb-4">
              <textarea
                value={anotacaoText}
                onChange={e => setAnotacaoText(e.target.value)}
                placeholder="Adicionar anotação..."
                rows={3}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
              <button onClick={saveAnotacao} disabled={savingAnnotation || !anotacaoText.trim()}
                className="mt-2 px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
                {savingAnnotation ? "Salvando..." : "Salvar Anotação"}
              </button>
            </div>
            <div className="space-y-3">
              {data.anotacoes.length === 0 && <p className="text-slate-400 text-sm">Nenhuma anotação ainda.</p>}
              {data.anotacoes.map(a => (
                <div key={a.id} className="border border-slate-100 rounded-lg p-4 bg-slate-50">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{a.conteudo}</p>
                  <p className="text-xs text-slate-400 mt-2">
                    {format(new Date(a.criadoEm), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Honorário Modal */}
      <Modal open={honorModal} onClose={() => setHonorModal(false)} title="Novo Honorário" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tipo</label>
            <select value={honorForm.tipo} onChange={e => setHonorForm(f => ({ ...f, tipo: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="INICIAL">Honorário Inicial</option>
              <option value="EXITO">Êxito</option>
              <option value="MENSALIDADE">Mensalidade</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
            <input value={honorForm.descricao} onChange={e => setHonorForm(f => ({ ...f, descricao: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Valor Total (R$) *</label>
              <input type="number" step="0.01" value={honorForm.valorTotal} onChange={e => setHonorForm(f => ({ ...f, valorTotal: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Número de Parcelas</label>
              <input type="number" min="1" value={honorForm.parcelas} onChange={e => setHonorForm(f => ({ ...f, parcelas: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          {honorForm.tipo === "EXITO" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">% Êxito</label>
                <input type="number" step="0.01" value={honorForm.percentualExito} onChange={e => setHonorForm(f => ({ ...f, percentualExito: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Valor Êxito (R$)</label>
                <input type="number" step="0.01" value={honorForm.valorExito} onChange={e => setHonorForm(f => ({ ...f, valorExito: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-3 justify-end mt-6">
          <button onClick={() => setHonorModal(false)} className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Cancelar</button>
          <button onClick={saveHonorario} disabled={saving || !honorForm.valorTotal}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
            {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </Modal>

      {/* Prazo Modal */}
      <Modal open={prazoModal} onClose={() => setPrazoModal(false)} title="Novo Prazo" size="sm">
        <div className="space-y-4">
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
          <button onClick={savePrazo} disabled={saving || !prazoForm.titulo || !prazoForm.dataVencimento}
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
