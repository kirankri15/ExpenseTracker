// Expense Tracker Core Logic
let expenses = [];
let income = 0;
let currency = 'INR';
const currencySymbols = {
    USD: '$', EUR: '€', GBP: '£', INR: '₹', JPY: '¥'
};

// Load from localStorage on page load
window.onload = function() {
    const saved = localStorage.getItem('expenses');
    if (saved) expenses = JSON.parse(saved);
    const savedIncome = localStorage.getItem('income');
    if (savedIncome) income = parseFloat(savedIncome);
    const savedCurrency = localStorage.getItem('currency');
    if (savedCurrency) currency = savedCurrency;
    document.getElementById('currency-select').value = currency;
    updateIncomeDisplay();
    renderExpenses();
    updateCharts();
    // Restore dark mode
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
    }
};

// Add Expense
const form = document.getElementById('expense-form');
form.addEventListener('submit', function(e) {
    e.preventDefault();
    const name = document.getElementById('expense-name').value.trim();
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const date = document.getElementById('expense-date').value;
    const category = document.getElementById('expense-category').value;
    if (!name || !amount || amount <= 0 || !date || !category) {
        alert('Please fill all fields with valid values.');
        return;
    }
    expenses.push({ id: Date.now(), name, amount, date, category });
    localStorage.setItem('expenses', JSON.stringify(expenses));
    form.reset();
    renderExpenses();
    updateCharts();
});

// Income Form
const incomeForm = document.getElementById('income-form');
incomeForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const val = parseFloat(document.getElementById('income-amount').value);
    if (isNaN(val) || val < 0) {
        alert('Please enter a valid income amount.');
        return;
    }
    income = val;
    localStorage.setItem('income', income);
    updateIncomeDisplay();
    renderExpenses();
});

function getCurrencySymbol() {
    return currencySymbols[currency] || '₹';
}

function updateIncomeDisplay() {
    document.getElementById('income-display').innerHTML = `Income:<br><span>${getCurrencySymbol()}${income.toFixed(2)}</span>`;
    const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const balance = income - total;
    const balanceElem = document.getElementById('balance-display');
    balanceElem.innerHTML = `Balance:<br><span>${getCurrencySymbol()}${balance.toFixed(2)}</span>`;
}

// Render Expense List
function renderExpenses() {
    const tbody = document.querySelector('#expense-table tbody');
    tbody.innerHTML = '';
    let filtered = filterExpenses();
    filtered = sortExpenses(filtered);
    filtered = searchExpenses(filtered);
    filtered.forEach(exp => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${formatDate(exp.date)}</td><td>${exp.name}</td><td style="color:red;">${getCurrencySymbol()}${exp.amount.toFixed(2)}</td><td>${exp.category}</td><td><button class='edit-btn' onclick='editExpense(${exp.id})'>Edit</button><button class='delete-btn' onclick='deleteExpense(${exp.id})'>Delete</button></td>`;
        tbody.appendChild(tr);
    });
    updateTotal(filtered);
    updateIncomeDisplay();
}

// Delete Expense
window.deleteExpense = function(id) {
    expenses = expenses.filter(exp => exp.id !== id);
    localStorage.setItem('expenses', JSON.stringify(expenses));
    renderExpenses();
    updateCharts();
};

// Edit Expense
window.editExpense = function(id) {
    const exp = expenses.find(e => e.id === id);
    if (!exp) return;
    document.getElementById('expense-name').value = exp.name;
    document.getElementById('expense-amount').value = exp.amount;
    document.getElementById('expense-date').value = exp.date;
    document.getElementById('expense-category').value = exp.category;
    deleteExpense(id);
};

// Update Total
function updateTotal(list) {
    const total = list.reduce((sum, exp) => sum + exp.amount, 0);
    document.getElementById('total-expense').textContent = `Total: ${getCurrencySymbol()}${total.toFixed(2)}`;
}

// Filter Functionality
function filterExpenses() {
    let filtered = [...expenses];
    const start = document.getElementById('filter-start').value;
    const end = document.getElementById('filter-end').value;
    const cat = document.getElementById('filter-category').value;
    if (start) filtered = filtered.filter(e => e.date >= start);
    if (end) filtered = filtered.filter(e => e.date <= end);
    if (cat) filtered = filtered.filter(e => e.category === cat);
    return filtered;
}

// Search Bar
function searchExpenses(list) {
    const query = document.getElementById('search-bar').value.trim().toLowerCase();
    if (!query) return list;
    return list.filter(e =>
        e.name.toLowerCase().includes(query) ||
        e.category.toLowerCase().includes(query)
    );
}

// Sorting
function sortExpenses(list) {
    const sortBy = document.getElementById('sort-by').value;
    if (sortBy === 'date-desc') return list.sort((a,b) => new Date(b.date) - new Date(a.date));
    if (sortBy === 'date-asc') return list.sort((a,b) => new Date(a.date) - new Date(b.date));
    if (sortBy === 'amount-desc') return list.sort((a,b) => b.amount - a.amount);
    if (sortBy === 'amount-asc') return list.sort((a,b) => a.amount - b.amount);
    return list;
}

// Auto-apply filters on input changes
['filter-start', 'filter-end', 'filter-category', 'sort-by', 'search-bar'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
        renderExpenses();
        updateCharts();
    });
});

// For search bar, apply filter as user types
document.getElementById('search-bar').addEventListener('input', () => {
    renderExpenses();
    updateCharts();
});

// Clear all filters
document.getElementById('clear-filter').addEventListener('click', () => {
    document.getElementById('filter-start').value = '';
    document.getElementById('filter-end').value = '';
    document.getElementById('filter-category').value = '';
    document.getElementById('sort-by').value = 'date-desc';
    document.getElementById('search-bar').value = '';
    renderExpenses();
    updateCharts();
});

document.getElementById('filter-start').addEventListener('change', renderExpenses);
document.getElementById('filter-end').addEventListener('change', renderExpenses);
document.getElementById('filter-category').addEventListener('change', renderExpenses);
document.getElementById('sort-by').addEventListener('change', renderExpenses);
document.getElementById('search-bar').addEventListener('input', renderExpenses);
document.getElementById('currency-select').addEventListener('change', function() {
    currency = this.value;
    localStorage.setItem('currency', currency);
    renderExpenses();
    updateCharts();
});

// Dark Mode Toggle
document.getElementById('dark-mode-toggle').addEventListener('click', function() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
});

// Chart.js Visualizations
let pieChart, barChart;
function updateCharts() {
    const ctxPie = document.getElementById('pie-chart').getContext('2d');
    const ctxBar = document.getElementById('bar-chart').getContext('2d');
    // Pie Chart: Category breakdown (top)
    const catTotals = {};
    expenses.forEach(e => {
        catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
    });
    const pieData = {
        labels: Object.keys(catTotals),
        datasets: [{
            data: Object.values(catTotals),
            backgroundColor: ['#D92C54','#932F67','#3498db','#f1c40f','#9b59b6']
        }]
    };
    if (pieChart) pieChart.destroy();
    pieChart = new Chart(ctxPie, {
        type: 'pie',
        data: pieData,
        options: { responsive: true }
    });
    // Bar Chart: Expenses per day (bottom)
    const dayTotals = {};
    expenses.forEach(e => {
        dayTotals[e.date] = (dayTotals[e.date] || 0) + e.amount;
    });
    const barData = {
        labels: Object.keys(dayTotals),
        datasets: [{
            label: `Expenses (${getCurrencySymbol()})`,
            data: Object.values(dayTotals),
            backgroundColor: '#932F67'
        }]
    };
    if (barChart) barChart.destroy();
    barChart = new Chart(ctxBar, {
        type: 'bar',
        data: barData,
        options: { responsive: true }
    });
}

function formatDate(dateStr) {
    // Format date as DD/MM/YYYY
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')}/${d.getFullYear()}`;
}

