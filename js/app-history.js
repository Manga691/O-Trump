// js/app-history.js
let orders = [];

// DOM
const historyList = document.getElementById('history-list');

// Helpers
function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
}
function formatCurrency(n) {
  return new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'}).format(n);
}

// Load from localStorage
function loadOrders() {
  const data = localStorage.getItem('orders-data');
  orders = data ? JSON.parse(data) : [];
}

// Render
function renderHistory() {
  const completed = orders.filter(o => o.status === 'delivered');
  historyList.innerHTML = '';

  if (completed.length === 0) {
    historyList.innerHTML = '<p>No completed orders yet.</p>';
    return;
  }

  completed.forEach(order => {
    const card = document.createElement('article');
    card.className = 'order-card';
    const itemsSummary = order.items.map(i => `${i.name} (x${i.qty})`).join(', ');
    card.innerHTML = `
      <h3>Order #${order.id}</h3>
      <p><strong>Customer:</strong> ${order.customer}</p>
      <p><strong>Completed:</strong> ${formatDate(order.date)}</p>
      <p><strong>Items:</strong> ${itemsSummary}</p>
      <p><strong>Total:</strong> ${formatCurrency(order.total)}</p>
    `;
    historyList.appendChild(card);
  });
}

// Init
function init() {
  loadOrders();
  renderHistory();

  // Auto-refresh if orders change
  setInterval(() => {
    const newData = localStorage.getItem('orders-data');
    if (newData && JSON.stringify(JSON.parse(newData)) !== JSON.stringify(orders)) {
      loadOrders();
      renderHistory();
    }
  }, 2000);
}
init();