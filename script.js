
// ========================================
// MYFINANCE — FIREBASE EDITION
// Shared Finance for Two Equal Owners
// ========================================

const $ = id => document.getElementById(id);


// ========================================
// ELEGANT NOTIFICATIONS
// ========================================

function initializeNotifications() {
  if ($("notificationContainer")) return;

  const style = document.createElement("style");

  style.textContent = `
    #notificationContainer {
      position: fixed;
      top: 22px;
      right: 22px;
      z-index: 99999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: min(370px, calc(100vw - 32px));
      pointer-events: none;
    }

    .app-notification {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 15px 16px;
      border: 1px solid var(--border);
      border-radius: 13px;
      background: var(--surface);
      color: var(--text);
      box-shadow: 0 12px 35px rgba(0,0,0,.13);
      pointer-events: auto;
      animation: notificationEnter .3s ease forwards;
      transition: opacity .25s ease, transform .25s ease;
    }

    .app-notification.removing {
      opacity: 0;
      transform: translateX(20px);
    }

    .notification-icon {
      width: 27px;
      height: 27px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      font-size: 14px;
      font-weight: 800;
    }

    .notification-content {
      flex: 1;
      min-width: 0;
    }

    .notification-title {
      display: block;
      margin-bottom: 3px;
      color: var(--navy);
      font-size: 12px;
      font-weight: 700;
    }

    .notification-message {
      display: block;
      color: var(--muted);
      font-size: 11px;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }

    .notification-close {
      width: 24px;
      height: 24px;
      flex-shrink: 0;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      font-size: 17px;
      line-height: 1;
    }

    .notification-close:hover {
      background: var(--surface-hover);
      color: var(--text);
    }

    .app-notification.success .notification-icon {
      color: #25845f;
      background: #e8f4ee;
    }

    .app-notification.error .notification-icon {
      color: #d65c65;
      background: #fbecee;
    }

    .app-notification.warning .notification-icon {
      color: #c28a32;
      background: #fbf3e6;
    }

    .app-notification.info .notification-icon {
      color: #476b8a;
      background: #eaf0f6;
    }

    :root[data-theme="dark"] .app-notification {
      box-shadow: 0 12px 35px rgba(0,0,0,.32);
    }

    :root[data-theme="dark"] .app-notification.success .notification-icon {
      color: #8fd2b3;
      background: #203e36;
    }

    :root[data-theme="dark"] .app-notification.error .notification-icon {
      color: #ff9ca3;
      background: #472d36;
    }

    :root[data-theme="dark"] .app-notification.warning .notification-icon {
      color: #f0c57e;
      background: #443a2b;
    }

    :root[data-theme="dark"] .app-notification.info .notification-icon {
      color: #9fc5e8;
      background: #293e53;
    }

    @keyframes notificationEnter {
      from {
        opacity: 0;
        transform: translateX(20px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    @media (max-width: 700px) {
      #notificationContainer {
        top: 12px;
        right: 12px;
        left: 12px;
        width: auto;
      }

      .app-notification {
        padding: 13px 14px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .app-notification {
        animation: none;
      }
    }
  `;

  document.head.appendChild(style);

  const container = document.createElement("div");
  container.id = "notificationContainer";
  container.setAttribute("aria-live", "polite");
  container.setAttribute("aria-relevant", "additions");
  document.body.appendChild(container);
}

function showToast(message, type = "success", duration = 3500) {
  initializeNotifications();

  const container = $("notificationContainer");
  if (!container) return;

  const settings = {
    success: { title: "Success", icon: "✓" },
    error: { title: "Something went wrong", icon: "!" },
    warning: { title: "Please check", icon: "!" },
    info: { title: "Information", icon: "i" }
  };

  const selected = settings[type] || settings.info;

  const notification = document.createElement("div");
  notification.className = `app-notification ${type}`;
  notification.setAttribute(
    "role",
    type === "error" ? "alert" : "status"
  );

  const icon = document.createElement("span");
  icon.className = "notification-icon";
  icon.textContent = selected.icon;

  const content = document.createElement("div");
  content.className = "notification-content";

  const title = document.createElement("strong");
  title.className = "notification-title";
  title.textContent = selected.title;

  const text = document.createElement("span");
  text.className = "notification-message";
  text.textContent = message;

  content.append(title, text);

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "notification-close";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Dismiss notification");

  notification.append(icon, content, closeButton);
  container.appendChild(notification);

  const removeNotification = () => {
    if (!notification.isConnected) return;

    notification.classList.add("removing");

    setTimeout(() => {
      notification.remove();
    }, 250);
  };

  closeButton.addEventListener("click", removeNotification);

  if (duration > 0) {
    setTimeout(removeNotification, duration);
  }

  while (container.children.length > 4) {
    container.firstElementChild.remove();
  }
}

initializeNotifications();


// ========================================
// THEME SETTINGS
// ========================================

const THEME_STORAGE_KEY = "myFinanceTheme";
const VALID_THEMES = ["light", "dark", "system"];

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return VALID_THEMES.includes(saved) ? saved : "system";
  } catch (error) {
    return "system";
  }
}

let selectedTheme = getSavedTheme();

const systemThemeQuery = window.matchMedia
  ? window.matchMedia("(prefers-color-scheme: dark)")
  : null;

function applyTheme() {
  const useDarkTheme =
    selectedTheme === "dark" ||
    (selectedTheme === "system" && systemThemeQuery?.matches);

  const effectiveTheme = useDarkTheme ? "dark" : "light";

  document.documentElement.dataset.theme = effectiveTheme;

  const themeColor = document.querySelector(
    'meta[name="theme-color"]'
  );

  if (themeColor) {
    themeColor.content = useDarkTheme ? "#111923" : "#263d58";
  }

  document.querySelectorAll("[data-theme-select]").forEach(select => {
    select.value = selectedTheme;
  });
}

function setTheme(theme) {
  if (!VALID_THEMES.includes(theme)) return;

  selectedTheme = theme;

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.warn("Unable to save theme preference:", error);
  }

  applyTheme();
}

function createThemeControl() {
  const wrapper = document.createElement("div");
  wrapper.className = "theme-control";

  wrapper.innerHTML = `
    <label class="theme-control-label">Theme</label>
    <select class="theme-select" data-theme-select
      aria-label="Choose appearance theme">
      <option value="light">Light Mode</option>
      <option value="dark">Dark Mode</option>
      <option value="system">System Default</option>
    </select>
  `;

  const select = wrapper.querySelector("[data-theme-select]");

  select.addEventListener("change", () => {
    setTheme(select.value);
  });

  return wrapper;
}

function initializeThemeControls() {
  const loginContainer = document.querySelector(".login-container");
  const dashboardHeader = document.querySelector(".dashboard-header");

  if (loginContainer && !loginContainer.querySelector(".theme-control")) {
    loginContainer.appendChild(createThemeControl());
  }

  if (dashboardHeader && !dashboardHeader.querySelector(".theme-control")) {
    dashboardHeader.appendChild(createThemeControl());
  }

  applyTheme();
}

applyTheme();
initializeThemeControls();

if (systemThemeQuery) {
  const handleSystemThemeChange = () => {
    if (selectedTheme === "system") {
      applyTheme();
    }
  };

  if (systemThemeQuery.addEventListener) {
    systemThemeQuery.addEventListener("change", handleSystemThemeChange);
  } else if (systemThemeQuery.addListener) {
    systemThemeQuery.addListener(handleSystemThemeChange);
  }
}


// ========================================
// PAGE ELEMENTS
// ========================================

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

if ($("currentDate")) {
  $("currentDate").textContent = today.toLocaleDateString("en-MY", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

if ($("transactionDate")) {
  $("transactionDate").value = localDate(today);
}

if ($("commitmentDueDate")) {
  $("commitmentDueDate").value = localDate(today);
}


// ========================================
// FIREBASE SYNC STATUS INDICATOR
// ========================================

function initializeSyncIndicator() {
  if ($("syncStatus")) return;

  const style = document.createElement("style");

  style.textContent = `
    #syncStatus {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 30px;
      background: var(--surface);
      color: var(--muted);
      font-size: 11px;
      font-weight: 600;
      white-space: nowrap;
    }

    #syncStatus .sync-indicator-dot {
      width: 8px;
      height: 8px;
      flex-shrink: 0;
      border-radius: 50%;
      background: #8991a2;
    }

    #syncStatus.sync-connected .sync-indicator-dot,
    #syncStatus.sync-saved .sync-indicator-dot {
      background: #25845f;
    }

    #syncStatus.sync-syncing .sync-indicator-dot {
      background: #c28a32;
      animation: syncPulse 1s infinite;
    }

    #syncStatus.sync-offline .sync-indicator-dot,
    #syncStatus.sync-error .sync-indicator-dot {
      background: #d65c65;
    }

    #syncStatus.sync-connected,
    #syncStatus.sync-saved {
      color: #25845f;
    }

    #syncStatus.sync-syncing {
      color: #c28a32;
    }

    #syncStatus.sync-offline,
    #syncStatus.sync-error {
      color: #d65c65;
    }

    @keyframes syncPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: .3; }
    }

    :root[data-theme="dark"] #syncStatus.sync-connected,
    :root[data-theme="dark"] #syncStatus.sync-saved {
      color: #8fd2b3;
    }

    :root[data-theme="dark"] #syncStatus.sync-syncing {
      color: #f0c57e;
    }

    :root[data-theme="dark"] #syncStatus.sync-offline,
    :root[data-theme="dark"] #syncStatus.sync-error {
      color: #ff9ca3;
    }

    @media (max-width: 700px) {
      #syncStatus {
        padding: 7px 9px;
        font-size: 10px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      #syncStatus.sync-syncing .sync-indicator-dot {
        animation: none;
      }
    }
  `;

  document.head.appendChild(style);

  const indicator = document.createElement("div");
  indicator.id = "syncStatus";
  indicator.className = "sync-connecting";
  indicator.setAttribute("role", "status");
  indicator.setAttribute("aria-live", "polite");

  indicator.innerHTML = `
    <span class="sync-indicator-dot"></span>
    <span class="sync-status-text">Connecting...</span>
  `;

  const header = document.querySelector(".dashboard-header");

  if (header) {
    const userEmail = $("userEmail");

    if (userEmail && userEmail.parentElement) {
      userEmail.parentElement.appendChild(indicator);
    } else {
      header.appendChild(indicator);
    }
  }
}

function setSyncStatus(status, message) {
  initializeSyncIndicator();

  const indicator = $("syncStatus");
  if (!indicator) return;

  const validStatuses = [
    "connecting",
    "connected",
    "syncing",
    "saved",
    "offline",
    "error"
  ];

  if (!validStatuses.includes(status)) return;

  indicator.className = `sync-${status}`;

  const text = indicator.querySelector(".sync-status-text");

  const messages = {
    connecting: "Connecting...",
    connected: "Connected",
    syncing: "Syncing...",
    saved: "All changes saved",
    offline: "Offline",
    error: "Sync failed"
  };

  if (text) {
    text.textContent = message || messages[status];
  }
}

initializeSyncIndicator();

window.addEventListener("online", () => {
  if (remoteReady && sharedRef) {
    setSyncStatus("syncing", "Reconnecting...");
    saveToCloud();
  } else {
    setSyncStatus("connecting", "Reconnecting...");
  }
});

window.addEventListener("offline", () => {
  setSyncStatus("offline", "No internet connection");
});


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
let cloudSavePending = false;


// ========================================
// DATA STRUCTURE
// ========================================

const defaultData = {
  transactions: [],
  commitments: [],
  budgets: [],
  savings: []
};

function normalizeData(data) {
  return {
    transactions: Array.isArray(data?.transactions)
      ? data.transactions : [],
    commitments: Array.isArray(data?.commitments)
      ? data.commitments : [],
    budgets: Array.isArray(data?.budgets)
      ? data.budgets : [],
    savings: Array.isArray(data?.savings)
      ? data.savings : []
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
  if (!remoteReady || !sharedRef) return;

  if (savingToCloud) {
    cloudSavePending = true;
    setSyncStatus("syncing");
    return;
  }

  savingToCloud = true;
  setSyncStatus("syncing");

  try {
    do {
      cloudSavePending = false;

      await firebaseFunctions.setDoc(sharedRef, {
        transactions: financeData.transactions,
        commitments: financeData.commitments,
        budgets: financeData.budgets,
        savings: financeData.savings,
        updatedAt: firebaseFunctions.serverTimestamp()
      }, { merge: true });

    } while (cloudSavePending);

    setSyncStatus(
      navigator.onLine ? "saved" : "offline"
    );

  } catch (error) {
    console.error("Cloud save error:", error);

    setSyncStatus(
      navigator.onLine ? "error" : "offline"
    );

    showToast(
      "Unable to sync your data. Please check your internet connection.",
      "error",
      5000
    );
  } finally {
    savingToCloud = false;
  }
}


// ========================================
// AUTHENTICATION
// ========================================

function showAuthMessage(message, isError = true) {
  const element = $("authMessage");
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#d65c65" : "#25845f";
  element.style.fontSize = "13px";
  element.style.marginTop = "12px";
}

function setAuthMode(mode) {
  authMode = mode;

  const authHeading = $("authHeading");
  const authSubtitle = $("authSubtitle");
  const authSubmitButton = $("authSubmitButton");
  const authSwitchPrompt = $("authSwitchPrompt");
  const authModeToggle = $("authModeToggle");
  const passwordInput = $("password");
  const authMessage = $("authMessage");

  if (authHeading) {
    authHeading.textContent =
      mode === "signin" ? "Welcome Back!" : "Create Your Account";
  }

  if (authSubtitle) {
    authSubtitle.textContent =
      mode === "signin"
        ? "Sign in to manage your finances."
        : "Create your account to start managing finances.";
  }

  if (authSubmitButton) {
    authSubmitButton.textContent =
      mode === "signin" ? "Sign In" : "Create Account";
  }

  if (authSwitchPrompt) {
    authSwitchPrompt.textContent =
      mode === "signin"
        ? "Don't have an account?"
        : "Already have an account?";
  }

  if (authModeToggle) {
    authModeToggle.textContent =
      mode === "signin" ? "Create Account" : "Sign In";
  }

  if (passwordInput) {
    passwordInput.autocomplete =
      mode === "signin" ? "current-password" : "new-password";
  }

  if (authMessage) {
    authMessage.textContent = "";
  }
}

if ($("authModeToggle")) {
  $("authModeToggle").addEventListener("click", () => {
    setAuthMode(authMode === "signin" ? "signup" : "signin");
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!firebaseAuth || !firebaseFunctions) {
      showAuthMessage("Firebase is still loading. Please try again.");
      return;
    }

    const email = $("email")?.value.trim() || "";
    const password = $("password")?.value || "";

    if (!email || !password) {
      showAuthMessage("Please enter your email and password.");
      return;
    }

    const submitButton = $("authSubmitButton");
    const authMessage = $("authMessage");

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Please wait...";
    }

    if (authMessage) {
      authMessage.textContent = "";
    }

    try {
      if (authMode === "signup") {
        await firebaseFunctions.createUserWithEmailAndPassword(
          firebaseAuth, email, password
        );
      } else {
        await firebaseFunctions.signInWithEmailAndPassword(
          firebaseAuth, email, password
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
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent =
          authMode === "signin" ? "Sign In" : "Create Account";
      }
    }
  });
}


// ========================================
// DASHBOARD SESSION
// ========================================

function openDashboard(email) {
  if (loginPage) loginPage.classList.add("hidden");
  if (dashboardPage) dashboardPage.classList.remove("hidden");

  if ($("userEmail")) {
    $("userEmail").textContent = email || "My Account";
  }

  renderDashboard();
}

function closeDashboard() {
  if (dashboardPage) dashboardPage.classList.add("hidden");
  if (loginPage) loginPage.classList.remove("hidden");

  if ($("authMessage")) {
    $("authMessage").textContent = "";
  }

  if (loginForm) {
    loginForm.reset();
  }

  setAuthMode("signin");
  setSyncStatus("connecting", "Not connected");
}

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    if (!firebaseAuth || !firebaseFunctions) return;

    try {
      await firebaseFunctions.signOut(firebaseAuth);
      showToast("You have signed out successfully.", "success");
    } catch (error) {
      console.error("Sign out error:", error);
      showToast("Unable to sign out. Please try again.", "error");
    }
  });
}


// ========================================
// FIRESTORE LIVE DATA
// ========================================

async function connectSharedData(user) {
  currentUser = user;
  remoteReady = false;

  setSyncStatus("connecting");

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
              savings: financeData.savings,
              createdAt: firebaseFunctions.serverTimestamp(),
              updatedAt: firebaseFunctions.serverTimestamp()
            });

            firstSnapshot = false;
            return;
          }

          return;
        }

        firstSnapshot = false;

        financeData = normalizeData(snapshot.data());
        saveLocalData();

        remoteReady = true;
        openDashboard(user.email);

        setSyncStatus(
          navigator.onLine ? "saved" : "offline"
        );

      } catch (error) {
        console.error("Firestore data error:", error);

        setSyncStatus("error");

        showAuthMessage(
          "Unable to load shared finance data. Please try again."
        );
      }
    },

    error => {
      console.error("Firestore listener error:", error);

      remoteReady = false;
      setSyncStatus("error");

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

    setSyncStatus("error");

    showAuthMessage(
      "Unable to connect to Firebase. Please check your configuration."
    );
  }
}

initializeFirebase();


// ========================================
// CATEGORY LISTS — FINAL VERSION
// ========================================

const incomeCategories = [
  "Bonus",
  "Overtime",
  "Salary",
  "Side Job",
  "Vehicle Claim Allowance"
];

const expenseCategories = [
  "Atome",
  "Bills & Utilities",
  "Car Loan",
  "Coway",
  "Education",
  "Food & Dining",
  "Great Eastern Takaful",
  "Groceries",
  "Housing Loan",
  "Shopee Loan",
  "Shopee Pay",
  "TikTok",
  "Other"
];

const commitmentCategories = [
  "Atome",
  "Car Loan",
  "Coway",
  "Great Eastern Takaful",
  "Housing Loan",
  "Shopee Loan",
  "Shopee Pay",
  "TikTok",
  "Other"
];


// ========================================
// SECURITY: ESCAPE USER INPUT
// ========================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}


// ========================================
// CALCULATIONS
// ========================================

function getMonthlyTransactions(month = currentMonth) {
  return financeData.transactions.filter(transaction =>
    transaction.date &&
    transaction.date.startsWith(month)
  );
}

function sumAmounts(items) {
  return items.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );
}

function getIncome() {
  return sumAmounts(
    financeData.transactions.filter(t => t.type === "income")
  );
}

function getExpenses() {
  return sumAmounts(
    financeData.transactions.filter(t => t.type === "expense")
  );
}

function getMonthlyIncome() {
  return sumAmounts(
    getMonthlyTransactions().filter(t => t.type === "income")
  );
}

function getMonthlyExpenses() {
  return sumAmounts(
    getMonthlyTransactions().filter(t => t.type === "expense")
  );
}

function getCommitmentMonth(commitment) {
  return commitment.month ||
    (commitment.due ? commitment.due.slice(0, 7) : "");
}

function getCurrentMonthCommitments() {
  return financeData.commitments.filter(c =>
    getCommitmentMonth(c) === currentMonth
  );
}

function getUnpaidCommitments(month = currentMonth) {
  return sumAmounts(
    financeData.commitments.filter(c =>
      getCommitmentMonth(c) === month && !c.paid
    )
  );
}


// ========================================
// DASHBOARD SUMMARY — ANIMATED NUMBERS
// ========================================

function animateDashboardNumber(element, targetValue) {
  if (!element) return;

  const target = Number(targetValue || 0);

  if (element._numberAnimation) {
    cancelAnimationFrame(element._numberAnimation);
    element._numberAnimation = null;
  }

  const currentValue = Number(
    element.dataset.currentValue ?? target
  );

  const reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!element.dataset.currentValue) {
    element.textContent = formatRM(target);
    element.dataset.currentValue = String(target);
    return;
  }

  if (reducedMotion || currentValue === target) {
    element.textContent = formatRM(target);
    element.dataset.currentValue = String(target);
    return;
  }

  const duration = 650;
  const startTime = performance.now();

  function updateNumber(timestamp) {
    const progress = Math.min(
      (timestamp - startTime) / duration,
      1
    );

    const easedProgress = 1 - Math.pow(1 - progress, 3);

    const current = currentValue +
      (target - currentValue) * easedProgress;

    element.textContent = formatRM(current);

    if (progress < 1) {
      element._numberAnimation =
        requestAnimationFrame(updateNumber);
    } else {
      element.textContent = formatRM(target);
      element.dataset.currentValue = String(target);
      element._numberAnimation = null;
    }
  }

  element._numberAnimation =
    requestAnimationFrame(updateNumber);
}

function renderSummary() {
  const balance = getIncome() - getExpenses();
  const monthlyIncome = getMonthlyIncome();
  const monthlyExpenses = getMonthlyExpenses();
  const unpaidCommitments = getUnpaidCommitments();

  animateDashboardNumber($("currentBalance"), balance);
  animateDashboardNumber($("monthlyIncome"), monthlyIncome);
  animateDashboardNumber($("monthlyExpenses"), monthlyExpenses);
  animateDashboardNumber($("unpaidCommitments"), unpaidCommitments);

  $("dashboardOutstanding").textContent =
    formatRM(unpaidCommitments);

  $("fullOutstanding").textContent =
    formatRM(unpaidCommitments);
}


// ========================================
// TRANSACTION FORM
// ========================================

function updateCategoryOptions() {
  const type = $("transactionType").value;

  const categories = type === "income"
    ? incomeCategories
    : expenseCategories;

  $("transactionCategory").innerHTML = categories
    .map(category =>
      `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
    )
    .join("");
}

if ($("transactionType")) {
  $("transactionType").addEventListener("change", updateCategoryOptions);
  updateCategoryOptions();
}

if ($("transactionForm")) {
  $("transactionForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const type = $("transactionType").value;
    const amount = Number($("transactionAmount").value);
    const category = $("transactionCategory").value;
    const date = $("transactionDate").value;
    const description = $("transactionDescription").value.trim();

    if (!description || !date || !Number.isFinite(amount) || amount <= 0) {
      showToast("Please enter valid transaction details.", "warning");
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
    updateCategoryOptions();

    showToast("Transaction added successfully!", "success");
  });
}


// ========================================
// TRANSACTION FILTERS
// ========================================

const transactionSearch = $("transactionSearch");
const transactionMonthFilter = $("transactionMonthFilter");
const transactionTypeFilter = $("transactionTypeFilter");
const transactionResultCount = $("transactionResultCount");
const clearTransactionFilters = $("clearTransactionFilters");

function getFilteredTransactions() {
  const searchTerm = transactionSearch
    ? transactionSearch.value.trim().toLowerCase()
    : "";

  const selectedMonth = transactionMonthFilter
    ? transactionMonthFilter.value
    : "";

  const selectedType = transactionTypeFilter
    ? transactionTypeFilter.value
    : "all";

  return [...financeData.transactions]
    .filter(transaction => {
      const description = String(
        transaction.description || ""
      ).toLowerCase();

      const category = String(
        transaction.category || ""
      ).toLowerCase();

      const matchesSearch =
        !searchTerm ||
        description.includes(searchTerm) ||
        category.includes(searchTerm);

      const matchesMonth =
        !selectedMonth ||
        String(transaction.date || "").startsWith(selectedMonth);

      const matchesType =
        selectedType === "all" ||
        transaction.type === selectedType;

      return matchesSearch && matchesMonth && matchesType;
    })
    .sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || "")) ||
      Number(b.id) - Number(a.id)
    );
}

function renderTransactions() {
  const filtered = getFilteredTransactions();
  const table = $("transactionTable");

  if (!table) return;

  if (transactionResultCount) {
    transactionResultCount.textContent =
      `${filtered.length} ${filtered.length === 1 ? "transaction" : "transactions"}`;
  }

  if (!filtered.length) {
    const hasAnyTransactions = financeData.transactions.length > 0;

    table.innerHTML = `
      <tr>
        <td colspan="6" class="empty-message">
          ${hasAnyTransactions
            ? "No transactions match your filters."
            : "No transactions recorded yet."}
        </td>
      </tr>
    `;
  } else {
    table.innerHTML = filtered.map(t => `
      <tr>
        <td class="transaction-description">
          <strong>${escapeHTML(t.description || "Untitled transaction")}</strong>
        </td>

        <td class="transaction-category">
          ${escapeHTML(t.category || "Other")}
        </td>

        <td class="transaction-date">
          ${escapeHTML(t.date || "—")}
        </td>

        <td>
          <span class="transaction-type-badge ${t.type === "income" ? "income" : "expense"}">
            ${t.type === "income" ? "Income" : "Expense"}
          </span>
        </td>

        <td class="transaction-amount ${t.type === "income" ? "income-text" : "expense-text"}">
          ${t.type === "income" ? "+" : "−"}${formatRM(t.amount)}
        </td>

        <td>
          <button type="button"
            class="delete-button transaction-delete"
            data-delete-transaction="${t.id}"
            title="Delete transaction"
            aria-label="Delete transaction">×</button>
        </td>
      </tr>
    `).join("");
  }

  const allSorted = [...financeData.transactions].sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || "")) ||
    Number(b.id) - Number(a.id)
  );

  const recent = allSorted.slice(0, 5);

  const recentTransactions = $("recentTransactions");

  if (recentTransactions) {
    recentTransactions.innerHTML = recent.length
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
}

if (transactionSearch) {
  transactionSearch.addEventListener("input", renderTransactions);
}

if (transactionMonthFilter) {
  transactionMonthFilter.addEventListener("change", renderTransactions);
}

if (transactionTypeFilter) {
  transactionTypeFilter.addEventListener("change", renderTransactions);
}

if (clearTransactionFilters) {
  clearTransactionFilters.addEventListener("click", () => {
    if (transactionSearch) transactionSearch.value = "";
    if (transactionMonthFilter) transactionMonthFilter.value = "";
    if (transactionTypeFilter) transactionTypeFilter.value = "all";

    renderTransactions();
  });
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-transaction]");
  if (!button) return;

  const id = Number(button.dataset.deleteTransaction);

  if (!confirm("Delete this transaction?")) return;

  financeData.transactions =
    financeData.transactions.filter(t => Number(t.id) !== id);

  financeData.commitments.forEach(commitment => {
    if (Number(commitment.transactionId) === id) {
      commitment.transactionId = null;
    }
  });

  saveData();
  showToast("Transaction deleted successfully.", "success");
});


// ========================================
// MONTHLY COMMITMENTS
// ========================================

function populateCommitmentCategories() {
  const select = $("commitmentName");
  if (!select || select.tagName !== "SELECT") return;

  select.innerHTML = `
    <option value="">Select commitment</option>
    ${commitmentCategories.map(category =>
      `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
    ).join("")}
  `;
}

populateCommitmentCategories();

if ($("commitmentForm")) {
  $("commitmentForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const name = $("commitmentName").value.trim();
    const amount = Number($("commitmentAmount").value);
    const due = $("commitmentDueDate").value;

    if (!name || !due || !Number.isFinite(amount) || amount <= 0) {
      showToast("Please enter valid commitment details.", "warning");
      return;
    }

    const month = due.slice(0, 7);

    const duplicate = financeData.commitments.find(c =>
      c.name.toLowerCase() === name.toLowerCase() &&
      getCommitmentMonth(c) === month
    );

    if (duplicate) {
      showToast(
        "This commitment already exists for this month. Delete the old record before adding it again.",
        "warning",
        5000
      );
      return;
    }

    financeData.commitments.push({
      id: Date.now(),
      name,
      amount,
      due,
      month,
      paid: false,
      transactionId: null
    });

    saveData();

    this.reset();
    $("commitmentDueDate").value = localDate(today);

    populateCommitmentCategories();

    showToast("Monthly commitment added successfully!", "success");
  });
}


// ========================================
// COMMITMENT HISTORY FILTER
// ========================================

function addCommitmentMonthFilter() {
  const list = $("fullCommitmentList");
  if (!list || $("commitmentMonthFilter")) return;

  const wrapper = document.createElement("div");
  wrapper.className = "form-group";
  wrapper.style.maxWidth = "240px";
  wrapper.style.margin = "18px 0";

  wrapper.innerHTML = `
    <label for="commitmentMonthFilter">View Commitment Month</label>
    <input type="month" id="commitmentMonthFilter" value="${currentMonth}">
  `;

  list.before(wrapper);

  $("commitmentMonthFilter").addEventListener("change", renderCommitments);
}


// ========================================
// RENDER COMMITMENTS
// ========================================

function commitmentHTML(c) {
  const dueDate = c.due
    ? new Date(c.due + "T00:00:00").toLocaleDateString(
        "en-MY",
        { day: "numeric", month: "short", year: "numeric" }
      )
    : "No due date";

  return `
    <div class="commitment-item ${c.paid ? "paid" : ""}">
      <input type="checkbox"
        data-toggle-commitment="${c.id}"
        ${c.paid ? "checked" : ""}>

      <span class="commitment-info">
        <strong>${escapeHTML(c.name)}</strong>
        <small>
          ${escapeHTML(getCommitmentMonth(c))} · Due ${dueDate}
          · ${c.paid ? "Paid" : "Unpaid"}
        </small>
      </span>

      <span class="commitment-amount">${formatRM(c.amount)}</span>

      <button type="button"
        class="delete-button"
        data-delete-commitment="${c.id}"
        title="Delete commitment"
        aria-label="Delete commitment">×</button>
    </div>
  `;
}

function renderCommitments() {
  addCommitmentMonthFilter();

  const dashboardList = $("dashboardCommitmentList");
  const fullList = $("fullCommitmentList");

  const current = getCurrentMonthCommitments();

  const selectedMonth =
    $("commitmentMonthFilter")?.value || currentMonth;

  const historical = financeData.commitments
    .filter(c => getCommitmentMonth(c) === selectedMonth)
    .sort((a, b) =>
      String(a.due || "").localeCompare(String(b.due || ""))
    );

  if (dashboardList) {
    dashboardList.innerHTML = current.length
      ? current.map(commitmentHTML).join("")
      : `<p class="empty-message">No commitments recorded for this month.</p>`;
  }

  if (fullList) {
    fullList.innerHTML = historical.length
      ? historical.map(commitmentHTML).join("")
      : `<p class="empty-message">No commitments recorded for this month.</p>`;
  }

  if ($("dashboardOutstanding")) {
    $("dashboardOutstanding").textContent =
      formatRM(getUnpaidCommitments());
  }

  if ($("fullOutstanding")) {
    $("fullOutstanding").textContent =
      formatRM(getUnpaidCommitments(selectedMonth));
  }
}


// ========================================
// AUTOMATIC COMMITMENT TRANSACTIONS
// ========================================

function createCommitmentTransaction(commitment) {
  const existingTransaction = financeData.transactions.find(t =>
    Number(t.id) === Number(commitment.transactionId) ||
    Number(t.sourceCommitmentId) === Number(commitment.id)
  );

  if (existingTransaction) {
    commitment.transactionId = existingTransaction.id;
    return;
  }

  const transactionId = Date.now() + Math.floor(Math.random() * 1000);

  const transaction = {
    id: transactionId,
    type: "expense",
    amount: Number(commitment.amount),
    category: commitment.name,
    date: localDate(new Date()),
    description: commitment.name,
    sourceCommitmentId: commitment.id
  };

  financeData.transactions.push(transaction);
  commitment.transactionId = transactionId;
}

function deleteCommitmentTransaction(commitment) {
  if (!commitment) return;

  financeData.transactions = financeData.transactions.filter(t => {
    const matchesTransactionId =
      commitment.transactionId != null &&
      Number(t.id) === Number(commitment.transactionId);

    const matchesCommitmentId =
      t.sourceCommitmentId != null &&
      Number(t.sourceCommitmentId) === Number(commitment.id);

    return !matchesTransactionId && !matchesCommitmentId;
  });

  commitment.transactionId = null;
}


// ========================================
// PAID / UNPAID CHECKLIST
// ========================================

document.addEventListener("change", event => {
  const checkbox = event.target.closest("[data-toggle-commitment]");
  if (!checkbox) return;

  const id = Number(checkbox.dataset.toggleCommitment);

  const commitment = financeData.commitments.find(c =>
    Number(c.id) === id
  );

  if (!commitment) return;

  if (checkbox.checked) {
    commitment.paid = true;
    createCommitmentTransaction(commitment);
    saveData();
    showToast(`${commitment.name} marked as paid.`, "success");
  } else {
    commitment.paid = false;
    deleteCommitmentTransaction(commitment);
    saveData();
    showToast(`${commitment.name} marked as unpaid.`, "info");
  }
});

document.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-commitment]");
  if (!button) return;

  const id = Number(button.dataset.deleteCommitment);
  const commitment = financeData.commitments.find(c =>
    Number(c.id) === id
  );

  if (!commitment) return;

  if (!confirm(`Delete "${commitment.name}"?`)) return;

  const deletedName = commitment.name;

  deleteCommitmentTransaction(commitment);

  financeData.commitments =
    financeData.commitments.filter(c => Number(c.id) !== id);

  saveData();
  showToast(`${deletedName} deleted successfully.`, "success");
});


// ========================================
// EXPENSE DONUT CHART — REDESIGNED
// ========================================

const expenseChartColors = [
  "#476B8A",
  "#70A98E",
  "#E3B765",
  "#9889C5",
  "#DF858B",
  "#69A6B7",
  "#B69A72",
  "#648E83",
  "#8A9CB5",
  "#C18DAD",
  "#A3A66B",
  "#D28F68",
  "#7C8C9C"
];

function renderExpenseChart() {
  const chart = $("expenseChart");
  const legend = $("chartLegend");
  const chartTotal = $("chartTotal");

  if (!chart || !legend || !chartTotal) return;

  const expenses = getMonthlyTransactions()
    .filter(t => t.type === "expense");

  const categoryTotals = {};

  expenses.forEach(transaction => {
    const category = transaction.category || "Other";
    const amount = Number(transaction.amount || 0);

    if (amount > 0) {
      categoryTotals[category] =
        (categoryTotals[category] || 0) + amount;
    }
  });

  const entries = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1]);

  const total = sumAmounts(expenses);

  chartTotal.textContent = formatRM(total);

  if (total <= 0 || entries.length === 0) {
    chart.style.background = "var(--track-bg)";
    chart.classList.add("is-empty");

    legend.innerHTML = `
      <div class="chart-empty-state">
        <span class="chart-empty-icon">◌</span>
        <strong>No expenses yet</strong>
        <small>Your expense breakdown will appear here.</small>
      </div>
    `;

    return;
  }

  chart.classList.remove("is-empty");

  let position = 0;

  const segments = entries.map(([category, amount], index) => {
    const start = position;
    position += (amount / total) * 100;

    const color =
      expenseChartColors[index % expenseChartColors.length];

    return `${color} ${start}% ${position}%`;
  });

  chart.style.background =
    `conic-gradient(${segments.join(", ")})`;

  legend.innerHTML = entries.map(([category, amount], index) => {
    const percentage = (amount / total) * 100;
    const color =
      expenseChartColors[index % expenseChartColors.length];

    return `
      <div class="legend-item">
        <div class="legend-main">
          <span class="legend-name">
            <i class="legend-dot" style="background:${color}"></i>
            <span class="legend-category">${escapeHTML(category)}</span>
          </span>

          <div class="legend-details">
            <strong class="legend-amount">${formatRM(amount)}</strong>
            <span class="legend-percentage">${percentage.toFixed(1)}%</span>
          </div>
        </div>

        <div class="legend-progress-track">
          <div class="legend-progress-fill"
            style="width:${percentage}%;background:${color}"></div>
        </div>
      </div>
    `;
  }).join("");
}


// ========================================
// FINANCIAL REPORTS
// ========================================

if ($("reportMonth")) {
  $("reportMonth").value = currentMonth;
}

function getReportTransactions() {
  const selectedMonth = $("reportMonth")?.value || currentMonth;

  return financeData.transactions.filter(transaction =>
    transaction.date && transaction.date.startsWith(selectedMonth)
  );
}

function renderFinancialReports() {
  const transactions = getReportTransactions();

  const incomeTransactions =
    transactions.filter(t => t.type === "income");

  const expenseTransactions =
    transactions.filter(t => t.type === "expense");

  const totalIncome = sumAmounts(incomeTransactions);
  const totalExpenses = sumAmounts(expenseTransactions);
  const netSavings = totalIncome - totalExpenses;

  if ($("reportIncome")) {
    $("reportIncome").textContent = formatRM(totalIncome);
  }

  if ($("reportExpenses")) {
    $("reportExpenses").textContent = formatRM(totalExpenses);
  }

  if ($("reportSavings")) {
    $("reportSavings").textContent = formatRM(netSavings);
    $("reportSavings").style.color =
      netSavings >= 0 ? "#25845f" : "#d65c65";
  }

  if ($("reportIncomeValue")) {
    $("reportIncomeValue").textContent = formatRM(totalIncome);
  }

  if ($("reportExpenseValue")) {
    $("reportExpenseValue").textContent = formatRM(totalExpenses);
  }

  const maximum = Math.max(totalIncome, totalExpenses, 1);

  if ($("reportIncomeBar")) {
    $("reportIncomeBar").style.width =
      (totalIncome / maximum * 100) + "%";
  }

  if ($("reportExpenseBar")) {
    $("reportExpenseBar").style.width =
      (totalExpenses / maximum * 100) + "%";
  }

  const categoryTotals = {};

  expenseTransactions.forEach(transaction => {
    const category = transaction.category || "Other";

    categoryTotals[category] =
      (categoryTotals[category] || 0) +
      Number(transaction.amount || 0);
  });

  const entries = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1]);

  const colors = expenseChartColors;
  const breakdown = $("reportExpenseBreakdown");

  if (!breakdown) return;

  if (!entries.length) {
    breakdown.innerHTML = `
      <p class="empty-message">No expenses recorded for this month.</p>
    `;
  } else {
    breakdown.innerHTML = entries.map(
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
                font-size:13px;color:var(--navy);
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
              width:100%;height:8px;background:var(--border);
              border-radius:20px;overflow:hidden;
            ">
              <div style="
                width:${percentage}%;height:100%;
                background:${color};border-radius:20px;
              "></div>
            </div>

            <small style="
              display:block;margin-top:5px;
              color:var(--muted);font-size:11px;
            ">
              ${percentage.toFixed(1)}% of total expenses
            </small>
          </div>
        `;
      }
    ).join("");
  }
}

if ($("reportMonth")) {
  $("reportMonth").addEventListener("change", renderFinancialReports);
}


// ========================================
// BUDGET MANAGEMENT
// ========================================

function populateBudgetCategories() {
  const select = $("budgetCategory");
  if (!select) return;

  select.innerHTML = expenseCategories.map(category =>
    `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
  ).join("");
}

populateBudgetCategories();

if ($("budgetMonth")) {
  $("budgetMonth").value = currentMonth;
}

function getBudgetTransactions() {
  const selectedMonth = $("budgetMonth")?.value || currentMonth;

  return financeData.transactions.filter(transaction =>
    transaction.type === "expense" &&
    transaction.date &&
    transaction.date.startsWith(selectedMonth)
  );
}

function getCategorySpending(category) {
  return sumAmounts(
    getBudgetTransactions().filter(t => t.category === category)
  );
}

function renderBudgets() {
  const selectedMonth = $("budgetMonth")?.value || currentMonth;

  const monthlyBudgets = financeData.budgets.filter(
    budget => budget.month === selectedMonth
  );

  const monthlyExpenses = getBudgetTransactions();

  const totalBudget = sumAmounts(monthlyBudgets);
  const totalSpent = sumAmounts(monthlyExpenses);
  const remaining = totalBudget - totalSpent;

  if ($("budgetTotal")) {
    $("budgetTotal").textContent = formatRM(totalBudget);
  }

  if ($("budgetSpent")) {
    $("budgetSpent").textContent = formatRM(totalSpent);
  }

  if ($("budgetRemaining")) {
    $("budgetRemaining").textContent = formatRM(remaining);
    $("budgetRemaining").style.color =
      remaining < 0 ? "#d65c65" : "#25845f";
  }

  const budgetList = $("budgetList");
  if (!budgetList) return;

  if (!monthlyBudgets.length) {
    budgetList.innerHTML = `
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

  budgetList.innerHTML = sortedBudgets.map(budget => {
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

if ($("budgetForm")) {
  $("budgetForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const category = $("budgetCategory").value;
    const amount = Number($("budgetAmount").value);
    const month = $("budgetMonth").value || currentMonth;

    if (!category || !Number.isFinite(amount) || amount <= 0) {
      showToast("Please enter a valid budget amount.", "warning");
      return;
    }

    const existingBudget = financeData.budgets.find(
      budget =>
        budget.category === category &&
        budget.month === month
    );

    if (existingBudget) {
      existingBudget.amount = amount;
      showToast("Budget updated successfully!", "success");
    } else {
      financeData.budgets.push({
        id: Date.now(),
        category,
        amount,
        month
      });

      showToast("Budget saved successfully!", "success");
    }

    $("budgetAmount").value = "";
    saveData();
  });
}

if ($("budgetMonth")) {
  $("budgetMonth").addEventListener("change", renderBudgets);
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-budget]");
  if (!button) return;

  const id = Number(button.dataset.deleteBudget);

  if (!confirm("Delete this budget?")) return;

  financeData.budgets =
    financeData.budgets.filter(budget => budget.id !== id);

  saveData();
  showToast("Budget deleted successfully.", "success");
});


// ========================================
// SAVINGS — KWSP & ASB
// ========================================

function renderSavings() {
  const savingsView = $("savingsView");

  if (!savingsView) return;

  const kwsp = sumAmounts(
    financeData.savings.filter(s => s.category === "KWSP")
  );

  const asb = sumAmounts(
    financeData.savings.filter(s => s.category === "ASB")
  );

  if ($("kwspSavings")) {
    $("kwspSavings").textContent = formatRM(kwsp);
  }

  if ($("asbSavings")) {
    $("asbSavings").textContent = formatRM(asb);
  }

  if ($("totalSavings")) {
    $("totalSavings").textContent = formatRM(kwsp + asb);
  }

  const sorted = [...financeData.savings].sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  const table = $("savingsTable");
  if (!table) return;

  table.innerHTML = sorted.length
    ? sorted.map(s => `
        <tr>
          <td><strong>${escapeHTML(s.category)}</strong></td>
          <td>${escapeHTML(s.description || "Savings contribution")}</td>
          <td>${escapeHTML(s.date)}</td>
          <td class="income-text">${formatRM(s.amount)}</td>
          <td>
            <button type="button" class="delete-button"
              data-delete-savings="${s.id}"
              title="Delete savings record"
              aria-label="Delete savings record">×</button>
          </td>
        </tr>
      `).join("")
    : `
      <tr>
        <td colspan="5" class="empty-message">
          No savings recorded yet.
        </td>
      </tr>
    `;
}

if ($("savingsForm")) {
  $("savingsForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const category = $("savingsCategory").value;
    const amount = Number($("savingsAmount").value);
    const date = $("savingsDate").value;
    const description =
      $("savingsDescription").value.trim() || "Savings contribution";

    if (!date || !Number.isFinite(amount) || amount <= 0) {
      showToast("Please enter valid savings details.", "warning");
      return;
    }

    if (!["KWSP", "ASB"].includes(category)) {
      showToast("Please select a valid savings category.", "warning");
      return;
    }

    financeData.savings.push({
      id: Date.now(),
      category,
      amount,
      date,
      description
    });

    saveData();

    this.reset();
    $("savingsDate").value = localDate(today);

    showToast("Savings recorded successfully!", "success");
  });
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-savings]");
  if (!button) return;

  const id = Number(button.dataset.deleteSavings);

  if (!confirm("Delete this savings record?")) return;

  financeData.savings =
    financeData.savings.filter(s => s.id !== id);

  saveData();
  showToast("Savings record deleted successfully.", "success");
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
    budgets: "Budget Management",
    savings: "Savings"
  };

  if ($("pageHeading")) {
    $("pageHeading").textContent = headings[pageName] || "Dashboard";
  }

  if (pageName === "reports") renderFinancialReports();
  if (pageName === "budgets") renderBudgets();
  if (pageName === "savings") renderSavings();
}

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
  renderSavings();
}

renderDashboard();
