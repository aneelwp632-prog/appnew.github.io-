// Global variables
let currentUser = null;
let authToken = null;
let currentSection = 'dashboard';
let parties = [];
let products = [];
let expenses = [];
let payments = [];
let activityLog = [];
let validationResults = null;
let currentAttachmentType = null;
let currentAttachmentId = null;
let purchaseItemCounter = 0;
let saleItemCounter = 0;
let challanItemCounter = 0;
let lastInvoiceData = null;

// API Configuration
const API_BASE = 'http://localhost:5000/api';

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    checkAuthToken();
    setupEventListeners();
    
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    const dateInputs = ['purchaseDate', 'saleDate', 'deliveryDate'];
    dateInputs.forEach(id => {
        const input = document.getElementById(id);
        if (input) input.value = today;
    });
});

// Check for existing auth token
function checkAuthToken() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        showMainApp();
    } else {
        showLoginModal();
    }
}

// Show login modal
function showLoginModal() {
    const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
    loginModal.show();
}

// Setup event listeners
function setupEventListeners() {
    // Login form
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    
    // Party form
    document.getElementById('addPartyForm').addEventListener('submit', handleAddParty);
    
    // Product form
    document.getElementById('addProductForm').addEventListener('submit', handleAddProduct);
    
    // Sales form
    document.getElementById('salesForm').addEventListener('submit', handleSales);
    
    // Challan form
    document.getElementById('challanForm').addEventListener('submit', handleChallan);
    
    // Sales form
    document.getElementById('salesForm').addEventListener('submit', handleSales);
    
    // Challan form
    document.getElementById('challanForm').addEventListener('submit', handleChallan);
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            showMainApp();
        } else {
            alert('Login failed: ' + data.error);
        }
    } catch (error) {
        alert('Login error: ' + error.message);
    }
}

// Show main application
function showMainApp() {
    document.getElementById('loginModal').style.display = 'none';
    document.getElementById('mainApp').classList.remove('hidden');
    
    // Update user info with role
    document.getElementById('userInfo').textContent = `Welcome, ${currentUser.username} (${currentUser.role.toUpperCase()})`;
    
    // Role-based access control
    applyRoleBasedAccess();
    
    // Load initial data
    loadDashboardData();
    loadParties();
    loadProducts();
}

// Logout
function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    location.reload();
}

// API request helper
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const config = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        },
        ...options
    };
    
    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.error || 'API request failed');
    }
    
    return data;
}

// Show section
function showSection(section) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(el => {
        el.classList.add('hidden');
    });
    
    // Show selected section
    document.getElementById(section + 'Section').classList.remove('hidden');
    
    // Update active nav link
    document.querySelectorAll('.sidebar .nav-link').forEach(el => {
        el.classList.remove('active');
    });
    event.target.classList.add('active');
    
    currentSection = section;
    
    // Load section-specific data
    switch(section) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'parties':
            loadParties();
            break;
        case 'products':
            loadProducts();
            break;
        case 'reports':
            loadReports();
            break;
        case 'sales':
            loadParties();
            loadProducts();
            break;
        case 'challan':
            loadParties();
            loadProducts();
            break;
        case 'sales':
            loadParties();
            loadProducts();
            break;
        case 'challan':
            loadParties();
            loadProducts();
            break;
    }
}

// Load dashboard data
async function loadDashboardData() {
    try {
        const stats = await apiRequest('/dashboard/stats');
        
        document.getElementById('totalParties').textContent = stats.total_parties;
        document.getElementById('totalProducts').textContent = stats.total_products;
        document.getElementById('todayPurchases').textContent = `₹${stats.today_purchases.amount.toFixed(2)}`;
        document.getElementById('todaySales').textContent = `₹${stats.today_sales.amount.toFixed(2)}`;
        // Update profit/loss summary
        if (stats.profit_loss) {
            document.getElementById('totalPurchases').textContent = stats.profit_loss.total_purchase.toFixed(2);
            document.getElementById('totalSales').textContent = stats.profit_loss.total_sale.toFixed(2);
            document.getElementById('netProfit').textContent = stats.profit_loss.profit.toFixed(2);
            const margin = stats.profit_loss.total_sale > 0 ? (stats.profit_loss.profit / stats.profit_loss.total_sale * 100).toFixed(2) : 0;
            document.getElementById('profitMargin').textContent = margin;
        }
        
        // Update profit/loss summary
        if (stats.profit_loss) {
            document.getElementById('totalPurchases').textContent = stats.profit_loss.total_purchase.toFixed(2);
            document.getElementById('totalSales').textContent = stats.profit_loss.total_sale.toFixed(2);
            document.getElementById('netProfit').textContent = stats.profit_loss.profit.toFixed(2);
            const margin = stats.profit_loss.total_sale > 0 ? (stats.profit_loss.profit / stats.profit_loss.total_sale * 100).toFixed(2) : 0;
            document.getElementById('profitMargin').textContent = margin;
        }
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// Load parties
async function loadParties() {
    try {
        parties = await apiRequest('/parties');
        displayParties();
        updateSupplierDropdown();
    updateCustomerDropdown();
    updatePartyDropdowns();
        updateCustomerDropdown();
        updatePartyDropdowns();
    } catch (error) {
        console.error('Error loading parties:', error);
    }
}

// Display parties in table
function displayParties() {
    const tbody = document.getElementById('partiesTableBody');
    tbody.innerHTML = '';
    
    parties.forEach(party => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${party.name}</td>
            <td><span class="badge bg-${party.type === 'supplier' ? 'primary' : 'success'}">${party.type}</span></td>
            <td>${party.contact_person || '-'}</td>
            <td>${party.phone || '-'}</td>
            <td>₹${party.balance.toFixed(2)}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="editParty(${party.id})">
                    <i class="fas fa-edit"></i>
                </button>
            </td>
        `;
    });
}

// Update supplier dropdown
function updateSupplierDropdown() {
    const dropdown = document.getElementById('supplierId');
    dropdown.innerHTML = '<option value="">Select Supplier</option>';
    
    parties.filter(p => p.type === 'supplier').forEach(supplier => {
        const option = document.createElement('option');
        option.value = supplier.id;
        option.textContent = supplier.name;
        dropdown.appendChild(option);
    });
}

// Update customer dropdown
function updateCustomerDropdown() {
    const dropdown = document.getElementById('customerId');
    if (dropdown) {
        dropdown.innerHTML = '<option value="">Select Customer</option>';
        
        parties.filter(p => p.type === 'customer').forEach(customer => {
            const option = document.createElement('option');
            option.value = customer.id;
            option.textContent = customer.name;
            dropdown.appendChild(option);
        });
    }
}

// Update all party dropdowns
function updatePartyDropdowns() {
    const challanDropdown = document.getElementById('challanPartyId');
    const ledgerDropdown = document.getElementById('ledgerPartySelect');
    
    [challanDropdown, ledgerDropdown].forEach(dropdown => {
        if (dropdown) {
            dropdown.innerHTML = '<option value="">Select Party</option>';
            
            parties.forEach(party => {
                const option = document.createElement('option');
                option.value = party.id;
                option.textContent = `${party.name} (${party.type})`;
                dropdown.appendChild(option);
            });
        }
    });
}

// Show add party modal
function showAddPartyModal() {
    const modal = new bootstrap.Modal(document.getElementById('addPartyModal'));
    modal.show();
}

// Handle add party
async function handleAddParty(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const partyData = Object.fromEntries(formData.entries());
    
    try {
        await apiRequest('/parties', {
            method: 'POST',
            body: JSON.stringify(partyData)
        });
        
        // Close modal and reload data
        bootstrap.Modal.getInstance(document.getElementById('addPartyModal')).hide();
        loadParties();
        e.target.reset();
        
        alert('Party added successfully!');
    } catch (error) {
        alert('Error adding party: ' + error.message);
    }
}

// Load products
async function loadProducts() {
    try {
        products = await apiRequest('/products');
        displayProducts();
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

// Display products in table
function displayProducts() {
    const tbody = document.getElementById('productsTableBody');
    tbody.innerHTML = '';
    
    products.forEach(product => {
        const row = tbody.insertRow();
        const stockStatus = product.stock_quantity <= product.min_stock_level ? 'text-danger' : '';
        
        row.innerHTML = `
            <td>${product.name}</td>
            <td>${product.code || '-'}</td>
            <td>${product.category || '-'}</td>
            <td class="${stockStatus}">${product.stock_quantity} ${product.unit}</td>
            <td>₹${product.purchase_price.toFixed(2)}</td>
            <td>₹${product.selling_price.toFixed(2)}</td>
            <td>
                <button class="btn btn-sm btn-outline-info" onclick="generateQRCode(${product.id})" title="Generate QR Code">
                    <i class="fas fa-qrcode"></i>
                </button>
            </td>
            <td>
                <span class="badge bg-secondary" id="fileCount_${product.id}">0 files</span>
                <button class="btn btn-sm btn-outline-primary ms-1" onclick="attachFiles('product', ${product.id})" title="Manage Files">
                    <i class="fas fa-paperclip"></i>
                </button>
            </td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="editProduct(${product.id})" title="Edit Product">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-outline-success ms-1" onclick="generateProductPDF(${product.id})" title="Generate PDF">
                    <i class="fas fa-file-pdf"></i>
                </button>
            </td>
        `;
    });
}

// Show add product modal
function showAddProductModal() {
    const modal = new bootstrap.Modal(document.getElementById('addProductModal'));
    modal.show();
}

// Handle add product
async function handleAddProduct(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const productData = Object.fromEntries(formData.entries());
    
    try {
        await apiRequest('/products', {
            method: 'POST',
            body: JSON.stringify(productData)
        });
        
        // Close modal and reload data
        bootstrap.Modal.getInstance(document.getElementById('addProductModal')).hide();
        loadProducts();
        e.target.reset();
        
        alert('Product added successfully!');
    } catch (error) {
        alert('Error adding product: ' + error.message);
    }
}

// Add purchase item row
function addPurchaseItem() {
    purchaseItemCounter++;
    const container = document.getElementById('purchaseItems');
    
    const itemDiv = document.createElement('div');
    itemDiv.className = 'row mb-2 purchase-item';
    itemDiv.id = `item_${purchaseItemCounter}`;
    
    itemDiv.innerHTML = `
        <div class="col-md-4">
            <select class="form-select product-select" name="product_id" required onchange="updateProductDetails(this)">
                <option value="">Select Product</option>
                ${products.map(p => `<option value="${p.id}" data-price="${p.purchase_price}">${p.name}</option>`).join('')}
            </select>
        </div>
        <div class="col-md-2">
            <input type="number" class="form-control quantity-input" name="quantity" placeholder="Qty" required onchange="calculateItemAmount(this)">
        </div>
        <div class="col-md-2">
            <input type="number" class="form-control rate-input" name="rate" placeholder="Rate" required onchange="calculateItemAmount(this)">
        </div>
        <div class="col-md-3">
            <input type="number" class="form-control amount-input" name="amount" placeholder="Amount" readonly>
        </div>
        <div class="col-md-1">
            <button type="button" class="btn btn-sm btn-outline-danger" onclick="removePurchaseItem('item_${purchaseItemCounter}')">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.appendChild(itemDiv);
}

// Remove purchase item
function removePurchaseItem(itemId) {
    document.getElementById(itemId).remove();
    calculateTotal();
}

// Update product details when product is selected
function updateProductDetails(select) {
    const option = select.selectedOptions[0];
    if (option && option.dataset.price) {
        const row = select.closest('.purchase-item');
        const rateInput = row.querySelector('.rate-input');
        rateInput.value = option.dataset.price;
        calculateItemAmount(rateInput);
    }
}

// Calculate item amount
function calculateItemAmount(input) {
    const row = input.closest('.purchase-item');
    const quantity = parseFloat(row.querySelector('.quantity-input').value) || 0;
    const rate = parseFloat(row.querySelector('.rate-input').value) || 0;
    const amount = quantity * rate;
    
    row.querySelector('.amount-input').value = amount.toFixed(2);
    calculateTotal();
}

// Add sale item row
function addSaleItem() {
    saleItemCounter++;
    const container = document.getElementById('saleItems');
    
    const itemDiv = document.createElement('div');
    itemDiv.className = 'row mb-2 sale-item';
    itemDiv.id = `sale_item_${saleItemCounter}`;
    
    itemDiv.innerHTML = `
        <div class="col-md-4">
            <select class="form-select product-select" name="product_id" required onchange="updateSaleProductDetails(this)">
                <option value="">Select Product</option>
                ${products.map(p => `<option value="${p.id}" data-price="${p.selling_price}" data-stock="${p.stock_quantity}">${p.name} (Stock: ${p.stock_quantity})</option>`).join('')}
            </select>
        </div>
        <div class="col-md-2">
            <input type="number" class="form-control quantity-input" name="quantity" placeholder="Qty" required onchange="calculateSaleItemAmount(this)">
        </div>
        <div class="col-md-2">
            <input type="number" class="form-control rate-input" name="rate" placeholder="Rate" required onchange="calculateSaleItemAmount(this)">
        </div>
        <div class="col-md-3">
            <input type="number" class="form-control amount-input" name="amount" placeholder="Amount" readonly>
        </div>
        <div class="col-md-1">
            <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeSaleItem('sale_item_${saleItemCounter}')">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.appendChild(itemDiv);
}

// Remove sale item
function removeSaleItem(itemId) {
    document.getElementById(itemId).remove();
    calculateSalesTotal();
}

// Update sale product details
function updateSaleProductDetails(select) {
    const option = select.selectedOptions[0];
    if (option && option.dataset.price) {
        const row = select.closest('.sale-item');
        const rateInput = row.querySelector('.rate-input');
        rateInput.value = option.dataset.price;
        calculateSaleItemAmount(rateInput);
    }
}

// Calculate sale item amount
function calculateSaleItemAmount(input) {
    const row = input.closest('.sale-item');
    const quantity = parseFloat(row.querySelector('.quantity-input').value) || 0;
    const rate = parseFloat(row.querySelector('.rate-input').value) || 0;
    const amount = quantity * rate;
    
    row.querySelector('.amount-input').value = amount.toFixed(2);
    calculateSalesTotal();
}

// Calculate sales total with GST
function calculateSalesTotal() {
    let subtotal = 0;
    
    document.querySelectorAll('.sale-item .amount-input').forEach(input => {
        subtotal += parseFloat(input.value) || 0;
    });
    
    const discount = parseFloat(document.getElementById('salesDiscount').value) || 0;
    const taxRate = parseFloat(document.getElementById('salesTaxRate').value) || 0;
    
    const taxableAmount = subtotal - discount;
    const taxAmount = (taxableAmount * taxRate) / 100;
    const total = taxableAmount + taxAmount;
    
    document.getElementById('salesSubtotal').textContent = subtotal.toFixed(2);
    document.getElementById('salesTaxAmount').value = taxAmount.toFixed(2);
    document.getElementById('salesTotalAmount').textContent = total.toFixed(2);
}

// Handle sales form submission
async function handleSales(e) {
    e.preventDefault();
    
    // Collect sale items
    const items = [];
    document.querySelectorAll('.sale-item').forEach(row => {
        const productId = row.querySelector('.product-select').value;
        const quantity = parseFloat(row.querySelector('.quantity-input').value);
        const rate = parseFloat(row.querySelector('.rate-input').value);
        const amount = parseFloat(row.querySelector('.amount-input').value);
        
        if (productId && quantity && rate) {
            items.push({
                product_id: parseInt(productId),
                quantity: quantity,
                rate: rate,
                amount: amount
            });
        }
    });
    
    if (items.length === 0) {
        alert('Please add at least one item');
        return;
    }
    
    const salesData = {
        invoice_no: document.getElementById('salesInvoiceNo').value,
        party_id: parseInt(document.getElementById('customerId').value),
        items: items,
        total_amount: parseFloat(document.getElementById('salesTotalAmount').textContent),
        paid_amount: parseFloat(document.getElementById('salesPaidAmount').value) || 0,
        discount: parseFloat(document.getElementById('salesDiscount').value) || 0,
        tax_amount: parseFloat(document.getElementById('salesTaxAmount').value) || 0,
        sale_date: document.getElementById('saleDate').value,
        notes: ''
    };
    
    try {
        const result = await apiRequest('/sales', {
            method: 'POST',
            body: JSON.stringify(salesData)
        });
        
        // Store invoice data for PDF generation
        lastInvoiceData = {
            ...salesData,
            id: result.id,
            invoice_id: result.invoice_id,
            customer: parties.find(p => p.id === salesData.party_id),
            items: items.map(item => ({
                ...item,
                product: products.find(p => p.id === item.product_id)
            }))
        };
        
        alert('Sale completed and invoice generated successfully!');
        
        // Reset form
        document.getElementById('salesForm').reset();
        document.getElementById('saleItems').innerHTML = '';
        document.getElementById('salesSubtotal').textContent = '0.00';
        document.getElementById('salesTotalAmount').textContent = '0.00';
        
        // Reload data
        loadDashboardData();
        loadProducts();
        
    } catch (error) {
        alert('Error saving sale: ' + error.message);
    }
}

// Add challan item row
function addChallanItem() {
    challanItemCounter++;
    const container = document.getElementById('challanItems');
    
    const itemDiv = document.createElement('div');
    itemDiv.className = 'row mb-2 challan-item';
    itemDiv.id = `challan_item_${challanItemCounter}`;
    
    itemDiv.innerHTML = `
        <div class="col-md-5">
            <select class="form-select product-select" name="product_id" required>
                <option value="">Select Product</option>
                ${products.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
            </select>
        </div>
        <div class="col-md-3">
            <input type="number" class="form-control quantity-input" name="quantity" placeholder="Quantity" required>
        </div>
        <div class="col-md-3">
            <input type="text" class="form-control" name="remarks" placeholder="Remarks">
        </div>
        <div class="col-md-1">
            <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeChallanItem('challan_item_${challanItemCounter}')">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.appendChild(itemDiv);
}

// Remove challan item
function removeChallanItem(itemId) {
    document.getElementById(itemId).remove();
}

// Handle challan form submission
async function handleChallan(e) {
    e.preventDefault();
    
    // Collect challan items
    const items = [];
    document.querySelectorAll('.challan-item').forEach(row => {
        const productId = row.querySelector('.product-select').value;
        const quantity = parseFloat(row.querySelector('.quantity-input').value);
        const remarks = row.querySelector('input[name="remarks"]').value;
        
        if (productId && quantity) {
            items.push({
                product_id: parseInt(productId),
                quantity: quantity,
                remarks: remarks
            });
        }
    });
    
    if (items.length === 0) {
        alert('Please add at least one item');
        return;
    }
    
    const challanData = {
        challan_no: document.getElementById('challanNo').value,
        party_id: parseInt(document.getElementById('challanPartyId').value),
        delivery_date: document.getElementById('deliveryDate').value,
        delivery_address: document.getElementById('deliveryAddress').value,
        transport_details: document.getElementById('transportDetails').value,
        items: items
    };
    
    try {
        await apiRequest('/challan', {
            method: 'POST',
            body: JSON.stringify(challanData)
        });
        
        alert('Delivery challan created successfully!');
        
        // Reset form
        document.getElementById('challanForm').reset();
        document.getElementById('challanItems').innerHTML = '';
        
    } catch (error) {
        alert('Error creating challan: ' + error.message);
    }
}

// Calculate total with GST
function calculateTotal() {
    let subtotal = 0;
    
    document.querySelectorAll('.amount-input').forEach(input => {
        subtotal += parseFloat(input.value) || 0;
    });
    
    const discount = parseFloat(document.getElementById('discount').value) || 0;
    const taxRate = parseFloat(document.getElementById('taxRate').value) || 0;
    
    const taxableAmount = subtotal - discount;
    const taxAmount = (taxableAmount * taxRate) / 100;
    const total = taxableAmount + taxAmount;
    
    document.getElementById('subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('taxAmount').value = taxAmount.toFixed(2);
    document.getElementById('totalAmount').textContent = total.toFixed(2);
}

// Handle purchase form submission
async function handlePurchase(e) {
    e.preventDefault();
    
    // Collect purchase items
    const items = [];
    document.querySelectorAll('.purchase-item').forEach(row => {
        const productId = row.querySelector('.product-select').value;
        const quantity = parseFloat(row.querySelector('.quantity-input').value);
        const rate = parseFloat(row.querySelector('.rate-input').value);
        const amount = parseFloat(row.querySelector('.amount-input').value);
        
        if (productId && quantity && rate) {
            items.push({
                product_id: parseInt(productId),
                quantity: quantity,
                rate: rate,
                amount: amount
            });
        }
    });
    
    if (items.length === 0) {
        alert('Please add at least one item');
        return;
    }
    
    const purchaseData = {
        invoice_no: document.getElementById('invoiceNo').value,
        party_id: parseInt(document.getElementById('supplierId').value),
        items: items,
        total_amount: parseFloat(document.getElementById('totalAmount').textContent),
        paid_amount: parseFloat(document.getElementById('paidAmount').value) || 0,
        discount: parseFloat(document.getElementById('discount').value) || 0,
        tax_amount: parseFloat(document.getElementById('taxAmount').value) || 0,
        purchase_date: document.getElementById('purchaseDate').value,
        notes: ''
    };
    
    try {
        await apiRequest('/purchases', {
            method: 'POST',
            body: JSON.stringify(purchaseData)
        });
        
        alert('Purchase saved successfully!');
        
        // Reset form
        document.getElementById('purchaseForm').reset();
        document.getElementById('purchaseItems').innerHTML = '';
        document.getElementById('subtotal').textContent = '0.00';
        document.getElementById('totalAmount').textContent = '0.00';
        
        // Reload data
        loadDashboardData();
        loadProducts();
        
    } catch (error) {
        alert('Error saving purchase: ' + error.message);
    }
}

// Load enhanced reports
async function loadReports() {
    try {
        // Load party balance report
        const partyBalances = await apiRequest('/reports/party-balance');
        displayPartyBalanceReport(partyBalances);
        
        // Load stock report
        const stockReport = await apiRequest('/reports/stock');
        displayStockReport(stockReport);
        
        // Load profit/loss report
        const profitLossReport = await apiRequest('/reports/profit-loss');
        displayProfitLossReport(profitLossReport);
        
    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

// Display profit/loss report
function displayProfitLossReport(data) {
    document.getElementById('reportNetProfit').textContent = data.net_profit.toFixed(2);
    document.getElementById('reportTotalSales').textContent = data.total_sales.toFixed(2);
    document.getElementById('reportTotalPurchases').textContent = data.total_purchases.toFixed(2);
}

// Load party ledger
async function loadPartyLedger() {
    const partyId = document.getElementById('ledgerPartySelect').value;
    
    if (!partyId) {
        document.getElementById('partyLedgerBody').innerHTML = `
            <tr><td colspan="5" class="text-center text-muted">Select a party to view ledger</td></tr>
        `;
        return;
    }
    
    try {
        const ledgerEntries = await apiRequest(`/party-ledger/${partyId}`);
        displayPartyLedger(ledgerEntries);
    } catch (error) {
        console.error('Error loading party ledger:', error);
    }
}

// Display party ledger
function displayPartyLedger(entries) {
    const tbody = document.getElementById('partyLedgerBody');
    tbody.innerHTML = '';
    
    if (entries.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No transactions found</td></tr>';
        return;
    }
    
    let runningBalance = 0;
    
    entries.forEach(entry => {
        runningBalance += entry.debit - entry.credit;
        const row = tbody.insertRow();
        
        row.innerHTML = `
            <td>${new Date(entry.transaction_date).toLocaleDateString()}</td>
            <td>${entry.description}</td>
            <td class="text-danger">${entry.debit > 0 ? '₹' + entry.debit.toFixed(2) : '-'}</td>
            <td class="text-success">${entry.credit > 0 ? '₹' + entry.credit.toFixed(2) : '-'}</td>
            <td class="${runningBalance >= 0 ? 'text-danger' : 'text-success'}">₹${Math.abs(runningBalance).toFixed(2)} ${runningBalance >= 0 ? 'Dr' : 'Cr'}</td>
        `;
    });
}

// Display party balance report
function displayPartyBalanceReport(data) {
    const tbody = document.getElementById('partyBalanceReportBody');
    tbody.innerHTML = '';
    
    data.forEach(party => {
        const row = tbody.insertRow();
        const balanceClass = party.current_balance > 0 ? 'text-danger' : party.current_balance < 0 ? 'text-success' : '';
        
        row.innerHTML = `
            <td>${party.name}</td>
            <td><span class="badge bg-${party.type === 'supplier' ? 'primary' : 'success'}">${party.type}</span></td>
            <td class="${balanceClass}">₹${party.current_balance.toFixed(2)}</td>
        `;
    });
}

// Display stock report
function displayStockReport(data) {
    const tbody = document.getElementById('stockReportBody');
    tbody.innerHTML = '';
    
    data.forEach(product => {
        const row = tbody.insertRow();
        let statusClass = 'bg-success';
        let statusText = 'In Stock';
        
        if (product.stock_quantity === 0) {
            statusClass = 'bg-danger';
            statusText = 'Out of Stock';
        } else if (product.stock_quantity <= product.min_stock_level) {
            statusClass = 'bg-warning';
            statusText = 'Low Stock';
        }
        
        row.innerHTML = `
            <td>${product.name}</td>
            <td>${product.stock_quantity} ${product.unit}</td>
            <td><span class="badge ${statusClass}">${statusText}</span></td>
        `;
    });
}

// Generate Invoice PDF
function generateInvoicePDF() {
    if (!lastInvoiceData) {
        alert('No invoice data available. Please create a sale first.');
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Company Header
    doc.setFontSize(20);
    doc.text('INVOICE', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text('Business Management System', 20, 40);
    doc.text(`Invoice No: ${lastInvoiceData.invoice_no}`, 20, 50);
    doc.text(`Date: ${lastInvoiceData.sale_date}`, 20, 60);
    
    // Customer Details
    doc.text('Bill To:', 20, 80);
    doc.text(lastInvoiceData.customer.name, 20, 90);
    if (lastInvoiceData.customer.address) {
        doc.text(lastInvoiceData.customer.address, 20, 100);
    }
    
    // Items Table Header
    let y = 120;
    doc.text('Product', 20, y);
    doc.text('Qty', 80, y);
    doc.text('Rate', 110, y);
    doc.text('Amount', 150, y);
    
    // Items
    y += 10;
    lastInvoiceData.items.forEach(item => {
        doc.text(item.product.name, 20, y);
        doc.text(item.quantity.toString(), 80, y);
        doc.text(`₹${item.rate.toFixed(2)}`, 110, y);
        doc.text(`₹${item.amount.toFixed(2)}`, 150, y);
        y += 10;
    });
    
    // Totals
    y += 10;
    const subtotal = lastInvoiceData.items.reduce((sum, item) => sum + item.amount, 0);
    doc.text(`Subtotal: ₹${subtotal.toFixed(2)}`, 130, y);
    y += 10;
    doc.text(`Discount: ₹${lastInvoiceData.discount.toFixed(2)}`, 130, y);
    y += 10;
    doc.text(`Tax: ₹${lastInvoiceData.tax_amount.toFixed(2)}`, 130, y);
    y += 10;
    doc.setFontSize(14);
    doc.text(`Total: ₹${lastInvoiceData.total_amount.toFixed(2)}`, 130, y);
    
    // Save PDF
    doc.save(`Invoice_${lastInvoiceData.invoice_no}.pdf`);
}

// Generate Challan PDF
function generateChallanPDF() {
    alert('Challan PDF generation feature will be implemented soon!');
}

// Auto-generate invoice numbers
function generateInvoiceNumber(type = 'INV') {
    const date = new Date();
    const dateStr = date.getFullYear().toString().substr(-2) + 
                   String(date.getMonth() + 1).padStart(2, '0') + 
                   String(date.getDate()).padStart(2, '0');
    const time = String(date.getHours()).padStart(2, '0') + 
                String(date.getMinutes()).padStart(2, '0');
    return `${type}${dateStr}${time}`;
}

// Auto-fill invoice numbers
setTimeout(() => {
    const invoiceNoInput = document.getElementById('invoiceNo');
    const salesInvoiceNoInput = document.getElementById('salesInvoiceNo');
    const challanNoInput = document.getElementById('challanNo');
    
    if (invoiceNoInput && !invoiceNoInput.value) {
        invoiceNoInput.value = generateInvoiceNumber('PUR');
    }
    if (salesInvoiceNoInput && !salesInvoiceNoInput.value) {
        salesInvoiceNoInput.value = generateInvoiceNumber('INV');
    }
    if (challanNoInput && !challanNoInput.value) {
        challanNoInput.value = generateInvoiceNumber('CH');
    }
}, 2000);

// Generate Product PDF
function generateProductPDF(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) {
        alert('Product not found');
        return;
    }
    
    const { jsPDF } = window.jsPDF || window.jspdf?.jsPDF;
    if (!jsPDF) {
        alert('PDF library not loaded. Please refresh the page.');
        return;
    }
    
    const doc = new jsPDF();
    
    // Header with orange theme
    doc.setFillColor(255, 107, 53);
    doc.rect(0, 0, 210, 25, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('PRODUCT INFORMATION', 105, 16, { align: 'center' });
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
    
    // Product details
    let y = 40;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Product Details', 20, y);
    
    y += 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    
    const details = [
        ['Product Name:', product.name],
        ['Product Code:', product.code || 'N/A'],
        ['Category:', product.category || 'N/A'],
        ['Unit:', product.unit],
        ['Purchase Price:', `₹${product.purchase_price.toFixed(2)}`],
        ['Selling Price:', `₹${product.selling_price.toFixed(2)}`],
        ['Current Stock:', `${product.stock_quantity} ${product.unit}`],
        ['Min Stock Level:', `${product.min_stock_level} ${product.unit}`],
        ['Stock Status:', product.stock_quantity <= product.min_stock_level ? 'Low Stock' : 'In Stock']
    ];
    
    details.forEach(([label, value]) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 20, y);
        doc.setFont('helvetica', 'normal');
        doc.text(String(value), 80, y);
        y += 8;
    });
    
    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('Generated by Business Management System', 105, 280, { align: 'center' });
    
    doc.save(`Product_${product.name.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf`);
    showSuccess('Product PDF generated successfully!');
}

// Generate Expense PDF
function generateExpensePDF(expenseId) {
    const expense = expenses.find(e => e.id === expenseId);
    if (!expense) {
        alert('Expense not found');
        return;
    }
    
    const { jsPDF } = window.jsPDF || window.jspdf?.jsPDF;
    if (!jsPDF) {
        alert('PDF library not loaded. Please refresh the page.');
        return;
    }
    
    const doc = new jsPDF();
    
    // Header with orange theme
    doc.setFillColor(255, 107, 53);
    doc.rect(0, 0, 210, 25, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('EXPENSE RECEIPT', 105, 16, { align: 'center' });
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
    
    // Expense details
    let y = 40;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Expense Details', 20, y);
    
    y += 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    
    const details = [
        ['Date:', new Date(expense.expense_date).toLocaleDateString()],
        ['Category:', expense.category],
        ['Description:', expense.description],
        ['Amount:', `₹${expense.amount.toFixed(2)}`],
        ['Payment Method:', expense.payment_method || 'N/A'],
        ['Reference No:', expense.reference_no || 'N/A']
    ];
    
    details.forEach(([label, value]) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 20, y);
        doc.setFont('helvetica', 'normal');
        doc.text(String(value), 70, y);
        y += 8;
    });
    
    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('Generated by Business Management System', 105, 280, { align: 'center' });
    
    doc.save(`Expense_${expense.category}_${Date.now()}.pdf`);
    showSuccess('Expense PDF generated successfully!');
}

// Enhanced form validation
function validateForm(formId) {
    const form = document.getElementById(formId);
    if (!form) return true;
    
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            field.classList.add('validation-error');
            isValid = false;
        } else {
            field.classList.remove('validation-error');
        }
    });
    
    return isValid;
}

// Show loading spinner
function showLoading(text = 'Loading...') {
    const existingLoader = document.getElementById('loadingSpinner');
    if (existingLoader) existingLoader.remove();
    
    const loadingDiv = document.createElement('div');
    loadingDiv.id = 'loadingSpinner';
    loadingDiv.className = 'position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center';
    loadingDiv.style.backgroundColor = 'rgba(0,0,0,0.5)';
    loadingDiv.style.zIndex = '9999';
    loadingDiv.innerHTML = `
        <div class="card p-4 text-center">
            <div class="spinner-border text-primary mb-3" role="status"></div>
            <p class="mb-0">${text}</p>
        </div>
    `;
    document.body.appendChild(loadingDiv);
}

// Hide loading spinner
function hideLoading() {
    const loadingDiv = document.getElementById('loadingSpinner');
    if (loadingDiv) {
        loadingDiv.remove();
    }
}

// Enhanced error handling
function handleError(error, context = '') {
    console.error(`Error in ${context}:`, error);
    hideLoading();
    
    const errorMessage = error.message || 'An unexpected error occurred';
    
    // Show user-friendly error message
    const alertId = 'errorAlert_' + Date.now();
    const alertDiv = document.createElement('div');
    alertDiv.id = alertId;
    alertDiv.className = 'alert alert-danger alert-dismissible fade show position-fixed';
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '9999';
    alertDiv.style.maxWidth = '400px';
    alertDiv.innerHTML = `
        <strong>Error:</strong> ${errorMessage}
        <button type="button" class="btn-close" onclick="document.getElementById('${alertId}').remove()"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (document.getElementById(alertId)) {
            document.getElementById(alertId).remove();
        }
    }, 5000);
}

// Show success message
function showSuccess(message) {
    const alertId = 'successAlert_' + Date.now();
    const alertDiv = document.createElement('div');
    alertDiv.id = alertId;
    alertDiv.className = 'alert alert-success alert-dismissible fade show position-fixed';
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '9999';
    alertDiv.style.maxWidth = '400px';
    alertDiv.innerHTML = `
        <strong>Success:</strong> ${message}
        <button type="button" class="btn-close" onclick="document.getElementById('${alertId}').remove()"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        if (document.getElementById(alertId)) {
            document.getElementById(alertId).remove();
        }
    }, 3000);
}

// Delete expense with confirmation
function deleteExpense(expenseId) {
    if (confirm('Are you sure you want to delete this expense? This action cannot be undone.')) {
        // In a real implementation, this would call an API
        expenses = expenses.filter(e => e.id !== expenseId);
        displayExpenses();
        updateExpenseCategories();
        loadDashboardData();
        showSuccess('Expense deleted successfully!');
    }
}

// Enhanced data loading with error handling
async function safeApiRequest(endpoint, options = {}) {
    try {
        return await apiRequest(endpoint, options);
    } catch (error) {
        handleError(error, `API Request to ${endpoint}`);
        throw error;
    }
}

// Load expenses
async function loadExpenses() {
    try {
        expenses = await apiRequest('/expenses');
        displayExpenses();
        updateExpenseCategories();
    } catch (error) {
        console.error('Error loading expenses:', error);
    }
}

// Display expenses
function displayExpenses() {
    const tbody = document.getElementById('expensesTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    expenses.forEach(expense => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${new Date(expense.expense_date).toLocaleDateString()}</td>
            <td><span class="badge bg-primary">${expense.category}</span></td>
            <td>${expense.description}</td>
            <td>₹${expense.amount.toFixed(2)}</td>
            <td>${expense.reference_no || '-'}</td>
            <td>
                <span class="badge bg-secondary" id="expenseFileCount_${expense.id}">0 files</span>
                <button class="btn btn-sm btn-outline-primary ms-1" onclick="attachFiles('expense', ${expense.id})" title="Manage Files">
                    <i class="fas fa-paperclip"></i>
                </button>
            </td>
            <td>
                <button class="btn btn-sm btn-outline-success me-1" onclick="generateExpensePDF(${expense.id})" title="Generate PDF">
                    <i class="fas fa-file-pdf"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteExpense(${expense.id})" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
    });
}

// Update expense categories
function updateExpenseCategories() {
    const categories = {
        rent: 0,
        salary: 0,
        transport: 0,
        other: 0
    };
    
    expenses.forEach(expense => {
        if (categories.hasOwnProperty(expense.category)) {
            categories[expense.category] += expense.amount;
        } else {
            categories.other += expense.amount;
        }
    });
    
    if (document.getElementById('rentExpenses')) {
        document.getElementById('rentExpenses').textContent = `₹${categories.rent.toFixed(2)}`;
        document.getElementById('salaryExpenses').textContent = `₹${categories.salary.toFixed(2)}`;
        document.getElementById('transportExpenses').textContent = `₹${categories.transport.toFixed(2)}`;
        document.getElementById('otherExpenses').textContent = `₹${categories.other.toFixed(2)}`;
    }
}

// Show add expense modal
function showAddExpenseModal() {
    const today = new Date().toISOString().split('T')[0];
    document.querySelector('#addExpenseForm input[name="expense_date"]').value = today;
    
    const modal = new bootstrap.Modal(document.getElementById('addExpenseModal'));
    modal.show();
}

// Handle add expense
async function handleAddExpense(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const expenseData = Object.fromEntries(formData.entries());
    
    try {
        await apiRequest('/expenses', {
            method: 'POST',
            body: JSON.stringify(expenseData)
        });
        
        // Close modal and reload data
        bootstrap.Modal.getInstance(document.getElementById('addExpenseModal')).hide();
        loadExpenses();
        loadDashboardData();
        e.target.reset();
        
        alert('Expense added successfully!');
    } catch (error) {
        alert('Error adding expense: ' + error.message);
    }
}

// Load payments
async function loadPayments() {
    try {
        payments = await apiRequest('/payments');
        displayPayments();
    } catch (error) {
        console.error('Error loading payments:', error);
    }
}

// Display payments
function displayPayments() {
    const tbody = document.getElementById('paymentsTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    payments.slice(-10).reverse().forEach(payment => {
        const party = parties.find(p => p.id === payment.party_id);
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${new Date(payment.payment_date).toLocaleDateString()}</td>
            <td>${party ? party.name : 'Unknown'}</td>
            <td>₹${payment.amount.toFixed(2)}</td>
            <td><span class="badge bg-info">${payment.payment_method}</span></td>
            <td>${payment.reference_no || '-'}</td>
        `;
    });
}

// Load overdue payments
async function loadOverduePayments() {
    try {
        const overdueData = await apiRequest('/overdue-payments');
        displayOverduePayments(overdueData);
    } catch (error) {
        console.error('Error loading overdue payments:', error);
    }
}

// Display overdue payments
function displayOverduePayments(overdueData) {
    const tbody = document.getElementById('overdueTableBody');
    const alert = document.getElementById('overdueAlert');
    
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (overdueData.length > 0) {
        alert.style.display = 'block';
        const totalOverdue = overdueData.reduce((sum, item) => sum + item.pending_amount, 0);
        document.getElementById('overdueMessage').textContent = 
            `You have ${overdueData.length} overdue payments totaling ₹${totalOverdue.toFixed(2)}`;
        
        overdueData.forEach(item => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${item.party_name}</td>
                <td class="text-danger">₹${item.pending_amount.toFixed(2)}</td>
                <td><span class="badge bg-warning">${item.days_overdue} days</span></td>
            `;
        });
    } else {
        alert.style.display = 'none';
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No overdue payments</td></tr>';
    }
}

// Show add payment modal
function showAddPaymentModal() {
    const today = new Date().toISOString().split('T')[0];
    document.querySelector('#addPaymentForm input[name="payment_date"]').value = today;
    
    // Populate customer dropdown
    const dropdown = document.querySelector('#addPaymentForm select[name="party_id"]');
    dropdown.innerHTML = '<option value="">Select Customer</option>';
    
    parties.filter(p => p.type === 'customer').forEach(customer => {
        const option = document.createElement('option');
        option.value = customer.id;
        option.textContent = customer.name;
        dropdown.appendChild(option);
    });
    
    const modal = new bootstrap.Modal(document.getElementById('addPaymentModal'));
    modal.show();
}

// Handle add payment
async function handleAddPayment(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const paymentData = Object.fromEntries(formData.entries());
    
    try {
        await apiRequest('/payments', {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
        
        // Close modal and reload data
        bootstrap.Modal.getInstance(document.getElementById('addPaymentModal')).hide();
        loadPayments();
        loadOverduePayments();
        loadDashboardData();
        e.target.reset();
        
        alert('Payment recorded successfully!');
    } catch (error) {
        alert('Error recording payment: ' + error.message);
    }
}

// Load activity log
async function loadActivityLog() {
    try {
        activityLog = await apiRequest('/activity-log');
        displayActivityLog();
    } catch (error) {
        console.error('Error loading activity log:', error);
    }
}

// Display activity log
function displayActivityLog() {
    const tbody = document.getElementById('activityTableBody');
    if (!tbody) return;
    
    const filter = document.getElementById('activityFilter')?.value || 'all';
    
    tbody.innerHTML = '';
    
    let filteredLog = activityLog;
    if (filter !== 'all') {
        filteredLog = activityLog.filter(log => log.entity === filter);
    }
    
    filteredLog.slice(-50).reverse().forEach(log => {
        const user = database?.users?.find(u => u.id === log.user_id) || { username: 'System' };
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${new Date(log.timestamp).toLocaleString()}</td>
            <td><span class="badge bg-secondary">${user.username}</span></td>
            <td><span class="badge bg-primary">${log.action}</span></td>
            <td><span class="badge bg-info">${log.entity}</span></td>
            <td>${log.description}</td>
        `;
    });
}

// Load analytics
function loadAnalytics() {
    // This would typically call APIs for chart data
    // For now, we'll show placeholder content
    console.log('Loading analytics...');
}

// Generate QR Code for product
function generateQRCode(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    // In a real implementation, you'd use a QR code library
    // For demo, we'll show a placeholder
    const qrContainer = document.getElementById('qrCodeContainer');
    qrContainer.innerHTML = `
        <div class="bg-light p-4 border" style="width: 200px; height: 200px; margin: 0 auto; display: flex; align-items: center; justify-content: center;">
            <div class="text-center">
                <i class="fas fa-qrcode fa-4x mb-2"></i>
                <br>
                <small>QR Code for<br>${product.name}</small>
            </div>
        </div>
    `;
    
    const modal = new bootstrap.Modal(document.getElementById('qrCodeModal'));
    modal.show();
}

// Download QR Code
function downloadQR() {
    alert('QR Code download functionality will be implemented with a QR code library!');
}

// System Validation Functions
async function runSystemValidation() {
    const progressCard = document.getElementById('validationProgress');
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');
    
    // Show progress
    progressCard.style.display = 'block';
    progressBar.style.width = '0%';
    progressText.textContent = 'Starting validation...';
    
    try {
        // Simulate validation progress
        updateProgress(20, 'Validating parties...');
        await new Promise(resolve => setTimeout(resolve, 500));
        
        updateProgress(40, 'Checking product data...');
        await new Promise(resolve => setTimeout(resolve, 500));
        
        updateProgress(60, 'Analyzing stock levels...');
        await new Promise(resolve => setTimeout(resolve, 500));
        
        updateProgress(80, 'Reviewing invoices and payments...');
        await new Promise(resolve => setTimeout(resolve, 500));
        
        updateProgress(100, 'Generating report...');
        
        // Get validation results from server
        validationResults = await apiRequest('/system-validation');
        
        // Display results
        displayValidationResults(validationResults);
        
        // Hide progress after completion
        setTimeout(() => {
            progressCard.style.display = 'none';
        }, 1000);
        
    } catch (error) {
        console.error('Validation error:', error);
        progressText.textContent = 'Validation failed: ' + error.message;
    }
}

function updateProgress(percentage, text) {
    document.getElementById('progressBar').style.width = percentage + '%';
    document.getElementById('progressText').textContent = text;
}

function displayValidationResults(results) {
    // Update summary cards
    document.getElementById('totalErrors').textContent = results.total_issues;
    document.getElementById('partyErrors').textContent = results.party_errors;
    document.getElementById('stockErrors').textContent = results.stock_errors;
    document.getElementById('invoiceErrors').textContent = results.invoice_errors;
    
    // Display critical issues
    const criticalContainer = document.getElementById('criticalIssues');
    if (results.issues.length === 0) {
        criticalContainer.innerHTML = '<p class="text-success"><i class="fas fa-check-circle me-2"></i>No critical issues found!</p>';
    } else {
        criticalContainer.innerHTML = results.issues.slice(0, 5).map(issue => `
            <div class="alert alert-danger">
                <strong>${issue.entity} #${issue.record_id}:</strong> ${issue.description}
            </div>
        `).join('');
    }
    
    // Display warnings
    const warningContainer = document.getElementById('warningIssues');
    if (results.warnings.length === 0) {
        warningContainer.innerHTML = '<p class="text-success"><i class="fas fa-check-circle me-2"></i>No warnings found!</p>';
    } else {
        warningContainer.innerHTML = results.warnings.slice(0, 5).map(warning => `
            <div class="alert alert-warning">
                <strong>${warning.entity} #${warning.record_id}:</strong> ${warning.description}
            </div>
        `).join('');
    }
    
    // Display detailed report
    const reportBody = document.getElementById('validationReportBody');
    reportBody.innerHTML = '';
    
    [...results.issues, ...results.warnings].forEach(item => {
        const row = reportBody.insertRow();
        const severityBadge = item.severity === 'critical' ? 'bg-danger' : 'bg-warning';
        
        row.innerHTML = `
            <td><span class="badge bg-info">${item.type}</span></td>
            <td><span class="badge ${severityBadge}">${item.severity}</span></td>
            <td>${item.description}</td>
            <td>${item.record_id}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="fixIssue('${item.type}', ${item.record_id})">
                    <i class="fas fa-wrench"></i> Fix
                </button>
            </td>
        `;
    });
}

function fixIssue(type, recordId) {
    // Navigate to the appropriate section to fix the issue
    switch(type) {
        case 'party':
            showSection('parties');
            break;
        case 'product':
        case 'stock':
            showSection('products');
            break;
        case 'purchase':
            showSection('purchases');
            break;
        case 'invoice':
            showSection('sales');
            break;
        default:
            alert(`Please check ${type} with ID ${recordId}`);
    }
}

// Advanced PDF Generation Functions
function generateAdvancedInvoicePDF() {
    if (!lastInvoiceData) {
        alert('No invoice data available. Please create a sale first.');
        return;
    }
    
    generateProfessionalPDF('invoice', lastInvoiceData);
}

function generatePurchasePDF() {
    // Get current purchase data
    const purchaseData = {
        invoice_no: document.getElementById('invoiceNo').value,
        supplier: parties.find(p => p.id === parseInt(document.getElementById('supplierId').value)),
        purchase_date: document.getElementById('purchaseDate').value,
        items: [],
        total_amount: parseFloat(document.getElementById('totalAmount').textContent)
    };
    
    // Collect items
    document.querySelectorAll('.purchase-item').forEach(row => {
        const productId = row.querySelector('.product-select').value;
        const quantity = parseFloat(row.querySelector('.quantity-input').value);
        const rate = parseFloat(row.querySelector('.rate-input').value);
        const amount = parseFloat(row.querySelector('.amount-input').value);
        
        if (productId && quantity && rate) {
            const product = products.find(p => p.id === parseInt(productId));
            purchaseData.items.push({ product, quantity, rate, amount });
        }
    });
    
    generateProfessionalPDF('purchase', purchaseData);
}

function generateAdvancedChallanPDF() {
    // Get current challan data
    const challanData = {
        challan_no: document.getElementById('challanNo').value,
        party: parties.find(p => p.id === parseInt(document.getElementById('challanPartyId').value)),
        delivery_date: document.getElementById('deliveryDate').value,
        delivery_address: document.getElementById('deliveryAddress').value,
        transport_details: document.getElementById('transportDetails').value,
        items: []
    };
    
    // Collect items
    document.querySelectorAll('.challan-item').forEach(row => {
        const productId = row.querySelector('.product-select').value;
        const quantity = parseFloat(row.querySelector('.quantity-input').value);
        const remarks = row.querySelector('input[name="remarks"]').value;
        
        if (productId && quantity) {
            const product = products.find(p => p.id === parseInt(productId));
            challanData.items.push({ product, quantity, remarks });
        }
    });
    
    generateProfessionalPDF('challan', challanData);
}

function generateProfessionalPDF(type, data) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Company header with orange theme
    doc.setFillColor(255, 107, 53); // Orange color
    doc.rect(0, 0, 210, 25, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    
    const title = type === 'invoice' ? 'INVOICE' : type === 'purchase' ? 'PURCHASE ORDER' : 'DELIVERY CHALLAN';
    doc.text(title, 105, 16, { align: 'center' });
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
    
    // Company details
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Business Management System', 20, 35);
    doc.setFont('helvetica', 'normal');
    doc.text('Complete Business Solution', 20, 42);
    doc.text('Email: info@businesssystem.com', 20, 49);
    
    // Document details
    const docNumber = type === 'invoice' ? data.invoice_no : 
                     type === 'purchase' ? data.invoice_no : data.challan_no;
    const docDate = type === 'invoice' ? data.sale_date : 
                   type === 'purchase' ? data.purchase_date : data.delivery_date;
    
    doc.setFont('helvetica', 'bold');
    doc.text(`${title} #: ${docNumber}`, 140, 35);
    doc.text(`Date: ${docDate}`, 140, 42);
    
    // Party details
    const party = type === 'invoice' ? data.customer : 
                 type === 'purchase' ? data.supplier : data.party;
    
    doc.setFont('helvetica', 'bold');
    const partyLabel = type === 'purchase' ? 'Supplier:' : 'Customer:';
    doc.text(partyLabel, 20, 65);
    doc.setFont('helvetica', 'normal');
    doc.text(party ? party.name : 'N/A', 20, 72);
    if (party && party.address) {
        doc.text(party.address, 20, 79);
    }
    
    // Items table
    let y = 95;
    
    // Table headers with orange background
    doc.setFillColor(255, 107, 53);
    doc.rect(20, y, 170, 8, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('Product', 25, y + 5);
    doc.text('Qty', 100, y + 5);
    if (type !== 'challan') {
        doc.text('Rate', 125, y + 5);
        doc.text('Amount', 155, y + 5);
    } else {
        doc.text('Remarks', 125, y + 5);
    }
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    
    y += 12;
    
    // Items
    if (data.items && data.items.length > 0) {
        data.items.forEach(item => {
            doc.text(item.product ? item.product.name : 'N/A', 25, y);
            doc.text(item.quantity.toString(), 100, y);
            
            if (type !== 'challan') {
                doc.text(`₹${item.rate.toFixed(2)}`, 125, y);
                doc.text(`₹${item.amount.toFixed(2)}`, 155, y);
            } else {
                doc.text(item.remarks || '-', 125, y);
            }
            
            y += 8;
        });
    }
    
    // Totals (for invoice and purchase)
    if (type !== 'challan' && data.total_amount) {
        y += 10;
        doc.setFont('helvetica', 'bold');
        doc.text(`Total Amount: ₹${data.total_amount.toFixed(2)}`, 155, y, { align: 'right' });
    }
    
    // Special handling for challan
    if (type === 'challan') {
        y += 10;
        if (data.delivery_address) {
            doc.setFont('helvetica', 'bold');
            doc.text('Delivery Address:', 20, y);
            doc.setFont('helvetica', 'normal');
            doc.text(data.delivery_address, 20, y + 7);
            y += 14;
        }
        
        if (data.transport_details) {
            doc.setFont('helvetica', 'bold');
            doc.text('Transport Details:', 20, y);
            doc.setFont('helvetica', 'normal');
            doc.text(data.transport_details, 20, y + 7);
        }
    }
    
    // Footer
    y = 280;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.text('Generated by Business Management System', 105, y, { align: 'center' });
    
    // Download PDF
    const filename = `${title.replace(' ', '_')}_${docNumber}_${new Date().getTime()}.pdf`;
    doc.save(filename);
    
    // Show success message
    alert(`${title} PDF generated successfully!`);
}

// File Upload Functions
function attachFiles(recordType, recordId = null) {
    currentAttachmentType = recordType;
    currentAttachmentId = recordId;
    
    // Load existing attachments if recordId is provided
    if (recordId) {
        loadAttachments(recordType, recordId);
    }
    
    const modal = new bootstrap.Modal(document.getElementById('fileUploadModal'));
    modal.show();
    
    setupFileUpload();
}

function setupFileUpload() {
    const fileInput = document.getElementById('fileInput');
    const uploadArea = document.getElementById('fileUploadArea');
    
    // File input change event
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop events
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        handleFiles(files);
    });
    
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });
}

function handleFileSelect(e) {
    handleFiles(e.target.files);
}

function handleFiles(files) {
    const fileList = document.getElementById('attachedFilesList');
    
    if (files.length === 0) return;
    
    // Clear "no files" message
    if (fileList.children.length === 1 && fileList.children[0].tagName === 'P') {
        fileList.innerHTML = '';
    }
    
    Array.from(files).forEach(file => {
        // Validate file size (5MB limit)
        if (file.size > 5 * 1024 * 1024) {
            alert(`File ${file.name} is too large. Maximum size is 5MB.`);
            return;
        }
        
        // Validate file type
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 
                             'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        
        if (!allowedTypes.includes(file.type)) {
            alert(`File type not supported: ${file.name}`);
            return;
        }
        
        // Add file to list
        const fileItem = document.createElement('div');
        fileItem.className = 'border rounded p-2 mb-2 d-flex justify-content-between align-items-center';
        fileItem.innerHTML = `
            <div>
                <i class="fas fa-file me-2"></i>
                <span>${file.name}</span>
                <small class="text-muted d-block">${(file.size / 1024).toFixed(1)} KB</small>
            </div>
            <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeFile(this)">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        fileItem.dataset.file = JSON.stringify({
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified
        });
        
        fileList.appendChild(fileItem);
    });
}

function removeFile(button) {
    button.closest('div').remove();
    
    // Show "no files" message if list is empty
    const fileList = document.getElementById('attachedFilesList');
    if (fileList.children.length === 0) {
        fileList.innerHTML = '<p class="text-muted text-center">No files attached</p>';
    }
}

async function uploadFiles() {
    const fileList = document.getElementById('attachedFilesList');
    const fileItems = fileList.querySelectorAll('[data-file]');
    
    if (fileItems.length === 0) {
        alert('No files to upload');
        return;
    }
    
    const progressDiv = document.getElementById('uploadProgress');
    const progressBar = document.getElementById('uploadProgressBar');
    const progressText = document.getElementById('uploadProgressText');
    
    progressDiv.style.display = 'block';
    
    try {
        for (let i = 0; i < fileItems.length; i++) {
            const fileData = JSON.parse(fileItems[i].dataset.file);
            
            // Update progress
            const progress = ((i + 1) / fileItems.length) * 100;
            progressBar.style.width = progress + '%';
            progressText.textContent = `Uploading ${fileData.name}...`;
            
            // Simulate file upload (in real implementation, this would upload to server)
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Save attachment record
            const attachmentData = {
                record_type: currentAttachmentType,
                record_id: currentAttachmentId,
                filename: fileData.name,
                file_size: fileData.size,
                file_type: fileData.type,
                description: `Attached to ${currentAttachmentType}`
            };
            
            await apiRequest('/attachments', {
                method: 'POST',
                body: JSON.stringify(attachmentData)
            });
        }
        
        progressText.textContent = 'Upload completed!';
        
        setTimeout(() => {
            progressDiv.style.display = 'none';
            bootstrap.Modal.getInstance(document.getElementById('fileUploadModal')).hide();
            
            // Clear file list
            fileList.innerHTML = '<p class="text-muted text-center">No files attached</p>';
            
            alert('Files uploaded successfully!');
        }, 1000);
        
    } catch (error) {
        progressText.textContent = 'Upload failed: ' + error.message;
    }
}

async function loadAttachments(recordType, recordId) {
    try {
        const attachments = await apiRequest(`/attachments?record_type=${recordType}&record_id=${recordId}`);
        
        const fileList = document.getElementById('attachedFilesList');
        
        if (attachments.length === 0) {
            fileList.innerHTML = '<p class="text-muted text-center">No files attached</p>';
            return;
        }
        
        fileList.innerHTML = attachments.map(attachment => `
            <div class="border rounded p-2 mb-2 d-flex justify-content-between align-items-center">
                <div>
                    <i class="fas fa-file me-2"></i>
                    <span>${attachment.filename}</span>
                    <small class="text-muted d-block">${(attachment.file_size / 1024).toFixed(1)} KB</small>
                </div>
                <div>
                    <button type="button" class="btn btn-sm btn-outline-primary me-1" onclick="viewFile(${attachment.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-success" onclick="downloadFile(${attachment.id})">
                        <i class="fas fa-download"></i>
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading attachments:', error);
    }
}

function viewFile(attachmentId) {
    alert('File viewing functionality would be implemented with proper file storage.');
}

// Generate Product PDF
function generateProductPDF(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) {
        alert('Product not found');
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Header with orange theme
    doc.setFillColor(255, 107, 53);
    doc.rect(0, 0, 210, 25, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('PRODUCT INFORMATION', 105, 16, { align: 'center' });
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
    
    // Product details
    let y = 40;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Product Details', 20, y);
    
    y += 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    
    const details = [
        ['Product Name:', product.name],
        ['Product Code:', product.code || 'N/A'],
        ['Category:', product.category || 'N/A'],
        ['Unit:', product.unit],
        ['Purchase Price:', `₹${product.purchase_price.toFixed(2)}`],
        ['Selling Price:', `₹${product.selling_price.toFixed(2)}`],
        ['Current Stock:', `${product.stock_quantity} ${product.unit}`],
        ['Min Stock Level:', `${product.min_stock_level} ${product.unit}`],
        ['Stock Status:', product.stock_quantity <= product.min_stock_level ? 'Low Stock' : 'In Stock']
    ];
    
    details.forEach(([label, value]) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 20, y);
        doc.setFont('helvetica', 'normal');
        doc.text(String(value), 80, y);
        y += 8;
    });
    
    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('Generated by Business Management System', 105, 280, { align: 'center' });
    
    doc.save(`Product_${product.name.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf`);
    alert('Product PDF generated successfully!');
}

// Generate Expense PDF
function generateExpensePDF(expenseId) {
    const expense = expenses.find(e => e.id === expenseId);
    if (!expense) {
        alert('Expense not found');
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Header with orange theme
    doc.setFillColor(255, 107, 53);
    doc.rect(0, 0, 210, 25, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('EXPENSE RECEIPT', 105, 16, { align: 'center' });
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
    
    // Expense details
    let y = 40;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Expense Details', 20, y);
    
    y += 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    
    const details = [
        ['Date:', new Date(expense.expense_date).toLocaleDateString()],
        ['Category:', expense.category],
        ['Description:', expense.description],
        ['Amount:', `₹${expense.amount.toFixed(2)}`],
        ['Payment Method:', expense.payment_method || 'N/A'],
        ['Reference No:', expense.reference_no || 'N/A']
    ];
    
    details.forEach(([label, value]) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 20, y);
        doc.setFont('helvetica', 'normal');
        doc.text(String(value), 70, y);
        y += 8;
    });
    
    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('Generated by Business Management System', 105, 280, { align: 'center' });
    
    doc.save(`Expense_${expense.category}_${Date.now()}.pdf`);
    alert('Expense PDF generated successfully!');
}

// Role-based access control
function applyRoleBasedAccess() {
    const role = currentUser.role;
    
    // Hide/show sections based on role
    if (role === 'cashier') {
        // Cashiers can only access sales, products (view), and basic reports
        const restrictedSections = ['parties', 'purchases', 'expenses', 'activity', 'analytics'];
        restrictedSections.forEach(section => {
            const navLink = document.querySelector(`[onclick="showSection('${section}')"]`);
            if (navLink) {
                navLink.style.display = 'none';
            }
        });
    } else if (role === 'manager') {
        // Managers can access everything except activity log
        const restrictedSections = ['activity'];
        restrictedSections.forEach(section => {
            const navLink = document.querySelector(`[onclick="showSection('${section}')"]`);
            if (navLink) {
                navLink.style.display = 'none';
            }
        });
    }
    // Admin has full access to everything
}

// Show backup modal
function showBackupModal() {
    const modal = new bootstrap.Modal(document.getElementById('backupModal'));
    modal.show();
}

// Download backup
function downloadBackup() {
    // In a real app, this would call an API to get all data
    const backupData = {
        parties: parties,
        products: products,
        timestamp: new Date().toISOString(),
        version: '1.0'
    };
    
    const dataStr = JSON.stringify(backupData, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `business_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    alert('Backup downloaded successfully!');
}

// Restore backup
function restoreBackup() {
    const fileInput = document.getElementById('restoreFile');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a backup file');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const backupData = JSON.parse(e.target.result);
            
            if (confirm('This will replace all current data. Are you sure?')) {
                // In a real app, this would call an API to restore data
                alert('Backup restore functionality will be implemented in the full version!');
            }
        } catch (error) {
            alert('Invalid backup file: ' + error.message);
        }
    };
    reader.readAsText(file);
}

// Email invoice
function emailInvoice() {
    if (!lastInvoiceData) {
        alert('No invoice data available. Please create a sale first.');
        return;
    }
    
    // Pre-fill customer email if available
    const customerEmail = lastInvoiceData.customer.email || '';
    document.getElementById('customerEmail').value = customerEmail;
    
    const modal = new bootstrap.Modal(document.getElementById('emailModal'));
    modal.show();
}

// Send WhatsApp message
function sendWhatsApp() {
    if (!lastInvoiceData) {
        alert('No invoice data available.');
        return;
    }
    
    const message = `Hello ${lastInvoiceData.customer.name}, your invoice ${lastInvoiceData.invoice_no} for ₹${lastInvoiceData.total_amount} is ready. Thank you for your business!`;
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
}

// Handle email form
document.addEventListener('DOMContentLoaded', function() {
    // ... existing code ...
    
    // Email form
    const emailForm = document.getElementById('emailForm');
    if (emailForm) {
        emailForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('customerEmail').value;
            const message = document.getElementById('emailMessage').value;
            
            // In a real app, this would call an API to send email
            alert(`Email would be sent to: ${email}\n\nThis feature requires backend email configuration.`);
            
            bootstrap.Modal.getInstance(document.getElementById('emailModal')).hide();
        });
    }
});

// Initialize additional features on load
setTimeout(() => {
    if (currentSection === 'purchases') {
        addPurchaseItem();
    } else if (currentSection === 'sales') {
        addSaleItem();
    } else if (currentSection === 'challan') {
        addChallanItem();
    }
}, 1000);