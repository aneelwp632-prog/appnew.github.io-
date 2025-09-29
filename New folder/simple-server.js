const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const querystring = require('querystring');

// Simple in-memory database
let database = {
  users: [
    { id: 1, username: 'admin', password: 'admin123', role: 'admin', email: 'admin@business.com' },
    { id: 2, username: 'cashier', password: 'cashier123', role: 'cashier', email: 'cashier@business.com' },
    { id: 3, username: 'manager', password: 'manager123', role: 'manager', email: 'manager@business.com' }
  ],
  parties: [],
  products: [],
  purchases: [],
  sales: [],
  invoices: [],
  challan: [],
  expenses: [],
  payments: [],
  activity_log: [],
  branches: [{ id: 1, name: 'Main Branch', address: 'Head Office', is_main: true }],
  attachments: [],
  validation_reports: [],
  ledger: []
};

let currentId = {
  parties: 1,
  products: 1,
  purchases: 1,
  sales: 1,
  invoices: 1,
  challan: 1,
  expenses: 1,
  payments: 1,
  activity_log: 1,
  branches: 2,
  attachments: 1,
  validation_reports: 1,
  ledger: 1
};

// MIME types
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon'
};

// Helper functions
function getCurrentDate() {
  return new Date().toISOString().split('T')[0];
}

function generateStats() {
  const today = getCurrentDate();
  const todayPurchases = database.purchases.filter(p => p.purchase_date === today);
  const todaySales = database.sales.filter(s => s.sale_date === today);
  const lowStockProducts = database.products.filter(p => p.stock_quantity <= p.min_stock_level);
  
  const totalPurchaseAmount = database.purchases.reduce((sum, p) => sum + p.total_amount, 0);
  const totalSaleAmount = database.sales.reduce((sum, s) => sum + s.total_amount, 0);
  const totalExpenseAmount = database.expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalProfit = totalSaleAmount - totalPurchaseAmount - totalExpenseAmount;
  
  return {
    total_parties: database.parties.length,
    total_products: database.products.length,
    today_purchases: {
      count: todayPurchases.length,
      amount: todayPurchases.reduce((sum, p) => sum + p.total_amount, 0)
    },
    today_sales: {
      count: todaySales.length,
      amount: todaySales.reduce((sum, s) => sum + s.total_amount, 0)
    },
    low_stock_products: lowStockProducts.length,
    profit_loss: {
      total_purchase: totalPurchaseAmount,
      total_sale: totalSaleAmount,
      total_expense: totalExpenseAmount,
      profit: totalProfit
    }
  };
}

// Server
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // API routes
  if (pathname.startsWith('/api/')) {
    handleAPI(req, res, pathname, method);
    return;
  }

  // Static files
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.join(__dirname, 'public', filePath);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('File not found');
      return;
    }

    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'text/plain';

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

function handleAPI(req, res, pathname, method) {
  let body = '';
  
  req.on('data', chunk => {
    body += chunk.toString();
  });

  req.on('end', () => {
    let data = {};
    try {
      if (body) data = JSON.parse(body);
    } catch (e) {
      // Invalid JSON
    }

    // Route handling
    if (pathname === '/api/auth/login' && method === 'POST') {
      const { username, password } = data;
      const user = database.users.find(u => u.username === username && u.password === password);
      
      if (user) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          token: 'dummy-token-' + Date.now(),
          user: { id: user.id, username: user.username, email: user.email, role: user.role }
        }));
      } else {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid credentials' }));
      }
      return;
    }

    // Parties
    if (pathname === '/api/parties') {
      if (method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(database.parties));
      } else if (method === 'POST') {
        const party = {
          id: currentId.parties++,
          ...data,
          opening_balance: parseFloat(data.opening_balance) || 0,
          balance: parseFloat(data.opening_balance) || 0,
          created_at: new Date().toISOString()
        };
        database.parties.push(party);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id: party.id, message: 'Party created successfully' }));
      }
      return;
    }

    // Products
    if (pathname === '/api/products') {
      if (method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(database.products));
      } else if (method === 'POST') {
        const product = {
          id: currentId.products++,
          ...data,
          purchase_price: parseFloat(data.purchase_price) || 0,
          selling_price: parseFloat(data.selling_price) || 0,
          stock_quantity: parseInt(data.stock_quantity) || 0,
          min_stock_level: parseInt(data.min_stock_level) || 0,
          created_at: new Date().toISOString()
        };
        database.products.push(product);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id: product.id, message: 'Product created successfully' }));
      }
      return;
    }

    // Purchases
    if (pathname === '/api/purchases' && method === 'POST') {
      const purchase = {
        id: currentId.purchases++,
        ...data,
        created_by: 1,
        created_at: new Date().toISOString()
      };
      database.purchases.push(purchase);

      // Update product stock
      data.items.forEach(item => {
        const product = database.products.find(p => p.id === item.product_id);
        if (product) {
          product.stock_quantity += item.quantity;
        }
      });

      // Update party balance
      const pendingAmount = data.total_amount - (data.paid_amount || 0);
      if (pendingAmount > 0) {
        const party = database.parties.find(p => p.id === data.party_id);
        if (party) {
          party.balance += pendingAmount;
        }

        database.ledger.push({
          id: currentId.ledger++,
          party_id: data.party_id,
          transaction_type: 'purchase',
          reference_type: 'purchase',
          reference_id: purchase.id,
          debit: pendingAmount,
          credit: 0,
          balance: pendingAmount,
          description: `Purchase Invoice: ${data.invoice_no}`,
          transaction_date: data.purchase_date,
          created_at: new Date().toISOString()
        });
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: purchase.id, message: 'Purchase created successfully' }));
      return;
    }

    // Sales/Invoice
    if (pathname === '/api/sales' && method === 'POST') {
      const sale = {
        id: currentId.sales++,
        ...data,
        created_by: 1,
        created_at: new Date().toISOString()
      };
      database.sales.push(sale);

      // Create invoice
      const invoice = {
        id: currentId.invoices++,
        sale_id: sale.id,
        invoice_no: data.invoice_no,
        party_id: data.party_id,
        total_amount: data.total_amount,
        created_at: new Date().toISOString()
      };
      database.invoices.push(invoice);

      // Update product stock (reduce)
      data.items.forEach(item => {
        const product = database.products.find(p => p.id === item.product_id);
        if (product) {
          product.stock_quantity -= item.quantity;
        }
      });

      // Update party balance
      const pendingAmount = data.total_amount - (data.paid_amount || 0);
      if (pendingAmount > 0) {
        const party = database.parties.find(p => p.id === data.party_id);
        if (party) {
          party.balance -= pendingAmount; // Credit for customer
        }

        database.ledger.push({
          id: currentId.ledger++,
          party_id: data.party_id,
          transaction_type: 'sale',
          reference_type: 'sale',
          reference_id: sale.id,
          debit: 0,
          credit: pendingAmount,
          balance: -pendingAmount,
          description: `Sale Invoice: ${data.invoice_no}`,
          transaction_date: data.sale_date,
          created_at: new Date().toISOString()
        });
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: sale.id, invoice_id: invoice.id, message: 'Sale created successfully' }));
      return;
    }

    // Get Sales
    if (pathname === '/api/sales' && method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(database.sales));
      return;
    }

    // Create Delivery Challan
    if (pathname === '/api/challan' && method === 'POST') {
      const challan = {
        id: currentId.challan++,
        ...data,
        created_by: 1,
        created_at: new Date().toISOString()
      };
      database.challan.push(challan);
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: challan.id, message: 'Delivery challan created successfully' }));
      return;
    }

    // Expenses Management
    if (pathname === '/api/expenses') {
      if (method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(database.expenses));
        return;
      } else if (method === 'POST') {
        const expense = {
          id: currentId.expenses++,
          ...data,
          created_by: 1,
          created_at: new Date().toISOString()
        };
        database.expenses.push(expense);
        
        // Log activity
        logActivity(1, 'expense', 'create', expense.id, `Created expense: ${expense.description}`);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id: expense.id, message: 'Expense created successfully' }));
        return;
      }
    }

    // Payments Management
    if (pathname === '/api/payments') {
      if (method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(database.payments));
        return;
      } else if (method === 'POST') {
        const payment = {
          id: currentId.payments++,
          ...data,
          created_by: 1,
          created_at: new Date().toISOString()
        };
        database.payments.push(payment);
        
        // Update invoice/sale payment status
        if (data.reference_type === 'sale') {
          const sale = database.sales.find(s => s.id === data.reference_id);
          if (sale) {
            sale.paid_amount = (sale.paid_amount || 0) + data.amount;
            if (sale.paid_amount >= sale.total_amount) {
              sale.status = 'paid';
            } else {
              sale.status = 'partial';
            }
          }
        }
        
        // Update party balance
        const party = database.parties.find(p => p.id === data.party_id);
        if (party) {
          party.balance -= data.amount;
        }
        
        // Add to ledger
        database.ledger.push({
          id: currentId.ledger++,
          party_id: data.party_id,
          transaction_type: 'payment',
          reference_type: 'payment',
          reference_id: payment.id,
          debit: 0,
          credit: data.amount,
          balance: -data.amount,
          description: `Payment received: ${data.description}`,
          transaction_date: data.payment_date,
          created_at: new Date().toISOString()
        });
        
        logActivity(1, 'payment', 'create', payment.id, `Payment received: ₹${payment.amount}`);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id: payment.id, message: 'Payment recorded successfully' }));
        return;
      }
    }

    // Dashboard stats
    if (pathname === '/api/dashboard/stats' && method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(generateStats()));
      return;
    }

    // Reports
    if (pathname === '/api/reports/party-balance' && method === 'GET') {
      const partyBalances = database.parties.map(party => {
        const ledgerEntries = database.ledger.filter(l => l.party_id === party.id);
        const totalDebit = ledgerEntries.reduce((sum, l) => sum + l.debit, 0);
        const totalCredit = ledgerEntries.reduce((sum, l) => sum + l.credit, 0);
        
        return {
          ...party,
          total_debit: totalDebit,
          total_credit: totalCredit,
          current_balance: party.balance
        };
      });
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(partyBalances));
      return;
    }

    if (pathname === '/api/reports/stock' && method === 'GET') {
      const stockReport = database.products.map(product => ({
        ...product,
        stock_status: product.stock_quantity === 0 ? 'Out of Stock' : 
                    product.stock_quantity <= product.min_stock_level ? 'Low Stock' : 'In Stock'
      }));
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(stockReport));
      return;
    }

    if (pathname === '/api/reports/profit-loss' && method === 'GET') {
      const totalPurchases = database.purchases.reduce((sum, p) => sum + p.total_amount, 0);
      const totalSales = database.sales.reduce((sum, s) => sum + s.total_amount, 0);
      const totalExpenses = database.expenses.reduce((sum, e) => sum + e.amount, 0);
      const profit = totalSales - totalPurchases - totalExpenses;
      
      const monthlyData = {};
      
      // Group by month
      database.purchases.forEach(p => {
        const month = p.purchase_date.substring(0, 7);
        if (!monthlyData[month]) monthlyData[month] = { purchases: 0, sales: 0, expenses: 0 };
        monthlyData[month].purchases += p.total_amount;
      });
      
      database.sales.forEach(s => {
        const month = s.sale_date.substring(0, 7);
        if (!monthlyData[month]) monthlyData[month] = { purchases: 0, sales: 0, expenses: 0 };
        monthlyData[month].sales += s.total_amount;
      });
      
      database.expenses.forEach(e => {
        const month = e.expense_date.substring(0, 7);
        if (!monthlyData[month]) monthlyData[month] = { purchases: 0, sales: 0, expenses: 0 };
        monthlyData[month].expenses += e.amount;
      });
      
      const profitLossReport = {
        total_purchases: totalPurchases,
        total_sales: totalSales,
        total_expenses: totalExpenses,
        net_profit: profit,
        profit_margin: totalSales > 0 ? (profit / totalSales * 100).toFixed(2) : 0,
        monthly_data: monthlyData
      };
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(profitLossReport));
      return;
    }

    // Activity Log
    if (pathname === '/api/activity-log' && method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(database.activity_log.slice(-100))); // Last 100 activities
      return;
    }

    // Overdue payments
    if (pathname === '/api/overdue-payments' && method === 'GET') {
      const today = getCurrentDate();
      const overdueSales = database.sales.filter(sale => {
        const dueDate = sale.due_date || sale.sale_date;
        const pendingAmount = sale.total_amount - (sale.paid_amount || 0);
        return pendingAmount > 0 && dueDate < today;
      });
      
      const overdueData = overdueSales.map(sale => {
        const party = database.parties.find(p => p.id === sale.party_id);
        return {
          ...sale,
          party_name: party ? party.name : 'Unknown',
          pending_amount: sale.total_amount - (sale.paid_amount || 0),
          days_overdue: Math.floor((new Date() - new Date(sale.due_date || sale.sale_date)) / (1000 * 60 * 60 * 24))
        };
      });
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(overdueData));
      return;
    }

    // System Validation
    if (pathname === '/api/system-validation' && method === 'GET') {
      const validationReport = runSystemValidation();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(validationReport));
      return;
    }

    // File Attachments
    if (pathname === '/api/attachments') {
      if (method === 'GET') {
        const recordType = parsedUrl.query.record_type;
        const recordId = parsedUrl.query.record_id;
        
        let attachments = database.attachments;
        if (recordType && recordId) {
          attachments = database.attachments.filter(a => 
            a.record_type === recordType && a.record_id === parseInt(recordId)
          );
        }
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(attachments));
        return;
      } else if (method === 'POST') {
        const attachment = {
          id: currentId.attachments++,
          ...data,
          uploaded_at: new Date().toISOString(),
          uploaded_by: 1
        };
        database.attachments.push(attachment);
        
        logActivity(1, 'attachment', 'upload', attachment.id, `Uploaded file: ${attachment.filename}`);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id: attachment.id, message: 'File attached successfully' }));
        return;
      }
    }

    // Default 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  });
}

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`🚀 Business Management System running on http://localhost:${PORT}`);
  console.log('📝 Default login credentials:');
  console.log('   Username: admin, Password: admin123');
  console.log('   Username: manager, Password: manager123');
  console.log('   Username: cashier, Password: cashier123');
  console.log('');
  console.log('✨ Features available:');
  console.log('   • Party Management (Suppliers/Customers)');
  console.log('   • Product Inventory');
  console.log('   • Purchase Entry');
  console.log('   • Sales & Invoice Generation');
  console.log('   • Delivery Challan');
  console.log('   • Expense Management');
  console.log('   • Payment Tracking');
  console.log('   • Party Ledger');
  console.log('   • Advanced Reports');
  console.log('   • User Activity Log');
  console.log('   • Multi-user Authentication');
  console.log('   • Dashboard with Statistics');
});

// Activity logging function
function logActivity(userId, entity, action, entityId, description) {
  database.activity_log.push({
    id: currentId.activity_log++,
    user_id: userId,
    entity: entity,
    action: action,
    entity_id: entityId,
    description: description,
    timestamp: new Date().toISOString()
  });
}

// System validation function
function runSystemValidation() {
  const issues = [];
  const warnings = [];
  
  // Validate parties
  database.parties.forEach(party => {
    if (!party.name || party.name.trim() === '') {
      issues.push({
        type: 'party',
        severity: 'critical',
        description: 'Party name is missing',
        record_id: party.id,
        entity: 'Party'
      });
    }
    
    if (!party.type || (party.type !== 'supplier' && party.type !== 'customer')) {
      issues.push({
        type: 'party',
        severity: 'critical',
        description: 'Invalid or missing party type',
        record_id: party.id,
        entity: 'Party'
      });
    }
    
    if (!party.phone && !party.email) {
      warnings.push({
        type: 'party',
        severity: 'warning',
        description: 'No contact information (phone/email)',
        record_id: party.id,
        entity: 'Party'
      });
    }
  });
  
  // Validate products
  database.products.forEach(product => {
    if (!product.name || product.name.trim() === '') {
      issues.push({
        type: 'product',
        severity: 'critical',
        description: 'Product name is missing',
        record_id: product.id,
        entity: 'Product'
      });
    }
    
    if (product.stock_quantity < 0) {
      issues.push({
        type: 'stock',
        severity: 'critical',
        description: 'Negative stock quantity',
        record_id: product.id,
        entity: 'Product'
      });
    }
    
    if (product.stock_quantity <= product.min_stock_level) {
      warnings.push({
        type: 'stock',
        severity: 'warning',
        description: 'Stock below minimum level',
        record_id: product.id,
        entity: 'Product'
      });
    }
    
    if (product.purchase_price <= 0 || product.selling_price <= 0) {
      warnings.push({
        type: 'product',
        severity: 'warning',
        description: 'Invalid price values',
        record_id: product.id,
        entity: 'Product'
      });
    }
  });
  
  // Validate purchases
  database.purchases.forEach(purchase => {
    if (!purchase.invoice_no || purchase.invoice_no.trim() === '') {
      issues.push({
        type: 'purchase',
        severity: 'critical',
        description: 'Invoice number is missing',
        record_id: purchase.id,
        entity: 'Purchase'
      });
    }
    
    if (purchase.total_amount <= 0) {
      issues.push({
        type: 'purchase',
        severity: 'critical',
        description: 'Invalid total amount',
        record_id: purchase.id,
        entity: 'Purchase'
      });
    }
    
    if (!purchase.party_id) {
      issues.push({
        type: 'purchase',
        severity: 'critical',
        description: 'Supplier not selected',
        record_id: purchase.id,
        entity: 'Purchase'
      });
    }
  });
  
  // Validate sales/invoices
  database.sales.forEach(sale => {
    if (!sale.invoice_no || sale.invoice_no.trim() === '') {
      issues.push({
        type: 'invoice',
        severity: 'critical',
        description: 'Invoice number is missing',
        record_id: sale.id,
        entity: 'Sale'
      });
    }
    
    if (sale.total_amount <= 0) {
      issues.push({
        type: 'invoice',
        severity: 'critical',
        description: 'Invalid total amount',
        record_id: sale.id,
        entity: 'Sale'
      });
    }
    
    const pendingAmount = sale.total_amount - (sale.paid_amount || 0);
    const dueDate = sale.due_date || sale.sale_date;
    const today = getCurrentDate();
    
    if (pendingAmount > 0 && dueDate < today) {
      warnings.push({
        type: 'invoice',
        severity: 'warning',
        description: `Overdue payment: ₹${pendingAmount.toFixed(2)}`,
        record_id: sale.id,
        entity: 'Sale'
      });
    }
  });
  
  // Validate expenses
  database.expenses.forEach(expense => {
    if (!expense.description || expense.description.trim() === '') {
      warnings.push({
        type: 'expense',
        severity: 'warning',
        description: 'Expense description is missing',
        record_id: expense.id,
        entity: 'Expense'
      });
    }
    
    if (expense.amount <= 0) {
      issues.push({
        type: 'expense',
        severity: 'critical',
        description: 'Invalid expense amount',
        record_id: expense.id,
        entity: 'Expense'
      });
    }
  });
  
  const report = {
    total_issues: issues.length + warnings.length,
    critical_issues: issues.length,
    warnings: warnings.length,
    party_errors: issues.filter(i => i.type === 'party').length + warnings.filter(w => w.type === 'party').length,
    stock_errors: issues.filter(i => i.type === 'stock' || i.type === 'product').length + warnings.filter(w => w.type === 'stock' || w.type === 'product').length,
    invoice_errors: issues.filter(i => i.type === 'invoice' || i.type === 'purchase').length + warnings.filter(w => w.type === 'invoice' || w.type === 'purchase').length,
    issues: issues,
    warnings: warnings,
    timestamp: new Date().toISOString()
  };
  
  // Store validation report
  database.validation_reports.push({
    id: currentId.validation_reports++,
    ...report,
    created_at: new Date().toISOString()
  });
  
  return report;
}