import "dotenv/config";
import Database from "better-sqlite3";
import { PrismaBetterSqlite3 as PrismaAdapter } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../app/generated/prisma/client";
import { addDays, subDays } from "date-fns";

const db = new Database(process.env.DATABASE_URL?.replace("file:", "") ?? "./dev.db");
const adapter = new PrismaAdapter(db);
const prisma = new PrismaClient({ adapter } as never);

async function main() {
  console.log("Seeding database...");

  const joao = await prisma.cliente.create({
    data: {
      nome: "João Silva Santos",
      cpf: "123.456.789-00",
      email: "joao.silva@email.com",
      telefone: "(11) 98765-4321",
      cidade: "São Paulo",
      estado: "SP",
    },
  });

  const maria = await prisma.cliente.create({
    data: {
      nome: "Maria Aparecida Costa",
      cpf: "987.654.321-00",
      email: "maria.costa@email.com",
      telefone: "(11) 91234-5678",
      cidade: "Campinas",
      estado: "SP",
    },
  });

  const carlos = await prisma.cliente.create({
    data: {
      nome: "Carlos Eduardo Lima",
      cpf: "456.789.123-00",
      telefone: "(11) 97654-3210",
      cidade: "São Paulo",
      estado: "SP",
      obs: "Cliente desde 2022. Prefere contato por WhatsApp.",
    },
  });

  const ana = await prisma.cliente.create({
    data: {
      nome: "Ana Paula Ferreira",
      cpf: "321.654.987-00",
      email: "ana.ferreira@email.com",
      telefone: "(11) 96543-2109",
      cidade: "Santo André",
      estado: "SP",
    },
  });

  // Processo 1 - Trabalhista (João)
  const proc1 = await prisma.processo.create({
    data: {
      titulo: "Rescisão Indireta e Horas Extras",
      numero: "0001234-56.2024.5.02.0001",
      area: "TRABALHISTA",
      status: "ATIVO",
      vara: "2ª Vara do Trabalho",
      comarca: "São Paulo",
      clienteId: joao.id,
      descricao: "Reclamatória trabalhista por rescisão indireta, horas extras e FGTS não recolhido.",
    },
  });

  const honor1 = await prisma.honorario.create({
    data: {
      tipo: "INICIAL",
      descricao: "Honorário inicial - 3 parcelas",
      valorTotal: 3000,
      parcelas: 3,
      processoId: proc1.id,
    },
  });

  await prisma.pagamento.create({ data: { honorarioId: honor1.id, valor: 1000, dataPrevista: subDays(new Date(), 60), dataPago: subDays(new Date(), 58), status: "PAGO" } });
  await prisma.pagamento.create({ data: { honorarioId: honor1.id, valor: 1000, dataPrevista: subDays(new Date(), 30), dataPago: subDays(new Date(), 28), status: "PAGO" } });
  await prisma.pagamento.create({ data: { honorarioId: honor1.id, valor: 1000, dataPrevista: addDays(new Date(), 15), status: "PENDENTE" } });

  await prisma.honorario.create({
    data: { tipo: "EXITO", descricao: "30% sobre valor da causa", valorTotal: 0, parcelas: 1, percentualExito: 30, processoId: proc1.id },
  });

  await prisma.prazo.create({ data: { titulo: "Audiência Inaugural", dataVencimento: addDays(new Date(), 5), processoId: proc1.id, descricao: "Audiência de conciliação - 14h30" } });
  await prisma.prazo.create({ data: { titulo: "Prazo para contestação", dataVencimento: addDays(new Date(), 15), processoId: proc1.id } });
  await prisma.prazo.create({ data: { titulo: "Juntada de documentos", dataVencimento: subDays(new Date(), 10), concluido: true, processoId: proc1.id } });

  await prisma.tarefa.create({ data: { titulo: "Preparar rol de testemunhas", prioridade: "ALTA", processoId: proc1.id, dataVencimento: addDays(new Date(), 3) } });
  await prisma.tarefa.create({ data: { titulo: "Solicitar carteira de trabalho", prioridade: "MEDIA", processoId: proc1.id } });
  await prisma.tarefa.create({ data: { titulo: "Calcular horas extras", prioridade: "ALTA", processoId: proc1.id, concluida: true } });

  await prisma.anotacao.create({
    data: { conteudo: "Cliente relatou que trabalhou em média 3 horas extras por dia sem receber. Há mensagens de WhatsApp comprovando as horas.", processoId: proc1.id },
  });

  // Processo 2 - Previdenciário (Maria)
  const proc2 = await prisma.processo.create({
    data: {
      titulo: "Aposentadoria por Invalidez",
      numero: "5004321-12.2024.4.03.6183",
      area: "PREVIDENCIARIO",
      status: "ATIVO",
      vara: "3ª Vara Federal",
      comarca: "São Paulo",
      clienteId: maria.id,
    },
  });

  const honor2 = await prisma.honorario.create({
    data: { tipo: "INICIAL", descricao: "Honorário único", valorTotal: 2000, parcelas: 2, processoId: proc2.id },
  });

  await prisma.pagamento.create({ data: { honorarioId: honor2.id, valor: 1000, dataPrevista: subDays(new Date(), 45), dataPago: subDays(new Date(), 43), status: "PAGO" } });
  await prisma.pagamento.create({ data: { honorarioId: honor2.id, valor: 1000, dataPrevista: subDays(new Date(), 5), status: "ATRASADO" } });

  await prisma.prazo.create({ data: { titulo: "Protocolo de recurso administrativo", dataVencimento: addDays(new Date(), 2), processoId: proc2.id, descricao: "Prazo final para recurso no INSS" } });

  // Processo 3 - Cível (Carlos)
  const proc3 = await prisma.processo.create({
    data: {
      titulo: "Indenização por Danos Morais",
      numero: "1007890-33.2023.8.26.0100",
      area: "CIVEL",
      status: "ATIVO",
      vara: "5ª Vara Cível",
      comarca: "São Paulo",
      clienteId: carlos.id,
    },
  });

  const honor3 = await prisma.honorario.create({
    data: { tipo: "EXITO", descricao: "20% sobre valor da condenação", valorTotal: 5000, parcelas: 1, percentualExito: 20, processoId: proc3.id },
  });

  await prisma.pagamento.create({ data: { honorarioId: honor3.id, valor: 5000, dataPrevista: addDays(new Date(), 30), status: "PENDENTE" } });
  await prisma.prazo.create({ data: { titulo: "Alegações finais", dataVencimento: addDays(new Date(), 20), processoId: proc3.id } });
  await prisma.tarefa.create({ data: { titulo: "Revisar sentença e calcular juros", prioridade: "ALTA", processoId: proc3.id } });

  // Processo 4 - Trabalhista (Ana) - GANHO
  await prisma.processo.create({
    data: { titulo: "Verbas Rescisórias", area: "TRABALHISTA", status: "GANHO", clienteId: ana.id },
  });

  // Tarefas avulsas
  await prisma.tarefa.create({ data: { titulo: "Renovar OAB", prioridade: "ALTA", dataVencimento: addDays(new Date(), 10) } });
  await prisma.tarefa.create({ data: { titulo: "Atualizar modelo de contrato de honorários", prioridade: "MEDIA" } });

  console.log("Seed concluído com sucesso!");
  console.log("- 4 clientes criados");
  console.log("- 4 processos criados (3 ativos, 1 ganho)");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
