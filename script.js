/* ============================================
   Expense Tracker - Vanilla JavaScript (ES6+)
   ============================================ */

// ===== STATE =====

/** @type {Array<{id: string, name: string, amount: number, date: string}>} */
let expenses = [];

// ===== DOM REFS =====

const form          = document.getElementById('expenseForm');
const nameInput     = document.getElementById('expenseName');
const amountInput   = document.getElementById('expenseAmount');
const nameError     = document.getElementById('nameError');
const amountError   = document.getElementById('amountError');
const expenseList   = document.getElementById('expenseList');
const totalEl       = document.getElementById('totalAmount');
const countEl       = document.getElementById('expenseCount');
const emptyState    = document.getElementById('emptyState');
const searchInput   = document.getElementById('searchInput');

// ===== LOCAL STORAGE =====

const STORAGE_KEY = 'expenses_ng';

function loadFromStorage() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      expenses = JSON.parse(data);
    }
  } catch {
    expenses = [];
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

// ===== HELPERS =====

/**
 * Format a number as Nigerian Naira.
 * @param {number} value
 * @returns {string}
 */
function formatCurrency(value) {
  return '\u20A6' + Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Generate a short unique ID.
 * @returns {string}
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/**
 * Get current date/time string.
 * @returns {string}
 */
function getCurrentDateTime() {
  const now = new Date();
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return now.toLocaleDateString('en-NG', options);
}

// ===== VALIDATION =====

/**
 * Validate the form inputs and show error messages.
 * @returns {boolean} true if valid
 */
function validateForm() {
  let valid = true;

  // Reset errors
  nameInput.classList.remove('input-error');
  amountInput.classList.remove('input-error');
  nameError.textContent = '';
  amountError.textContent = '';

  const name = nameInput.value.trim();
  const amount = amountInput.value.trim();

  // Name validation
  if (!name) {
    nameError.textContent = 'Please enter an expense name.';
    nameInput.classList.add('input-error');
    valid = false;
  }

  // Amount validation
  if (!amount) {
    amountError.textContent = 'Please enter an amount.';
    amountInput.classList.add('input-error');
    valid = false;
  } else if (isNaN(Number(amount))) {
    amountError.textContent = 'Amount must be a number.';
    amountInput.classList.add('input-error');
    valid = false;
  } else if (Number(amount) <= 0) {
    amountError.textContent = 'Amount must be greater than zero.';
    amountInput.classList.add('input-error');
    valid = false;
  }

  return valid;
}

/**
 * Clear validation error styles.
 */
function clearValidation() {
  nameInput.classList.remove('input-error');
  amountInput.classList.remove('input-error');
  nameError.textContent = '';
  amountError.textContent = '';
}

// ===== CRUD OPERATIONS =====

/**
 * Add a new expense.
 */
function addExpense(name, amount) {
  const expense = {
    id: generateId(),
    name: name.trim(),
    amount: Number(amount),
    date: getCurrentDateTime(),
  };

  expenses.push(expense);
  saveToStorage();
  render();
}

/**
 * Delete an expense by ID with confirmation.
 * @param {string} id
 */
function deleteExpense(id) {
  const expense = expenses.find((e) => e.id === id);
  if (!expense) return;

  // Confirm before deleting
  const confirmed = confirm(
    `Are you sure you want to delete "${expense.name}" (${formatCurrency(expense.amount)})?`
  );
  if (!confirmed) return;

  expenses = expenses.filter((e) => e.id !== id);
  saveToStorage();
  render();
}

// ===== RENDER =====

/**
 * Render the expense list, totals, and empty state.
 */
function render() {
  const searchTerm = searchInput.value.trim().toLowerCase();

  // Filter by search term
  const filtered = expenses.filter((e) =>
    e.name.toLowerCase().includes(searchTerm)
  );

  // Update empty state visibility
  const hasExpenses = expenses.length > 0;
  const hasFiltered = filtered.length > 0;

  if (!hasExpenses) {
    emptyState.classList.remove('hidden');
    emptyState.querySelector('.empty-text').textContent =
      searchTerm ? 'No expenses match your search.' : 'No expenses added yet.';
    emptyState.querySelector('.empty-hint').textContent =
      searchTerm ? 'Try a different keyword.' : 'Start tracking your spending today!';
  } else {
    emptyState.classList.add('hidden');
  }

  // Render table rows
  expenseList.innerHTML = filtered
    .map(
      (expense, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(expense.name)}</td>
          <td>${formatCurrency(expense.amount)}</td>
          <td>${escapeHtml(expense.date)}</td>
          <td>
            <button class="delete-btn" data-id="${expense.id}">Delete</button>
          </td>
        </tr>
      `
    )
    .join('');

  // Update totals
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  totalEl.textContent = formatCurrency(total);
  countEl.textContent = expenses.length;

  // Hide thead if nothing to show
  const thead = document.querySelector('.expense-table thead');
  if (thead) {
    thead.style.display = hasFiltered && hasExpenses ? '' : 'none';
  }
}

/**
 * Simple HTML escaping to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== EVENT HANDLERS =====

/**
 * Handle form submission.
 */
function handleFormSubmit(e) {
  e.preventDefault();

  if (!validateForm()) return;

  const name = nameInput.value.trim();
  const amount = amountInput.value.trim();

  addExpense(name, amount);

  // Reset form
  form.reset();
  clearValidation();
  nameInput.focus();
}

/**
 * Handle delete button clicks (event delegation).
 */
function handleDeleteClick(e) {
  const btn = e.target.closest('.delete-btn');
  if (!btn) return;
  const id = btn.getAttribute('data-id');
  deleteExpense(id);
}

/**
 * Handle search input (debounced).
 */
let searchTimer;
function handleSearchInput() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => render(), 250);
}

// ===== INIT =====

function init() {
  loadFromStorage();
  render();

  // Bind events
  form.addEventListener('submit', handleFormSubmit);
  expenseList.addEventListener('click', handleDeleteClick);
  searchInput.addEventListener('input', handleSearchInput);

  // Clear validation on input
  nameInput.addEventListener('input', () => {
    nameInput.classList.remove('input-error');
    nameError.textContent = '';
  });
  amountInput.addEventListener('input', () => {
    amountInput.classList.remove('input-error');
    amountError.textContent = '';
  });
}

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
