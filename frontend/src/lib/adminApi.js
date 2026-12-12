// Admin API Client & Storage Helper for MR AI Software Technologies

export const getApiBaseUrl = () => {
  const envUrl = process.env.REACT_APP_BACKEND_URL;
  if (envUrl && !envUrl.includes("preview.emergentagent.com")) {
    return envUrl.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      return "http://localhost:8000";
    }
    return window.location.origin;
  }
  return "http://localhost:8000";
};

const TOKEN_KEY = "mrai_admin_token";
const USER_KEY = "mrai_admin_user";
const LOCAL_INQUIRIES_KEY = "mrai_local_inquiries";
const LOCAL_EARLY_ACCESS_KEY = "mrai_local_early_access";

// Sample initial data if database is empty so admin can see how it works right away
const INITIAL_DEMO_INQUIRIES = [
  {
    id: "inq-demo-001",
    name: "Dr. Rajesh Sharma",
    organization: "Apex Healthcare Institute",
    email: "rajesh.sharma@apexhealth.org",
    phone: "+91 98765 43210",
    service: "AI Solutions",
    message: "We need an AI-powered diagnostic and patient management system integrated with our clinic database.",
    status: "new",
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "inq-demo-002",
    name: "Sunil Verma",
    organization: "Global Logistics Corp",
    email: "s.verma@globallogistics.in",
    phone: "+91 91234 56789",
    service: "Business Automation",
    message: "Looking to automate invoice reconciliation and WhatsApp delivery notifications for 5000+ daily orders.",
    status: "in_progress",
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    id: "inq-demo-003",
    name: "Ananya Mishra",
    organization: "St. Xavier Academy",
    email: "ananya.m@stxavier.edu",
    phone: "+91 99887 76655",
    service: "Custom Software",
    message: "Inquiry for school fee management system and automated parent reminder modules.",
    status: "contacted",
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
];

const INITIAL_DEMO_EARLY_ACCESS = [
  {
    id: "ea-demo-001",
    name: "Vikram Rathore",
    organization: "Zenith Retail Mart",
    email: "vikram@zenithmart.com",
    product: "commerce",
    note: "Interested in beta testing the MR Commerce POS and inventory synchronization module.",
    status: "new",
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: "ea-demo-002",
    name: "Pooja Hegde",
    organization: "Horizon Public School",
    email: "p.hegde@horizonedu.org",
    product: "edutech",
    note: "Looking for ERP migration for 2,500 students.",
    status: "contacted",
    created_at: new Date(Date.now() - 3600000 * 30).toISOString(),
  },
];

export const getLocalInquiries = () => {
  try {
    const raw = localStorage.getItem(LOCAL_INQUIRIES_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_INQUIRIES_KEY, JSON.stringify(INITIAL_DEMO_INQUIRIES));
      return INITIAL_DEMO_INQUIRIES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_DEMO_INQUIRIES;
  }
};

export const saveLocalInquiries = (items) => {
  try {
    localStorage.setItem(LOCAL_INQUIRIES_KEY, JSON.stringify(items));
  } catch (e) {
    console.error("Failed to save local inquiries:", e);
  }
};

export const getLocalEarlyAccess = () => {
  try {
    const raw = localStorage.getItem(LOCAL_EARLY_ACCESS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_EARLY_ACCESS_KEY, JSON.stringify(INITIAL_DEMO_EARLY_ACCESS));
      return INITIAL_DEMO_EARLY_ACCESS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_DEMO_EARLY_ACCESS;
  }
};

export const saveLocalEarlyAccess = (items) => {
  try {
    localStorage.setItem(LOCAL_EARLY_ACCESS_KEY, JSON.stringify(items));
  } catch (e) {
    console.error("Failed to save local early access:", e);
  }
};

export const recordInquiryLocally = (inquiry) => {
  const list = getLocalInquiries();
  const newItem = {
    ...inquiry,
    id: inquiry.id || `inq-${Date.now()}`,
    status: "new",
    created_at: inquiry.created_at || new Date().toISOString(),
  };
  saveLocalInquiries([newItem, ...list]);
  return newItem;
};

export const recordEarlyAccessLocally = (ea) => {
  const list = getLocalEarlyAccess();
  const newItem = {
    ...ea,
    id: ea.id || `ea-${Date.now()}`,
    status: "new",
    created_at: ea.created_at || new Date().toISOString(),
  };
  saveLocalEarlyAccess([newItem, ...list]);
  return newItem;
};

const isLocalDev = () =>
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

export const getStoredToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};

export const getAdminUser = () => {
  try {
    const userStr = localStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
};

export const isAdminAuthenticated = () => {
  const token = getStoredToken();
  if (!token) return false;
  if (token.startsWith("mock-token-")) {
    return isLocalDev();
  }
  const parts = token.split(".");
  if (parts.length === 2) {
    try {
      const base64 = parts[0].replace(/-/g, "+").replace(/_/g, "/");
      const payload = JSON.parse(atob(base64));
      if (payload.exp && payload.exp < Date.now()) {
        adminLogout();
        return false;
      }
    } catch {
      // Allow server-verified opaque/python tokens
    }
  }
  return true;
};

export const adminLogout = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const adminLogin = async (usernameOrEmail, password) => {
  const baseUrl = getApiBaseUrl();
  const input = usernameOrEmail.trim().toLowerCase();

  let res;
  try {
    res = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username_or_email: input,
        password: password,
      }),
    });
  } catch (err) {
    if (isLocalDev()) {
      const validUsers = ["admin@mrai.in", "admin", "mrdeveloper7860@gmail.com"];
      if (validUsers.includes(input) && password === "Admin@MR2026!") {
        const fallbackToken = `mock-token-${Date.now()}`;
        const fallbackUser = {
          email: input.includes("@") ? input : "admin@mrai.in",
          username: "admin",
          name: "MR AI Administrator",
        };
        localStorage.setItem(TOKEN_KEY, fallbackToken);
        localStorage.setItem(USER_KEY, JSON.stringify(fallbackUser));
        return { success: true, user: fallbackUser };
      }
    }
    throw new Error("Unable to reach authentication server. Please try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (res.ok && data.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({
        email: data.email || data.user?.email,
        username: data.username || data.user?.username,
        name: data.name || data.user?.name || "Administrator",
      })
    );
    return { success: true, user: data };
  }

  throw new Error(data.error || data.detail || "Invalid username or password. Please check your credentials.");
};

const fetchAdminCollection = async (endpoint, localGetter, localSaver) => {
  const baseUrl = getApiBaseUrl();
  const token = getStoredToken();

  let res;
  try {
    res = await fetch(`${baseUrl}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (err) {
    if (isLocalDev()) {
      return localGetter();
    }
    throw new Error("Network error: could not connect to the server.");
  }

  if (res.status === 401) {
    adminLogout();
    const authErr = new Error("Your admin session has expired. Please sign in again.");
    authErr.isAuthError = true;
    throw authErr;
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.details || data?.error || data?.detail || `Server error (${res.status})`;
    throw new Error(detail);
  }

  if (Array.isArray(data)) {
    localSaver(data);
    return data;
  }
  throw new Error("Unexpected response format from server.");
};

export const fetchAllInquiries = () =>
  fetchAdminCollection("/api/admin/inquiries", getLocalInquiries, saveLocalInquiries);

export const fetchAllEarlyAccess = () =>
  fetchAdminCollection("/api/admin/early-access", getLocalEarlyAccess, saveLocalEarlyAccess);

const mutateAdminItem = async (endpoint, method, body, onLocalFallback) => {
  const baseUrl = getApiBaseUrl();
  const token = getStoredToken();

  let res;
  try {
    res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (err) {
    if (isLocalDev()) {
      onLocalFallback();
      return true;
    }
    throw new Error("Network error while updating record.");
  }

  if (res.status === 401) {
    adminLogout();
    const authErr = new Error("Your admin session has expired. Please sign in again.");
    authErr.isAuthError = true;
    throw authErr;
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.details || data.error || `Request failed (${res.status})`);
  }

  onLocalFallback();
  return true;
};

export const updateInquiryStatus = (id, status) =>
  mutateAdminItem(`/api/admin/inquiries/${id}`, "PATCH", { status }, () => {
    const updated = getLocalInquiries().map((item) =>
      item.id === id ? { ...item, status } : item
    );
    saveLocalInquiries(updated);
  });

export const deleteInquiry = (id) =>
  mutateAdminItem(`/api/admin/inquiries/${id}`, "DELETE", null, () => {
    const updated = getLocalInquiries().filter((item) => item.id !== id);
    saveLocalInquiries(updated);
  });

export const updateEarlyAccessStatus = (id, status) =>
  mutateAdminItem(`/api/admin/early-access/${id}`, "PATCH", { status }, () => {
    const updated = getLocalEarlyAccess().map((item) =>
      item.id === id ? { ...item, status } : item
    );
    saveLocalEarlyAccess(updated);
  });

export const deleteEarlyAccess = (id) =>
  mutateAdminItem(`/api/admin/early-access/${id}`, "DELETE", null, () => {
    const updated = getLocalEarlyAccess().filter((item) => item.id !== id);
    saveLocalEarlyAccess(updated);
  });

export const exportToCSV = (data, filename) => {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((obj) =>
    headers
      .map((header) => {
        let val = obj[header] ?? "";
        if (typeof val === "string") {
          val = `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      })
      .join(",")
  );
  const csvContent = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
