const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const clientId = 1;

  // 1. Check lines for clientId 1
  const lines = await prisma.line.findMany({ where: { clientId } });
  console.log('Lines for client 1:', lines.map(l => ({ id: l.id, lineNumber: l.lineNumber, lineName: l.lineName, status: l.status })));

  // 2. Count loans per line for client 1
  for (const line of lines) {
    const totalLoans = await prisma.loanAccount.count({ where: { clientId, lineNumber: line.lineNumber } });
    const activeLoans = await prisma.loanAccount.count({ where: { clientId, lineNumber: line.lineNumber, status: 'ACTIVE' } });
    const closedLoans = await prisma.loanAccount.count({ where: { clientId, lineNumber: line.lineNumber, status: 'CLOSED' } });
    console.log(`Line #${line.lineNumber} (${line.lineName}): Total Loans = ${totalLoans}, Active = ${activeLoans}, Closed = ${closedLoans}`);
  }

  // 3. Check customer counts
  const totalCustomers = await prisma.customer.count({ where: { clientId } });
  const activeCustomers = await prisma.customer.count({ where: { clientId, status: 'ACTIVE' } });
  console.log(`Total Customers (Client 1): ${totalCustomers}, Active: ${activeCustomers}`);

  // 4. Check unique customers with loans
  const uniqueCustInActiveLoans = await prisma.loanAccount.findMany({
    where: { clientId, status: 'ACTIVE' },
    select: { customerCode: true },
    distinct: ['customerCode']
  });
  console.log('Unique customers with ACTIVE loans:', uniqueCustInActiveLoans.length);

  const uniqueCustInAllLoans = await prisma.loanAccount.findMany({
    where: { clientId },
    select: { customerCode: true },
    distinct: ['customerCode']
  });
  console.log('Unique customers with ANY loan (active/closed):', uniqueCustInAllLoans.length);

  // 5. Look for any number 407 or 766 in any combination!
  console.log('Checking all numbers for client 1:');
  const allLoans = await prisma.loanAccount.findMany({ where: { clientId } });
  console.log(`Total loans: ${allLoans.length}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
