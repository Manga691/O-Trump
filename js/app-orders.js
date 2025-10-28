// js/app-orders.js
const PIPEDREAM_ORDERS_ENDPOINT = "https://eobx2ktap828iyq.m.pipedream.net/"; // REPLACE

const MOCK_ORDERS = [
  {
    id: "ORD-1001",
    customer: "Alice Johnson",
    date: "2025-10-15T14:30:00Z",
    items: [{ name: "Wireless Mouse", qty: 1, price: 29.99 }, { name: "USB-C Hub", qty: 1, price: 49.99 }],
    status: "delivered",
    total: 79.98,
    address: "123 Main St, City, ST 12345",
    notes: "Leave at front door"
  },
  {
    id: "ORD-1002",
    customer: "Bob Smith",
    date: "2025-10-20T09:15:00Z",
    items: [{ name: "Mechanical Keyboard", qty: 1, price: 129.99 }],
    status: "processing",
    total: 129.99,
    address: "456 Oak Ave, Town, ST 67890",
    notes: ""
  },
  {
    id: "ORD-1003",
    customer: "Cara Lee",
    date: "2025-10-25T16:45:00Z",
    items: [{ name: "Laptop Stand", qty: 2, price: 39.99 }, { name: "Webcam Cover", qty: 3, price: 4.99 }],
    status: "pending",
    total: 94.95,
    address: "789 Pine Rd, Village, ST 24680",
    notes: "Gift wrap required"
  }
];

let orders = [];
let filteredOrders = [];
const PAGE_SIZE = 6;

// DOM
const ordersList = document.getElementById('orders-list');
const pagination = document.getElementById('pagination');
const searchInput = document.getElementById('search-input');
const statusFilter = document.getElementById('status-filter');
const dateFrom = document.getElementById('date-from');
const dateTo = document.getElementById('date-to');
const applyFilters = document.getElementById('apply-filters');
const clearFilters = document.getElementById('clear-filters');
const modal = document.getElementById('order-modal');
const modalBody = document.getElementById('modal-body');
const closeModal = document.querySelector('.close-btn');

// Helpers
function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
}
function formatCurrency(n) {
  return new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'}).format(n);
}

// LocalStorage
function saveOrders() {
  localStorage.setItem('orders-data', JSON.stringify(orders));
}
function loadSettings() {
  const s = localStorage.getItem('orders-filters');
  if (s) {
    const {search, status, from, to} = JSON.parse(s);
    searchInput.value = search||''; statusFilter.value = status||'';
    dateFrom.value = from||''; dateTo.value = to||'';
  }
}
function saveSettings() {
  localStorage.setItem('orders-filters', JSON.stringify({
    search: searchInput.value, status: statusFilter.value,
    from: dateFrom.value, to: dateTo.value
  }));
}

// Fetch
async function fetchOrders() {
  try {
    const r = await fetch(PIPEDREAM_ORDERS_ENDPOINT);
    if (!r.ok) throw new Error();
    const data = await r.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('Using mock data:', err);
    return MOCK_ORDERS;
  }
}

// Create Card
function createOrderCard(order) {
  const card = document.createElement('article');
  card.className = 'order-card';
  card.tabIndex = 0;

  const itemsSummary = order.items.slice(0, 2).map(i => `${i.name} (x${i.qty})`).join(', ');
  const more = order.items.length > 2 ? ` +${order.items.length - 2} more` : '';

  card.innerHTML = `
    <h3>Order #${order.id}</h3>
    <p><strong>Customer:</strong> ${order.customer}</p>
    <p><strong>Date:</strong> ${formatDate(order.date)}</p>
    <p><strong>Items:</strong> ${itemsSummary}${more}</p>
    <p><strong>Status:</strong> <span class="status ${order.status}">${order.status}</span></p>
    <p><strong>Total:</strong> ${formatCurrency(order.total)}</p>
    <div class="order-actions">
      <button class="view-details" data-id="${order.id}">View Details</button>
      <button class="complete-btn" data-id="${order.id}" ${order.status === 'delivered' ? 'disabled' : ''}>
        Complete
      </button>
      <button class="pending-btn" data-id="${order.id}" ${order.status === 'pending' ? 'disabled' : ''}>
        Set Pending
      </button>
    </div>
  `;

  // Events
  card.querySelector('.view-details').onclick = () => showModal(order);
  card.querySelector('.complete-btn').onclick = () => completeOrder(order.id);
  card.querySelector('.pending-btn').onclick = () => setPending(order.id);

  return card;
}

// Actions
function completeOrder(id) {
  const order = orders.find(o => o.id === id);
  if (order && order.status !== 'delivered') {
    order.status = 'delivered';
    saveOrders();
    applyFiltersToData(); // Refresh
  }
}
function setPending(id) {
  const order = orders.find(o => o.id === id);
  if (order && order.status !== 'pending') {
    order.status = 'pending';
    saveOrders();
    applyFiltersToData();
  }
}

// Modal
function showModal(order) {
  modalBody.innerHTML = `
    <h3>Order #${order.id}</h3>
    <p><strong>Customer:</strong> ${order.customer}</p>
    <p><strong>Date:</strong> ${formatDate(order.date)}</p>
    <p><strong>Status:</strong> <span class="status ${order.status}">${order.status}</span></p>
    <p><strong>Address:</strong> ${order.address || 'N/A'}</p>
    <p><strong>Notes:</strong> ${order.notes || 'None'}</p>
    <h4>Items:</h4>
    <ul>${order.items.map(i => `<li>${i.name} — ${i.qty} × ${formatCurrency(i.price)}</li>`).join('')}</ul>
    <p><strong>Total: ${formatCurrency(order.total)}</strong></p>
  `;
  modal.showModal();
}
closeModal.onclick = () => modal.close();
modal.onclick = (e) => { if (e.target === modal) modal.close(); };

// Filters
function applyFiltersToData() {
  const search = searchInput.value.toLowerCase();
  const status = statusFilter.value;
  const from = dateFrom.value ? new Date(dateFrom.value) : null;
  const to = dateTo.value ? new Date(dateTo.value) : null;

  filteredOrders = orders.filter(order => {
    const matchesSearch = order.id.toLowerCase().includes(search) || order.customer.toLowerCase().includes(search);
    const matchesStatus = !status || order.status === status;
    const d = new Date(order.date);
    const matchesFrom = !from || d >= from;
    const matchesTo = !to || d <= new Date(to.setHours(23,59,59,999));
    return matchesSearch && matchesStatus && matchesFrom && matchesTo;
  });

  saveSettings();
  renderPage(1);
}

// Render
function renderPage(page) {
  ordersList.innerHTML = '';
  const start = (page - 1) * PAGE_SIZE;
  const end = start + PAGE_SIZE;
  const pageOrders = filteredOrders.slice(start, end);

  if (pageOrders.length === 0) {
    ordersList.innerHTML = '<p>No orders found.</p>';
    pagination.innerHTML = '';
    return;
  }

  pageOrders.forEach(order => ordersList.appendChild(createOrderCard(order)));
  renderPagination(page, Math.ceil(filteredOrders.length / PAGE_SIZE));
}

function renderPagination(current, total) {
  pagination.innerHTML = '';
  for (let i = 1; i <= total; i++) {
    const btn = document.createElement('button');
    btn.textContent = i;
    btn.disabled = i === current;
    btn.onclick = () => renderPage(i);
    pagination.appendChild(btn);
  }
}

// Events
applyFilters.onclick = applyFiltersToData;
clearFilters.onclick = () => {
  searchInput.value = ''; statusFilter.value = ''; dateFrom.value = ''; dateTo.value = '';
  saveSettings(); applyFiltersToData();
};
searchInput.onkeydown = e => { if (e.key === 'Enter') applyFiltersToData(); };

// Init
async function init() {
  orders = await fetchOrders();
  const saved = localStorage.getItem('orders-data');
  if (saved) orders = JSON.parse(saved);
  filteredOrders = [...orders];
  loadSettings();
  applyFiltersToData();
  saveOrders(); // Ensure data is in localStorage
}

init();
