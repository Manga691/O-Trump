// js/app-payments.js
// Payments Page Logic
// Uses orders from localStorage (shared via orders page)
// Persists paid status, calculates summaries, CSV export

let orders = [];

// DOM Elements
const paymentsList = document.getElementById('payments-list');
const totalRevenueEl = document.getElementById('total-revenue');
const unpaidTotalEl = document.getElementById('unpaid-total');
const paymentsCountEl = document.getElementById('payments-count');
const exportBtn = document.getElementById('export-csv');

// Load orders from localStorage (set by orders page)
function loadOrdersFromStorage() {
  const data = localStorage.getItem('orders-data');
  if (data) {
    orders = JSON.parse(data);
  } else {
    // Fallback to mock if not set
    orders = JSON.parse(localStorage.getItem('fallback-orders') || '[]');
  }
}

// Save paid status
function savePaidStatus() {
  localStorage.setItem('orders-data', JSON.stringify(orders));
}

// Toggle paid
function togglePaid(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (order) {
    order.paid = !order.paid;
    savePaidStatus();
    renderPayments();
    updateSummary();
  }
}

// Create payment row
function createPaymentRow(order) {
  const row = document.createElement('div');
  row.className = 'payment-row';

  const method = order.paymentMethod || 'Card';

  row.innerHTML = `
    <div>${order.id}</div>
    <div>${order.customer}</div>
    <div>${method}</div>
    <div>${formatCurrency(order.total)}</div>
    <div>${formatDate(order.date)}</div>
    <div class="paid-toggle ${order.paid ? 'paid' : ''}" data-id="${order.id}" tabindex="0" role="switch" aria-checked="${order.paid}"></div>
  `;

  const toggle = row.querySelector('.paid-toggle');
  toggle.addEventListener('click', () => togglePaid(order.id));
  toggle.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      togglePaid(order.id);
    }
  });

  return row;
}

// Format helpers
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString();
}

// Render payments
function renderPayments() {
  paymentsList.innerHTML = '<div class="payment-row"><div>Order ID</div><div>Customer</div><div>Method</div><div>Amount</div><div>Date</div><div>Paid</div></div>';
  const paidOrders = orders.filter(o => o.paid !== undefined);
  if (paidOrders.length === 0) {
    paymentsList.innerHTML += '<p>No payment data available.</p>';
    return;
  }
  paidOrders.forEach(order => {
    paymentsList.appendChild(createPaymentRow(order));
  });
}

// Update summary
function updateSummary() {
  const paidOrders = orders.filter(o => o.paid);
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const unpaidTotal = orders.filter(o => !o.paid).reduce((sum, o) => sum + o.total, 0);
  const count = paidOrders.length;

  totalRevenueEl.textContent = formatCurrency(totalRevenue);
  unpaidTotalEl.textContent = formatCurrency(unpaidTotal);
  paymentsCountEl.textContent = count;
}

// Export to CSV
function exportToCSV() {
  const visible = orders.filter(o => o.paid !== undefined);
  if (visible.length === 0) return;

  const headers = ['Order ID', 'Customer', 'Method', 'Amount', 'Date', 'Paid'];
  const rows = visible.map(o => [
    o.id,
    o.customer,
    o.paymentMethod || 'Card',
    o.total,
    new Date(o.date).toLocaleDateString(),
    o.paid ? 'Yes' : 'No'
  ]);

  const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `payments-export-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Event
exportBtn.addEventListener('click', exportToCSV);

// Init
function init() {
  loadOrdersFromStorage();
  // Ensure paid field exists
  orders.forEach(o => {
    if (o.paid === undefined) o.paid = false;
  });
  renderPayments();
  updateSummary();
}

init();

// Periodically check for updated orders (from orders page)
setInterval(() => {
  const newData = localStorage.getItem('orders-data');
  if (newData) {
    const parsed = JSON.parse(newData);
    if (JSON.stringify(parsed) !== JSON.stringify(orders)) {
      orders = parsed;
      renderPayments();
      updateSummary();
    }
  }
}, 3000);