// Mock data service for Admin Dashboard
export const getDashboardData = async () => {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  // Mock today's collection data
  const todayCollection = {
    total: 45250.00,
    cash: 28500.00,
    upi: 16750.00,
    customers: 42
  };

  // Mock collection trend data for the last 7 days
  const collectionTrend = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    collectionTrend.push({
      date: date.toISOString().split('T')[0],
      amount: Math.floor(Math.random() * 10000) + 20000,
      customers: Math.floor(Math.random() * 20) + 25
    });
  }

  // Mock payment method distribution
  const paymentMethods = [
    { name: 'Cash', value: 28500, color: '#10B981' },
    { name: 'UPI', value: 16750, color: '#3B82F6' },
    { name: 'Bank Transfer', value: 2500, color: '#F59E0B' },
    { name: 'Cheque', value: 1500, color: '#EF4444' }
  ];

  // Mock customer cash in hand (agents/field officers)
  const cashInHand = {
    total: 125000.00,
    agents: [
      { name: 'Rajesh Kumar', amount: 45000, location: 'Downtown' },
      { name: 'Priya Singh', amount: 32000, location: 'North Area' },
      { name: 'Amit Patel', amount: 28000, location: 'East Zone' },
      { name: 'Sunita Sharma', amount: 20000, location: 'South Area' }
    ]
  };

  // Mock monthly collection data
  const monthlyCollection = [];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (let i = 0; i < 12; i++) {
    monthlyCollection.push({
      month: months[i],
      amount: Math.floor(Math.random() * 50000) + 100000,
      target: 120000
    });
  }

  return {
    todayCollection,
    collectionTrend,
    paymentMethods,
    cashInHand,
    monthlyCollection
  };
};

// Simulate real-time updates (for demo purposes)
export const getRealtimeUpdates = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const updates = {
        newCollection: Math.floor(Math.random() * 1000) + 500,
        newCustomer: Math.random() > 0.7,
        timestamp: new Date().toISOString()
      };
      resolve(updates);
    }, 5000); // Update every 5 seconds
  });
};