// js/app-analytics.js
// Analytics Page Logic
// Aggregates data from orders in localStorage
// Renders Chart.js charts with time range and export

let orders = [];
let revenueChart, ordersChart, topProductsChart, categoryChart;

// DOM
const periodRadios = document.querySelectorAll('input[name="period"]');
const chartDateFrom = document.getElementById('chart-date-from');
const chartDateTo = document.getElementById('chart-date-to');
const applyRange = document.getElementById('apply-chart-range');
const exportChartsBtn = document.getElementById('export-charts');

// Load orders
function loadOrders() {
  const data = localStorage.getItem('orders-data');
  if (data) {
    orders = JSON.parse(data);
  } else {
    orders = JSON.parse(localStorage.getItem('fallback-orders') || '[]');
  }
}

// Group by period
function groupByPeriod(data, period) {
  const map = {};
  data.forEach(order => {
    const date = new Date(order.date);
    let key;
    if (period === 'weekly') {
      const start = new Date(date);
      start.setDate(date.getDate() - date.getDay());
      key = start.toISOString().slice(0, 10);
    } else {
      key = date.toISOString().slice(0, 7);
    }
    if (!map[key]) map[key] = { revenue: 0, count: 0 };
    map[key].revenue += order.total;
    map[key].count += 1;
  });
  return map;
}

// Filter by date range
function filterByDateRange(data, from, to) {
  if (!from && !to) return data;
  return data.filter(order => {
    const d = new Date(order.date);
    const f = from ? new Date(from) : null;
    const t = to ? new Date(to) : null;
    return (!f || d >= f) && (!t || d <= new Date(t.setHours(23,59,59,999)));
  });
}

// Render charts
function renderCharts() {
  const period = document.querySelector('input[name="period"]:checked').value;
  const from = chartDateFrom.value;
  const to = chartDateTo.value;

  let filtered = filterByDateRange(orders, from, to);
  const grouped = groupByPeriod(filtered, period);

  const labels = Object.keys(grouped).sort();
  const revenueData = labels.map(k => grouped[k].revenue);
  const countData = labels.map(k => grouped[k].count);

  // Revenue Line Chart
  if (revenueChart) revenueChart.destroy();
  revenueChart = new Chart(document.getElementById('revenueChart'), {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Revenue',
        data: revenueData,
        borderColor: '#bb86fc',
        backgroundColor: 'rgba(187, 134, 252, 0.2)',
        fill: true
      }]
    },
    options: { responsive: true, plugins: { title: { display: true, text: 'Revenue Over Time' } } }
  });

  // Orders Bar Chart
  if (ordersChart) ordersChart.destroy();
  ordersChart = new Chart(document.getElementById('ordersChart'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Order Count',
        data: countData,
        backgroundColor: '#bb86fc'
      }]
    },
    options: { responsive: true, plugins: { title: { display: true, text: 'Orders Count' } } }
  });

  // Top Products
  const productMap = {};
  filtered.forEach(order => {
    order.items.forEach(item => {
      productMap[item.name] = (productMap[item.name] || 0) + item.qty;
    });
  });
  const topProducts = Object.entries(productMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (topProductsChart) topProductsChart.destroy();
  topProductsChart = new Chart(document.getElementById('topProductsChart'), {
    type: 'bar',
    data: {
      labels: topProducts.map(p => p[0]),
      datasets: [{
        label: 'Units Sold',
        data: topProducts.map(p => p[1]),
        backgroundColor: '#bb86fc'
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: { title: { display: true, text: 'Top 5 Products' } }
    }
  });

  // Category Pie (mock categories)
  const categoryMap = { 'Electronics': 0, 'Accessories': 0, 'Peripherals': 0 };
  filtered.forEach(order => {
    order.items.forEach(item => {
      const cat = item.name.includes('Mouse') || item.name.includes('Keyboard') ? 'Peripherals' :
                  item.name.includes('Hub') || item.name.includes('Stand') ? 'Accessories' : 'Electronics';
      categoryMap[cat] += item.price * item.qty;
    });
  });

  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart(document.getElementById('categoryChart'), {
    type: 'pie',
    data: {
      labels: Object.keys(categoryMap),
      datasets: [{
        data: Object.values(categoryMap),
        backgroundColor: ['#bb86fc', '#03dac6', '#ffcc00']
      }]
    },
    options: { responsive: true, plugins: { title: { display: true, text: 'Revenue by Category' } } }
  });
}

// Export charts
function exportCharts() {
  const canvasArray = [
    document.getElementById('revenueChart'),
    document.getElementById('ordersChart'),
    document.getElementById('topProductsChart'),
    document.getElementById('categoryChart')
  ];

  canvasArray.forEach((canvas, i) => {
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `chart-${i + 1}.png`;
    link.click();
  });
}

// Events
periodRadios.forEach(r => r.addEventListener('change', renderCharts));
applyRange.addEventListener('click', renderCharts);
exportChartsBtn.addEventListener('click', exportCharts);

// Init
function init() {
  loadOrders();
  // Save fallback for other pages
  localStorage.setItem('fallback-orders', JSON.stringify(orders));
  renderCharts();

  // Update on orders change
  setInterval(() => {
    const newData = localStorage.getItem('orders-data');
    if (newData && JSON.parse(newData).length !== orders.length) {
      loadOrders();
      renderCharts();
    }
  }, 3000);
}

init();