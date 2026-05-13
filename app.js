const STORAGE_KEY = "progress-ledger-v1";
const CUSTOM_FOLDERS_KEY = "progress-ledger-custom-folders-v1";
const HIDDEN_FOLDERS_KEY = "progress-ledger-hidden-folders-v1";

const baseFolders = ["Work", "Study", "Life", "Timing"];
const seedProgrammes = [
  {
    id: createId(),
    title: "Website progress model",
    folder: "Work",
    status: "active",
    current: 2,
    target: 5,
    unit: "pages",
    targetText: "Build the first version of a personal website used to record progress.",
    framework: "Page 1: folders. Page 2: records. Page 3: programme sample with target, workflow, and pause point.",
    owner: "Owner: me. Keep monthly progress and decisions visible.",
    pausePoint: "Pause after the first version and check the framework before adding more pages.",
    workflowDeadlines: [],
    workflowDone: [],
    note: "Created dashboard, editable programme cards, and folder navigation.",
    history: [
      {
        date: new Date().toISOString(),
        current: 2,
        target: 5,
        note: "Created dashboard, editable programme cards, and folder navigation."
      }
    ],
    updatedAt: new Date().toISOString()
  },
  {
    id: createId(),
    title: "Mini programme framework",
    folder: "Study",
    status: "active",
    current: 35,
    target: 100,
    unit: "percent",
    targetText: "Generate a mini programme that orders customer and owner information.",
    framework: "Programme start > Application > Adjust. Operation > Prompt, customer experience, own system.",
    owner: "Collect information from the owner and shape the customer-facing experience.",
    pausePoint: "Review framework point before building the operation branch.",
    workflowDeadlines: [],
    workflowDone: [],
    note: "Set pause point on framework review before adding more modules.",
    history: [
      {
        date: new Date().toISOString(),
        current: 35,
        target: 100,
        note: "Set pause point on framework review before adding more modules."
      }
    ],
    updatedAt: new Date().toISOString()
  },
  {
    id: createId(),
    title: "Essay worksheet timing",
    folder: "Timing",
    status: "paused",
    current: 4,
    target: 12,
    unit: "sessions",
    targetText: "Track essay, worksheet, and timing practice as separate repeatable sessions.",
    framework: "Record session date, time spent, result, and one next action.",
    owner: "Personal study routine.",
    pausePoint: "Restart when the next study block is scheduled.",
    workflowDeadlines: [],
    workflowDone: [],
    note: "Paused until next study block is scheduled.",
    history: [
      {
        date: new Date().toISOString(),
        current: 4,
        target: 12,
        note: "Paused until next study block is scheduled."
      }
    ],
    updatedAt: new Date().toISOString()
  }
];

let programmes = loadProgrammes();
let customFolders = loadCustomFolders();
let hiddenFolders = loadHiddenFolders();
let selectedFolder = "All";
let selectedStatus = "all";
let selectedId = programmes[0]?.id ?? null;
let currentView = "dashboard";
let selectedWorkflowIndex = 0;
let selectedWorkflowBranchIndex = 0;
let selectedWorkflowKind = "step";
let deleteArmed = false;
let deleteTimer = null;
let cardDeleteArmedId = null;
let cardDeleteTimer = null;
let lastNotifiedDateKey = "";
let shouldEditSelectedWorkflowNode = false;
let draggedProgrammeId = null;

const elements = {
  folderList: document.querySelector("#folderList"),
  newFolderButton: document.querySelector("#newFolderButton"),
  folderTitle: document.querySelector("#folderTitle"),
  currentMonthLabel: document.querySelector("#currentMonthLabel"),
  backButton: document.querySelector("#backButton"),
  newProgrammeButton: document.querySelector("#newProgrammeButton"),
  exportButton: document.querySelector("#exportButton"),
  searchInput: document.querySelector("#searchInput"),
  activeCount: document.querySelector("#activeCount"),
  averageProgress: document.querySelector("#averageProgress"),
  pausedCount: document.querySelector("#pausedCount"),
  noteCount: document.querySelector("#noteCount"),
  todayPanel: document.querySelector("#todayPanel"),
  todayCount: document.querySelector("#todayCount"),
  todayList: document.querySelector("#todayList"),
  programmeCount: document.querySelector("#programmeCount"),
  programmeList: document.querySelector("#programmeList"),
  programmeTemplate: document.querySelector("#programmeTemplate"),
  form: document.querySelector("#programmeForm"),
  formTitle: document.querySelector("#formTitle"),
  deleteButton: document.querySelector("#deleteButton"),
  duplicateButton: document.querySelector("#duplicateButton"),
  folderInput: document.querySelector("#folderInput"),
  statusInput: document.querySelector("#statusInput"),
  currentInput: document.querySelector("#currentInput"),
  targetInput: document.querySelector("#targetInput"),
  unitInput: document.querySelector("#unitInput"),
  progressStripValue: document.querySelector("#progressStripValue"),
  progressStripMeta: document.querySelector("#progressStripMeta"),
  progressStripBar: document.querySelector("#progressStripBar"),
  decrementProgressButton: document.querySelector("#decrementProgressButton"),
  incrementProgressButton: document.querySelector("#incrementProgressButton"),
  targetTextInput: document.querySelector("#targetTextInput"),
  frameworkInput: document.querySelector("#frameworkInput"),
  workflowChart: document.querySelector("#workflowChart"),
  addStepButton: document.querySelector("#addStepButton"),
  addBranchButton: document.querySelector("#addBranchButton"),
  moveStepLeftButton: document.querySelector("#moveStepLeftButton"),
  moveStepRightButton: document.querySelector("#moveStepRightButton"),
  removeStepButton: document.querySelector("#removeStepButton"),
  stepDeadlineInput: document.querySelector("#stepDeadlineInput"),
  ownerInput: document.querySelector("#ownerInput"),
  pauseInput: document.querySelector("#pauseInput"),
  timelineList: document.querySelector("#timelineList"),
  noteInput: document.querySelector("#noteInput")
};

elements.currentMonthLabel.textContent = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric"
}).format(new Date());

render();

elements.backButton.addEventListener("click", () => {
  currentView = "dashboard";
  resetDeleteConfirm();
  render();
});

elements.newFolderButton.addEventListener("click", () => {
  const folderName = normaliseFolderName(window.prompt("New folder name"));
  if (!folderName || folderName.toLowerCase() === "all") return;

  const existing = getFolders(false).find((folder) => folder.toLowerCase() === folderName.toLowerCase());
  if (existing) {
    selectedFolder = existing;
    currentView = "dashboard";
    render();
    return;
  }

  const hiddenBaseFolder = baseFolders.find((folder) => (
    folder.toLowerCase() === folderName.toLowerCase() && hiddenFolders.includes(folder)
  ));
  if (hiddenBaseFolder) {
    hiddenFolders = hiddenFolders.filter((folder) => folder !== hiddenBaseFolder);
    persistHiddenFolders();
    selectedFolder = hiddenBaseFolder;
    currentView = "dashboard";
    render();
    return;
  }

  customFolders = [...customFolders, folderName];
  persistCustomFolders();
  selectedFolder = folderName;
  currentView = "dashboard";
  render();
});

elements.newProgrammeButton.addEventListener("click", () => {
  const programme = {
    id: createId(),
    title: "Untitled programme",
    folder: selectedFolder === "All" ? "Work" : selectedFolder,
    status: "active",
    current: 0,
    target: 10,
    unit: "steps",
    targetText: "",
    framework: "",
    workflowSteps: [],
    workflowDeadlines: [],
    workflowDone: [],
    owner: "",
    pausePoint: "",
    note: "",
    history: [],
    updatedAt: new Date().toISOString()
  };

  programmes = [programme, ...programmes];
  selectedId = programme.id;
  selectedWorkflowIndex = 0;
  selectedWorkflowBranchIndex = 0;
  selectedWorkflowKind = "step";
  currentView = "project";
  persist();
  render();
  focusEditableTitle();
});

elements.searchInput.addEventListener("input", renderProgrammeList);
elements.folderTitle.addEventListener("input", () => {
  if (currentView !== "project") return;
  const programme = getSelectedProgramme();
  if (!programme) return;

  programme.title = getEditableTitle();
  programme.updatedAt = new Date().toISOString();
  elements.formTitle.textContent = programme.title || "Untitled programme";
  persist();
});
elements.folderTitle.addEventListener("keydown", (event) => {
  if (currentView !== "project") return;
  if (event.key === "Enter") {
    event.preventDefault();
    elements.folderTitle.blur();
  }
});
elements.folderTitle.addEventListener("blur", () => {
  if (currentView !== "project") return;
  const programme = getSelectedProgramme();
  if (!programme) return;

  programme.title = getEditableTitle() || "Untitled programme";
  elements.folderTitle.textContent = programme.title;
  elements.formTitle.textContent = programme.title;
  persist();
});
elements.frameworkInput.addEventListener("input", () => {
  const programme = getSelectedProgramme();
  if (programme) {
    programme.framework = elements.frameworkInput.value.trim();
    programme.workflowSteps = parseWorkflowSteps(programme.framework).map((step) => [step]);
    selectedWorkflowIndex = clampStepIndex(selectedWorkflowIndex, programme.workflowSteps);
    selectedWorkflowBranchIndex = 0;
    selectedWorkflowKind = programme.workflowSteps.length ? "step" : programme.pausePoint ? "pause" : "none";
  }
  renderWorkflowChart(elements.frameworkInput.value, elements.pauseInput.value);
});
elements.pauseInput.addEventListener("input", () => {
  const programme = getSelectedProgramme();
  if (programme) {
    programme.pausePoint = elements.pauseInput.value.trim();
    persist();
  }
  if (elements.pauseInput.value.trim()) {
    selectedWorkflowKind = "pause";
  }
  renderWorkflowChart(elements.frameworkInput.value, elements.pauseInput.value);
});
elements.currentInput.addEventListener("input", syncProgressEditor);
elements.targetInput.addEventListener("input", syncProgressEditor);
elements.unitInput.addEventListener("input", syncProgressEditor);
elements.stepDeadlineInput.addEventListener("input", () => {
  const programme = getSelectedProgramme();
  if (!programme || selectedWorkflowKind !== "step") return;
  const levels = getWorkflowLevels(programme);
  const deadlines = getWorkflowDeadlines(programme, levels);
  if (!levels[selectedWorkflowIndex]?.[selectedWorkflowBranchIndex]) return;

  deadlines[selectedWorkflowIndex][selectedWorkflowBranchIndex] = elements.stepDeadlineInput.value;
  programme.workflowDeadlines = deadlines;
  programme.updatedAt = new Date().toISOString();
  persist();
  renderWorkflowChart(programme.framework, programme.pausePoint);
  renderTodayList();
});
elements.addStepButton.addEventListener("click", addWorkflowStep);
elements.addBranchButton.addEventListener("click", addWorkflowBranch);
elements.removeStepButton.addEventListener("click", () => {
  const programme = getSelectedProgramme();
  if (!programme) return;
  if (selectedWorkflowKind === "pause") {
    programme.pausePoint = "";
    elements.pauseInput.value = "";
    selectedWorkflowKind = getWorkflowLevels(programme).length ? "step" : "none";
    persist();
    renderWorkflowChart(programme.framework, programme.pausePoint);
    return;
  }

  const levels = getWorkflowLevels(programme);
  const deadlines = getWorkflowDeadlines(programme, levels);
  const done = getWorkflowDone(programme, levels);
  if (!levels.length) return;
  levels[selectedWorkflowIndex].splice(selectedWorkflowBranchIndex, 1);
  deadlines[selectedWorkflowIndex].splice(selectedWorkflowBranchIndex, 1);
  done[selectedWorkflowIndex].splice(selectedWorkflowBranchIndex, 1);
  if (!levels[selectedWorkflowIndex].length) {
    levels.splice(selectedWorkflowIndex, 1);
    deadlines.splice(selectedWorkflowIndex, 1);
    done.splice(selectedWorkflowIndex, 1);
    selectedWorkflowIndex = clampStepIndex(selectedWorkflowIndex, levels);
    selectedWorkflowBranchIndex = 0;
  } else {
    selectedWorkflowBranchIndex = clampBranchIndex(selectedWorkflowBranchIndex, levels[selectedWorkflowIndex]);
  }
  updateWorkflowLevels(programme, levels, deadlines, done);
});

function addWorkflowStep() {
  const programme = getSelectedProgramme();
  if (!programme) return;
  const levels = getWorkflowLevels(programme);
  const deadlines = getWorkflowDeadlines(programme, levels);
  const done = getWorkflowDone(programme, levels);
  const insertAt = levels.length ? selectedWorkflowIndex + 1 : 0;
  levels.splice(insertAt, 0, ["New step"]);
  deadlines.splice(insertAt, 0, [""]);
  done.splice(insertAt, 0, [false]);
  selectedWorkflowIndex = insertAt;
  selectedWorkflowBranchIndex = 0;
  selectedWorkflowKind = "step";
  shouldEditSelectedWorkflowNode = true;
  updateWorkflowLevels(programme, levels, deadlines, done);
}

function addWorkflowBranch() {
  const programme = getSelectedProgramme();
  if (!programme) return;
  const levels = getWorkflowLevels(programme);
  const deadlines = getWorkflowDeadlines(programme, levels);
  const done = getWorkflowDone(programme, levels);
  if (!levels.length || selectedWorkflowKind !== "step") {
    levels.push(["New branch"]);
    deadlines.push([""]);
    done.push([false]);
    selectedWorkflowIndex = levels.length - 1;
    selectedWorkflowBranchIndex = 0;
  } else {
    levels[selectedWorkflowIndex].push("New branch");
    deadlines[selectedWorkflowIndex].push("");
    done[selectedWorkflowIndex].push(false);
    selectedWorkflowBranchIndex = levels[selectedWorkflowIndex].length - 1;
  }
  selectedWorkflowKind = "step";
  shouldEditSelectedWorkflowNode = true;
  updateWorkflowLevels(programme, levels, deadlines, done);
}
elements.moveStepLeftButton.addEventListener("click", () => {
  moveWorkflowStep(-1);
});
elements.moveStepRightButton.addEventListener("click", () => {
  moveWorkflowStep(1);
});
elements.decrementProgressButton.addEventListener("click", () => {
  adjustProgress(-1);
});
elements.incrementProgressButton.addEventListener("click", () => {
  adjustProgress(1);
});

document.querySelectorAll(".segment").forEach((button) => {
  button.addEventListener("click", () => {
    selectedStatus = button.dataset.status;
    document.querySelectorAll(".segment").forEach((segment) => {
      segment.classList.toggle("active", segment === button);
    });
    renderProgrammeList();
  });
});

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const programme = getSelectedProgramme();
  if (!programme) return;
  resetDeleteConfirm();
  const previous = { ...programme };

  Object.assign(programme, {
    title: getEditableTitle() || "Untitled programme",
    folder: elements.folderInput.value,
    status: elements.statusInput.value,
    current: Math.max(0, Number(elements.currentInput.value || 0)),
    target: Math.max(1, Number(elements.targetInput.value || 1)),
    unit: elements.unitInput.value.trim() || "steps",
    targetText: elements.targetTextInput.value.trim(),
    framework: elements.frameworkInput.value.trim(),
    workflowSteps: getWorkflowLevels(programme),
    workflowDeadlines: getWorkflowDeadlines(programme),
    workflowDone: getWorkflowDone(programme),
    owner: elements.ownerInput.value.trim(),
    pausePoint: elements.pauseInput.value.trim(),
    note: elements.noteInput.value.trim(),
    updatedAt: new Date().toISOString()
  });

  addSnapshot(programme, previous);
  persist();
  render();
});

elements.deleteButton.addEventListener("click", () => {
  if (!selectedId) return;
  if (!deleteArmed) {
    armDeleteConfirm();
    return;
  }

  deleteProgramme(selectedId);
});

elements.duplicateButton.addEventListener("click", () => {
  const programme = getSelectedProgramme();
  if (!programme) return;

  const copy = {
    ...programme,
    id: createId(),
    title: `${programme.title} copy`,
    workflowSteps: getWorkflowLevels(programme),
    workflowDeadlines: getWorkflowDeadlines(programme),
    workflowDone: getWorkflowDone(programme),
    history: Array.isArray(programme.history) ? [...programme.history] : [],
    updatedAt: new Date().toISOString()
  };
  programmes = [copy, ...programmes];
  selectedId = copy.id;
  selectedWorkflowIndex = 0;
  selectedWorkflowBranchIndex = 0;
  selectedWorkflowKind = "step";
  currentView = "project";
  persist();
  render();
});

elements.exportButton.addEventListener("click", async () => {
  const data = JSON.stringify(programmes, null, 2);
  try {
    await navigator.clipboard.writeText(data);
    elements.exportButton.setAttribute("aria-label", "Copied data");
  } catch {
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "progress-ledger.json";
    link.click();
    URL.revokeObjectURL(url);
  }
});

function loadProgrammes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedProgrammes;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : seedProgrammes;
  } catch {
    return seedProgrammes;
  }
}

function loadCustomFolders() {
  try {
    const raw = localStorage.getItem(CUSTOM_FOLDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((folder) => typeof folder === "string" && folder.trim()) : [];
  } catch {
    return [];
  }
}

function loadHiddenFolders() {
  try {
    const raw = localStorage.getItem(HIDDEN_FOLDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((folder) => typeof folder === "string" && folder.trim()) : [];
  } catch {
    return [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(programmes));
}

function persistCustomFolders() {
  localStorage.setItem(CUSTOM_FOLDERS_KEY, JSON.stringify(customFolders));
}

function persistHiddenFolders() {
  localStorage.setItem(HIDDEN_FOLDERS_KEY, JSON.stringify(hiddenFolders));
}

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `programme-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function render() {
  renderFolders();
  renderMetrics();
  renderTodayList();
  renderProgrammeList();
  renderForm();
  renderViewState();
  remindDueToday();
}

function renderViewState() {
  document.body.dataset.view = currentView;
  const programme = getSelectedProgramme();
  const monthLabel = new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric"
  }).format(new Date());

  if (currentView === "project" && programme) {
    elements.currentMonthLabel.textContent = "Progress page";
    elements.folderTitle.textContent = programme.title;
    elements.folderTitle.contentEditable = "true";
    elements.folderTitle.setAttribute("role", "textbox");
    elements.folderTitle.setAttribute("aria-label", "Programme name");
    elements.folderTitle.setAttribute("spellcheck", "false");
    elements.folderTitle.classList.add("editable-title");
    return;
  }

  elements.folderTitle.contentEditable = "false";
  elements.folderTitle.removeAttribute("role");
  elements.folderTitle.removeAttribute("aria-label");
  elements.folderTitle.removeAttribute("spellcheck");
  elements.folderTitle.classList.remove("editable-title");
  elements.currentMonthLabel.textContent = monthLabel;
  elements.folderTitle.textContent = selectedFolder === "All" ? "All progress" : `${selectedFolder} progress`;
}

function renderFolders() {
  elements.folderList.replaceChildren();

  getFolders().forEach((folder) => {
    const count = folder === "All"
      ? programmes.length
      : programmes.filter((programme) => programme.folder === folder).length;
    const row = document.createElement("div");
    row.className = "folder-row";
    const button = document.createElement("button");
    button.className = "folder-button";
    button.type = "button";
    button.classList.toggle("active", folder === selectedFolder);
    button.innerHTML = `
      <span class="folder-name">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"></path>
        </svg>
        <span></span>
      </span>
      <span class="folder-count">${count}</span>
    `;
    button.querySelector(".folder-name span").textContent = folder;
    button.addEventListener("click", () => {
      selectedFolder = folder;
      currentView = "dashboard";
      elements.folderTitle.textContent = folder === "All" ? "All progress" : `${folder} progress`;
      const visible = getVisibleProgrammes();
      if (!visible.some((programme) => programme.id === selectedId)) {
        selectedId = visible[0]?.id ?? programmes[0]?.id ?? null;
      }
      render();
    });
    if (folder !== "All") {
      button.title = "Double-click to rename this folder";
      button.addEventListener("dblclick", (event) => {
        event.preventDefault();
        renameFolder(folder);
      });
    }
    row.append(button);

    if (folder !== "All") {
      row.classList.add("folder-drop-row");
      row.addEventListener("dragover", (event) => {
        if (!draggedProgrammeId) return;
        event.preventDefault();
        row.classList.add("drop-ready");
      });
      row.addEventListener("dragleave", () => {
        row.classList.remove("drop-ready");
      });
      row.addEventListener("drop", (event) => {
        event.preventDefault();
        moveProgrammeToFolder(draggedProgrammeId, folder);
        draggedProgrammeId = null;
        clearFolderDropState();
      });

      const deleteButton = document.createElement("button");
      deleteButton.className = "folder-delete-button";
      deleteButton.type = "button";
      deleteButton.setAttribute("aria-label", `Delete ${folder} folder`);
      deleteButton.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"></path>
        </svg>
      `;
      deleteButton.addEventListener("click", () => {
        deleteFolder(folder);
      });
      row.append(deleteButton);
    }

    elements.folderList.append(row);
  });

  elements.folderTitle.textContent = selectedFolder === "All" ? "All progress" : `${selectedFolder} progress`;
}

function clearFolderDropState() {
  elements.folderList.querySelectorAll(".drop-ready").forEach((row) => {
    row.classList.remove("drop-ready");
  });
}

function moveProgrammeToFolder(programmeId, folder) {
  if (!programmeId || folder === "All") return;
  const programme = programmes.find((item) => item.id === programmeId);
  if (!programme || programme.folder === folder) return;

  programme.folder = folder;
  programme.updatedAt = new Date().toISOString();
  persist();
  render();
}

function renameFolder(folder) {
  if (folder === "All") return;
  const nextName = normaliseFolderName(window.prompt("Rename folder", folder));
  if (!nextName || nextName.toLowerCase() === "all" || nextName === folder) return;

  const visibleExisting = getFolders(false).find((item) => (
    item.toLowerCase() === nextName.toLowerCase() && item !== folder
  ));
  const hiddenBaseFolder = baseFolders.find((item) => (
    item.toLowerCase() === nextName.toLowerCase() && hiddenFolders.includes(item)
  ));
  const targetFolder = visibleExisting ?? hiddenBaseFolder ?? nextName;

  if (visibleExisting && !window.confirm(`"${visibleExisting}" already exists. Move everything from "${folder}" into "${visibleExisting}"?`)) {
    return;
  }

  if (baseFolders.includes(folder) && !hiddenFolders.includes(folder)) {
    hiddenFolders = [...hiddenFolders, folder];
  }
  hiddenFolders = hiddenFolders.filter((item) => item !== targetFolder);

  customFolders = customFolders
    .filter((item) => item !== folder && item !== targetFolder);
  if (!baseFolders.includes(targetFolder) && !visibleExisting) {
    customFolders = [...customFolders, targetFolder];
  }

  programmes = programmes.map((programme) => (
    programme.folder === folder
      ? { ...programme, folder: targetFolder, updatedAt: new Date().toISOString() }
      : programme
  ));

  if (selectedFolder === folder) {
    selectedFolder = targetFolder;
  }

  persistCustomFolders();
  persistHiddenFolders();
  persist();
  render();
}

function deleteFolder(folder) {
  if (folder === "All") return;
  const affectedCount = programmes.filter((programme) => programme.folder === folder).length;
  const fallbackFolder = getFallbackFolder(folder);
  const message = affectedCount
    ? `Delete "${folder}" and move ${affectedCount} programme${affectedCount === 1 ? "" : "s"} to ${fallbackFolder}?`
    : `Delete "${folder}"?`;

  if (!window.confirm(message)) return;

  customFolders = customFolders.filter((item) => item !== folder);
  if (baseFolders.includes(folder) && !hiddenFolders.includes(folder)) {
    hiddenFolders = [...hiddenFolders, folder];
  }
  programmes = programmes.map((programme) => (
    programme.folder === folder
      ? { ...programme, folder: fallbackFolder, updatedAt: new Date().toISOString() }
      : programme
  ));
  if (selectedFolder === folder) {
    selectedFolder = "All";
  }
  persistCustomFolders();
  persistHiddenFolders();
  persist();
  render();
}

function getFolders(includeAll = true) {
  const programmeFolders = programmes.map((programme) => programme.folder);
  const visibleBaseFolders = baseFolders.filter((folder) => !hiddenFolders.includes(folder));
  const folders = [...visibleBaseFolders, ...customFolders, ...programmeFolders]
    .map((folder) => String(folder || "").trim())
    .filter((folder) => folder && !hiddenFolders.includes(folder));
  const uniqueFolders = [...new Set(folders)];
  return includeAll ? ["All", ...uniqueFolders] : uniqueFolders;
}

function normaliseFolderName(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

function getFallbackFolder(deletedFolder) {
  const availableFolders = getFolders(false).filter((folder) => folder !== deletedFolder);
  if (availableFolders.includes("Work")) return "Work";
  if (availableFolders.length) return availableFolders[0];

  const fallback = "General";
  if (!customFolders.includes(fallback)) {
    customFolders = [...customFolders, fallback];
    persistCustomFolders();
  }
  return fallback;
}

function renderFolderOptions(selectedValue = "") {
  const folders = getFolders(false);
  elements.folderInput.replaceChildren();
  folders.forEach((folder) => {
    const option = document.createElement("option");
    option.value = folder;
    option.textContent = folder;
    elements.folderInput.append(option);
  });

  if (selectedValue && !folders.includes(selectedValue)) {
    const option = document.createElement("option");
    option.value = selectedValue;
    option.textContent = selectedValue;
    elements.folderInput.append(option);
  }
}

function renderMetrics() {
  const active = programmes.filter((programme) => programme.status === "active").length;
  const paused = programmes.filter((programme) => programme.status === "paused").length;
  const average = programmes.length
    ? Math.round(programmes.reduce((sum, programme) => sum + getPercent(programme), 0) / programmes.length)
    : 0;

  elements.activeCount.textContent = active;
  elements.pausedCount.textContent = paused;
  elements.noteCount.textContent = programmes.length;
  elements.averageProgress.textContent = `${average}%`;
}

function renderTodayList() {
  const todos = getUpcomingTodos();
  const openTodos = todos.filter((todo) => !todo.done);
  elements.todayList.replaceChildren();
  elements.todayCount.textContent = `${openTodos.length} open`;
  elements.todayPanel.classList.toggle("has-items", openTodos.length > 0);

  if (!todos.length) {
    const empty = document.createElement("p");
    empty.className = "today-empty";
    empty.textContent = "No upcoming workflow steps.";
    elements.todayList.append(empty);
    return;
  }

  todos.forEach((todo) => {
    const item = document.createElement("button");
    item.className = "today-item";
    item.classList.toggle("complete", todo.done);
    item.type = "button";
    item.innerHTML = `
      <b aria-hidden="true"></b>
      <span>
        <strong></strong>
        <small></small>
      </span>
      <em></em>
    `;
    item.querySelector("b").textContent = todo.done ? "✅" : "";
    item.querySelector("strong").textContent = todo.step;
    item.querySelector("small").textContent = todo.programmeTitle;
    item.querySelector("em").textContent = todo.done ? "Done" : getDueLabel(todo.dueDate);
    item.setAttribute("aria-pressed", String(todo.done));
    item.addEventListener("click", () => {
      toggleTodoDone(todo);
    });
    elements.todayList.append(item);
  });
}

function toggleTodoDone(todo) {
  const programme = programmes.find((item) => item.id === todo.programmeId);
  if (!programme) return;
  const levels = getWorkflowLevels(programme);
  const done = getWorkflowDone(programme, levels);
  if (!done[todo.levelIndex] || typeof done[todo.levelIndex][todo.branchIndex] === "undefined") return;
  const nextDone = !done[todo.levelIndex][todo.branchIndex];
  const previous = { ...programme };
  done[todo.levelIndex][todo.branchIndex] = nextDone;
  programme.workflowDone = done;
  programme.current = nextDone
    ? Math.min(programme.target, programme.current + 1)
    : Math.max(0, programme.current - 1);
  programme.updatedAt = new Date().toISOString();
  addSnapshot(programme, previous);
  persist();
  if (selectedId === programme.id) {
    elements.currentInput.value = programme.current;
    renderProgressStrip(programme);
    renderTimeline(programme);
  }
  renderMetrics();
  renderProgrammeList();
  renderTodayList();
}

function renderProgrammeList() {
  const visible = getVisibleProgrammes();
  elements.programmeList.replaceChildren();
  elements.programmeCount.textContent = `${visible.length} ${visible.length === 1 ? "record" : "records"}`;

  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No records match this view.";
    elements.programmeList.append(empty);
    return;
  }

  visible.forEach((programme) => {
    const card = elements.programmeTemplate.content.firstElementChild.cloneNode(true);
    const percent = getPercent(programme);
    card.draggable = true;
    card.dataset.programmeId = programme.id;
    card.setAttribute("title", "Drag to a folder to move this programme");
    card.classList.toggle("selected", programme.id === selectedId);
    card.querySelector("h4").textContent = programme.title;
    card.querySelector(".folder-pill").textContent = programme.folder;
    card.querySelector(".status-pill").textContent = programme.status;
    card.querySelector(".status-pill").classList.add(programme.status);
    card.querySelector(".card-target").textContent = programme.targetText || programme.framework || "No target text yet.";
    card.querySelector(".card-current").textContent = `${programme.current}/${programme.target} ${programme.unit}`;
    card.querySelector(".card-note").textContent = formatUpdated(programme.updatedAt);
    card.querySelector(".progress-bar span").style.width = `${percent}%`;
    card.querySelector(".ring-value").style.strokeDashoffset = `${100 - percent}`;
    card.querySelector(".progress-ring span").textContent = `${percent}%`;
    const cardDeleteButton = card.querySelector(".card-delete-button");
    cardDeleteButton.classList.toggle("confirm-delete", cardDeleteArmedId === programme.id);
    cardDeleteButton.setAttribute(
      "aria-label",
      cardDeleteArmedId === programme.id ? `Confirm delete ${programme.title}` : `Delete ${programme.title}`
    );
    cardDeleteButton.addEventListener("click", () => {
      if (cardDeleteArmedId !== programme.id) {
        armCardDeleteConfirm(programme.id);
        return;
      }
      deleteProgramme(programme.id);
    });
    card.querySelector(".card-button").addEventListener("click", () => {
      openProgramme(programme.id);
    });
    card.addEventListener("dragstart", (event) => {
      draggedProgrammeId = programme.id;
      card.classList.add("dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", programme.id);
    });
    card.addEventListener("dragend", () => {
      draggedProgrammeId = null;
      card.classList.remove("dragging");
      clearFolderDropState();
    });
    elements.programmeList.append(card);
  });
}

function renderForm() {
  const programme = getSelectedProgramme();
  elements.deleteButton.disabled = !programme;
  elements.duplicateButton.disabled = !programme;

  if (!programme) {
    elements.formTitle.textContent = "Programme";
    elements.form.reset();
    elements.timelineList.replaceChildren();
    renderProgressStrip(null);
    return;
  }

  elements.formTitle.textContent = programme.title;
  renderFolderOptions(programme.folder);
  elements.folderInput.value = programme.folder;
  elements.statusInput.value = programme.status;
  elements.currentInput.value = programme.current;
  elements.targetInput.value = programme.target;
  elements.unitInput.value = programme.unit;
  elements.targetTextInput.value = programme.targetText;
  elements.frameworkInput.value = programme.framework;
  elements.ownerInput.value = programme.owner;
  elements.pauseInput.value = programme.pausePoint ?? "";
  elements.noteInput.value = programme.note;
  renderProgressStrip(programme);
  renderWorkflowChart(programme.framework, programme.pausePoint);
  renderTimeline(programme);
}

function renderProgressStrip(programme) {
  if (!programme) {
    elements.progressStripValue.textContent = "0%";
    elements.progressStripMeta.textContent = "0/0 steps";
    elements.progressStripBar.style.width = "0%";
    elements.decrementProgressButton.disabled = true;
    elements.incrementProgressButton.disabled = true;
    return;
  }

  const percent = getPercent(programme);
  elements.progressStripValue.textContent = `${percent}%`;
  elements.progressStripMeta.textContent = `${programme.current}/${programme.target} ${programme.unit}`;
  elements.progressStripBar.style.width = `${percent}%`;
  elements.decrementProgressButton.disabled = programme.current <= 0;
  elements.incrementProgressButton.disabled = programme.current >= programme.target;
}

function syncProgressEditor() {
  const programme = getSelectedProgramme();
  if (!programme) return;

  const rawTarget = elements.targetInput.value.trim();
  const target = rawTarget === "" ? programme.target : Math.max(1, Number(rawTarget));
  const current = Math.max(0, Math.min(target, Number(elements.currentInput.value || 0)));

  programme.target = target;
  programme.current = current;
  programme.unit = elements.unitInput.value.trim() || "steps";
  programme.updatedAt = new Date().toISOString();

  if (Number(elements.currentInput.value || 0) !== current) {
    elements.currentInput.value = current;
  }
  if (rawTarget !== "" && Number(elements.targetInput.value || 1) !== target) {
    elements.targetInput.value = target;
  }

  persist();
  renderMetrics();
  renderProgrammeList();
  renderProgressStrip(programme);
  renderTimeline(programme);
}

function adjustProgress(delta) {
  const programme = getSelectedProgramme();
  if (!programme) return;
  const previous = { ...programme };
  programme.current = Math.max(0, Math.min(programme.target, programme.current + delta));
  programme.updatedAt = new Date().toISOString();
  elements.currentInput.value = programme.current;
  elements.targetInput.value = programme.target;
  elements.unitInput.value = programme.unit;
  addSnapshot(programme, previous);
  persist();
  renderMetrics();
  renderProgrammeList();
  renderProgressStrip(programme);
  renderTimeline(programme);
}

function armDeleteConfirm() {
  deleteArmed = true;
  elements.deleteButton.classList.add("confirm-delete");
  elements.deleteButton.setAttribute("aria-label", "Confirm delete programme");
  clearTimeout(deleteTimer);
  deleteTimer = setTimeout(resetDeleteConfirm, 3000);
}

function armCardDeleteConfirm(id) {
  cardDeleteArmedId = id;
  clearTimeout(cardDeleteTimer);
  renderProgrammeList();
  cardDeleteTimer = setTimeout(() => {
    cardDeleteArmedId = null;
    renderProgrammeList();
  }, 3000);
}

function deleteProgramme(id) {
  programmes = programmes.filter((programme) => programme.id !== id);
  if (selectedId === id) {
    selectedId = programmes[0]?.id ?? null;
  }
  currentView = "dashboard";
  resetDeleteConfirm();
  resetCardDeleteConfirm();
  persist();
  render();
}

function resetDeleteConfirm() {
  deleteArmed = false;
  clearTimeout(deleteTimer);
  elements.deleteButton.classList.remove("confirm-delete");
  elements.deleteButton.setAttribute("aria-label", "Delete programme");
}

function resetCardDeleteConfirm() {
  cardDeleteArmedId = null;
  clearTimeout(cardDeleteTimer);
}

function getVisibleProgrammes() {
  const query = elements.searchInput.value.trim().toLowerCase();
  return programmes.filter((programme) => {
    const matchesFolder = selectedFolder === "All" || programme.folder === selectedFolder;
    const matchesStatus = selectedStatus === "all" || programme.status === selectedStatus;
    const searchable = [
      programme.title,
      programme.folder,
      programme.targetText,
      programme.framework,
      programme.owner,
      programme.pausePoint,
      programme.note
    ].join(" ").toLowerCase();

    return matchesFolder && matchesStatus && searchable.includes(query);
  });
}

function getSelectedProgramme() {
  return programmes.find((programme) => programme.id === selectedId) ?? null;
}

function getEditableTitle() {
  return elements.folderTitle.textContent.trim().replace(/\s+/g, " ");
}

function focusEditableTitle() {
  elements.folderTitle.focus();
  const range = document.createRange();
  range.selectNodeContents(elements.folderTitle);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function getPercent(programme) {
  return Math.max(0, Math.min(100, Math.round((programme.current / programme.target) * 100)));
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getUpcomingTodos() {
  const today = getTodayKey();
  return getScheduledTodos()
    .filter((todo) => todo.dueDate >= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.programmeTitle.localeCompare(b.programmeTitle));
}

function getTodayTodos() {
  const today = getTodayKey();
  return getScheduledTodos().filter((todo) => todo.dueDate === today);
}

function getScheduledTodos() {
  return programmes.flatMap((programme) => {
    const levels = getWorkflowLevels(programme);
    const deadlines = getWorkflowDeadlines(programme, levels);
    const done = getWorkflowDone(programme, levels);
    return levels.flatMap((branches, levelIndex) => branches.map((step, branchIndex) => ({
      programmeId: programme.id,
      programmeTitle: programme.title,
      step,
      dueDate: deadlines[levelIndex]?.[branchIndex] ?? "",
      done: Boolean(done[levelIndex]?.[branchIndex]),
      levelIndex,
      branchIndex
    }))).filter((todo) => isDateValue(todo.dueDate));
  });
}

function remindDueToday() {
  if (currentView !== "dashboard") return;
  const todos = getTodayTodos().filter((todo) => !todo.done);
  const today = getTodayKey();
  if (!todos.length || lastNotifiedDateKey === today) return;
  lastNotifiedDateKey = today;

  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().then((permission) => {
      if (permission === "granted") {
        sendTodayNotification(todos);
      }
    });
    return;
  }

  if ("Notification" in window && Notification.permission === "granted") {
    sendTodayNotification(todos);
  }
}

function sendTodayNotification(todos) {
  const title = `${todos.length} step${todos.length === 1 ? "" : "s"} due today`;
  const body = todos.slice(0, 3).map((todo) => `${todo.programmeTitle}: ${todo.step}`).join("\n");
  new Notification(title, { body });
}

function openProgramme(id) {
  selectedId = id;
  selectedWorkflowIndex = 0;
  selectedWorkflowBranchIndex = 0;
  selectedWorkflowKind = "step";
  currentView = "project";
  resetDeleteConfirm();
  resetCardDeleteConfirm();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderWorkflowChart(framework, pausePoint) {
  elements.workflowChart.replaceChildren();
  const selectedProgramme = getSelectedProgramme();
  const workflowLevels = selectedProgramme ? getWorkflowLevels(selectedProgramme, framework) : parseWorkflowSteps(framework).map((step) => [step]);
  const workflowDeadlines = selectedProgramme ? getWorkflowDeadlines(selectedProgramme, workflowLevels) : [];
  const trimmedPausePoint = pausePoint?.trim() ?? "";
  const items = [];

  workflowLevels.forEach((branches, levelIndex) => {
    items.push({
      branches: branches.map((step, branchIndex) => ({
        kind: "step",
        levelIndex,
        branchIndex,
        text: step,
        dueDate: workflowDeadlines[levelIndex]?.[branchIndex] ?? ""
      }))
    });
  });

  if (trimmedPausePoint) {
    items.push({
      branches: [{ kind: "pause", text: trimmedPausePoint }]
    });
  }

  if (!items.length) {
    const empty = document.createElement("span");
    empty.className = "workflow-empty";
    empty.textContent = "Add workflow steps to generate a chart.";
    elements.workflowChart.append(empty);
    renderWorkflowControls(workflowLevels, trimmedPausePoint);
    return;
  }

  if (selectedWorkflowKind === "step" && !workflowLevels.length && trimmedPausePoint) {
    selectedWorkflowKind = "pause";
  }

  items.forEach((level, index) => {
    if (index > 0) {
      const arrow = document.createElement("span");
      arrow.className = "workflow-arrow";
      arrow.setAttribute("aria-hidden", "true");
      elements.workflowChart.append(arrow);
    }

    const levelEl = document.createElement("div");
    levelEl.className = "workflow-level";

    level.branches.forEach((item) => {
      const node = document.createElement("div");
      node.className = "workflow-node";
      const isSelected = item.kind === "pause"
        ? selectedWorkflowKind === "pause"
        : selectedWorkflowKind === "step" &&
          item.levelIndex === selectedWorkflowIndex &&
          item.branchIndex === selectedWorkflowBranchIndex;
      node.classList.add("interactive");
      node.classList.toggle("selected", isSelected);
      if (isSelected) {
        node.setAttribute("aria-current", "step");
      }
      if (item.dueDate) {
        node.dataset.dueLabel = `Due ${formatDateLabel(item.dueDate)}`;
      }
      node.contentEditable = "true";
      node.setAttribute("role", "textbox");
      node.setAttribute("aria-label", item.kind === "pause" ? "Pause point" : "Workflow step");
      node.setAttribute("spellcheck", "false");
      node.tabIndex = 0;
      const selectNode = () => {
        selectWorkflowNode(node, item, selectedProgramme, workflowLevels, trimmedPausePoint);
      };
      node.addEventListener("click", selectNode);
      node.addEventListener("focus", selectNode);
      node.addEventListener("input", () => {
        saveWorkflowNodeText(node, item, selectedProgramme);
      });
      node.addEventListener("keydown", (event) => {
        if (event.key === "Tab") {
          event.preventDefault();
          finishWorkflowNodeEdit(node, item, selectedProgramme);
          addWorkflowStep();
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          finishWorkflowNodeEdit(node, item, selectedProgramme);
          addWorkflowBranch();
        }
      });
      node.addEventListener("blur", () => {
        finishWorkflowNodeEdit(node, item, selectedProgramme);
      });
      node.textContent = item.text;
      levelEl.append(node);
    });

    elements.workflowChart.append(levelEl);
  });

  renderWorkflowControls(workflowLevels, trimmedPausePoint);
  focusQueuedWorkflowNodeEdit();
}

function focusQueuedWorkflowNodeEdit() {
  if (!shouldEditSelectedWorkflowNode) return;

  window.setTimeout(() => {
    const node = elements.workflowChart.querySelector(".workflow-node.selected");
    if (!node) return;

    shouldEditSelectedWorkflowNode = false;
    node.focus();
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }, 0);
}

function parseWorkflowSteps(value) {
  return value
    .split(/\n|->|>|(?:\.\s+)/)
    .map((step) => step.trim().replace(/\.$/, ""))
    .filter(Boolean)
    .slice(0, 8);
}

function selectWorkflowNode(node, item, programme, levels, pausePoint) {
  selectedWorkflowKind = item.kind;
  if (item.kind === "step") {
    selectedWorkflowIndex = item.levelIndex;
    selectedWorkflowBranchIndex = item.branchIndex;
  }

  elements.workflowChart.querySelectorAll(".workflow-node.selected").forEach((selectedNode) => {
    selectedNode.classList.remove("selected");
    selectedNode.removeAttribute("aria-current");
  });
  node.classList.add("selected");
  node.setAttribute("aria-current", "step");
  renderWorkflowControls(levels, pausePoint);
  renderTimeline(programme);
}

function getSelectedStepDeadline(levels) {
  const programme = getSelectedProgramme();
  if (!programme || selectedWorkflowKind !== "step" || !levels.length) return "";
  const deadlines = getWorkflowDeadlines(programme, levels);
  return deadlines[selectedWorkflowIndex]?.[selectedWorkflowBranchIndex] ?? "";
}

function saveWorkflowNodeText(node, item, programme) {
  if (!programme) return;
  const text = node.textContent.trim().replace(/\s+/g, " ");

  if (item.kind === "pause") {
    programme.pausePoint = text;
    elements.pauseInput.value = text;
    programme.updatedAt = new Date().toISOString();
    persist();
    renderTimeline(programme);
    return;
  }

  if (!text) return;
  const levels = getWorkflowLevels(programme);
  if (!levels[item.levelIndex]?.[item.branchIndex]) return;
  levels[item.levelIndex][item.branchIndex] = text;
  saveWorkflowLevels(programme, levels);
}

function finishWorkflowNodeEdit(node, item, programme) {
  if (!programme) return;
  const fallback = item.kind === "pause" ? "Pause point" : "Untitled step";
  const text = node.textContent.trim().replace(/\s+/g, " ") || fallback;
  node.textContent = text;

  if (item.kind === "pause") {
    programme.pausePoint = text;
    elements.pauseInput.value = text;
    programme.updatedAt = new Date().toISOString();
    persist();
    renderTimeline(programme);
    return;
  }

  const levels = getWorkflowLevels(programme);
  if (!levels[item.levelIndex]) return;
  levels[item.levelIndex][item.branchIndex] = text;
  saveWorkflowLevels(programme, levels);
}

function getWorkflowSteps(programme, fallback = programme?.framework ?? "") {
  return flattenWorkflowLevels(getWorkflowLevels(programme, fallback));
}

function getWorkflowLevels(programme, fallback = programme?.framework ?? "") {
  if (Array.isArray(programme?.workflowSteps) && programme.workflowSteps.length) {
    return normaliseWorkflowLevels(programme.workflowSteps);
  }

  return parseWorkflowSteps(fallback).map((step) => [step]);
}

function getWorkflowDeadlines(programme, levels = getWorkflowLevels(programme)) {
  return normaliseWorkflowDeadlines(programme?.workflowDeadlines ?? [], levels);
}

function getWorkflowDone(programme, levels = getWorkflowLevels(programme)) {
  return normaliseWorkflowDone(programme?.workflowDone ?? [], levels);
}

function updateWorkflowLevels(programme, levels, deadlines = programme.workflowDeadlines, done = programme.workflowDone) {
  saveWorkflowLevels(programme, levels, deadlines, done);
  renderWorkflowChart(programme.framework, programme.pausePoint);
}

function saveWorkflowLevels(programme, levels, deadlines = programme.workflowDeadlines, done = programme.workflowDone) {
  const cleanLevels = normaliseWorkflowLevels(levels).slice(0, 8);
  const cleanDeadlines = normaliseWorkflowDeadlines(deadlines, cleanLevels);
  const cleanDone = normaliseWorkflowDone(done, cleanLevels);
  programme.workflowSteps = cleanLevels;
  programme.workflowDeadlines = cleanDeadlines;
  programme.workflowDone = cleanDone;
  programme.framework = cleanLevels.map((level) => level.join(" / ")).join(". ");
  programme.updatedAt = new Date().toISOString();
  selectedWorkflowKind = cleanLevels.length ? "step" : programme.pausePoint ? "pause" : "none";
  selectedWorkflowIndex = clampStepIndex(selectedWorkflowIndex, cleanLevels);
  selectedWorkflowBranchIndex = cleanLevels.length
    ? clampBranchIndex(selectedWorkflowBranchIndex, cleanLevels[selectedWorkflowIndex])
    : 0;
  elements.frameworkInput.value = programme.framework;
  persist();
  renderProgrammeList();
  renderTodayList();
  renderTimeline(programme);
}

function renderWorkflowControls(levels, pausePoint = "") {
  selectedWorkflowIndex = clampStepIndex(selectedWorkflowIndex, levels);
  selectedWorkflowBranchIndex = levels.length
    ? clampBranchIndex(selectedWorkflowBranchIndex, levels[selectedWorkflowIndex])
    : 0;
  const hasSteps = levels.length > 0;
  const hasPause = Boolean(pausePoint);
  if (!hasSteps && selectedWorkflowKind === "step") {
    selectedWorkflowKind = hasPause ? "pause" : "none";
  }
  const isPauseSelected = selectedWorkflowKind === "pause" && hasPause;
  const isStepSelected = selectedWorkflowKind === "step" && hasSteps;

  elements.stepDeadlineInput.disabled = !isStepSelected;
  elements.stepDeadlineInput.value = isStepSelected ? getSelectedStepDeadline(levels) : "";
  elements.moveStepLeftButton.disabled = !isStepSelected || selectedWorkflowIndex === 0;
  elements.moveStepRightButton.disabled = !isStepSelected || selectedWorkflowIndex === levels.length - 1;
  elements.removeStepButton.disabled = !isStepSelected && !isPauseSelected;
}

function moveWorkflowStep(direction) {
  const programme = getSelectedProgramme();
  if (!programme) return;
  if (selectedWorkflowKind !== "step") return;
  const levels = getWorkflowLevels(programme);
  const deadlines = getWorkflowDeadlines(programme, levels);
  const done = getWorkflowDone(programme, levels);
  const targetIndex = selectedWorkflowIndex + direction;
  if (targetIndex < 0 || targetIndex >= levels.length) return;
  [levels[selectedWorkflowIndex], levels[targetIndex]] = [levels[targetIndex], levels[selectedWorkflowIndex]];
  [deadlines[selectedWorkflowIndex], deadlines[targetIndex]] = [deadlines[targetIndex], deadlines[selectedWorkflowIndex]];
  [done[selectedWorkflowIndex], done[targetIndex]] = [done[targetIndex], done[selectedWorkflowIndex]];
  selectedWorkflowIndex = targetIndex;
  updateWorkflowLevels(programme, levels, deadlines, done);
}

function normaliseWorkflowLevels(levels) {
  return levels
    .map((level) => Array.isArray(level) ? level : [level])
    .map((level) => level.map((step) => String(step).trim()).filter(Boolean).slice(0, 6))
    .filter((level) => level.length);
}

function normaliseWorkflowDeadlines(deadlines, levels) {
  const source = Array.isArray(deadlines) ? deadlines : [];
  return levels.map((branches, levelIndex) => {
    const sourceLevel = Array.isArray(source[levelIndex]) ? source[levelIndex] : [source[levelIndex]];
    return branches.map((_, branchIndex) => isDateValue(sourceLevel[branchIndex]) ? sourceLevel[branchIndex] : "");
  });
}

function normaliseWorkflowDone(done, levels) {
  const source = Array.isArray(done) ? done : [];
  return levels.map((branches, levelIndex) => {
    const sourceLevel = Array.isArray(source[levelIndex]) ? source[levelIndex] : [source[levelIndex]];
    return branches.map((_, branchIndex) => Boolean(sourceLevel[branchIndex]));
  });
}

function flattenWorkflowLevels(levels) {
  return levels.flatMap((level) => level);
}

function isDateValue(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function formatDateLabel(value) {
  if (!isDateValue(value)) return "";
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date);
}

function getDueLabel(value) {
  const today = getTodayKey();
  if (value === today) return "Today";

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (value === tomorrow.toISOString().slice(0, 10)) return "Tomorrow";

  return formatDateLabel(value);
}

function clampStepIndex(index, levels) {
  if (!levels.length) return 0;
  return Math.max(0, Math.min(index, levels.length - 1));
}

function clampBranchIndex(index, branches) {
  if (!branches.length) return 0;
  return Math.max(0, Math.min(index, branches.length - 1));
}

function addSnapshot(programme, previous) {
  const changedProgress = programme.current !== previous.current || programme.target !== previous.target;
  const changedNote = programme.note && programme.note !== previous.note;
  if (!changedProgress && !changedNote) return;

  const history = Array.isArray(programme.history) ? programme.history : [];
  programme.history = [
    {
      date: new Date().toISOString(),
      current: programme.current,
      target: programme.target,
      note: programme.note
    },
    ...history
  ].slice(0, 12);
}

function renderTimeline(programme) {
  elements.timelineList.replaceChildren();
  if (!programme) return;

  const stage = getStageSummary(programme);
  elements.timelineList.append(
    createStageCard("Current stage", stage.currentTitle, stage.currentBody),
    createStageCard("Next", stage.nextTitle, stage.nextBody)
  );
}

function getStageSummary(programme) {
  const levels = getWorkflowLevels(programme);
  const percent = getPercent(programme);
  const progressText = `${programme.current}/${programme.target} ${programme.unit}`;

  if (selectedWorkflowKind === "pause" && programme.pausePoint) {
    return {
      currentTitle: "Pause point",
      currentBody: programme.pausePoint,
      nextTitle: "Resume from workflow",
      nextBody: levels.length ? `Return to: ${levels[0].join(" / ")}` : "Add a workflow step when you are ready to continue."
    };
  }

  if (levels.length) {
    const level = levels[selectedWorkflowIndex] ?? levels[0];
    const current = level?.[selectedWorkflowBranchIndex] ?? level?.[0] ?? "Selected workflow step";
    const nextLevel = levels[selectedWorkflowIndex + 1];
    const nextTitle = nextLevel ? "Next workflow level" : programme.pausePoint ? "Pause point" : percent >= 100 ? "Complete" : "Define next step";
    const nextBody = nextLevel
      ? nextLevel.join(" / ")
      : programme.pausePoint || (percent >= 100 ? "This programme has reached its target." : "Add a step or branch to clarify the next action.");

    return {
      currentTitle: current,
      currentBody: `Stage ${selectedWorkflowIndex + 1} of ${levels.length} · ${progressText} · ${percent}%`,
      nextTitle,
      nextBody
    };
  }

  return {
    currentTitle: percent >= 100 ? "Target reached" : "Progress in motion",
    currentBody: `${progressText} · ${percent}%`,
    nextTitle: programme.pausePoint ? "Pause point" : "Create workflow",
    nextBody: programme.pausePoint || "Add a workflow step to make the next stage visible."
  };
}

function createStageCard(label, titleText, bodyText) {
  const item = document.createElement("article");
  item.className = "timeline-item stage-item";
  const labelEl = document.createElement("span");
  const title = document.createElement("strong");
  const body = document.createElement("p");

  labelEl.textContent = label;
  title.textContent = titleText;
  body.textContent = bodyText;
  item.append(labelEl, title, body);
  return item;
}

function formatUpdated(value) {
  const date = value ? new Date(value) : new Date();
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric"
  }).format(date);
}

function formatMonth(value) {
  const date = value ? new Date(value) : new Date();
  return new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric"
  }).format(date);
}
