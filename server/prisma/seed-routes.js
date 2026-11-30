const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Route / Line Seeding ---');

  const client = await prisma.client.findFirst({ where: { id: 1 } });
  if (!client) {
    console.error('Client with id 1 not found!');
    return;
  }
  const clientId = client.id;
  const superAdminId = client.superAdminId || 1;

  // 1. Ensure Line 1 exists or update name if needed
  const existingLine1 = await prisma.line.findUnique({
    where: { clientId_lineNumber: { clientId, lineNumber: 1 } }
  });
  if (!existingLine1) {
    await prisma.line.create({
      data: {
        clientId,
        lineNumber: 1,
        lineName: 'Kaathu Line (Main Town)',
        lineOpenDate: new Date('2026-01-01'),
        lineType: 'Daily',
        lineEntryType: 'Old',
        thittamType: 'Daily Thittam',
        createdBy: superAdminId,
        updatedBy: superAdminId
      }
    });
    console.log('Created Line 1');
  } else {
    console.log('Line 1 already exists:', existingLine1.lineName);
  }

  // 2. Sample lines to create
  const sampleLines = [
    {
      lineNumber: 2,
      lineName: 'Bazaar Market Route',
      lineType: 'Daily',
      lineEntryType: 'New',
      thittamType: 'Daily Thittam',
      weeklyDay: null
    },
    {
      lineNumber: 3,
      lineName: 'Bus Stand South Route',
      lineType: 'Daily',
      lineEntryType: 'New',
      thittamType: 'Daily Thittam',
      weeklyDay: null
    },
    {
      lineNumber: 4,
      lineName: 'West Zone Weekly Route',
      lineType: 'Weekly',
      lineEntryType: 'New',
      thittamType: 'Weekly Thittam',
      weeklyDay: 'Monday'
    },
    {
      lineNumber: 5,
      lineName: 'Commercial Complex Route',
      lineType: 'Weekly',
      lineEntryType: 'New',
      thittamType: 'Weekly Thittam',
      weeklyDay: 'Friday'
    }
  ];

  for (const lineData of sampleLines) {
    const existing = await prisma.line.findUnique({
      where: { clientId_lineNumber: { clientId, lineNumber: lineData.lineNumber } }
    });
    if (!existing) {
      await prisma.line.create({
        data: {
          clientId,
          lineNumber: lineData.lineNumber,
          lineName: lineData.lineName,
          lineOpenDate: new Date('2026-01-10'),
          lineType: lineData.lineType,
          lineEntryType: lineData.lineEntryType,
          thittamType: lineData.thittamType,
          weeklyDay: lineData.weeklyDay,
          createdBy: superAdminId,
          updatedBy: superAdminId
        }
      });
      console.log(`Created Line ${lineData.lineNumber}: ${lineData.lineName}`);
    } else {
      console.log(`Line ${lineData.lineNumber} already exists`);
    }
  }

  // 3. Create sample customers and accounts for Lines 2, 3, 4, 5
  const sampleCustomersData = [
    // Line 2 customers
    { line: 2, code: 'XYZ1001', name: 'Karthik', surname: 'R', phone: '9840123456', area: 'Bazaar Street', loan: 10000, interest: 1000, dues: 10, dueAmt: 1100, accNo: 1 },
    { line: 2, code: 'XYZ1002', name: 'Saravanan', surname: 'M', phone: '9840234567', area: 'Bazaar Corner', loan: 20000, interest: 2000, dues: 10, dueAmt: 2200, accNo: 2 },
    { line: 2, code: 'XYZ1003', name: 'Priya', surname: 'D', phone: '9840345678', area: 'Market Road', loan: 10000, interest: 1000, dues: 10, dueAmt: 1100, accNo: 3 },
    { line: 2, code: 'XYZ1004', name: 'Murugan', surname: 'K', phone: '9840456789', area: 'Flower Market', loan: 15000, interest: 1500, dues: 10, dueAmt: 1650, accNo: 4 },
    // Line 3 customers
    { line: 3, code: 'XYZ1005', name: 'Anand', surname: 'S', phone: '9840567890', area: 'Bus Stand East', loan: 10000, interest: 1000, dues: 10, dueAmt: 1100, accNo: 1 },
    { line: 3, code: 'XYZ1006', name: 'Deepa', surname: 'V', phone: '9840678901', area: 'Station Road', loan: 20000, interest: 2000, dues: 10, dueAmt: 2200, accNo: 2 },
    { line: 3, code: 'XYZ1007', name: 'Ramesh', surname: 'P', phone: '9840789012', area: 'Railway Gate', loan: 10000, interest: 1000, dues: 10, dueAmt: 1100, accNo: 3 },
    // Line 4 customers (Weekly)
    { line: 4, code: 'XYZ1008', name: 'Gopal', surname: 'B', phone: '9840890123', area: 'West Car Street', loan: 30000, interest: 3000, dues: 10, dueAmt: 3300, accNo: 1 },
    { line: 4, code: 'XYZ1009', name: 'Meena', surname: 'T', phone: '9840901234', area: 'Temple Road', loan: 10000, interest: 1000, dues: 10, dueAmt: 1100, accNo: 2 },
    // Line 5 customers (Weekly)
    { line: 5, code: 'XYZ1010', name: 'Vignesh', surname: 'N', phone: '9840912345', area: 'Commercial Complex', loan: 25000, interest: 2500, dues: 10, dueAmt: 2750, accNo: 1 }
  ];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const item of sampleCustomersData) {
    // Upsert Customer
    let customer = await prisma.customer.findUnique({
      where: { customerCode: item.code }
    });
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          clientId,
          customerCode: item.code,
          name: item.name,
          surname: item.surname,
          mobileNumber: item.phone,
          area: item.area,
          address: `${item.area}, Chennai`,
          status: 'ACTIVE'
        }
      });
      console.log(`Created Customer: ${item.name} (${item.code})`);
    }

    // Check or create LoanAccount
    let loanAccount = await prisma.loanAccount.findFirst({
      where: {
        clientId,
        lineNumber: item.line,
        accountNo: item.accNo
      }
    });

    if (!loanAccount) {
      loanAccount = await prisma.loanAccount.create({
        data: {
          clientId,
          customerCode: item.code,
          accountType: 'NEW',
          lineNumber: item.line,
          openDate: new Date('2026-01-15'),
          accountNo: item.accNo,
          loanAmount: item.loan,
          interestAmount: item.interest,
          processingAmount: 200,
          noOfDue: item.dues,
          dueAmount: item.dueAmt,
          overDueDays: 100,
          collectionOrder: item.accNo,
          status: 'ACTIVE'
        }
      });
      console.log(`Created LoanAccount #${item.accNo} on Line ${item.line}`);

      // Add a sample collection for the first customer in each line to show progress
      if (item.accNo === 1) {
        const totalLoan = item.loan + item.interest;
        const balance = totalLoan - item.dueAmt;
        await prisma.collection.create({
          data: {
            clientId,
            loanAccountId: loanAccount.id,
            collectionDate: today,
            collectionAmount: item.dueAmt,
            collectedAmount: item.dueAmt,
            balanceAmount: balance,
            paymentMode: 'CASH',
            createdBy: superAdminId,
            updatedBy: superAdminId
          }
        });
        console.log(`Added sample today collection for LoanAccount #${item.accNo} on Line ${item.line}`);
      }
    }
  }

  console.log('--- Seeding Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
