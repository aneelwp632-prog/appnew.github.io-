const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const moment = require('moment');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = 'business_management_secret_key_2024';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database setup
const dbPath = path.join(__dirname, 'business.db');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
const initializeDatabase = () => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'cashier',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Parties table (Suppliers/Customers)
  db.run(`CREATE TABLE IF NOT EXISTS parties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    gstin TEXT,
    opening_balance DECIMAL(10,2) DEFAULT 0,
    balance DECIMAL(10,2) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Products table
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    category TEXT,
    unit TEXT DEFAULT 'PCS',
    purchase_price DECIMAL(10,2) DEFAULT 0,
    selling_price DECIMAL(10,2) DEFAULT 0,
    stock_quantity INTEGER DEFAULT 0,
    min_stock_level INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Purchases table
  db.run(`CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_no TEXT NOT NULL,
    party_id INTEGER,
    total_amount DECIMAL(10,2) NOT NULL,
    paid_amount DECIMAL(10,2) DEFAULT 0,
    discount DECIMAL(10,2) DEFAULT 0,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    purchase_date DATE NOT NULL,
    due_date DATE,
    status TEXT DEFAULT 'pending',
    notes TEXT,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (party_id) REFERENCES parties(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
  )`);

  // Purchase items table
  db.run(`CREATE TABLE IF NOT EXISTS purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id INTEGER,
    product_id INTEGER,
    quantity INTEGER NOT NULL,
    rate DECIMAL(10,2) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (purchase_id) REFERENCES purchases(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  )`);

  // Sales/Invoices table
  db.run(`CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_no TEXT NOT NULL,
    party_id INTEGER,
    total_amount DECIMAL(10,2) NOT NULL,
    paid_amount DECIMAL(10,2) DEFAULT 0,
    discount DECIMAL(10,2) DEFAULT 0,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    sale_date DATE NOT NULL,
    due_date DATE,
    status TEXT DEFAULT 'pending',
    notes TEXT,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (party_id) REFERENCES parties(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
  )`);

  // Sale items table
  db.run(`CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER,
    product_id INTEGER,
    quantity INTEGER NOT NULL,
    rate DECIMAL(10,2) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  )`);

  // Ledger table for party transactions
  db.run(`CREATE TABLE IF NOT EXISTS ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    party_id INTEGER,
    transaction_type TEXT NOT NULL,
    reference_type TEXT,
    reference_id INTEGER,
    debit DECIMAL(10,2) DEFAULT 0,
    credit DECIMAL(10,2) DEFAULT 0,
    balance DECIMAL(10,2) NOT NULL,
    description TEXT,
    transaction_date DATE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (party_id) REFERENCES parties(id)
  )`);

  // Create default admin user
  const defaultPassword = bcrypt.hashSync('admin123', 10);
  db.run(`INSERT OR IGNORE INTO users (username, email, password, role) 
          VALUES ('admin', 'admin@business.com', ?, 'admin')`, [defaultPassword]);

  console.log('Database initialized successfully');
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Auth routes
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  });
});

// Parties routes
app.get('/api/parties', authenticateToken, (req, res) => {
  db.all('SELECT * FROM parties ORDER BY name', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.post('/api/parties', authenticateToken, (req, res) => {
  const { name, type, contact_person, phone, email, address, gstin, opening_balance } = req.body;
  
  db.run(`INSERT INTO parties (name, type, contact_person, phone, email, address, gstin, opening_balance, balance)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, type, contact_person, phone, email, address, gstin, opening_balance, opening_balance],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ id: this.lastID, message: 'Party created successfully' });
    }
  );
});

// Products routes
app.get('/api/products', authenticateToken, (req, res) => {
  db.all('SELECT * FROM products ORDER BY name', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.post('/api/products', authenticateToken, (req, res) => {
  const { name, code, category, unit, purchase_price, selling_price, stock_quantity, min_stock_level } = req.body;
  
  db.run(`INSERT INTO products (name, code, category, unit, purchase_price, selling_price, stock_quantity, min_stock_level)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, code, category, unit, purchase_price, selling_price, stock_quantity, min_stock_level],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ id: this.lastID, message: 'Product created successfully' });
    }
  );
});

// Purchase routes
app.post('/api/purchases', authenticateToken, (req, res) => {
  const { invoice_no, party_id, items, total_amount, paid_amount, discount, tax_amount, purchase_date, due_date, notes } = req.body;
  
  db.run('BEGIN TRANSACTION');
  
  // Insert purchase
  db.run(`INSERT INTO purchases (invoice_no, party_id, total_amount, paid_amount, discount, tax_amount, purchase_date, due_date, notes, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [invoice_no, party_id, total_amount, paid_amount, discount, tax_amount, purchase_date, due_date, notes, req.user.id],
    function(err) {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: err.message });
      }
      
      const purchaseId = this.lastID;
      
      // Insert purchase items and update stock
      const itemPromises = items.map(item => {
        return new Promise((resolve, reject) => {
          // Insert purchase item
          db.run(`INSERT INTO purchase_items (purchase_id, product_id, quantity, rate, amount)
                  VALUES (?, ?, ?, ?, ?)`,
            [purchaseId, item.product_id, item.quantity, item.rate, item.amount],
            function(err) {
              if (err) return reject(err);
              
              // Update product stock
              db.run(`UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?`,
                [item.quantity, item.product_id],
                function(err) {
                  if (err) return reject(err);
                  resolve();
                }
              );
            }
          );
        });
      });
      
      Promise.all(itemPromises)
        .then(() => {
          // Update party ledger
          const pendingAmount = total_amount - paid_amount;
          if (pendingAmount > 0) {
            db.run(`INSERT INTO ledger (party_id, transaction_type, reference_type, reference_id, debit, balance, description, transaction_date)
                    VALUES (?, 'purchase', 'purchase', ?, ?, ?, ?, ?)`,
              [party_id, purchaseId, pendingAmount, pendingAmount, `Purchase Invoice: ${invoice_no}`, purchase_date],
              function(err) {
                if (err) {
                  db.run('ROLLBACK');
                  return res.status(500).json({ error: err.message });
                }
                
                // Update party balance
                db.run(`UPDATE parties SET balance = balance + ? WHERE id = ?`,
                  [pendingAmount, party_id],
                  function(err) {
                    if (err) {
                      db.run('ROLLBACK');
                      return res.status(500).json({ error: err.message });
                    }
                    
                    db.run('COMMIT');
                    res.json({ id: purchaseId, message: 'Purchase created successfully' });
                  }
                );
              }
            );
          } else {
            db.run('COMMIT');
            res.json({ id: purchaseId, message: 'Purchase created successfully' });
          }
        })
        .catch(err => {
          db.run('ROLLBACK');
          res.status(500).json({ error: err.message });
        });
    }
  );
});

// Reports routes
app.get('/api/reports/party-balance', authenticateToken, (req, res) => {
  db.all(`SELECT p.*, 
            COALESCE(SUM(l.debit), 0) as total_debit,
            COALESCE(SUM(l.credit), 0) as total_credit,
            p.balance as current_balance
          FROM parties p
          LEFT JOIN ledger l ON p.id = l.party_id
          GROUP BY p.id
          ORDER BY p.name`, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/api/reports/stock', authenticateToken, (req, res) => {
  db.all(`SELECT *, 
            CASE 
              WHEN stock_quantity <= min_stock_level THEN 'Low Stock'
              WHEN stock_quantity = 0 THEN 'Out of Stock'
              ELSE 'In Stock'
            END as stock_status
          FROM products 
          ORDER BY stock_quantity ASC`, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// Dashboard stats
app.get('/api/dashboard/stats', authenticateToken, (req, res) => {
  const today = moment().format('YYYY-MM-DD');
  const startOfMonth = moment().startOf('month').format('YYYY-MM-DD');
  
  const stats = {};
  
  // Total parties
  db.get('SELECT COUNT(*) as count FROM parties', (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    stats.total_parties = result.count;
    
    // Total products
    db.get('SELECT COUNT(*) as count FROM products', (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      stats.total_products = result.count;
      
      // Today's purchases
      db.get('SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as amount FROM purchases WHERE purchase_date = ?', [today], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        stats.today_purchases = { count: result.count, amount: result.amount };
        
        // Low stock products
        db.get('SELECT COUNT(*) as count FROM products WHERE stock_quantity <= min_stock_level', (err, result) => {
          if (err) return res.status(500).json({ error: err.message });
          stats.low_stock_products = result.count;
          
          res.json(stats);
        });
      });
    });
  });
});

// Initialize database and start server
initializeDatabase();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Access the application at: http://localhost:${PORT}`);
  console.log('Default login - Username: admin, Password: admin123');
});