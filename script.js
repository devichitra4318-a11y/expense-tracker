
// Get HTML elements
const form = document.getElementById("transactionForm");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const totalIncomeDisplay = document.getElementById("totalIncome");
const totalExpenseDisplay = document.getElementById("totalExpense");
const balanceDisplay = document.getElementById("balance");

const transactionList = document.getElementById("transactionList");
const emptyMessage = document.getElementById("emptyMessage");
const errorMessage = document.getElementById("errorMessage");
const categorySummary = document.getElementById("categorySummary");

// Set today's date
const today = new Date();
const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
).toISOString().slice(0, 10);

dateInput.value = localDate;
dateInput.max = localDate;

// Load saved transactions
let transactions = [];

try {
    transactions = JSON.parse(
        localStorage.getItem("transactions")
    ) || [];
} catch (error) {
    transactions = [];
}

// Format amount
const formatMoney = (amount) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);

// Save transactions
const saveTransactions = () => {
    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
};

// Add new transaction
form.addEventListener("submit", (event) => {

    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Form validation
    if (
        !description ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !category ||
        !date
    ) {
        errorMessage.textContent =
            "Please fill all fields with valid details.";
        return;
    }

    if (date > localDate) {
        errorMessage.textContent =
            "Future dates are not allowed.";
        return;
    }

    errorMessage.textContent = "";

    // Create transaction object
    const transaction = {
        id: Date.now().toString() +
            Math.random().toString(36).slice(2),
        description,
        amount,
        type,
        category,
        date
    };

    // Add transaction
    transactions.push(transaction);

    saveTransactions();
    displayTransactions();

    // Reset form
    form.reset();
    dateInput.value = localDate;

});

// Display all transactions
const displayTransactions = () => {

    transactionList.innerHTML = "";

    let totalIncome = 0;
    let totalExpense = 0;

    // Calculate totals
    transactions.forEach(({ amount, type }) => {

        if (type === "income") {
            totalIncome += amount;
        } else {
            totalExpense += amount;
        }

    });

    // Calculate balance
    const balance = totalIncome - totalExpense;

    // Update summary cards
    totalIncomeDisplay.textContent = formatMoney(totalIncome);
    totalExpenseDisplay.textContent = formatMoney(totalExpense);
    balanceDisplay.textContent = formatMoney(balance);

    // Show empty message
    emptyMessage.style.display =
        transactions.length === 0 ? "block" : "none";

    // Display transactions (newest first)
    const sortedTransactions = [...transactions].sort(
        (a, b) => b.date.localeCompare(a.date) ||
            b.id.localeCompare(a.id)
    );

    sortedTransactions.forEach((transaction) => {

        const {
            id,
            description,
            amount,
            type,
            category,
            date
        } = transaction;

        const row = document.createElement("tr");

        const typeClass =
            type === "income" ? "income-text" : "expense-text";

        const sign = type === "income" ? "+" : "-";

        row.innerHTML = `
            <td></td>
            <td></td>
            <td></td>
            <td class="${typeClass}">
                ${type === "income" ? "Income" : "Expense"}
            </td>
            <td class="${typeClass}">
                ${sign}${formatMoney(amount)}
            </td>
            <td>
                <button class="delete-btn"
                    data-id="${id}">
                    Delete
                </button>
            </td>
        `;

        // Safely add user text
        row.children[0].textContent = description;
        row.children[1].textContent = category;
        row.children[2].textContent = date;

        transactionList.appendChild(row);

    });

    displayCategorySummary();

};

// Delete transaction
transactionList.addEventListener("click", (event) => {

    const button = event.target.closest(".delete-btn");

    if (!button) return;

    const id = button.dataset.id;

    transactions = transactions.filter(
        (transaction) => transaction.id !== id
    );

    saveTransactions();
    displayTransactions();

});

// Category-wise summary
const displayCategorySummary = () => {

    const categoryTotals = transactions.reduce(
        (summary, transaction) => {

            const { category, amount } = transaction;

            summary[category] =
                (summary[category] || 0) + amount;

            return summary;

        }, {}
    );

    categorySummary.innerHTML = "";

    const categories = Object.entries(categoryTotals);

    if (categories.length === 0) {

        categorySummary.innerHTML =
            "<p>No category data available.</p>";

        return;
    }

    categories.forEach(([category, amount]) => {

        const item = document.createElement("div");

        item.className = "category-item";

        const title = document.createElement("strong");
        title.textContent = category;

        const value = document.createElement("span");
        value.textContent = formatMoney(amount);

        item.append(title, value);

        categorySummary.appendChild(item);

    });

};

// Dark and light mode
const themeBtn = document.getElementById("themeBtn");

const applyTheme = (isDark) => {

    document.body.classList.toggle("dark", isDark);

    themeBtn.textContent = isDark
        ? "☀ Light Mode"
        : "🌙 Dark Mode";

};

let isDark = localStorage.getItem("darkMode") === "true";

applyTheme(isDark);

themeBtn.addEventListener("click", () => {

    isDark = !isDark;

    localStorage.setItem("darkMode", isDark);

    applyTheme(isDark);

});

// Export transactions as CSV
document.getElementById("exportBtn").addEventListener(
    "click", () => {

        if (transactions.length === 0) {
            alert("No transactions available to export.");
            return;
        }

        const headers = [
            "Description",
            "Amount",
            "Type",
            "Category",
            "Date"
        ];

        const rows = transactions.map(
            ({ description, amount, type, category, date }) => [
                description,
                amount,
                type,
                category,
                date
            ]
        );

        // Escape CSV values
        const csvEscape = (value) =>
            `"${String(value).replace(/"/g, '""')}"`;

        const csvContent = [
            headers,
            ...rows
        ].map(
            (row) => row.map(csvEscape).join(",")
        ).join("\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "my-transactions.csv";

        link.click();

        URL.revokeObjectURL(url);

    }
);

// Initial display
displayTransactions();
