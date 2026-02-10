const initialState = {
  leads: [
    { id: 1, name: "Avery Miles", company: "NorthPeak", value: 25000, source: "Referral", status: "New" },
    { id: 2, name: "Jordan Kim", company: "VistaBio", value: 42000, source: "Website", status: "Qualified" },
    { id: 3, name: "Riley Cruz", company: "BlueNova", value: 68000, source: "Event", status: "Opportunity" }
  ],
  opportunities: [
    { id: 201, account: "BlueNova", stage: "Prospecting", amount: 68000, owner: "Taylor" },
    { id: 202, account: "VistaBio", stage: "Proposal", amount: 42000, owner: "Morgan" },
    { id: 203, account: "Orbit Health", stage: "Negotiation", amount: 91000, owner: "Jamie" },
    { id: 204, account: "Apex Labs", stage: "Closed Won", amount: 150000, owner: "Taylor" }
  ],
  tasks: [
    { id: 1, text: "Send proposal to BlueNova", due: "2026-01-11", done: false },
    { id: 2, text: "Book discovery call with NorthPeak", due: "2026-01-15", done: false }
  ],
  activity: [
    "Closed Apex Labs deal for $150,000",
    "Qualified VistaBio from website lead",
    "Created follow-up task for NorthPeak"
  ]
};

const state = loadState();
const stageOrder = ["Prospecting", "Proposal", "Negotiation", "Closed Won"];

bindNavigation();
bindLeadForm();
bindTaskForm();
renderAll();

function loadState() {
  const stored = localStorage.getItem("pulse-crm-state");
  if (!stored) return structuredClone(initialState);

  try {
    return { ...initialState, ...JSON.parse(stored) };
  } catch {
    return structuredClone(initialState);
  }
}

function saveState() {
  localStorage.setItem("pulse-crm-state", JSON.stringify(state));
}

function bindNavigation() {
  const links = document.querySelectorAll(".nav-link");
  const panels = document.querySelectorAll(".panel");
  const title = document.getElementById("section-title");
  const subtitle = document.getElementById("section-subtitle");

  const sectionDescriptions = {
    dashboard: "Track lead conversion and revenue pipeline in one view.",
    leads: "Capture and qualify leads before converting them to opportunities.",
    opportunities: "Manage deal progression through the sales pipeline.",
    tasks: "Plan account follow-ups and close next steps quickly."
  };

  links.forEach((link) => {
    link.addEventListener("click", () => {
      const section = link.dataset.section;
      links.forEach((button) => button.classList.remove("active"));
      panels.forEach((panel) => panel.classList.remove("active"));
      link.classList.add("active");
      document.getElementById(section).classList.add("active");
      title.textContent = section.charAt(0).toUpperCase() + section.slice(1);
      subtitle.textContent = sectionDescriptions[section];
    });
  });
}

function bindLeadForm() {
  document.getElementById("lead-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    const lead = {
      id: Date.now(),
      name: formData.get("name"),
      company: formData.get("company"),
      value: Number(formData.get("value")),
      source: formData.get("source"),
      status: "New"
    };

    state.leads.unshift(lead);
    state.activity.unshift(`Added lead ${lead.name} (${lead.company})`);
    state.activity = state.activity.slice(0, 8);
    saveState();
    renderAll();
    event.currentTarget.reset();
  });
}

function bindTaskForm() {
  document.getElementById("task-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    state.tasks.unshift({
      id: Date.now(),
      text: formData.get("task"),
      due: formData.get("due"),
      done: false
    });

    state.activity.unshift(`Created task: ${formData.get("task")}`);
    state.activity = state.activity.slice(0, 8);
    saveState();
    renderAll();
    event.currentTarget.reset();
  });
}

function renderAll() {
  renderMetrics();
  renderFunnel();
  renderActivity();
  renderLeads();
  renderKanban();
  renderTasks();
}

function renderMetrics() {
  const totalPipeline = state.opportunities.reduce((sum, deal) => sum + deal.amount, 0);
  const openDeals = state.opportunities.filter((deal) => deal.stage !== "Closed Won").length;
  const qualifiedLeads = state.leads.filter((lead) => lead.status !== "New").length;
  const conversionRate = state.leads.length ? Math.round((qualifiedLeads / state.leads.length) * 100) : 0;

  const metrics = [
    ["Pipeline Value", `$${totalPipeline.toLocaleString()}`],
    ["Open Opportunities", openDeals],
    ["Lead Conversion", `${conversionRate}%`],
    ["Tasks Due", state.tasks.filter((task) => !task.done).length]
  ];

  document.getElementById("metrics").innerHTML = metrics
    .map(([label, value]) => `<div class="metric-card"><span>${label}</span><strong>${value}</strong></div>`)
    .join("");
}

function renderFunnel() {
  const statusBuckets = ["New", "Qualified", "Opportunity"];
  document.getElementById("funnel").innerHTML = statusBuckets
    .map((status) => {
      const count = state.leads.filter((lead) => lead.status === status).length;
      return `<div class="funnel-row"><span>${status}</span><strong>${count}</strong></div>`;
    })
    .join("");
}

function renderActivity() {
  document.getElementById("activity-log").innerHTML = state.activity
    .slice(0, 6)
    .map((entry) => `<li>${entry}</li>`)
    .join("");
}

function renderLeads() {
  document.getElementById("lead-table").innerHTML = state.leads
    .map((lead) => {
      const statusClass = `status-${lead.status.toLowerCase()}`;
      return `
      <tr>
        <td>${lead.name}</td>
        <td>${lead.company}</td>
        <td>$${lead.value.toLocaleString()}</td>
        <td>${lead.source}</td>
        <td><span class="status-pill ${statusClass}">${lead.status}</span></td>
        <td>
          ${lead.status !== "Opportunity" ? `<button class="inline-btn" data-promote="${lead.id}">Promote</button>` : "-"}
        </td>
      </tr>`;
    })
    .join("");

  document.querySelectorAll("[data-promote]").forEach((button) => {
    button.addEventListener("click", () => promoteLead(Number(button.dataset.promote)));
  });
}

function promoteLead(id) {
  const lead = state.leads.find((item) => item.id === id);
  if (!lead) return;

  if (lead.status === "New") lead.status = "Qualified";
  else if (lead.status === "Qualified") {
    lead.status = "Opportunity";
    state.opportunities.unshift({
      id: Date.now(),
      account: lead.company,
      stage: "Prospecting",
      amount: lead.value,
      owner: "Auto-assigned"
    });
  }

  state.activity.unshift(`Updated ${lead.name} to ${lead.status}`);
  state.activity = state.activity.slice(0, 8);
  saveState();
  renderAll();
}

function renderKanban() {
  const html = stageOrder
    .map((stage) => {
      const cards = state.opportunities.filter((deal) => deal.stage === stage);
      return `
      <div class="column">
        <h4>${stage} (${cards.length})</h4>
        ${cards
          .map(
            (deal) => `
              <article class="opportunity-card">
                <strong>${deal.account}</strong>
                <div>$${deal.amount.toLocaleString()} • ${deal.owner}</div>
                <button class="inline-btn" data-advance="${deal.id}">Advance Stage</button>
              </article>`
          )
          .join("")}
      </div>`;
    })
    .join("");

  document.getElementById("kanban").innerHTML = html;
  document.querySelectorAll("[data-advance]").forEach((button) => {
    button.addEventListener("click", () => advanceOpportunity(Number(button.dataset.advance)));
  });
}

function advanceOpportunity(id) {
  const deal = state.opportunities.find((item) => item.id === id);
  if (!deal || deal.stage === "Closed Won") return;
  const index = stageOrder.indexOf(deal.stage);
  deal.stage = stageOrder[index + 1];
  state.activity.unshift(`Moved ${deal.account} to ${deal.stage}`);
  state.activity = state.activity.slice(0, 8);
  saveState();
  renderAll();
}

function renderTasks() {
  document.getElementById("task-list").innerHTML = state.tasks
    .map(
      (task) => `
      <li>
        <label>
          <input type="checkbox" data-task="${task.id}" ${task.done ? "checked" : ""} />
          <span class="${task.done ? "completed" : ""}">${task.text} (Due: ${task.due})</span>
        </label>
      </li>`
    )
    .join("");

  document.querySelectorAll("[data-task]").forEach((checkbox) => {
    checkbox.addEventListener("change", () => toggleTask(Number(checkbox.dataset.task)));
  });
}

function toggleTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  task.done = !task.done;
  saveState();
  renderTasks();
}
