const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const counts = {
    customers: await prisma.customer.count(),
    loanAccounts: await prisma.loanAccount.count(),
    activeLoanAccounts: await prisma.loanAccount.count({ where: { status: 'ACTIVE' } }),
    closedLoanAccounts: await prisma.loanAccount.count({ where: { status: 'CLOSED' } }),
    collections: await prisma.collection.count(),
    lines: await prisma.line.count(),
    clients: await prisma.client.count(),
    superAdmins: await prisma.superAdmin.count(),
  };

  console.log('Overall database counts:', counts);

  // Group customers by clientId
  const customersByClient = await prisma.customer.groupBy({
    by: ['clientId'],
    _count: { id: true }
  });
  console.log('Customers by clientId:', customersByClient);

  // Group loanAccounts by clientId
  const loansByClient = await prisma.loanAccount.groupBy({
    by: ['clientId', 'status'],
    _count: { id: true }
  });
  console.log('Loans by clientId and status:', loansByClient);

  // Check unique customerCodes vs count of loan accounts
  const uniqueCustomerCodesInLoans = await prisma.loanAccount.groupBy({
    by: ['customerCode'],
    _count: { id: true }
  });
  console.log('Unique customerCodes in loan accounts:', uniqueCustomerCodesInLoans.length);
}

main().catch(console.error).finally(() => prisma.$disconnect());
