import { useState, useEffect } from "react";
import { Contact, Transaction, TimeEntry, Project, Invoice } from "@/api/entities";

const TABS = ["Overview", "Contacts", "Money", "Time", "Projects", "Invoices"];

const formatCurrency = (n) => `$${Number(n || 0).toFixed(2)}`;
const formatDate = (d) => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

const STATUS_COLORS = {
  Active: { bg: "#064e3b", color: "#34d399" },
  Completed: { bg: "#1e3a5f", color: "#60a5fa" },
  "On Hold": { bg: "#3b2500", color: "#fbbf24" },
  Cancelled: { bg: "#450a0a", color: "#f87171" },
  Draft: { bg: "#2d3148", color: "#94a3b8" },
  Sent: { bg: "#1e3a5f", color: "#60a5fa" },
  Paid: { bg: "#064e3b", color: "#34d399" },
  Overdue: { bg: "#450a0a", color: "#f87171" },
  Pending: { bg: "#3b2500", color: "#fbbf24" },
};

const Badge = ({ status }) => {
  const s = STATUS_COLORS[status] || { bg: "#2d3148", color: "#94a3b8" };
  return <span style={{ background: s.bg, color: s.color, padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 500 }}>{status}</span>;
};

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [contacts, setContacts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [timeEntries, setTimeEntries] = useState([]);
  const [projects, setProjects] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const [showContactModal, setShowContactModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const [contactForm, setContactForm] = useState({ full_name: "", email: "", phone: "", type: "Client", company: "", notes: "" });
  const [transactionForm, setTransactionForm] = useState({ title: "", amount: "", type: "Income", category: "", date: "", status: "Pending", notes: "" });
  const [timeForm, setTimeForm] = useState({ title: "", description: "", date: "", hours: "", category: "Design", billable: true });
  const [projectForm, setProjectForm] = useState({ name: "", description: "", status: "Active", client_id: "", start_date: "", due_date: "", budget: "", notes: "" });
  const [invoiceForm, setInvoiceForm] = useState({ invoice_number: "", contact_id: "", project_id: "", issue_date: "", due_date: "", status: "Draft", tax_rate: 0, notes: "", items: [{ description: "", quantity: 1, unit_price: "" }] });

  useEffect(() => { reload(); }, []);

  const reload = async () => {
    const [c, t, te, p, i] = await Promise.all([Contact.list(), Transaction.list(), TimeEntry.list(), Project.list(), Invoice.list()]);
    setContacts(c); setTransactions(t); setTimeEntries(te); setProjects(p); setInvoices(i);
  };

  const totalIncome = transactions.filter(t => t.type === "Income").reduce((s, t) => s + (t.amount || 0), 0);
  const totalExpenses = transactions.filter(t => t.type === "Expense").reduce((s, t) => s + (t.amount || 0), 0);
  const totalHours = timeEntries.reduce((s, t) => s + (t.hours || 0), 0);
  const billableHours = timeEntries.filter(t => t.billable).reduce((s, t) => s + (t.hours || 0), 0);
  const activeProjects = projects.filter(p => p.status === "Active").length;
  const unpaidInvoices = invoices.filter(i => i.status === "Sent" || i.status === "Overdue").reduce((s, i) => s + (i.total || 0), 0);

  const getContactName = (id) => contacts.find(c => c.id === id)?.full_name || "—";
  const getProjectName = (id) => projects.find(p => p.id === id)?.name || "—";

  // Invoice helpers
  const calcInvoiceTotal = (items, taxRate) => {
    const sub = items.reduce((s, item) => s + (parseFloat(item.quantity || 0) * parseFloat(item.unit_price || 0)), 0);
    return { subtotal: sub, total: sub * (1 + (parseFloat(taxRate) || 0) / 100) };
  };

  const updateInvoiceItem = (idx, field, val) => {
    const items = [...invoiceForm.items];
    items[idx] = { ...items[idx], [field]: val };
    setInvoiceForm({ ...invoiceForm, items });
  };

  const handleAddContact = async () => { await Contact.create(contactForm); setContactForm({ full_name: "", email: "", phone: "", type: "Client", company: "", notes: "" }); setShowContactModal(false); reload(); };
  const handleAddTransaction = async () => { await Transaction.create({ ...transactionForm, amount: parseFloat(transactionForm.amount) }); setTransactionForm({ title: "", amount: "", type: "Income", category: "", date: "", status: "Pending", notes: "" }); setShowTransactionModal(false); reload(); };
  const handleAddTime = async () => { await TimeEntry.create({ ...timeForm, hours: parseFloat(timeForm.hours) }); setTimeForm({ title: "", description: "", date: "", hours: "", category: "Design", billable: true }); setShowTimeModal(false); reload(); };
  const handleAddProject = async () => { await Project.create({ ...projectForm, budget: parseFloat(projectForm.budget) || 0 }); setProjectForm({ name: "", description: "", status: "Active", client_id: "", start_date: "", due_date: "", budget: "", notes: "" }); setShowProjectModal(false); reload(); };
  const handleAddInvoice = async () => {
    const { subtotal, total } = calcInvoiceTotal(invoiceForm.items, invoiceForm.tax_rate);
    await Invoice.create({ ...invoiceForm, subtotal, total, tax_rate: parseFloat(invoiceForm.tax_rate) || 0 });
    setInvoiceForm({ invoice_number: "", contact_id: "", project_id: "", issue_date: "", due_date: "", status: "Draft", tax_rate: 0, notes: "", items: [{ description: "", quantity: 1, unit_price: "" }] });
    setShowInvoiceModal(false); reload();
  };

  const handleDeleteContact = async (id) => { await Contact.delete(id); reload(); };
  const handleDeleteTransaction = async (id) => { await Transaction.delete(id); reload(); };
  const handleDeleteTime = async (id) => { await TimeEntry.delete(id); reload(); };
  const handleDeleteProject = async (id) => { await Project.delete(id); reload(); };
  const handleDeleteInvoice = async (id) => { await Invoice.delete(id); reload(); };

  return (
    <div style={{ minHeight: "100vh", background: "#0f1117", color: "#e2e8f0", fontFamily: "'Inter', sans-serif" }}>
      {/* Header */}
      <div style={{ background: "#1a1d27", borderBottom: "1px solid #2d3148", padding: "18px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#a78bfa", letterSpacing: 0.5 }}>☂ By Dustin</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>Business Dashboard</div>
        </div>
        <div style={{ fontSize: 13, color: "#64748b" }}>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div>
      </div>

      {/* Tabs */}
      <div style={{ background: "#1a1d27", borderBottom: "1px solid #2d3148", padding: "0 32px", display: "flex", gap: 4, overflowX: "auto" }}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: "14px 20px", background: "none", border: "none", cursor: "pointer", whiteSpace: "nowrap",
            color: activeTab === tab ? "#a78bfa" : "#94a3b8",
            borderBottom: activeTab === tab ? "2px solid #a78bfa" : "2px solid transparent",
            fontWeight: activeTab === tab ? 600 : 400, fontSize: 14, transition: "all 0.2s"
          }}>{tab}</button>
        ))}
      </div>

      <div style={{ padding: "32px", maxWidth: 1100, margin: "0 auto" }}>

        {/* OVERVIEW */}
        {activeTab === "Overview" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 20, marginBottom: 32 }}>
              {[
                { label: "Total Income", value: formatCurrency(totalIncome), color: "#34d399", icon: "💰" },
                { label: "Total Expenses", value: formatCurrency(totalExpenses), color: "#f87171", icon: "📤" },
                { label: "Net Profit", value: formatCurrency(totalIncome - totalExpenses), color: totalIncome - totalExpenses >= 0 ? "#34d399" : "#f87171", icon: "📊" },
                { label: "Outstanding", value: formatCurrency(unpaidInvoices), color: "#fbbf24", icon: "🧾" },
                { label: "Active Projects", value: activeProjects, color: "#a78bfa", icon: "📋" },
                { label: "Billable Hours", value: `${billableHours.toFixed(1)}h`, color: "#60a5fa", icon: "⏱" },
              ].map(card => (
                <div key={card.label} style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, padding: "22px 24px" }}>
                  <div style={{ fontSize: 22, marginBottom: 8 }}>{card.icon}</div>
                  <div style={{ fontSize: 13, color: "#64748b", marginBottom: 6 }}>{card.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: card.color }}>{card.value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <div style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, padding: 24 }}>
                <div style={{ fontWeight: 600, marginBottom: 16 }}>Recent Transactions</div>
                {transactions.slice(0, 5).map(t => (
                  <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #1e2235" }}>
                    <div>
                      <div style={{ fontSize: 14 }}>{t.title}</div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>{formatDate(t.date)}</div>
                    </div>
                    <div style={{ color: t.type === "Income" ? "#34d399" : "#f87171", fontWeight: 600 }}>{t.type === "Income" ? "+" : "-"}{formatCurrency(t.amount)}</div>
                  </div>
                ))}
                {transactions.length === 0 && <div style={{ color: "#64748b", fontSize: 13 }}>No transactions yet.</div>}
              </div>

              <div style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, padding: 24 }}>
                <div style={{ fontWeight: 600, marginBottom: 16 }}>Active Projects</div>
                {projects.filter(p => p.status === "Active").slice(0, 5).map(p => (
                  <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #1e2235" }}>
                    <div>
                      <div style={{ fontSize: 14 }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>{getContactName(p.client_id)} · Due {formatDate(p.due_date)}</div>
                    </div>
                    <Badge status={p.status} />
                  </div>
                ))}
                {projects.filter(p => p.status === "Active").length === 0 && <div style={{ color: "#64748b", fontSize: 13 }}>No active projects.</div>}
              </div>
            </div>
          </div>
        )}

        {/* CONTACTS */}
        {activeTab === "Contacts" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 20, fontWeight: 600 }}>Contacts</div>
              <button onClick={() => setShowContactModal(true)} style={btnStyle}>+ Add Contact</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
              {contacts.map(c => (
                <div key={c.id} style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>{c.full_name}</div>
                      <Badge status={c.type} />
                    </div>
                    <button onClick={() => handleDeleteContact(c.id)} style={delBtn}>✕</button>
                  </div>
                  {c.company && <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 10 }}>🏢 {c.company}</div>}
                  {c.email && <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>✉️ {c.email}</div>}
                  {c.phone && <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>📞 {c.phone}</div>}
                  {c.notes && <div style={{ fontSize: 12, color: "#64748b", marginTop: 10, borderTop: "1px solid #2d3148", paddingTop: 10 }}>{c.notes}</div>}
                </div>
              ))}
              {contacts.length === 0 && <div style={{ color: "#64748b" }}>No contacts yet.</div>}
            </div>
          </div>
        )}

        {/* MONEY */}
        {activeTab === "Money" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 20, fontWeight: 600 }}>Money</div>
              <button onClick={() => setShowTransactionModal(true)} style={btnStyle}>+ Add Transaction</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
              {[
                { label: "Income", value: formatCurrency(totalIncome), color: "#34d399" },
                { label: "Expenses", value: formatCurrency(totalExpenses), color: "#f87171" },
                { label: "Net", value: formatCurrency(totalIncome - totalExpenses), color: totalIncome - totalExpenses >= 0 ? "#34d399" : "#f87171" },
              ].map(s => (
                <div key={s.label} style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, padding: 20, textAlign: "center" }}>
                  <div style={{ fontSize: 13, color: "#64748b", marginBottom: 6 }}>{s.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>
            <div style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#141622", borderBottom: "1px solid #2d3148" }}>
                    {["Title", "Type", "Amount", "Category", "Date", "Status", ""].map(h => (
                      <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontSize: 12, color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(t => (
                    <tr key={t.id} style={{ borderBottom: "1px solid #1e2235" }}>
                      <td style={{ padding: "14px 16px", fontSize: 14 }}>{t.title}</td>
                      <td style={{ padding: "14px 16px" }}><Badge status={t.type} /></td>
                      <td style={{ padding: "14px 16px", fontWeight: 600, color: t.type === "Income" ? "#34d399" : "#f87171" }}>{formatCurrency(t.amount)}</td>
                      <td style={{ padding: "14px 16px", fontSize: 13, color: "#94a3b8" }}>{t.category || "—"}</td>
                      <td style={{ padding: "14px 16px", fontSize: 13, color: "#94a3b8" }}>{formatDate(t.date)}</td>
                      <td style={{ padding: "14px 16px" }}><Badge status={t.status} /></td>
                      <td style={{ padding: "14px 16px" }}><button onClick={() => handleDeleteTransaction(t.id)} style={delBtn}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {transactions.length === 0 && <div style={{ padding: 24, color: "#64748b", textAlign: "center" }}>No transactions yet.</div>}
            </div>
          </div>
        )}

        {/* TIME */}
        {activeTab === "Time" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 20, fontWeight: 600 }}>Time Tracker</div>
              <button onClick={() => setShowTimeModal(true)} style={btnStyle}>+ Log Time</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
              {[
                { label: "Total Hours", value: `${totalHours.toFixed(1)}h`, color: "#fbbf24" },
                { label: "Billable", value: `${billableHours.toFixed(1)}h`, color: "#a78bfa" },
                { label: "Non-Billable", value: `${(totalHours - billableHours).toFixed(1)}h`, color: "#60a5fa" },
              ].map(s => (
                <div key={s.label} style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, padding: 20, textAlign: "center" }}>
                  <div style={{ fontSize: 13, color: "#64748b", marginBottom: 6 }}>{s.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>
            <div style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#141622", borderBottom: "1px solid #2d3148" }}>
                    {["Title", "Category", "Hours", "Date", "Billable", ""].map(h => (
                      <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontSize: 12, color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeEntries.map(t => (
                    <tr key={t.id} style={{ borderBottom: "1px solid #1e2235" }}>
                      <td style={{ padding: "14px 16px", fontSize: 14 }}>
                        <div>{t.title}</div>
                        {t.description && <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{t.description}</div>}
                      </td>
                      <td style={{ padding: "14px 16px" }}><Badge status={t.category} /></td>
                      <td style={{ padding: "14px 16px", fontWeight: 600, color: "#fbbf24" }}>{t.hours}h</td>
                      <td style={{ padding: "14px 16px", fontSize: 13, color: "#94a3b8" }}>{formatDate(t.date)}</td>
                      <td style={{ padding: "14px 16px", color: t.billable ? "#34d399" : "#64748b", fontSize: 18 }}>{t.billable ? "✓" : "–"}</td>
                      <td style={{ padding: "14px 16px" }}><button onClick={() => handleDeleteTime(t.id)} style={delBtn}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {timeEntries.length === 0 && <div style={{ padding: 24, color: "#64748b", textAlign: "center" }}>No time entries yet.</div>}
            </div>
          </div>
        )}

        {/* PROJECTS */}
        {activeTab === "Projects" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 20, fontWeight: 600 }}>Projects</div>
              <button onClick={() => setShowProjectModal(true)} style={btnStyle}>+ New Project</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
              {projects.map(p => (
                <div key={p.id} style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, padding: 22 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <div style={{ fontWeight: 600, fontSize: 16 }}>{p.name}</div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <Badge status={p.status} />
                      <button onClick={() => handleDeleteProject(p.id)} style={delBtn}>✕</button>
                    </div>
                  </div>
                  {p.description && <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 12 }}>{p.description}</div>}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    {p.client_id && <div style={{ fontSize: 12, color: "#64748b" }}>👤 {getContactName(p.client_id)}</div>}
                    {p.budget > 0 && <div style={{ fontSize: 12, color: "#34d399" }}>💰 {formatCurrency(p.budget)}</div>}
                    {p.start_date && <div style={{ fontSize: 12, color: "#64748b" }}>▶ {formatDate(p.start_date)}</div>}
                    {p.due_date && <div style={{ fontSize: 12, color: "#fbbf24" }}>⏰ Due {formatDate(p.due_date)}</div>}
                  </div>
                  {p.notes && <div style={{ fontSize: 12, color: "#64748b", marginTop: 12, borderTop: "1px solid #2d3148", paddingTop: 10 }}>{p.notes}</div>}
                </div>
              ))}
              {projects.length === 0 && <div style={{ color: "#64748b" }}>No projects yet.</div>}
            </div>
          </div>
        )}

        {/* INVOICES */}
        {activeTab === "Invoices" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 20, fontWeight: 600 }}>Invoices</div>
              <button onClick={() => setShowInvoiceModal(true)} style={btnStyle}>+ New Invoice</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 28 }}>
              {[
                { label: "Total Invoiced", value: formatCurrency(invoices.reduce((s, i) => s + (i.total || 0), 0)), color: "#e2e8f0" },
                { label: "Paid", value: formatCurrency(invoices.filter(i => i.status === "Paid").reduce((s, i) => s + (i.total || 0), 0)), color: "#34d399" },
                { label: "Outstanding", value: formatCurrency(unpaidInvoices), color: "#fbbf24" },
                { label: "Overdue", value: formatCurrency(invoices.filter(i => i.status === "Overdue").reduce((s, i) => s + (i.total || 0), 0)), color: "#f87171" },
              ].map(s => (
                <div key={s.label} style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, padding: 20, textAlign: "center" }}>
                  <div style={{ fontSize: 13, color: "#64748b", marginBottom: 6 }}>{s.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>

            <div style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 12, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#141622", borderBottom: "1px solid #2d3148" }}>
                    {["Invoice #", "Client", "Project", "Issued", "Due", "Total", "Status", ""].map(h => (
                      <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontSize: 12, color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {invoices.map(inv => (
                    <tr key={inv.id} style={{ borderBottom: "1px solid #1e2235" }}>
                      <td style={{ padding: "14px 16px", fontSize: 14, fontWeight: 600, color: "#a78bfa" }}>{inv.invoice_number || "—"}</td>
                      <td style={{ padding: "14px 16px", fontSize: 14 }}>{getContactName(inv.contact_id)}</td>
                      <td style={{ padding: "14px 16px", fontSize: 13, color: "#94a3b8" }}>{inv.project_id ? getProjectName(inv.project_id) : "—"}</td>
                      <td style={{ padding: "14px 16px", fontSize: 13, color: "#94a3b8" }}>{formatDate(inv.issue_date)}</td>
                      <td style={{ padding: "14px 16px", fontSize: 13, color: "#94a3b8" }}>{formatDate(inv.due_date)}</td>
                      <td style={{ padding: "14px 16px", fontWeight: 600, color: "#e2e8f0" }}>{formatCurrency(inv.total)}</td>
                      <td style={{ padding: "14px 16px" }}><Badge status={inv.status} /></td>
                      <td style={{ padding: "14px 16px" }}><button onClick={() => handleDeleteInvoice(inv.id)} style={delBtn}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {invoices.length === 0 && <div style={{ padding: 24, color: "#64748b", textAlign: "center" }}>No invoices yet.</div>}
            </div>
          </div>
        )}
      </div>

      {/* CONTACT MODAL */}
      {showContactModal && (
        <Modal title="Add Contact" onClose={() => setShowContactModal(false)} onSave={handleAddContact}>
          <Input label="Full Name" value={contactForm.full_name} onChange={v => setContactForm({ ...contactForm, full_name: v })} />
          <Input label="Email" value={contactForm.email} onChange={v => setContactForm({ ...contactForm, email: v })} />
          <Input label="Phone" value={contactForm.phone} onChange={v => setContactForm({ ...contactForm, phone: v })} />
          <Input label="Company" value={contactForm.company} onChange={v => setContactForm({ ...contactForm, company: v })} />
          <Select label="Type" value={contactForm.type} options={["Client", "Vendor", "Collaborator", "Other"]} onChange={v => setContactForm({ ...contactForm, type: v })} />
          <Textarea label="Notes" value={contactForm.notes} onChange={v => setContactForm({ ...contactForm, notes: v })} />
        </Modal>
      )}

      {/* TRANSACTION MODAL */}
      {showTransactionModal && (
        <Modal title="Add Transaction" onClose={() => setShowTransactionModal(false)} onSave={handleAddTransaction}>
          <Input label="Title" value={transactionForm.title} onChange={v => setTransactionForm({ ...transactionForm, title: v })} />
          <Input label="Amount ($)" type="number" value={transactionForm.amount} onChange={v => setTransactionForm({ ...transactionForm, amount: v })} />
          <Select label="Type" value={transactionForm.type} options={["Income", "Expense"]} onChange={v => setTransactionForm({ ...transactionForm, type: v })} />
          <Input label="Category" value={transactionForm.category} onChange={v => setTransactionForm({ ...transactionForm, category: v })} />
          <Input label="Date" type="date" value={transactionForm.date} onChange={v => setTransactionForm({ ...transactionForm, date: v })} />
          <Select label="Status" value={transactionForm.status} options={["Paid", "Pending", "Overdue"]} onChange={v => setTransactionForm({ ...transactionForm, status: v })} />
          <Textarea label="Notes" value={transactionForm.notes} onChange={v => setTransactionForm({ ...transactionForm, notes: v })} />
        </Modal>
      )}

      {/* TIME MODAL */}
      {showTimeModal && (
        <Modal title="Log Time" onClose={() => setShowTimeModal(false)} onSave={handleAddTime}>
          <Input label="Title" value={timeForm.title} onChange={v => setTimeForm({ ...timeForm, title: v })} />
          <Input label="Hours" type="number" value={timeForm.hours} onChange={v => setTimeForm({ ...timeForm, hours: v })} />
          <Input label="Date" type="date" value={timeForm.date} onChange={v => setTimeForm({ ...timeForm, date: v })} />
          <Select label="Category" value={timeForm.category} options={["Design", "Production", "Admin", "Sales", "Meeting", "Other"]} onChange={v => setTimeForm({ ...timeForm, category: v })} />
          <Textarea label="Description" value={timeForm.description} onChange={v => setTimeForm({ ...timeForm, description: v })} />
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <input type="checkbox" id="billable" checked={timeForm.billable} onChange={e => setTimeForm({ ...timeForm, billable: e.target.checked })} style={{ accentColor: "#a78bfa", width: 16, height: 16 }} />
            <label htmlFor="billable" style={{ fontSize: 14, color: "#e2e8f0" }}>Billable</label>
          </div>
        </Modal>
      )}

      {/* PROJECT MODAL */}
      {showProjectModal && (
        <Modal title="New Project" onClose={() => setShowProjectModal(false)} onSave={handleAddProject}>
          <Input label="Project Name" value={projectForm.name} onChange={v => setProjectForm({ ...projectForm, name: v })} />
          <Textarea label="Description" value={projectForm.description} onChange={v => setProjectForm({ ...projectForm, description: v })} />
          <Select label="Status" value={projectForm.status} options={["Active", "Completed", "On Hold", "Cancelled"]} onChange={v => setProjectForm({ ...projectForm, status: v })} />
          <div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6, fontWeight: 500 }}>Client</div>
            <select value={projectForm.client_id} onChange={e => setProjectForm({ ...projectForm, client_id: e.target.value })} style={selectStyle}>
              <option value="">— No client —</option>
              {contacts.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <Input label="Budget ($)" type="number" value={projectForm.budget} onChange={v => setProjectForm({ ...projectForm, budget: v })} />
          <Input label="Start Date" type="date" value={projectForm.start_date} onChange={v => setProjectForm({ ...projectForm, start_date: v })} />
          <Input label="Due Date" type="date" value={projectForm.due_date} onChange={v => setProjectForm({ ...projectForm, due_date: v })} />
          <Textarea label="Notes" value={projectForm.notes} onChange={v => setProjectForm({ ...projectForm, notes: v })} />
        </Modal>
      )}

      {/* INVOICE MODAL */}
      {showInvoiceModal && (
        <Modal title="New Invoice" onClose={() => setShowInvoiceModal(false)} onSave={handleAddInvoice} wide>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Input label="Invoice #" value={invoiceForm.invoice_number} onChange={v => setInvoiceForm({ ...invoiceForm, invoice_number: v })} />
            <Select label="Status" value={invoiceForm.status} options={["Draft", "Sent", "Paid", "Overdue"]} onChange={v => setInvoiceForm({ ...invoiceForm, status: v })} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6, fontWeight: 500 }}>Client</div>
            <select value={invoiceForm.contact_id} onChange={e => setInvoiceForm({ ...invoiceForm, contact_id: e.target.value })} style={selectStyle}>
              <option value="">— Select client —</option>
              {contacts.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6, fontWeight: 500 }}>Project (optional)</div>
            <select value={invoiceForm.project_id} onChange={e => setInvoiceForm({ ...invoiceForm, project_id: e.target.value })} style={selectStyle}>
              <option value="">— No project —</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Input label="Issue Date" type="date" value={invoiceForm.issue_date} onChange={v => setInvoiceForm({ ...invoiceForm, issue_date: v })} />
            <Input label="Due Date" type="date" value={invoiceForm.due_date} onChange={v => setInvoiceForm({ ...invoiceForm, due_date: v })} />
          </div>

          {/* Line Items */}
          <div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8, fontWeight: 500 }}>Line Items</div>
            {invoiceForm.items.map((item, idx) => (
              <div key={idx} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: 8, marginBottom: 8, alignItems: "center" }}>
                <input placeholder="Description" value={item.description} onChange={e => updateInvoiceItem(idx, "description", e.target.value)} style={{ ...inputStyle, padding: "8px 10px" }} />
                <input placeholder="Qty" type="number" value={item.quantity} onChange={e => updateInvoiceItem(idx, "quantity", e.target.value)} style={{ ...inputStyle, padding: "8px 10px" }} />
                <input placeholder="Price" type="number" value={item.unit_price} onChange={e => updateInvoiceItem(idx, "unit_price", e.target.value)} style={{ ...inputStyle, padding: "8px 10px" }} />
                <button onClick={() => { const items = invoiceForm.items.filter((_, i) => i !== idx); setInvoiceForm({ ...invoiceForm, items }); }} style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer", fontSize: 16 }}>✕</button>
              </div>
            ))}
            <button onClick={() => setInvoiceForm({ ...invoiceForm, items: [...invoiceForm.items, { description: "", quantity: 1, unit_price: "" }] })} style={{ background: "#2d3148", color: "#a78bfa", border: "none", borderRadius: 6, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>+ Add Line</button>
          </div>

          <Input label="Tax Rate (%)" type="number" value={invoiceForm.tax_rate} onChange={v => setInvoiceForm({ ...invoiceForm, tax_rate: v })} />

          <div style={{ background: "#141622", borderRadius: 8, padding: 14 }}>
            {(() => { const { subtotal, total } = calcInvoiceTotal(invoiceForm.items, invoiceForm.tax_rate); return (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}><span>Tax ({invoiceForm.tax_rate || 0}%)</span><span>{formatCurrency(total - subtotal)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 700, color: "#e2e8f0", borderTop: "1px solid #2d3148", paddingTop: 8 }}><span>Total</span><span>{formatCurrency(total)}</span></div>
              </div>
            ); })()}
          </div>
          <Textarea label="Notes" value={invoiceForm.notes} onChange={v => setInvoiceForm({ ...invoiceForm, notes: v })} />
        </Modal>
      )}
    </div>
  );
}

const btnStyle = { background: "#a78bfa", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", cursor: "pointer", fontWeight: 600 };
const delBtn = { background: "none", border: "none", color: "#f87171", cursor: "pointer", fontSize: 16 };
const inputStyle = { width: "100%", background: "#141622", border: "1px solid #2d3148", borderRadius: 8, color: "#e2e8f0", fontSize: 14, boxSizing: "border-box", outline: "none" };
const selectStyle = { width: "100%", background: "#141622", border: "1px solid #2d3148", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box", outline: "none" };

function Modal({ title, children, onClose, onSave, wide }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div style={{ background: "#1a1d27", border: "1px solid #2d3148", borderRadius: 16, padding: 32, width: "100%", maxWidth: wide ? 640 : 480, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 18, fontWeight: 600 }}>{title}</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 20 }}>✕</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>{children}</div>
        <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 12, background: "#2d3148", color: "#e2e8f0", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 500 }}>Cancel</button>
          <button onClick={onSave} style={{ flex: 1, padding: 12, background: "#a78bfa", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>Save</button>
        </div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6, fontWeight: 500 }}>{label}</div>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} style={{ ...inputStyle, padding: "10px 12px" }} />
    </div>
  );
}

function Select({ label, value, options, onChange }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6, fontWeight: 500 }}>{label}</div>
      <select value={value} onChange={e => onChange(e.target.value)} style={selectStyle}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function Textarea({ label, value, onChange }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6, fontWeight: 500 }}>{label}</div>
      <textarea value={value} onChange={e => onChange(e.target.value)} rows={3} style={{ ...inputStyle, padding: "10px 12px", resize: "vertical" }} />
    </div>
  );
}
