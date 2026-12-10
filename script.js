// ========================================
// MYFINANCE — FIREBASE EDITION
// Shared Finance for Two Equal Owners
// ========================================

const $ = id => document.getElementById(id);

const loginPage = $("loginPage");
const dashboardPage = $("dashboardPage");
const loginForm = $("loginForm");
const logoutButton = $("logoutButton");

const formatRM = amount =>
  "RM " + Number(amount || 0).toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const today = new Date();

const localDate = date => {
  const d = new Date(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const currentMonth = localDate(today).slice(0, 7);

$("currentDate").textContent = today.toLocaleDateString("en-MY", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric"
});

$("transactionDate").value = localDate(today);
$("commitmentDueDate").value = localDate(today);


// ========================================
// FIREBASE CONFIGURATION
// ========================================

const firebaseConfig = {
  apiKey: "AIzaSyBiMDV1FxukGu1lnQwifrxcsPjCk0uSp48",
  authDomain: "myfinance-1ae0f.firebaseapp.com",
  projectId: "myfinance-1ae0f",
  storageBucket: "myfinance-1ae0f.firebasestorage.app",
  messagingSenderId: "538812226541",
  appId: "1:538812226541:web:1e1ebe6e0d1ba636bbe5e4"
};

let firebaseAuth = null;
let firestoreDb = null;
let sharedRef = null;
let firebaseFunctions = null;

let currentUser = null;
let unsubscribeShared = null;
let remoteReady = false;
let authMode = "signin";
let savingToCloud = false;


// ========================================
// LOCAL DATA
// ========================================

const defaultData = {
  transactions: [],
  commitments: [],
  budgets: []
};

function normalizeData(data) {
  return {
    transactions: Array.isArray(data?.transactions)
      ? data.transactions : [],
    commitments: Array.isArray(data?.commitments)
      ? data.commitments : [],
    budgets: Array.isArray(data?.budgets)
      ? data.budgets : []
  };
}

let financeData;

try {
  financeData = normalizeData(
    JSON.parse(localStorage.getItem("myFinanceData"))
  );
} catch (error) {
  financeData = normalizeData(defaultData);
}

function saveLocalData() {
  localStorage.setItem(
    "myFinanceData",
    JSON.stringify(financeData)
  );
}

function saveData() {
  saveLocalData();
  renderDashboard();

  if (remoteReady && sharedRef) {
    saveToCloud();
  }
}


// ========================================
// FIREBASE CLOUD SAVE
// ========================================

async function saveToCloud() {
  if (!remoteReady || !sharedRef || savingToCloud) return;

  savingToCloud = true;

  try {
    await firebaseFunctions.setDoc(sharedRef, {
      transactions: financeData.transactions,
      commitments: financeData.commitments,
      budgets: financeData.budgets,
      updatedAt: firebaseFunctions.serverTimestamp()
    }, { merge: true });

  } catch (error) {
    console.error("Cloud save error:", error);
    alert("Unable to sync your data. Please check your internet connection.");
  } finally {
    savingToCloud = false;
  }
}


// ========================================
// AUTHENTICATION MESSAGE
// ========================================

function showAuthMessage(message, isError = true) {
  const element = $("authMessage");

  element.textContent = message;
  element.style.color = isError ? "#d65c65" : "#25845f";
  element.style.fontSize = "13px";
  element.style.marginTop = "12px";
}

function setAuthMode(mode) {
  authMode = mode;

  $("authHeading").textContent =
    mode === "signin" ? "Welcome Back!" : "Create Your Account";

  $("authSubtitle").textContent =
    mode === "signin"
      ? "Sign in to manage your finances."
      : "Create your account to start managing finances.";

  $("authSubmitButton").textContent =
    mode === "signin" ? "Sign In" : "Create Account";

  $("authSwitchPrompt").textContent =
    mode === "signin"
      ? "Don't have an account?"
      : "Already have an account?";

  $("authModeToggle").textContent =
    mode === "signin" ? "Create Account" : "Sign In";

  $("password").autocomplete =
    mode === "signin" ? "current-password" : "new-password";

  $("authMessage").textContent = "";
}

$("authModeToggle").addEventListener("click", () => {
  setAuthMode(authMode === "signin" ? "signup" : "signin");
});


// ========================================
// LOGIN / CREATE ACCOUNT
// ========================================

loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!firebaseAuth || !firebaseFunctions) {
    showAuthMessage("Firebase is still loading. Please try again.");
    return;
  }

  const email = $("email").value.trim();
  const password = $("password").value;

  if (!email || !password) {
    showAuthMessage("Please enter your email and password.");
    return;
  }

  const submitButton = $("authSubmitButton");

  submitButton.disabled = true;
  submitButton.textContent = "Please wait...";
  $("authMessage").textContent = "";

  try {
    if (authMode === "signup") {
      await firebaseFunctions.createUserWithEmailAndPassword(
        firebaseAuth,
        email,
        password
      );
    } else {
      await firebaseFunctions.signInWithEmailAndPassword(
        firebaseAuth,
        email,
        password
      );
    }

  } catch (error) {
    console.error("Authentication error:", error);

    const messages = {
      "auth/email-already-in-use":
        "This email already has an account. Please sign in.",
      "auth/invalid-email":
        "Please enter a valid email address.",
      "auth/weak-password":
        "Password must contain at least 6 characters.",
      "auth/invalid-credential":
        "Incorrect email or password.",
      "auth/user-not-found":
        "Account not found. Please create an account first.",
      "auth/wrong-password":
        "Incorrect email or password.",
      "auth/network-request-failed":
        "Network error. Please check your internet connection."
    };

    showAuthMessage(
      messages[error.code] ||
      error.message ||
      "Unable to sign in. Please try again."
    );

  } finally {
    submitButton.disabled = false;
    submitButton.textContent =
      authMode === "signin" ? "Sign In" : "Create Account";
  }
});


// ========================================
// DASHBOARD SESSION
// ========================================

function openDashboard(email) {
  loginPage.classList.add("hidden");
  dashboardPage.classList.remove("hidden");

  $("userEmail").textContent = email || "My Account";

  renderDashboard();
}

function closeDashboard() {
  dashboardPage.classList.add("hidden");
  loginPage.classList.remove("hidden");

  $("authMessage").textContent = "";
  loginForm.reset();

  setAuthMode("signin");
}

logoutButton.addEventListener("click", async () => {
  if (!firebaseAuth) return;

  try {
    await firebaseFunctions.signOut(firebaseAuth);
  } catch (error) {
    console.error("Sign out error:", error);
    alert("Unable to sign out. Please try again.");
  }
});


// ========================================
// FIRESTORE LIVE DATA
// ========================================

async function connectSharedData(user) {
  currentUser = user;
  remoteReady = false;

  if (unsubscribeShared) {
    unsubscribeShared();
    unsubscribeShared = null;
  }

  sharedRef = firebaseFunctions.doc(
    firestoreDb,
    "sharedFinance",
    "main"
  );

  let firstSnapshot = true;
  let initializing = false;

  unsubscribeShared = firebaseFunctions.onSnapshot(
    sharedRef,

    async snapshot => {
      try {
        if (!snapshot.exists()) {
          if (firstSnapshot && !initializing) {
            initializing = true;

            await firebaseFunctions.setDoc(sharedRef, {
              transactions: financeData.transactions,
              commitments: financeData.commitments,
              budgets: financeData.budgets,
              createdAt: firebaseFunctions.serverTimestamp(),
              updatedAt: firebaseFunctions.serverTimestamp()
            });

            firstSnapshot = false;
            return;
          }

          return;
        }

        firstSnapshot = false;

        const cloudData = normalizeData(snapshot.data());

        financeData = cloudData;
        saveLocalData();

        remoteReady = true;
        openDashboard(user.email);

      } catch (error) {
        console.error("Firestore data error:", error);
        showAuthMessage(
          "Unable to load shared finance data. Please try again."
        );
      }
    },

    error => {
      console.error("Firestore listener error:", error);

      remoteReady = false;

      showAuthMessage(
        "Unable to access shared data. Please check Firestore Security Rules."
      );

      closeDashboard();
    }
  );
}


// ========================================
// FIREBASE INITIALIZATION
// ========================================

async function initializeFirebase() {
  try {
    const [
      appModule,
      authModule,
      firestoreModule
    ] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js")
    ]);

    const app = appModule.initializeApp(firebaseConfig);

    firebaseAuth = authModule.getAuth(app);
    firestoreDb = firestoreModule.getFirestore(app);

    firebaseFunctions = {
      createUserWithEmailAndPassword:
        authModule.createUserWithEmailAndPassword,
      signInWithEmailAndPassword:
        authModule.signInWithEmailAndPassword,
      signOut:
        authModule.signOut,
      onAuthStateChanged:
        authModule.onAuthStateChanged,
      doc:
        firestoreModule.doc,
      setDoc:
        firestoreModule.setDoc,
      onSnapshot:
        firestoreModule.onSnapshot,
      serverTimestamp:
        firestoreModule.serverTimestamp
    };

    showAuthMessage("Firebase connected. You can sign in.", false);

    firebaseFunctions.onAuthStateChanged(
      firebaseAuth,
      async user => {
        if (user) {
          await connectSharedData(user);
        } else {
          currentUser = null;
          remoteReady = false;

          if (unsubscribeShared) {
            unsubscribeShared();
            unsubscribeShared = null;
          }

          closeDashboard();
        }
      }
    );

  } catch (error) {
    console.error("Firebase initialization error:", error);

    showAuthMessage(
      "Unable to connect to Firebase. Please check your configuration."
    );
  }
}

initializeFirebase();


// ========================================
// CALCULATIONS
// ========================================

function getMonthlyTransactions() {
  return financeData.transactions.filter(transaction =>
    transaction.date &&
    transaction.date.startsWith(currentMonth)
  );
}

function getIncome() {
  return financeData.transactions
    .filter(t => t.type === "income")
    .reduce((total, t) => total + Number(t.amount || 0), 0);
}

function getExpenses() {
  return financeData.transactions
    .filter(t => t.type === "expense")
    .reduce((total, t) => total + Number(t.amount || 0), 0);
}

function getMonthlyIncome() {
  return getMonthlyTransactions()
    .filter(t => t.type === "income")
    .reduce((total, t) => total + Number(t.amount || 0), 0);
}

function getMonthlyExpenses() {
  return getMonthlyTransactions()
    .filter(t => t.type === "expense")
    .reduce((total, t) => total + Number(t.amount || 0), 0);
}

function getUnpaidCommitments() {
  return financeData.commitments
    .filter(c => !c.paid)
    .reduce((total, c) => total + Number(c.amount || 0), 0);
}


// ========================================
// DASHBOARD SUMMARY
// ========================================

function renderSummary() {
  const balance = getIncome() - getExpenses();

  $("currentBalance").textContent = formatRM(balance);
  $("monthlyIncome").textContent = formatRM(getMonthlyIncome());
  $("monthlyExpenses").textContent = formatRM(getMonthlyExpenses());
  $("unpaidCommitments").textContent = formatRM(getUnpaidCommitments());

  $("dashboardOutstanding").textContent = formatRM(getUnpaidCommitments());
  $("fullOutstanding").textContent = formatRM(getUnpaidCommitments());
}


// ========================================
// ADD TRANSACTION
// ========================================

$("transactionForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const type = $("transactionType").value;
  const amount = Number($("transactionAmount").value);
  const category = $("transactionCategory").value;
  const date = $("transactionDate").value;
  const description = $("transactionDescription").value.trim();

  if (!description || !date || !Number.isFinite(amount) || amount <= 0) {
    alert("Please enter valid transaction details.");
    return;
  }

  financeData.transactions.push({
    id: Date.now(),
    type,
    amount,
    category,
    date,
    description
  });

  saveData();

  this.reset();
  $("transactionDate").value = localDate(today);

  alert("Transaction added successfully!");
});


// ========================================
// TRANSACTION CATEGORY OPTIONS
// ========================================

function updateCategoryOptions() {
  const type = $("transactionType").value;

  const categories = type === "income"
    ? ["Salary", "Business Income", "Investment", "Bonus", "Other Income"]
    : [
        "Food & Dining",
        "Transport",
        "Housing",
        "Bills & Utilities",
        "Shopping",
        "Healthcare",
        "Entertainment",
        "Education",
        "Other"
      ];

  $("transactionCategory").innerHTML = categories
    .map(category =>
      `<option value="${category}">${category}</option>`
    )
    .join("");
}

$("transactionType").addEventListener("change", updateCategoryOptions);
updateCategoryOptions();


// ========================================
// TRANSACTION TABLE
// ========================================

function renderTransactions() {
  const sorted = [...financeData.transactions].sort((a, b) =>
    b.date.localeCompare(a.date) || b.id - a.id
  );

  const table = $("transactionTable");

  if (!sorted.length) {
    table.innerHTML = `
      <tr>
        <td colspan="6" class="empty-message">
          No transactions recorded yet.
        </td>
      </tr>
    `;
  } else {
    table.innerHTML = sorted.map(t => `
      <tr>
        <td>${escapeHTML(t.description)}</td>
        <td>${escapeHTML(t.category)}</td>
        <td>${escapeHTML(t.date)}</td>
        <td>${escapeHTML(t.type)}</td>
        <td class="${t.type === "income" ? "income-text" : "expense-text"}">
          ${t.type === "income" ? "+" : "−"}${formatRM(t.amount)}
        </td>
        <td>
          <button class="delete-button"
            data-delete-transaction="${t.id}"
            title="Delete transaction">×</button>
        </td>
      </tr>
    `).join("");
  }

  const recent = sorted.slice(0, 5);

  $("recentTransactions").innerHTML = recent.length
    ? recent.map(t => `
        <div class="recent-item">
          <div class="recent-info">
            <strong>${escapeHTML(t.description)}</strong>
            <small>${escapeHTML(t.category)} · ${escapeHTML(t.date)}</small>
          </div>
          <div class="recent-amount ${t.type === "income" ? "income-text" : "expense-text"}">
            ${t.type === "income" ? "+" : "−"}${formatRM(t.amount)}
          </div>
        </div>
      `).join("")
    : `<p class="empty-message">No transactions yet.</p>`;
}


// ========================================
// DELETE TRANSACTIONS
// ========================================

document.addEventListener("click", function(event) {
  const button = event.target.closest("[data-delete-transaction]");
  if (!button) return;

  const id = Number(button.dataset.deleteTransaction);

  if (!confirm("Delete this transaction?")) return;

  financeData.transactions = financeData.transactions.filter(t => t.id !== id);
  saveData();
});


// ========================================
// MONTHLY COMMITMENTS
// ========================================

$("commitmentForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const name = $("commitmentName").value.trim();
  const amount = Number($("commitmentAmount").value);
  const due = $("commitmentDueDate").value;

  if (!name || !due || !Number.isFinite(amount) || amount <= 0) {
    alert("Please enter valid commitment details.");
    return;
  }

  financeData.commitments.push({
    id: Date.now(),
    name,
    amount,
    due,
    paid: false
  });

  saveData();

  this.reset();
  $("commitmentDueDate").value = localDate(today);

  alert("Commitment added successfully!");
});


// ========================================
// RENDER COMMITMENT CHECKLIST
// ========================================

function renderCommitments() {
  const html = financeData.commitments.map(c => `
    <div class="commitment-item ${c.paid ? "paid" : ""}">
      <input type="checkbox"
        data-toggle-commitment="${c.id}"
        ${c.paid ? "checked" : ""}>

      <span class="commitment-info">
        <strong>${escapeHTML(c.name)}</strong>
        <small>
          Due ${new Date(c.due + "T00:00:00").toLocaleDateString(
            "en-MY",
            { day: "numeric", month: "short", year: "numeric" }
          )}
        </small>
      </span>

      <span class="commitment-amount">${formatRM(c.amount)}</span>

      <button type="button"
        class="delete-button"
        data-delete-commitment="${c.id}"
        title="Delete commitment"
        aria-label="Delete ${escapeHTML(c.name)}">×</button>
    </div>
  `).join("");

  const empty = `<p class="empty-message">No commitments added yet.</p>`;

  $("dashboardCommitmentList").innerHTML = html || empty;
  $("fullCommitmentList").innerHTML = html || empty;
}


// ========================================
// PAID / UNPAID CHECKLIST
// ========================================

document.addEventListener("change", function(event) {
  const checkbox = event.target.closest("[data-toggle-commitment]");
  if (!checkbox) return;

  const id = Number(checkbox.dataset.toggleCommitment);

  const commitment = financeData.commitments.find(c => c.id === id);
  if (!commitment) return;

  commitment.paid = checkbox.checked;
  saveData();
});


// ========================================
// DELETE COMMITMENTS
// ========================================

document.addEventListener("click", function(event) {
  const button = event.target.closest("[data-delete-commitment]");
  if (!button) return;

  const id = Number(button.dataset.deleteCommitment);

  const commitment = financeData.commitments.find(c => c.id === id);
  if (!commitment) return;

  const confirmed = confirm(
    `Are you sure you want to delete "${commitment.name}"?`
  );

  if (!confirmed) return;

  financeData.commitments = financeData.commitments.filter(
    c => c.id !== id
  );

  saveData();
});


// ========================================
// EXPENSE PIE CHART
// ========================================

function renderExpenseChart() {
  const expenses = getMonthlyTransactions()
    .filter(t => t.type === "expense");

  const categoryTotals = {};

  expenses.forEach(t => {
    categoryTotals[t.category] =
      (categoryTotals[t.category] || 0) + Number(t.amount || 0);
  });

  const entries = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1]);

  const total = expenses.reduce(
    (sum, t) => sum + Number(t.amount || 0), 0
  );

  $("chartTotal").textContent =
    "RM " + Math.round(total).toLocaleString("en-MY");

  const colors = [
    "#476b8a", "#7bb59b", "#e7bd72", "#9d91c8",
    "#e58e91", "#78a9b8", "#b8a07b", "#6c9c8b"
  ];

  if (total === 0) {
    $("expenseChart").style.background = "#edf0f4";
    $("chartLegend").innerHTML =
      `<p class="empty-message">No expenses recorded this month.</p>`;
    return;
  }

  let position = 0;

  const segments = entries.map(([category, amount], index) => {
    const start = position;
    position += amount / total * 100;
    return `${colors[index % colors.length]} ${start}% ${position}%`;
  });

  $("expenseChart").style.background =
    `conic-gradient(${segments.join(",")})`;

  $("chartLegend").innerHTML = entries.map(
    ([category, amount], index) => `
      <div class="legend-item">
        <span class="legend-name">
          <i class="legend-dot"
            style="background:${colors[index % colors.length]}"></i>
          ${escapeHTML(category)}
        </span>
        <strong>${formatRM(amount)}</strong>
      </div>
    `
  ).join("");
}


// ========================================
// FINANCIAL REPORTS
// ========================================

$("reportMonth").value = currentMonth;

function getReportTransactions() {
  const selectedMonth = $("reportMonth").value || currentMonth;

  return financeData.transactions.filter(transaction =>
    transaction.date && transaction.date.startsWith(selectedMonth)
  );
}

function renderFinancialReports() {
  const transactions = getReportTransactions();

  const incomeTransactions = transactions.filter(t => t.type === "income");
  const expenseTransactions = transactions.filter(t => t.type === "expense");

  const totalIncome = incomeTransactions.reduce(
    (total, t) => total + Number(t.amount || 0), 0
  );

  const totalExpenses = expenseTransactions.reduce(
    (total, t) => total + Number(t.amount || 0), 0
  );

  const netSavings = totalIncome - totalExpenses;

  $("reportIncome").textContent = formatRM(totalIncome);
  $("reportExpenses").textContent = formatRM(totalExpenses);
  $("reportSavings").textContent = formatRM(netSavings);

  $("reportSavings").style.color =
    netSavings >= 0 ? "#25845f" : "#d65c65";

  $("reportIncomeValue").textContent = formatRM(totalIncome);
  $("reportExpenseValue").textContent = formatRM(totalExpenses);

  const maximum = Math.max(totalIncome, totalExpenses, 1);

  $("reportIncomeBar").style.width =
    (totalIncome / maximum * 100) + "%";

  $("reportExpenseBar").style.width =
    (totalExpenses / maximum * 100) + "%";

  const categoryTotals = {};

  expenseTransactions.forEach(transaction => {
    const category = transaction.category || "Other";

    categoryTotals[category] =
      (categoryTotals[category] || 0) +
      Number(transaction.amount || 0);
  });

  const entries = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1]);

  const colors = [
    "#476b8a", "#7bb59b", "#e7bd72", "#9d91c8",
    "#e58e91", "#78a9b8", "#b8a07b", "#6c9c8b"
  ];

  if (!entries.length) {
    $("reportExpenseBreakdown").innerHTML = `
      <p class="empty-message">No expenses recorded for this month.</p>
    `;
  } else {
    $("reportExpenseBreakdown").innerHTML = entries.map(
      ([category, amount], index) => {
        const percentage = totalExpenses > 0
          ? amount / totalExpenses * 100 : 0;

        const color = colors[index % colors.length];

        return `
          <div class="report-breakdown-item" style="margin-bottom:18px;">
            <div style="
              display:flex;justify-content:space-between;
              align-items:center;gap:10px;margin-bottom:8px;
            ">
              <span style="
                display:flex;align-items:center;gap:8px;
                font-size:13px;color:#263d58;
              ">
                <i style="
                  display:inline-block;width:10px;height:10px;
                  border-radius:50%;background:${color};flex-shrink:0;
                "></i>
                ${escapeHTML(category)}
              </span>
              <strong style="font-size:13px;white-space:nowrap;">
                ${formatRM(amount)}
              </strong>
            </div>

            <div style="
              width:100%;height:8px;background:#edf0f4;
              border-radius:20px;overflow:hidden;
            ">
              <div style="
                width:${percentage}%;height:100%;
                background:${color};border-radius:20px;
              "></div>
            </div>

            <small style="
              display:block;margin-top:5px;
              color:#8991a2;font-size:11px;
            ">
              ${percentage.toFixed(1)}% of total expenses
            </small>
          </div>
        `;
      }
    ).join("");
  }
}

$("reportMonth").addEventListener("change", renderFinancialReports);


// ========================================
// BUDGET MANAGEMENT
// ========================================

$("budgetMonth").value = currentMonth;

function getBudgetTransactions() {
  const selectedMonth = $("budgetMonth").value || currentMonth;

  return financeData.transactions.filter(transaction =>
    transaction.type === "expense" &&
    transaction.date &&
    transaction.date.startsWith(selectedMonth)
  );
}

function getCategorySpending(category) {
  return getBudgetTransactions()
    .filter(transaction => transaction.category === category)
    .reduce((total, transaction) =>
      total + Number(transaction.amount || 0), 0);
}

function renderBudgets() {
  const selectedMonth = $("budgetMonth").value || currentMonth;

  const monthlyBudgets = financeData.budgets.filter(
    budget => budget.month === selectedMonth
  );

  const monthlyExpenses = getBudgetTransactions();

  const totalBudget = monthlyBudgets.reduce(
    (total, budget) => total + Number(budget.amount || 0), 0
  );

  const totalSpent = monthlyExpenses.reduce(
    (total, transaction) =>
      total + Number(transaction.amount || 0), 0
  );

  const remaining = totalBudget - totalSpent;

  $("budgetTotal").textContent = formatRM(totalBudget);
  $("budgetSpent").textContent = formatRM(totalSpent);
  $("budgetRemaining").textContent = formatRM(remaining);

  $("budgetRemaining").style.color =
    remaining < 0 ? "#d65c65" : "#25845f";

  if (!monthlyBudgets.length) {
    $("budgetList").innerHTML = `
      <div class="empty-message">
        <p>No budgets created for this month yet.</p>
        <small>Add your first monthly category budget above.</small>
      </div>
    `;
    return;
  }

  const sortedBudgets = [...monthlyBudgets].sort(
    (a, b) => a.category.localeCompare(b.category)
  );

  $("budgetList").innerHTML = sortedBudgets.map(budget => {
    const amount = Number(budget.amount || 0);
    const spent = getCategorySpending(budget.category);
    const categoryRemaining = amount - spent;

    const percentage = amount > 0 ? spent / amount * 100 : 0;
    const progressWidth = Math.min(percentage, 100);

    let status = "safe";
    let statusText = "Within budget";
    let progressClass = "";

    if (percentage >= 100) {
      status = "danger";
      statusText = "Over budget";
      progressClass = "danger";
    } else if (percentage >= 80) {
      status = "warning";
      statusText = "Almost at limit";
      progressClass = "warning";
    }

    return `
      <div class="budget-item">
        <div class="budget-item-header">
          <div class="budget-item-info">
            <strong>${escapeHTML(budget.category)}</strong>
            <span class="budget-status ${status}">${statusText}</span>
          </div>
          <div class="budget-item-amount">${formatRM(amount)}</div>
        </div>

        <div class="budget-progress-track">
          <div class="budget-progress-fill ${progressClass}"
            style="width:${progressWidth}%"></div>
        </div>

        <div class="budget-item-footer">
          <span>Spent: <strong>${formatRM(spent)}</strong></span>
          <span class="budget-percentage">${percentage.toFixed(1)}%</span>
          <span>
            ${categoryRemaining >= 0 ? "Remaining:" : "Exceeded:"}
            <strong>${formatRM(Math.abs(categoryRemaining))}</strong>
          </span>
        </div>

        <div class="budget-item-actions">
          <button type="button" class="budget-delete-button"
            data-delete-budget="${budget.id}">
            Delete Budget
          </button>
        </div>
      </div>
    `;
  }).join("");
}

$("budgetForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const category = $("budgetCategory").value;
  const amount = Number($("budgetAmount").value);
  const month = $("budgetMonth").value || currentMonth;

  if (!category || !Number.isFinite(amount) || amount <= 0) {
    alert("Please enter a valid budget amount.");
    return;
  }

  const existingBudget = financeData.budgets.find(
    budget =>
      budget.category === category &&
      budget.month === month
  );

  if (existingBudget) {
    existingBudget.amount = amount;
    alert("Budget updated successfully!");
  } else {
    financeData.budgets.push({
      id: Date.now(),
      category,
      amount,
      month
    });

    alert("Budget saved successfully!");
  }

  $("budgetAmount").value = "";
  saveData();
});

$("budgetMonth").addEventListener("change", renderBudgets);

document.addEventListener("click", function(event) {
  const button = event.target.closest("[data-delete-budget]");
  if (!button) return;

  const id = Number(button.dataset.deleteBudget);

  if (!confirm("Delete this budget?")) return;

  financeData.budgets = financeData.budgets.filter(
    budget => budget.id !== id
  );

  saveData();
});


// ========================================
// NAVIGATION
// ========================================

function showPage(pageName) {
  document.querySelectorAll(".content-page").forEach(page => {
    page.classList.remove("active");
  });

  const selectedPage = $(pageName + "View");
  if (!selectedPage) return;

  selectedPage.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });

  const headings = {
    dashboard: "Dashboard",
    transactions: "Transactions",
    commitments: "Commitments",
    reports: "Financial Reports",
    budgets: "Budget Management"
  };

  $("pageHeading").textContent = headings[pageName] || "Dashboard";

  if (pageName === "reports") renderFinancialReports();
  if (pageName === "budgets") renderBudgets();
}


// ========================================
// SECURITY: ESCAPE USER INPUT
// ========================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}


// ========================================
// NAVIGATION EVENTS
// ========================================

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", function() {
    showPage(this.dataset.page);
  });
});

document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", function() {
    showPage(this.dataset.open);
  });
});


// ========================================
// RENDER ALL DASHBOARD COMPONENTS
// ========================================

function renderDashboard() {
  renderSummary();
  renderTransactions();
  renderCommitments();
  renderExpenseChart();
  renderFinancialReports();
  renderBudgets();
}

renderDashboard();