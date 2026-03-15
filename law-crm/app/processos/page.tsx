"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search, Briefcase, Pencil, Trash2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import Badge, { areaLabel, areaVariant, statusLabel, statusVariant } from "@/components/Badge";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Processo {
  id: string;
  titulo: string;
  numero?: string;
  area: string;
  status: string;
  vara?: string;
  comarca?: string;
  dataAbertura: string;
  cliente: { id: string; nome: string };
}

interface Cliente {
  id: string;
  nome: string;
}

const emptyForm = {
  titulo: "", numero: "", area: "TRABALHISTA", status: "ATIVO",
  descricao: "", vara: "", comarca: "", clienteId: "",
  dataAbertura: new Date().toISOString().split("T")[0],
};

function ProcessosContent() {
  const searchParams = useSearchParams();
  const preClienteId = searchParams.get("clienteId") ?? "";

  const [processos, setProcessos] = useState<Processo[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ATIVO");
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm, clienteId: preClienteId });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    const [pRes, cRes] = await Promise.all([
      fetch("/api/processos"),
      fetch("/api/clientes"),
    ]);
    setProcessos(await pRes.json());
    setClientes(await cRes.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (preClienteId) {
      setForm(f => ({ ...f, clienteId: preClienteId }));
      setModalOpen(true);
    }
  }, [preClienteId]);

  const openNew = () => { setForm({ ...emptyForm, clienteId: "" }); setEditId(null); setModalOpen(true); };
  const openEdit = (p: Processo) => {
    setForm({
      titulo: p.titulo, numero: p.numero ?? "", area: p.area, status: p.status,
      descricao: "", vara: p.vara ?? "", comarca: p.comarca ?? "",
      clienteId: p.cliente.id,
      dataAbertura: p.dataAbertura.split("T")[0],
    });
    setEditId(p.id);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.titulo.trim() || !form.clienteId) return;
    setSaving(true);
    try {
      const url = editId ? `/api/processos/${editId}` : "/api/processos";
      const method = editId ? "PATCH" : "POST";
      await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      setModalOpen(false);
      fetchData();
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    await fetch(`/api/processos/${deleteId}`, { method: "DELETE" });
    setDeleteId(null);
    setDeleting(false);
    fetchData();
  };

  const filtered = processos.filter(p => {
    const matchSearch = p.titulo.toLowerCase().includes(search.toLowerCase()) ||
      (p.numero ?? "").includes(search) ||
      p.cliente.nome.toLowerCase().includes(search.toLowerCase());
    const matchArea = !areaFilter || p.area === areaFilter;
    const matchStatus = !statusFilter || p.status === statusFilter;
    return matchSearch && matchArea && matchStatus;
  });

  return (
    <div className="p-8">
      <PageHeader
        title="Processos"
        subtitle={`${filtered.length} de ${processos.length} processo${processos.length !== 1 ? "s" : ""}`}
        action={
          <button onClick={openNew} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" /> Novo Processo
          </button>
        }
      />

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar processo ou cliente..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <select value={areaFilter} onChange={e => setAreaFilter(e.target.value)}
          className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Todas as Áreas</option>
          <option value="TRABALHISTA">Trabalhista</option>
          <option value="CIVEL">Cível</option>
          <option value="PREVIDENCIARIO">Previdenciário</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Todos os Status</option>
          <option value="ATIVO">Ativo</option>
          <option value="ARQUIVADO">Arquivado</option>
          <option value="GANHO">Ganho</option>
          <option value="PERDIDO">Perdido</option>
          <option value="SUSPENSO">Suspenso</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">Nenhum processo encontrado</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">
                <th className="px-6 py-3">Processo</th>
                <th className="px-6 py-3">Cliente</th>
                <th className="px-6 py-3">Área</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 hidden lg:table-cell">Abertura</th>
                <th className="px-6 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(p => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <Link href={`/processos/${p.id}`} className="font-medium text-blue-600 hover:underline block truncate max-w-xs">
                      {p.titulo}
                    </Link>
                    {p.numero && <p className="text-xs text-slate-400">{p.numero}</p>}
                  </td>
                  <td className="px-6 py-4 text-slate-700">
                    <Link href={`/clientes/${p.cliente.id}`} className="hover:text-blue-600 transition-colors">
                      {p.cliente.nome}
                    </Link>
                  </td>
                  <td className="px-6 py-4">
                    <Badge label={areaLabel(p.area)} variant={areaVariant(p.area)} />
                  </td>
                  <td className="px-6 py-4">
                    <Badge label={statusLabel(p.status)} variant={statusVariant(p.status)} />
                  </td>
                  <td className="px-6 py-4 hidden lg:table-cell text-slate-500 text-xs">
                    {format(new Date(p.dataAbertura), "dd/MM/yyyy", { locale: ptBR })}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setDeleteId(p.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? "Editar Processo" : "Novo Processo"} size="lg">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Título *</label>
            <input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Cliente *</label>
            <select value={form.clienteId} onChange={e => setForm(f => ({ ...f, clienteId: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Selecione...</option>
              {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nº do Processo</label>
            <input value={form.numero} onChange={e => setForm(f => ({ ...f, numero: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Área *</label>
            <select value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="TRABALHISTA">Trabalhista</option>
              <option value="CIVEL">Cível</option>
              <option value="PREVIDENCIARIO">Previdenciário</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="ATIVO">Ativo</option>
              <option value="SUSPENSO">Suspenso</option>
              <option value="GANHO">Ganho</option>
              <option value="PERDIDO">Perdido</option>
              <option value="ARQUIVADO">Arquivado</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Vara</label>
            <input value={form.vara} onChange={e => setForm(f => ({ ...f, vara: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Comarca</label>
            <input value={form.comarca} onChange={e => setForm(f => ({ ...f, comarca: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Data de Abertura</label>
            <input type="date" value={form.dataAbertura} onChange={e => setForm(f => ({ ...f, dataAbertura: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
            <textarea value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} rows={3}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
        </div>
        <div className="flex gap-3 justify-end mt-6">
          <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
            Cancelar
          </button>
          <button onClick={handleSave} disabled={saving || !form.titulo.trim() || !form.clienteId}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
            {saving ? "Salvando..." : editId ? "Salvar Alterações" : "Cadastrar Processo"}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} loading={deleting}
        title="Excluir Processo"
        message="Tem certeza? Todos os honorários, prazos e tarefas vinculados serão excluídos."
      />
    </div>
  );
}

export default function ProcessosPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400 text-sm">Carregando...</div>}>
      <ProcessosContent />
    </Suspense>
  );
}
