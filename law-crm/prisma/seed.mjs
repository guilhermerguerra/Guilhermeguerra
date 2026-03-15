import Database from "better-sqlite3";
import { addDays, subDays, formatISO } from "date-fns";
const db = new Database("./dev.db");

function cuid() {
  return Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
}

function iso(d) {
  return d.toISOString();
}

const now = new Date();

// Clientes
const c1id = cuid(), c2id = cuid(), c3id = cuid(), c4id = cuid();
db.prepare(`INSERT OR IGNORE INTO Cliente (id, nome, cpf, email, telefone, cidade, estado, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(c1id, "João Silva Santos", "123.456.789-00", "joao.silva@email.com", "(11) 98765-4321", "São Paulo", "SP", iso(now));
db.prepare(`INSERT OR IGNORE INTO Cliente (id, nome, cpf, email, telefone, cidade, estado, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(c2id, "Maria Aparecida Costa", "987.654.321-00", "maria.costa@email.com", "(11) 91234-5678", "Campinas", "SP", iso(now));
db.prepare(`INSERT OR IGNORE INTO Cliente (id, nome, cpf, email, telefone, cidade, estado, obs, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(c3id, "Carlos Eduardo Lima", "456.789.123-00", null, "(11) 97654-3210", "São Paulo", "SP", "Prefere contato por WhatsApp.", iso(now));
db.prepare(`INSERT OR IGNORE INTO Cliente (id, nome, cpf, email, telefone, cidade, estado, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(c4id, "Ana Paula Ferreira", "321.654.987-00", "ana.ferreira@email.com", "(11) 96543-2109", "Santo André", "SP", iso(now));

// Processos
const p1id = cuid(), p2id = cuid(), p3id = cuid(), p4id = cuid();
db.prepare(`INSERT OR IGNORE INTO Processo (id, titulo, numero, area, status, vara, comarca, clienteId, descricao, dataAbertura, criadoEm, atualizadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(p1id, "Rescisão Indireta e Horas Extras", "0001234-56.2024.5.02.0001", "TRABALHISTA", "ATIVO", "2ª Vara do Trabalho", "São Paulo", c1id, "Reclamatória trabalhista por rescisão indireta, horas extras e FGTS não recolhido.", iso(subDays(now, 30)), iso(now), iso(now));
db.prepare(`INSERT OR IGNORE INTO Processo (id, titulo, numero, area, status, vara, comarca, clienteId, dataAbertura, criadoEm, atualizadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(p2id, "Aposentadoria por Invalidez", "5004321-12.2024.4.03.6183", "PREVIDENCIARIO", "ATIVO", "3ª Vara Federal", "São Paulo", c2id, iso(subDays(now, 60)), iso(now), iso(now));
db.prepare(`INSERT OR IGNORE INTO Processo (id, titulo, numero, area, status, vara, comarca, clienteId, dataAbertura, criadoEm, atualizadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(p3id, "Indenização por Danos Morais", "1007890-33.2023.8.26.0100", "CIVEL", "ATIVO", "5ª Vara Cível", "São Paulo", c3id, iso(subDays(now, 90)), iso(now), iso(now));
db.prepare(`INSERT OR IGNORE INTO Processo (id, titulo, area, status, clienteId, dataAbertura, criadoEm, atualizadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(p4id, "Verbas Rescisórias", "TRABALHISTA", "GANHO", c4id, iso(subDays(now, 180)), iso(now), iso(now));

// Honorários
const h1id = cuid(), h2id = cuid(), h3id = cuid(), h4id = cuid();
db.prepare(`INSERT OR IGNORE INTO Honorario (id, tipo, descricao, valorTotal, parcelas, processoId, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?)`)
  .run(h1id, "INICIAL", "Honorário inicial - 3 parcelas", 3000, 3, p1id, iso(now));
db.prepare(`INSERT OR IGNORE INTO Honorario (id, tipo, descricao, valorTotal, parcelas, percentualExito, processoId, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(h2id, "EXITO", "30% sobre valor da causa", 0, 1, 30, p1id, iso(now));
db.prepare(`INSERT OR IGNORE INTO Honorario (id, tipo, descricao, valorTotal, parcelas, processoId, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?)`)
  .run(h3id, "INICIAL", "Honorário único", 2000, 2, p2id, iso(now));
db.prepare(`INSERT OR IGNORE INTO Honorario (id, tipo, descricao, valorTotal, parcelas, percentualExito, processoId, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  .run(h4id, "EXITO", "20% sobre valor da condenação", 5000, 1, 20, p3id, iso(now));

// Pagamentos
const insertPag = db.prepare(`INSERT OR IGNORE INTO Pagamento (id, valor, dataPrevista, dataPago, status, honorarioId, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?)`);
insertPag.run(cuid(), 1000, iso(subDays(now, 60)), iso(subDays(now, 58)), "PAGO", h1id, iso(now));
insertPag.run(cuid(), 1000, iso(subDays(now, 30)), iso(subDays(now, 28)), "PAGO", h1id, iso(now));
insertPag.run(cuid(), 1000, iso(addDays(now, 15)), null, "PENDENTE", h1id, iso(now));
insertPag.run(cuid(), 1000, iso(subDays(now, 45)), iso(subDays(now, 43)), "PAGO", h3id, iso(now));
insertPag.run(cuid(), 1000, iso(subDays(now, 5)), null, "ATRASADO", h3id, iso(now));
insertPag.run(cuid(), 5000, iso(addDays(now, 30)), null, "PENDENTE", h4id, iso(now));

// Prazos
const insertPrazo = db.prepare(`INSERT OR IGNORE INTO Prazo (id, titulo, descricao, dataVencimento, concluido, processoId, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?)`);
insertPrazo.run(cuid(), "Audiência Inaugural", "Audiência de conciliação - 14h30", iso(addDays(now, 5)), 0, p1id, iso(now));
insertPrazo.run(cuid(), "Prazo para contestação", null, iso(addDays(now, 15)), 0, p1id, iso(now));
insertPrazo.run(cuid(), "Juntada de documentos", null, iso(subDays(now, 10)), 1, p1id, iso(now));
insertPrazo.run(cuid(), "Protocolo de recurso administrativo", "Prazo final para recurso no INSS", iso(addDays(now, 2)), 0, p2id, iso(now));
insertPrazo.run(cuid(), "Alegações finais", null, iso(addDays(now, 20)), 0, p3id, iso(now));

// Tarefas
const insertTarefa = db.prepare(`INSERT OR IGNORE INTO Tarefa (id, titulo, descricao, dataVencimento, concluida, prioridade, processoId, criadoEm) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
insertTarefa.run(cuid(), "Preparar rol de testemunhas", null, iso(addDays(now, 3)), 0, "ALTA", p1id, iso(now));
insertTarefa.run(cuid(), "Solicitar carteira de trabalho", null, null, 0, "MEDIA", p1id, iso(now));
insertTarefa.run(cuid(), "Calcular horas extras", null, null, 1, "ALTA", p1id, iso(now));
insertTarefa.run(cuid(), "Revisar sentença e calcular juros", null, null, 0, "ALTA", p3id, iso(now));
insertTarefa.run(cuid(), "Renovar OAB", null, iso(addDays(now, 10)), 0, "ALTA", null, iso(now));
insertTarefa.run(cuid(), "Atualizar modelo de contrato de honorários", null, null, 0, "MEDIA", null, iso(now));

// Anotação
db.prepare(`INSERT OR IGNORE INTO Anotacao (id, conteudo, processoId, criadoEm) VALUES (?, ?, ?, ?)`)
  .run(cuid(), "Cliente relatou que trabalhou em média 3 horas extras por dia sem receber. Há mensagens de WhatsApp comprovando as horas.", p1id, iso(now));

console.log("✅ Seed concluído!");
console.log("  - 4 clientes criados");
console.log("  - 4 processos (3 ativos, 1 ganho)");
console.log("  - Honorários, pagamentos, prazos e tarefas criados");

db.close();
