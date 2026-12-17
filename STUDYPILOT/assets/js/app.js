
// ==========================================
// STUDYPILOT - MAIN APPLICATION
// ==========================================

// STORAGE
const COURSE_STORAGE = "studypilot_courses";
const TASK_STORAGE = "studypilot_tasks";
const ASSESSMENT_STORAGE = "studypilot_assessments";
const SESSION_STORAGE = "studypilot_sessions";

let courses = JSON.parse(localStorage.getItem(COURSE_STORAGE) || "[]");
let tasks = JSON.parse(localStorage.getItem(TASK_STORAGE) || "[]");
let assessments = JSON.parse(localStorage.getItem(ASSESSMENT_STORAGE) || "[]");
let studySessions = JSON.parse(localStorage.getItem(SESSION_STORAGE) || "[]");
let editingCourseId = null;

// SAVE DATA
function saveCourses() {
    localStorage.setItem(COURSE_STORAGE, JSON.stringify(courses));
}

function saveTasks() {
    localStorage.setItem(TASK_STORAGE, JSON.stringify(tasks));
}

function saveAssessments() {
    localStorage.setItem(ASSESSMENT_STORAGE, JSON.stringify(assessments));
}

function saveSessions() {
    localStorage.setItem(SESSION_STORAGE, JSON.stringify(studySessions));
}

// UTILITIES
function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function getProgress(course) {
    if (!course.topics.length) return 0;

    const completed = course.topics.filter(topic => topic.completed).length;
    return Math.round((completed / course.topics.length) * 100);
}

function getTopicTotals() {
    const total = courses.reduce((sum, course) => sum + course.topics.length, 0);
    const completed = courses.reduce(
        (sum, course) => sum + course.topics.filter(topic => topic.completed).length,
        0
    );

    return { total, completed };
}

// ==========================================
// NAVIGATION
// ==========================================

const navLinks = document.querySelectorAll(".nav-link");

const moduleDetails = {
    planner: {
        title: "Study Planner",
        description: "Plan your study activities and organise your academic schedule."
    },
    reminders: {
        title: "Reminders",
        description: "Manage academic deadlines and notification alerts."
    },
    sessions: {
        title: "Study Sessions",
        description: "Monitor your focused learning sessions."
    },
    performance: {
        title: "Performance",
        description: "Understand your academic progress and performance."
    },
    revision: {
        title: "Revision Centre",
        description: "Prioritise topics that require further revision."
    },
    assessments: {
        title: "Assessments",
        description: "Organise your tests, assignments and examinations."
    },
    reports: {
        title: "Reports",
        description: "Review your learning activity and academic reports."
    },
    settings: {
        title: "Settings",
        description: "Manage your STUDYPILOT workspace preferences."
    }
};

function navigateTo(page) {
    document.querySelectorAll(".page-content").forEach(section => {
        section.classList.add("hidden");
    });

    navLinks.forEach(link => {
        link.classList.toggle("active", link.dataset.page === page);
    });

    if (page === "dashboard") {
        document.getElementById("dashboardPage").classList.remove("hidden");
    } else if (page === "courses") {
        document.getElementById("coursesPage").classList.remove("hidden");
        renderCourses();
    } else if (page === "planner") {
        document.getElementById("plannerPage").classList.remove("hidden");
        populatePlannerCourses();
        renderPlanner();
    } else if (page === "reminders") {
        document.getElementById("remindersPage").classList.remove("hidden");
        renderReminders();
        updateNotificationStatus();
    } else if (page === "sessions") {
        document.getElementById("sessionsPage").classList.remove("hidden");
        populateSessionCourses();
        restoreActiveSession();
        renderSessionHistory();
        updateSessionOverview();
    } else if (["performance", "revision", "assessments", "reports", "settings"].includes(page)) {
        document.getElementById(`${page}Page`).classList.remove("hidden");
        if (page === "performance") renderPerformance();
        if (page === "revision") renderRevisionCentre();
        if (page === "assessments") renderAssessmentManager();
        if (page === "reports") renderReports();
        if (page === "settings") renderSettings();
    } else {
        document.getElementById("dashboardPage").classList.remove("hidden");
        navLinks.forEach(link => link.classList.toggle("active", link.dataset.page === "dashboard"));
    }

    document.getElementById("sidebar").classList.remove("open");
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        navigateTo(link.dataset.page);
    });
});

document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

// DATE
document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

// ==========================================
// COURSE MANAGEMENT
// ==========================================

const courseFormPanel = document.getElementById("courseFormPanel");
const courseForm = document.getElementById("courseForm");

function showCourseForm(course = null) {
    editingCourseId = course ? course.id : null;

    document.getElementById("courseFormTitle").textContent =
        course ? "Edit Unit" : "Register a New Unit";

    document.getElementById("saveCourseBtn").textContent =
        course ? "Update Unit" : "Save Unit";

    document.getElementById("unitCode").value = course?.code || "";
    document.getElementById("unitName").value = course?.name || "";
    document.getElementById("programme").value = course?.programme || "";
    document.getElementById("academicYear").value = course?.year || "";
    document.getElementById("semester").value = course?.semester || "";

    document.getElementById("unitTopics").value =
        course ? course.topics.map(topic => topic.name).join(", ") : "";

    courseFormPanel.classList.remove("hidden");
    courseFormPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function hideCourseForm() {
    courseForm.reset();
    editingCourseId = null;
    courseFormPanel.classList.add("hidden");
}

document.getElementById("showCourseForm").addEventListener("click", () => {
    showCourseForm();
});

document.getElementById("dashboardAddCourse").addEventListener("click", () => {
    navigateTo("courses");
    showCourseForm();
});

document.getElementById("cancelCourseForm").addEventListener("click", hideCourseForm);

courseForm.addEventListener("submit", event => {
    event.preventDefault();
    const wasEditing = Boolean(editingCourseId);

    const code = document.getElementById("unitCode").value.trim();
    const name = document.getElementById("unitName").value.trim();
    const programme = document.getElementById("programme").value.trim();
    const year = document.getElementById("academicYear").value;
    const semester = document.getElementById("semester").value;

    const topicNames = document.getElementById("unitTopics").value
        .split(",")
        .map(topic => topic.trim())
        .filter(Boolean);

    if (!topicNames.length) {
        alert("Please enter at least one topic.");
        return;
    }

    // Prevent duplicate unit codes.
    const duplicate = courses.some(course =>
        course.code.toLowerCase() === code.toLowerCase() &&
        course.id !== editingCourseId
    );

    if (duplicate) {
        alert("A unit with this code already exists.");
        return;
    }

    let newTopics = topicNames.map(topicName => {
        const existingCourse = courses.find(course => course.id === editingCourseId);
        const oldTopic = existingCourse?.topics.find(
            topic => topic.name.toLowerCase() === topicName.toLowerCase()
        );

        return oldTopic || {
            id: createId(),
            name: topicName,
            completed: false
        };
    });

    if (editingCourseId) {
        const index = courses.findIndex(course => course.id === editingCourseId);

        if (index !== -1) {
            courses[index] = {
                ...courses[index],
                code,
                name,
                programme,
                year,
                semester,
                topics: newTopics
            };
        }
    } else {
        courses.push({
            id: createId(),
            code,
            name,
            programme,
            year,
            semester,
            topics: newTopics,
            createdAt: new Date().toISOString()
        });
    }

    saveCourses();
    hideCourseForm();
    renderCourses();

    alert(wasEditing ? "Unit updated successfully." : "Unit registered successfully.");
});

// FILTERING
["filterYear", "filterSemester", "courseSearch"].forEach(id => {
    document.getElementById(id).addEventListener("input", renderCourses);
});

function getFilteredCourses() {
    const year = document.getElementById("filterYear").value;
    const semester = document.getElementById("filterSemester").value;
    const search = document.getElementById("courseSearch").value.toLowerCase().trim();

    return courses.filter(course => {
        const matchesYear = year === "All" || course.year === year;
        const matchesSemester = semester === "All" || course.semester === semester;
        const matchesSearch =
            course.code.toLowerCase().includes(search) ||
            course.name.toLowerCase().includes(search) ||
            course.programme.toLowerCase().includes(search);

        return matchesYear && matchesSemester && matchesSearch;
    });
}

// RENDER COURSE CARDS AND TABLE
function renderCourses() {
    const visibleCourses = getFilteredCourses();

    const cards = document.getElementById("courseCards");
    const tableBody = document.getElementById("courseTableBody");

    cards.replaceChildren();
    tableBody.replaceChildren();

    courses.forEach(course => {
        course.topics = Array.isArray(course.topics) ? course.topics : [];
        course.topics.forEach(topic => {
            if (typeof topic.completed !== "boolean") topic.completed = false;
            if (!topic.id) topic.id = createId();
        });
    });

    const totals = getTopicTotals();
    const progress = totals.total
        ? Math.round((totals.completed / totals.total) * 100)
        : 0;

    document.getElementById("totalUnits").textContent = courses.length;
    document.getElementById("totalTopics").textContent = totals.total;
    document.getElementById("completedTopics").textContent = totals.completed;
    document.getElementById("overallProgress").textContent = progress + "%";

    if (!visibleCourses.length) {
        cards.innerHTML = '<p class="empty-message">No units match your filters. Add a unit or change your search.</p>';
        tableBody.innerHTML =
            '<tr><td colspan="6" class="empty-message">No unit records to display.</td></tr>';
        updateDashboard();
        return;
    }

    visibleCourses.forEach(course => {
        const percent = getProgress(course);
        const completedCount = course.topics.filter(topic => topic.completed).length;

        const card = document.createElement("article");
        card.className = "course-card";

        const top = document.createElement("div");
        top.className = "course-card-top";

        const identity = document.createElement("div");
        const code = document.createElement("div");
        code.className = "unit-code";
        code.textContent = course.code;

        const title = document.createElement("h3");
        title.textContent = course.name;

        const meta = document.createElement("p");
        meta.className = "course-meta";
        meta.textContent = `${course.programme} • ${course.year} • ${course.semester}`;

        identity.append(code, title);
        top.append(identity);

        const progressCaption = document.createElement("div");
        progressCaption.className = "progress-caption";

        const progressLabel = document.createElement("span");
        progressLabel.textContent = `${completedCount}/${course.topics.length} topics completed`;

        const percentage = document.createElement("strong");
        percentage.textContent = percent + "%";

        progressCaption.append(progressLabel, percentage);

        const track = document.createElement("div");
        track.className = "progress-track";

        const fill = document.createElement("div");
        fill.className = "progress-fill";
        fill.style.width = percent + "%";
        track.append(fill);

        const actions = document.createElement("div");
        actions.className = "card-actions";

        const topicsButton = document.createElement("button");
        topicsButton.className = "small-btn";
        topicsButton.textContent = "Topics";
        topicsButton.addEventListener("click", () => {
            topicArea.classList.toggle("hidden");
        });

        const editButton = document.createElement("button");
        editButton.className = "small-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => showCourseForm(course));

        const deleteButton = document.createElement("button");
        deleteButton.className = "small-btn delete";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteCourse(course.id));

        actions.append(topicsButton, editButton, deleteButton);

        const topicArea = document.createElement("div");
        topicArea.className = "topic-list hidden";

        const topicHeading = document.createElement("strong");
        topicHeading.textContent = "Topic checklist";
        topicHeading.style.fontSize = "11px";
        topicArea.append(topicHeading);

        course.topics.forEach(topic => {
            const row = document.createElement("div");
            row.className = "topic-row";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = topic.completed;
            checkbox.id = `topic-${course.id}-${topic.id}`;

            checkbox.addEventListener("change", () => {
                topic.completed = checkbox.checked;
                saveCourses();
                renderCourses();
            });

            const label = document.createElement("label");
            label.htmlFor = checkbox.id;
            label.textContent = topic.name;

            row.append(checkbox, label);
            topicArea.append(row);
        });

        card.append(top, meta, progressCaption, track, actions, topicArea);
        cards.append(card);

        // Detailed table row
        const tableRow = document.createElement("tr");

        const values = [
            course.code,
            course.name,
            course.year,
            course.semester
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            tableRow.append(cell);
        });

        const progressCell = document.createElement("td");
        progressCell.className = "table-progress";

        const tableTrack = document.createElement("div");
        tableTrack.className = "progress-track";

        const tableFill = document.createElement("div");
        tableFill.className = "progress-fill";
        tableFill.style.width = percent + "%";

        tableTrack.append(tableFill);

        const progressText = document.createElement("small");
        progressText.textContent = percent + "%";

        progressCell.append(tableTrack, progressText);
        tableRow.append(progressCell);

        const actionCell = document.createElement("td");
        const actionGroup = document.createElement("div");
        actionGroup.className = "table-actions";

        const tableEdit = document.createElement("button");
        tableEdit.className = "small-btn";
        tableEdit.textContent = "Edit";
        tableEdit.addEventListener("click", () => showCourseForm(course));

        const tableDelete = document.createElement("button");
        tableDelete.className = "small-btn delete";
        tableDelete.textContent = "Delete";
        tableDelete.addEventListener("click", () => deleteCourse(course.id));

        actionGroup.append(tableEdit, tableDelete);
        actionCell.append(actionGroup);
        tableRow.append(actionCell);

        tableBody.append(tableRow);
    });

    saveCourses();
    updateDashboard();
}

function deleteCourse(id) {
    const course = courses.find(item => item.id === id);
    if (!course) return;

    if (!confirm(`Delete ${course.code} - ${course.name}? This will also delete its topic records.`)) {
        return;
    }

    courses = courses.filter(item => item.id !== id);
    saveCourses();
    renderCourses();
}

// ==========================================
// DASHBOARD
// ==========================================

function updateDashboard() {
    const totals = getTopicTotals();
    const pendingTasks = tasks.filter(task => !task.completed).length;

    const progress = totals.total
        ? Math.round((totals.completed / totals.total) * 100)
        : 0;

    document.getElementById("dashboardTaskCount").textContent = pendingTasks;
    document.getElementById("dashboardUnitCount").textContent = courses.length;
    document.getElementById("dashboardTopicsDone").textContent = totals.completed;
    document.getElementById("dashboardProgress").textContent = progress + "%";

    renderRevisionPreview();
    renderAssessments();
    renderWeeklyActivity();
    renderDashboardInsight();
    if (document.getElementById("sessionOverview")) updateSessionOverview();
}

function renderRevisionPreview() {
    const container = document.getElementById("revisionPreview");
    container.replaceChildren();

    const incomplete = courses.flatMap(course =>
        course.topics
            .filter(topic => !topic.completed)
            .map(topic => {
                const matchingAssessment = assessments
                    .filter(item => item.unitCode &&
                        item.unitCode.toLowerCase() === course.code.toLowerCase())
                    .sort((a, b) => a.date.localeCompare(b.date))[0];

                const days = matchingAssessment ? daysUntil(matchingAssessment.date) : null;
                let priority = 1;
                let priorityText = "Review";

                if (matchingAssessment && days >= 0 && days <= 3) {
                    priority = 4;
                    priorityText = "Urgent";
                } else if (matchingAssessment && days >= 0 && days <= 7) {
                    priority = 3;
                    priorityText = "High priority";
                } else if (matchingAssessment && days >= 0 && days <= 14) {
                    priority = 2;
                    priorityText = "Upcoming";
                }

                return {
                    code: course.code,
                    name: course.name,
                    topic: topic.name,
                    priority,
                    priorityText,
                    assessment: matchingAssessment
                };
            })
    ).sort((a, b) => b.priority - a.priority);

    if (!incomplete.length) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = courses.length
            ? "All registered topics are marked complete."
            : "Register units and topics to see your revision priorities.";
        container.append(message);
        return;
    }

    incomplete.slice(0, 5).forEach(item => {
        const row = document.createElement("div");
        row.className = "revision-item";

        const priority = document.createElement("span");
        priority.className = `priority-label priority-${item.priority}`;
        priority.textContent = item.priorityText;

        const title = document.createElement("strong");
        title.textContent = item.topic;

        const details = document.createElement("small");
        details.textContent = `${item.code} • ${item.name}`;

        row.append(priority, title, details);
        container.append(row);
    });
}

// ==========================================
// ASSESSMENTS
// ==========================================

const assessmentForm = document.getElementById("assessmentForm");
const assessmentDateInput = document.getElementById("assessmentDate");

function localDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

assessmentDateInput.min = localDateKey();

assessmentForm.addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("assessmentTitle").value.trim();
    const unitCode = document.getElementById("assessmentUnit").value.trim().toUpperCase();
    const type = document.getElementById("assessmentType").value;
    const date = assessmentDateInput.value;

    if (!title || !date) return;

    assessments.push({
        id: createId(),
        title,
        unitCode,
        type,
        date,
        createdAt: new Date().toISOString()
    });

    saveAssessments();
    assessmentForm.reset();
    assessmentDateInput.min = localDateKey();
    renderAssessments();
    renderRevisionPreview();
    renderDashboardInsight();
});

function daysUntil(dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(`${dateString}T00:00:00`);
    return Math.round((target - today) / 86400000);
}

function renderAssessments() {
    const container = document.getElementById("assessmentList");
    if (!container) return;

    container.replaceChildren();

    const sorted = [...assessments].sort((a, b) => a.date.localeCompare(b.date));

    if (!sorted.length) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "No assessments added yet. Add one above to plan your revision.";
        container.append(empty);
        return;
    }

    sorted.slice(0, 5).forEach(item => {
        const days = daysUntil(item.date);
        const row = document.createElement("div");
        row.className = "assessment-item";

        const details = document.createElement("div");
        details.className = "assessment-details";

        const title = document.createElement("strong");
        title.textContent = item.title;

        const meta = document.createElement("small");
        const unitText = item.unitCode ? ` • ${item.unitCode}` : "";
        meta.textContent = `${item.type}${unitText} • ${new Date(`${item.date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;

        const countdown = document.createElement("span");
        countdown.className = "assessment-countdown";
        if (days < 0) {
            countdown.classList.add("overdue");
            countdown.textContent = `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
        } else if (days === 0) {
            countdown.classList.add("urgent");
            countdown.textContent = "Today";
        } else if (days <= 3) {
            countdown.classList.add("urgent");
            countdown.textContent = `${days} day${days === 1 ? "" : "s"} left`;
        } else {
            countdown.textContent = `${days} days left`;
        }

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "assessment-delete";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Remove ${item.title}`);
        remove.addEventListener("click", () => {
            assessments = assessments.filter(assessment => assessment.id !== item.id);
            saveAssessments();
            renderAssessments();
            renderRevisionPreview();
            renderDashboardInsight();
        });

        details.append(title, meta);
        row.append(details, countdown, remove);
        container.append(row);
    });
}

// ==========================================
// WEEKLY STUDY ACTIVITY
// ==========================================

function recordCompletedFocusSession() {
    studySessions.push({
        id: createId(),
        date: new Date().toISOString(),
        durationMinutes: 25,
        source: "focus-timer"
    });
    saveSessions();
    renderWeeklyActivity();
    renderDashboardInsight();
}

function renderWeeklyActivity() {
    const chart = document.getElementById("activityChart");
    const totalLabel = document.getElementById("weeklyStudyTotal");
    if (!chart || !totalLabel) return;

    const today = new Date();
    const days = [];

    for (let offset = 6; offset >= 0; offset--) {
        const date = new Date(today);
        date.setHours(0, 0, 0, 0);
        date.setDate(today.getDate() - offset);
        const key = localDateKey(date);
        const minutes = studySessions
            .filter(session => localDateKey(new Date(session.date)) === key)
            .reduce((sum, session) => sum + Number(session.durationMinutes || 0), 0);

        days.push({
            key,
            label: date.toLocaleDateString(undefined, { weekday: "short" }),
            minutes
        });
    }

    const total = days.reduce((sum, day) => sum + day.minutes, 0);
    const max = Math.max(25, ...days.map(day => day.minutes));
    totalLabel.textContent = total >= 60
        ? `${Math.floor(total / 60)}h ${total % 60}m`
        : `${total} min`;

    chart.replaceChildren();

    days.forEach(day => {
        const column = document.createElement("div");
        column.className = "chart-column";

        const value = document.createElement("div");
        value.className = "chart-bar";
        value.style.height = `${Math.max(day.minutes ? 8 : 2, (day.minutes / max) * 100)}%`;
        value.title = `${day.label}: ${day.minutes} minutes`;

        const amount = document.createElement("small");
        amount.textContent = day.minutes ? `${day.minutes}m` : "";

        const label = document.createElement("span");
        label.textContent = day.label;

        column.append(value, amount, label);
        chart.append(column);
    });
}

// ==========================================
// DASHBOARD INSIGHT
// ==========================================

function renderDashboardInsight() {
    const title = document.getElementById("dashboardInsightTitle");
    const message = document.getElementById("dashboardInsightText");
    if (!title || !message) return;

    const incompleteCount = courses.reduce(
        (sum, course) => sum + course.topics.filter(topic => !topic.completed).length,
        0
    );

    const nextAssessment = [...assessments]
        .filter(item => daysUntil(item.date) >= 0)
        .sort((a, b) => a.date.localeCompare(b.date))[0];

    const weeklyMinutes = studySessions
        .filter(session => daysUntil(localDateKey(new Date(session.date))) >= 0 &&
            daysUntil(localDateKey(new Date(session.date))) <= 6)
        .reduce((sum, session) => sum + Number(session.durationMinutes || 0), 0);

    if (nextAssessment && daysUntil(nextAssessment.date) <= 7) {
        title.textContent = "An assessment is approaching";
        message.textContent = `${nextAssessment.title}${nextAssessment.unitCode ? ` (${nextAssessment.unitCode})` : ""} is due in ${daysUntil(nextAssessment.date) === 0 ? "today" : `${daysUntil(nextAssessment.date)} day(s)`}. Give its related topics extra attention.`;
    } else if (incompleteCount > 0) {
        title.textContent = `${incompleteCount} topic${incompleteCount === 1 ? "" : "s"} still need attention`;
        message.textContent = "Use your revision priorities to work through unfinished topics, then mark each one complete as you cover it.";
    } else if (weeklyMinutes > 0) {
        title.textContent = "You're building a study routine";
        message.textContent = `You've recorded ${weeklyMinutes} minutes of focused study in the last seven days. Keep recording completed sessions to track your consistency.`;
    } else {
        title.textContent = "Your study overview is taking shape";
        message.textContent = "Register your units, add upcoming assessments and complete focus sessions to unlock more useful study insights.";
    }
}

// ==========================================
// TASK MANAGEMENT
// ==========================================

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");

document.getElementById("addTaskBtn").addEventListener("click", () => {
    taskForm.classList.toggle("hidden");
    if (!taskForm.classList.contains("hidden")) taskInput.focus();
});

taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const title = taskInput.value.trim();
    if (!title) return;

    tasks.push({
        id: createId(),
        title,
        dueDate: document.getElementById("taskDueDate")?.value || "",
        completed: false
    });

    saveTasks();
    taskInput.value = "";
    const taskDueDate = document.getElementById("taskDueDate");
    if (taskDueDate) taskDueDate.value = "";
    renderTasks();
    if (typeof renderReminders === "function") renderReminders();
});

function renderTasks() {
    const container = document.getElementById("taskList");
    container.replaceChildren();

    if (!tasks.length) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "No tasks yet. Add your first study task.";
        container.append(empty);
    }

    tasks.forEach(task => {
        const row = document.createElement("div");
        row.className = "task-item";
        if (task.completed) row.classList.add("completed");

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.addEventListener("change", () => {
            task.completed = checkbox.checked;
            saveTasks();
            renderTasks();
        });

        const title = document.createElement("span");
        title.textContent = task.dueDate ? `${task.title} · Due ${task.dueDate}` : task.title;

        const deleteButton = document.createElement("button");
        deleteButton.className = "task-delete";
        deleteButton.type = "button";
        deleteButton.textContent = "×";
        deleteButton.setAttribute("aria-label", "Delete task");

        deleteButton.addEventListener("click", () => {
            tasks = tasks.filter(item => item.id !== task.id);
            saveTasks();
            renderTasks();
            if (typeof renderReminders === "function") renderReminders();
        });

        row.append(checkbox, title, deleteButton);
        container.append(row);
    });

    updateDashboard();
}

// ==========================================
// FOCUS TIMER
// ==========================================

const timerDisplay = document.getElementById("timerDisplay");
const timerStatus = document.getElementById("timerStatus");

let timerSeconds = 25 * 60;
let timerInterval = null;

function updateTimerDisplay() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;

    timerDisplay.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

document.getElementById("startTimer").addEventListener("click", () => {
    if (timerInterval) return;

    if (timerSeconds === 0) {
        timerSeconds = 25 * 60;
        updateTimerDisplay();
    }

    timerStatus.textContent = "Focus session in progress";

    timerInterval = setInterval(() => {
        timerSeconds--;
        updateTimerDisplay();

        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            timerStatus.textContent = "Focus session complete! Your study time has been recorded.";
            recordCompletedFocusSession();
            alert("Your 25-minute focus session is complete. Your study activity has been recorded. Take a short break.");
        }
    }, 1000);
});

document.getElementById("pauseTimer").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerStatus.textContent = "Timer paused";
});

document.getElementById("resetTimer").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerSeconds = 25 * 60;
    updateTimerDisplay();
    timerStatus.textContent = "Ready for your next session";
});


// ==========================================
// STUDY SESSIONS
// ==========================================

let sessionElapsedSeconds = 0;
let sessionStartedAt = null;
let sessionInterval = null;
let sessionRunning = false;
let sessionPaused = false;
const ACTIVE_SESSION_STORAGE = "studypilot_active_session";

function formatSessionDuration(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    return [hours, minutes, seconds].map(value => String(value).padStart(2, "0")).join(":");
}

function formatStudyMinutes(minutes) {
    const value = Math.max(0, Math.round(minutes));
    const hours = Math.floor(value / 60);
    const remainder = value % 60;
    return hours ? `${hours}h ${remainder}m` : `${remainder}m`;
}

function populateSessionCourses() {
    const select = document.getElementById("sessionCourse");
    if (!select) return;
    const selected = select.value;
    select.innerHTML = '<option value="">General study</option>' + courses.map(course =>
        `<option value="${escapeHTML(course.id)}">${escapeHTML(course.code ? `${course.code} — ${course.name}` : course.name)}</option>`
    ).join("");
    if ([...select.options].some(option => option.value === selected)) select.value = selected;
}

function updateSessionClock() {
    const clock = document.getElementById("sessionClock");
    if (clock) clock.textContent = formatSessionDuration(sessionElapsedSeconds);
    const target = Math.max(1, Number(document.getElementById("sessionTarget")?.value) || 45);
    const status = document.getElementById("sessionTargetStatus");
    if (status) {
        const remaining = target * 60 - sessionElapsedSeconds;
        status.textContent = remaining > 0
            ? `Target: ${target} minutes · ${formatStudyMinutes(Math.ceil(remaining / 60))} remaining`
            : `Target reached · ${formatStudyMinutes(Math.floor(sessionElapsedSeconds / 60) - target)} beyond target`;
    }
}

function persistActiveSession() {
    if (!sessionStartedAt) {
        localStorage.removeItem(ACTIVE_SESSION_STORAGE);
        return;
    }
    localStorage.setItem(ACTIVE_SESSION_STORAGE, JSON.stringify({
        elapsed: sessionElapsedSeconds,
        startedAt: sessionStartedAt,
        running: sessionRunning,
        paused: sessionPaused,
        lastTick: Date.now(),
        courseId: document.getElementById("sessionCourse").value,
        title: document.getElementById("sessionTitle").value,
        topic: document.getElementById("sessionTopic").value,
        method: document.getElementById("sessionMethod").value,
        target: document.getElementById("sessionTarget").value,
        notes: document.getElementById("sessionNotes").value
    }));
}

function restoreActiveSession() {
    try {
        const saved = JSON.parse(localStorage.getItem(ACTIVE_SESSION_STORAGE) || "null");
        if (!saved || !saved.startedAt) return;
        sessionElapsedSeconds = Number(saved.elapsed) || 0;
        if (saved.running && saved.lastTick) sessionElapsedSeconds += Math.max(0, Math.floor((Date.now() - saved.lastTick) / 1000));
        sessionStartedAt = saved.startedAt;
        sessionPaused = true;
        sessionRunning = false;
        document.getElementById("sessionCourse").value = saved.courseId || "";
        document.getElementById("sessionTitle").value = saved.title || "";
        document.getElementById("sessionTopic").value = saved.topic || "";
        document.getElementById("sessionMethod").value = saved.method || "Reading";
        document.getElementById("sessionTarget").value = saved.target || 45;
        document.getElementById("sessionNotes").value = saved.notes || "";
        document.getElementById("sessionState").textContent = "Recovered session. Press Resume to continue timing.";
        updateSessionClock();
        setSessionControls();
    } catch (error) {
        localStorage.removeItem(ACTIVE_SESSION_STORAGE);
    }
}

function setSessionControls() {
    document.getElementById("sessionStartBtn").disabled = !!sessionStartedAt;
    document.getElementById("sessionPauseBtn").disabled = !sessionStartedAt;
    document.getElementById("sessionFinishBtn").disabled = !sessionStartedAt;
    document.getElementById("sessionCancelBtn").disabled = !sessionStartedAt;
    document.getElementById("sessionPauseBtn").textContent = sessionPaused ? "Resume" : "Pause";
    document.getElementById("sessionLiveDot").classList.toggle("active", sessionRunning);
}

function startSessionClock() {
    if (sessionRunning) return;
    sessionRunning = true;
    sessionPaused = false;
    sessionStartedAt = sessionStartedAt || new Date().toISOString();
    sessionInterval = setInterval(() => {
        sessionElapsedSeconds++;
        updateSessionClock();
        if (sessionElapsedSeconds % 5 === 0) persistActiveSession();
    }, 1000);
    document.getElementById("sessionState").textContent = "Session in progress — stay focused.";
    setSessionControls();
    persistActiveSession();
}

document.getElementById("sessionStartBtn").addEventListener("click", startSessionClock);
document.getElementById("sessionTarget").addEventListener("input", updateSessionClock);
["sessionCourse", "sessionTitle", "sessionTopic", "sessionMethod", "sessionTarget", "sessionNotes"].forEach(id => {
    document.getElementById(id).addEventListener("change", persistActiveSession);
});

document.getElementById("sessionPauseBtn").addEventListener("click", () => {
    if (!sessionStartedAt) return;
    if (sessionRunning) {
        clearInterval(sessionInterval);
        sessionInterval = null;
        sessionRunning = false;
        sessionPaused = true;
        document.getElementById("sessionState").textContent = "Session paused. Resume whenever you are ready.";
    } else if (sessionPaused) {
        startSessionClock();
        return;
    }
    setSessionControls();
    persistActiveSession();
});

document.getElementById("sessionCancelBtn").addEventListener("click", () => {
    if (!sessionStartedAt) return;
    if (!confirm("Cancel this session without saving it?")) return;
    clearInterval(sessionInterval);
    sessionInterval = null;
    sessionElapsedSeconds = 0;
    sessionStartedAt = null;
    sessionRunning = false;
    sessionPaused = false;
    localStorage.removeItem(ACTIVE_SESSION_STORAGE);
    updateSessionClock();
    document.getElementById("sessionState").textContent = "Session cancelled. Your history was not changed.";
    setSessionControls();
});

document.getElementById("sessionFinishBtn").addEventListener("click", () => {
    clearInterval(sessionInterval);
    sessionInterval = null;
    sessionRunning = false;
    const durationMinutes = Math.floor(sessionElapsedSeconds / 60);
    if (durationMinutes < 1) {
        document.getElementById("sessionState").textContent = "Study for at least one full minute before saving a session.";
        return;
    }
    const courseId = document.getElementById("sessionCourse").value;
    const course = courses.find(item => item.id === courseId);
    studySessions.push({
        id: createId(), date: new Date().toISOString(), startedAt: sessionStartedAt,
        durationMinutes, durationSeconds: sessionElapsedSeconds,
        courseId: courseId || "",
        courseName: course ? `${course.code ? course.code + " — " : ""}${course.name}` : "General study",
        title: document.getElementById("sessionTitle").value.trim() || "Study session",
        topic: document.getElementById("sessionTopic").value.trim(),
        method: document.getElementById("sessionMethod").value,
        targetMinutes: Math.max(1, Number(document.getElementById("sessionTarget").value) || 45),
        notes: document.getElementById("sessionNotes").value.trim(), source: "study-sessions"
    });
    saveSessions();
    sessionElapsedSeconds = 0;
    sessionStartedAt = null;
    sessionPaused = false;
    localStorage.removeItem(ACTIVE_SESSION_STORAGE);
    updateSessionClock();
    document.getElementById("sessionTitle").value = "";
    document.getElementById("sessionTopic").value = "";
    document.getElementById("sessionMethod").value = "Reading";
    document.getElementById("sessionTarget").value = "45";
    document.getElementById("sessionNotes").value = "";
    document.getElementById("sessionState").textContent = "Session saved successfully.";
    setSessionControls();
    renderSessionHistory();
    updateSessionOverview();
    renderWeeklyActivity();
    renderDashboardInsight();
});

function updateSessionOverview() {
    const total = studySessions.reduce((sum, item) => sum + Number(item.durationMinutes || 0), 0);
    const count = studySessions.length;
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - 6);
    const weekly = studySessions.filter(item => new Date(item.date) >= weekStart)
        .reduce((sum, item) => sum + Number(item.durationMinutes || 0), 0);
    document.getElementById("sessionTotalTime").textContent = formatStudyMinutes(total);
    document.getElementById("sessionCount").textContent = count;
    document.getElementById("sessionAverage").textContent = formatStudyMinutes(count ? total / count : 0);
    document.getElementById("sessionWeekTime").textContent = formatStudyMinutes(weekly);
}

function renderSessionHistory() {
    const container = document.getElementById("sessionHistory");
    if (!container) return;
    container.replaceChildren();
    const query = (document.getElementById("sessionSearch")?.value || "").trim().toLowerCase();
    const method = document.getElementById("sessionFilter")?.value || "all";
    const sorted = [...studySessions].sort((a, b) => new Date(b.date) - new Date(a.date))
        .filter(item => method === "all" || (item.method || "Reading") === method)
        .filter(item => [item.title, item.topic, item.courseName, item.method, item.notes].join(" ").toLowerCase().includes(query));
    if (!sorted.length) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = studySessions.length ? "No sessions match your search." : "No completed sessions yet. Your study history will appear here.";
        container.append(empty);
        return;
    }
    sorted.forEach(item => {
        const row = document.createElement("div");
        row.className = "session-history-item";
        const details = document.createElement("div");
        details.className = "session-history-details";
        const title = document.createElement("strong");
        title.textContent = item.title || item.topic || item.courseName || "Study session";
        const meta = document.createElement("span");
        const date = new Date(item.date);
        meta.textContent = `${item.courseName || "General study"} · ${item.topic || "No topic"} · ${item.method || "Reading"} · ${date.toLocaleDateString()} ${date.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`;
        details.append(title, meta);
        if (item.notes) { const note = document.createElement("p"); note.textContent = item.notes; details.append(note); }
        const duration = document.createElement("b");
        duration.textContent = formatStudyMinutes(item.durationMinutes || 0);
        const actions = document.createElement("div");
        actions.className = "session-history-actions";
        const edit = document.createElement("button");
        edit.type = "button"; edit.className = "session-edit-btn"; edit.textContent = "Edit";
        edit.addEventListener("click", () => {
            const nextTitle = prompt("Session title:", item.title || item.topic || "Study session");
            if (nextTitle === null) return;
            const nextNotes = prompt("Session notes:", item.notes || "");
            if (nextNotes === null) return;
            item.title = nextTitle.trim() || "Study session";
            item.notes = nextNotes.trim();
            saveSessions(); renderSessionHistory();
        });
        const remove = document.createElement("button");
        remove.className = "session-delete-btn"; remove.type = "button"; remove.textContent = "×";
        remove.setAttribute("aria-label", "Delete this study session");
        remove.addEventListener("click", () => {
            if (!confirm("Delete this saved study session?")) return;
            studySessions = studySessions.filter(session => session.id !== item.id);
            saveSessions(); renderSessionHistory(); updateSessionOverview(); renderWeeklyActivity(); renderDashboardInsight();
        });
        actions.append(edit, remove);
        row.append(details, duration, actions);
        container.append(row);
    });
}

document.getElementById("sessionSearch").addEventListener("input", renderSessionHistory);
document.getElementById("sessionFilter").addEventListener("change", renderSessionHistory);
document.getElementById("exportSessionHistory").addEventListener("click", () => {
    if (!studySessions.length) { alert("There are no study sessions to export yet."); return; }
    const columns = ["Date", "Title", "Unit", "Topic", "Method", "Duration minutes", "Target minutes", "Notes"];
    const rows = studySessions.map(item => [item.date, item.title || "Study session", item.courseName || "General study", item.topic || "", item.method || "Reading", item.durationMinutes || 0, item.targetMinutes || "", item.notes || ""]);
    const csvCell = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [columns, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], {type:"text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = `studypilot-study-sessions-${localDateKey()}.csv`;
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
});

document.getElementById("clearSessionHistory").addEventListener("click", () => {
    if (!studySessions.length) return;
    if (!confirm("Delete all saved study session records? This cannot be undone.")) return;
    studySessions = []; saveSessions(); renderSessionHistory(); updateSessionOverview(); renderWeeklyActivity(); renderDashboardInsight();
});

// ==========================================
// STUDY PLANNER
// ==========================================

const PLANNER_STORAGE = "studypilot_activities";
let plannerActivities = JSON.parse(localStorage.getItem(PLANNER_STORAGE) || "[]");
let plannerView = "all";
let editingActivityId = null;

const plannerForm = document.getElementById("plannerForm");
const plannerFormPanel = document.getElementById("plannerFormPanel");
const plannerDateInput = document.getElementById("plannerDate");

function savePlannerActivities() {
    localStorage.setItem(PLANNER_STORAGE, JSON.stringify(plannerActivities));
}

function plannerDateLabel(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
        weekday: "short", day: "numeric", month: "short", year: "numeric"
    });
}

function populatePlannerCourses(selectedId = "") {
    const select = document.getElementById("activityCourse");
    if (!select) return;
    select.replaceChildren();
    const general = document.createElement("option");
    general.value = "";
    general.textContent = "General study";
    select.append(general);
    courses.forEach(course => {
        const option = document.createElement("option");
        option.value = course.id;
        option.textContent = `${course.code} — ${course.name}`;
        select.append(option);
    });
    select.value = selectedId;
}

function getPlannerStatus(activity) {
    if (activity.completed) return "completed";
    const due = new Date(`${activity.date}T${activity.time}:00`);
    return due.getTime() < Date.now() ? "overdue" : "pending";
}

function openPlannerForm(activity = null) {
    editingActivityId = activity ? activity.id : null;
    plannerForm.reset();
    populatePlannerCourses(activity?.courseId || "");
    document.getElementById("plannerFormTitle").textContent = activity ? "Edit Study Activity" : "Add Study Activity";
    document.getElementById("saveActivityBtn").textContent = activity ? "Update Activity" : "Save Activity";
    document.getElementById("activityTitle").value = activity?.title || "";
    document.getElementById("activityDate").value = activity?.date || localDateKey();
    document.getElementById("activityTime").value = activity?.time || "08:00";
    document.getElementById("activityDuration").value = String(activity?.duration || 60);
    document.getElementById("activityNotes").value = activity?.notes || "";
    plannerFormPanel.classList.remove("hidden");
    plannerFormPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("activityTitle").focus();
}

function closePlannerForm() {
    plannerForm.reset();
    editingActivityId = null;
    plannerFormPanel.classList.add("hidden");
}

document.getElementById("showPlannerForm").addEventListener("click", () => openPlannerForm());
document.getElementById("cancelPlannerForm").addEventListener("click", closePlannerForm);

plannerForm.addEventListener("submit", event => {
    event.preventDefault();
    const title = document.getElementById("activityTitle").value.trim();
    const courseId = document.getElementById("activityCourse").value;
    const date = document.getElementById("activityDate").value;
    const time = document.getElementById("activityTime").value;
    const duration = Number(document.getElementById("activityDuration").value);
    const notes = document.getElementById("activityNotes").value.trim();
    if (!title || !date || !time || !Number.isFinite(duration) || duration <= 0) return;

    const start = new Date(`${date}T${time}:00`);
    if (Number.isNaN(start.getTime())) {
        alert("Please choose a valid study date and time.");
        return;
    }

    const conflicting = plannerActivities.some(item =>
        item.id !== editingActivityId && item.date === date && item.time === time
    );
    if (conflicting && !confirm("Another activity starts at this time. Save this activity anyway?")) return;

    const wasEditing = Boolean(editingActivityId);
    if (wasEditing) {
        const existing = plannerActivities.find(item => item.id === editingActivityId);
        if (existing) Object.assign(existing, { title, courseId, date, time, duration, notes });
    } else {
        plannerActivities.push({
            id: createId(), title, courseId, date, time, duration, notes,
            completed: false, createdAt: new Date().toISOString()
        });
    }
    savePlannerActivities();
    closePlannerForm();
    renderPlanner();
});

function getPlannerRange() {
    const selectedKey = plannerDateInput.value || localDateKey();
    const [year, month, day] = selectedKey.split("-").map(Number);
    const selected = new Date(year, month - 1, day);
    if (plannerView === "day") return { start: selectedKey, end: selectedKey, label: plannerDateLabel(selectedKey) };
    if (plannerView === "week") {
        const start = new Date(selected);
        start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        const startKey = localDateKey(start), endKey = localDateKey(end);
        return { start: startKey, end: endKey, label: `${plannerDateLabel(startKey)} – ${plannerDateLabel(endKey)}` };
    }
    if (plannerView === "month") {
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0);
        const startKey = localDateKey(start), endKey = localDateKey(end);
        return { start: startKey, end: endKey, label: selected.toLocaleDateString(undefined, { month: "long", year: "numeric" }) };
    }
    return { start: "", end: "", label: "All activities" };
}

function makePlannerButton(label, className, action, ariaLabel) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    if (ariaLabel) button.setAttribute("aria-label", ariaLabel);
    button.addEventListener("click", action);
    return button;
}

function renderPlanner() {
    const list = document.getElementById("plannerActivityList");
    if (!list) return;
    list.replaceChildren();

    const total = plannerActivities.length;
    const completed = plannerActivities.filter(item => item.completed).length;
    const overdue = plannerActivities.filter(item => getPlannerStatus(item) === "overdue").length;
    document.getElementById("plannerTotal").textContent = total;
    document.getElementById("plannerCompleted").textContent = completed;
    document.getElementById("plannerPending").textContent = total - completed;
    document.getElementById("plannerOverdue").textContent = overdue;

    const range = getPlannerRange();
    document.getElementById("plannerPeriodLabel").textContent = range.label;
    let visible = [...plannerActivities];
    if (plannerView !== "all") visible = visible.filter(item => item.date >= range.start && item.date <= range.end);
    visible.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    if (!visible.length) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "No activities in this view. Add an activity to build your schedule.";
        list.append(empty);
        return;
    }

    visible.forEach(activity => {
        const row = document.createElement("article");
        row.className = "planner-activity";
        if (activity.completed) row.classList.add("is-completed");

        const time = document.createElement("div");
        time.className = "planner-activity-time";
        time.textContent = activity.time;

        const details = document.createElement("div");
        details.className = "planner-activity-details";
        const title = document.createElement("h3");
        title.textContent = activity.title;
        const date = document.createElement("p");
        date.textContent = plannerDateLabel(activity.date);
        const course = courses.find(item => item.id === activity.courseId);
        const unit = document.createElement("p");
        unit.textContent = course ? `${course.code} — ${course.name}` : "General study";
        const duration = document.createElement("p");
        duration.textContent = `${Number(activity.duration)} minutes`;
        details.append(title, date, unit, duration);
        if (activity.notes) {
            const notes = document.createElement("p");
            notes.textContent = activity.notes;
            details.append(notes);
        }
        const status = document.createElement("span");
        const statusValue = getPlannerStatus(activity);
        status.className = `planner-status ${statusValue}`;
        status.textContent = statusValue.charAt(0).toUpperCase() + statusValue.slice(1);
        details.append(status);

        const actions = document.createElement("div");
        actions.className = "planner-activity-actions";
        actions.append(
            makePlannerButton(activity.completed ? "Undo" : "Complete", "small-btn", () => {
                activity.completed = !activity.completed;
                savePlannerActivities();
                renderPlanner();
            }),
            makePlannerButton("Edit", "small-btn", () => openPlannerForm(activity)),
            makePlannerButton("Delete", "small-btn delete", () => {
                if (!confirm(`Delete “${activity.title}”?`)) return;
                plannerActivities = plannerActivities.filter(item => item.id !== activity.id);
                savePlannerActivities();
                renderPlanner();
            })
        );
        row.append(time, details, actions);
        list.append(row);
    });
}

document.querySelectorAll("[data-planner-view]").forEach(button => {
    button.addEventListener("click", () => {
        plannerView = button.dataset.plannerView;
        document.querySelectorAll("[data-planner-view]").forEach(item => {
            item.classList.toggle("active", item === button);
        });
        renderPlanner();
    });
});

plannerDateInput.value = localDateKey();
plannerDateInput.addEventListener("change", renderPlanner);

// ==========================================
// ACADEMIC REMINDER ENGINE + PWA NOTIFICATIONS
// ==========================================
const REMINDER_STORAGE = "studypilot_reminders";
const NOTIFIED_STORAGE = "studypilot_notified_reminders";
let academicReminders = JSON.parse(localStorage.getItem(REMINDER_STORAGE) || "[]");
let notifiedReminderKeys = JSON.parse(localStorage.getItem(NOTIFIED_STORAGE) || "[]");
let reminderServiceWorker = null;

function saveAcademicReminders() {
    localStorage.setItem(REMINDER_STORAGE, JSON.stringify(academicReminders));
}

function getReminderEntries() {
    const custom = academicReminders.map(item => ({
        id: `custom-${item.id}`, sourceId: item.id, source: "custom", title: item.title,
        type: item.type, date: item.date, time: item.time, lead: Number(item.lead || 0), completed: !!item.completed
    }));
    const assessmentEntries = assessments.map(item => ({
        id: `assessment-${item.id}`, source: "assessment", sourceId: item.id,
        title: item.title, type: item.type || "Assessment", date: item.date, time: item.time || "08:00", lead: 1440, completed: !!item.completed
    }));
    const taskEntries = tasks.filter(item => item.dueDate).map(item => ({
        id: `task-${item.id}`, source: "task", sourceId: item.id,
        title: item.title, type: "Study task", date: item.dueDate, time: item.dueTime || "08:00", lead: 60, completed: !!item.completed
    }));
    const plannerEntries = (typeof plannerActivities !== "undefined" ? plannerActivities : []).map(item => ({
        id: `planner-${item.id}`, source: "planner", sourceId: item.id,
        title: item.title, type: "Study session", date: item.date, time: item.time || "08:00", lead: 15, completed: !!item.completed
    }));
    return [...custom, ...assessmentEntries, ...taskEntries, ...plannerEntries]
        .filter(item => item.date && item.time)
        .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
}

function reminderDateTime(item) {
    return new Date(`${item.date}T${item.time}:00`).getTime();
}

function reminderStatus(item) {
    if (item.completed) return "completed";
    const due = reminderDateTime(item);
    const now = Date.now();
    if (due < now) return "overdue";
    if (item.date === localDateKey()) return "today";
    return "upcoming";
}

function updateNotificationStatus() {
    const status = document.getElementById("notificationStatus");
    const button = document.getElementById("enableNotificationsBtn");
    if (!status || !button) return;
    if (!("Notification" in window)) {
        status.textContent = "This browser does not support web notifications. You can still view reminders inside STUDYPILOT.";
        button.disabled = true;
        return;
    }
    if (Notification.permission === "granted") {
        status.textContent = "Notifications are enabled. STUDYPILOT can display alerts when a reminder becomes due while the app is running.";
        button.textContent = "Notifications enabled";
        button.disabled = true;
    } else if (Notification.permission === "denied") {
        status.textContent = "Notifications are blocked by your browser. Change the site notification permission in your browser settings.";
        button.textContent = "Notifications blocked";
        button.disabled = true;
    } else {
        status.textContent = "Notifications are not enabled yet. Allow notifications to receive alerts from STUDYPILOT.";
        button.textContent = "Enable notifications";
        button.disabled = false;
    }
}

async function enableAcademicNotifications() {
    if (!("Notification" in window)) {
        alert("This browser does not support notifications.");
        return;
    }
    try {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
            if ("serviceWorker" in navigator) {
                reminderServiceWorker = await navigator.serviceWorker.register("./service-worker.js");
            }
            notifyStudent("STUDYPILOT reminders enabled", "You will receive academic alerts while STUDYPILOT is running.");
        }
    } catch (error) {
        console.error("Notification setup failed:", error);
    }
    updateNotificationStatus();
}

document.getElementById("enableNotificationsBtn")?.addEventListener("click", enableAcademicNotifications);

document.getElementById("reminderForm")?.addEventListener("submit", event => {
    event.preventDefault();
    const item = {
        id: createId(),
        title: document.getElementById("reminderTitle").value.trim(),
        type: document.getElementById("reminderType").value,
        date: document.getElementById("reminderDate").value,
        time: document.getElementById("reminderTime").value,
        lead: Number(document.getElementById("reminderLead").value),
        completed: false
    };
    if (!item.title || !item.date || !item.time) return;
    academicReminders.push(item);
    saveAcademicReminders();
    event.target.reset();
    document.getElementById("reminderDate").value = localDateKey();
    document.getElementById("reminderTime").value = "08:00";
    renderReminders();
    checkAcademicReminders();
});

function renderReminders() {
    const list = document.getElementById("reminderList");
    if (!list) return;
    const items = getReminderEntries();
    const now = Date.now();
    const active = items.filter(item => !item.completed);
    document.getElementById("reminderUpcoming").textContent = active.filter(item => reminderDateTime(item) > now && item.date !== localDateKey()).length;
    document.getElementById("reminderToday").textContent = active.filter(item => item.date === localDateKey()).length;
    document.getElementById("reminderOverdue").textContent = active.filter(item => reminderStatus(item) === "overdue").length;
    document.getElementById("reminderCompleted").textContent = items.filter(item => item.completed).length;
    list.replaceChildren();
    if (!items.length) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "No reminders yet. Add a deadline or schedule an activity.";
        list.append(empty);
        return;
    }
    items.forEach(item => {
        const row = document.createElement("article");
        row.className = "reminder-row";
        const details = document.createElement("div");
        const kind = document.createElement("span");
        kind.className = "reminder-kind";
        kind.textContent = `${item.type} · ${item.source === "custom" ? "Reminder" : `From ${item.source}`}`;
        const title = document.createElement("h3");
        title.textContent = item.title;
        const date = document.createElement("p");
        date.textContent = `${new Date(`${item.date}T${item.time}:00`).toLocaleString(undefined, {weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})} · ${item.source === "custom" ? `${item.lead} min notice` : "Automatic reminder"}`;
        const state = document.createElement("span");
        const stateValue = reminderStatus(item);
        state.className = `reminder-state ${stateValue}`;
        state.textContent = stateValue.charAt(0).toUpperCase() + stateValue.slice(1);
        details.append(kind, title, date, state);
        const actions = document.createElement("div");
        actions.className = "reminder-actions";
        if (item.source === "custom") {
            const done = document.createElement("button");
            done.type = "button"; done.textContent = item.completed ? "Undo" : "Complete";
            done.addEventListener("click", () => {
                const target = academicReminders.find(entry => entry.id === item.sourceId);
                if (target) target.completed = !target.completed;
                saveAcademicReminders(); renderReminders();
            });
            const remove = document.createElement("button");
            remove.type = "button"; remove.textContent = "Delete";
            remove.addEventListener("click", () => {
                academicReminders = academicReminders.filter(entry => entry.id !== item.sourceId);
                saveAcademicReminders(); renderReminders();
            });
            actions.append(done, remove);
        } else {
            const sourceLabel = document.createElement("span");
            sourceLabel.className = "reminder-state";
            sourceLabel.textContent = "Managed in source module";
            actions.append(sourceLabel);
        }
        row.append(details, actions);
        list.append(row);
    });
}

function notifyStudent(title, body) {
    if (Notification.permission !== "granted") return;
    const options = { body, icon: "./assets/icons/icon-192.png", badge: "./assets/icons/icon-192.png", tag: `studypilot-${Date.now()}`, renotify: false };
    if (reminderServiceWorker) {
        reminderServiceWorker.showNotification(title, options).catch(() => new Notification(title, options));
    } else {
        new Notification(title, options);
    }
}

function checkAcademicReminders() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const now = Date.now();
    getReminderEntries().filter(item => !item.completed).forEach(item => {
        const alertAt = reminderDateTime(item) - (Number(item.lead || 0) * 60000);
        const key = `${item.id}:${item.date}:${item.time}`;
        if (now >= alertAt && now <= reminderDateTime(item) + 60 * 60000 && !notifiedReminderKeys.includes(key)) {
            notifyStudent(`${item.type}: ${item.title}`, `Scheduled for ${item.date} at ${item.time}. Open STUDYPILOT to review your schedule.`);
            notifiedReminderKeys.push(key);
            localStorage.setItem(NOTIFIED_STORAGE, JSON.stringify(notifiedReminderKeys.slice(-500)));
        }
    });
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./service-worker.js").then(registration => {
        reminderServiceWorker = registration;
    }).catch(error => console.warn("Service worker registration unavailable:", error));
}

document.getElementById("reminderDate").value = localDateKey();
setInterval(() => {
    checkAcademicReminders();
    if (!document.getElementById("remindersPage")?.classList.contains("hidden")) renderReminders();
}, 20000);
window.addEventListener("focus", checkAcademicReminders);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkAcademicReminders(); });

// ==========================================
// COMPLETE WORKSPACE MODULES
// ==========================================
function moduleEmpty(message) {
    const p = document.createElement("p"); p.className = "empty-message"; p.textContent = message; return p;
}
function renderPerformance() {
    const totals = getTopicTotals();
    const minutes = studySessions.reduce((n, x) => n + Number(x.durationMinutes || 0), 0);
    const progress = totals.total ? Math.round(totals.completed / totals.total * 100) : 0;
    document.getElementById("perfCompletion").textContent = `${progress}%`;
    document.getElementById("perfStudyTime").textContent = formatStudyMinutes(minutes);
    document.getElementById("perfSessions").textContent = studySessions.length;
    document.getElementById("perfAssessments").textContent = assessments.filter(a => daysUntil(a.date) >= 0).length;
    const units = document.getElementById("performanceUnits"); units.replaceChildren();
    if (!courses.length) units.append(moduleEmpty("Register a unit to start tracking academic progress."));
    courses.forEach(c => {
        const pct = getProgress(c); const row = document.createElement("div"); row.className = "progress-report-row";
        row.innerHTML = `<div><strong>${escapeHTML(c.code)} · ${escapeHTML(c.name)}</strong><span>${c.topics.filter(t=>t.completed).length}/${c.topics.length} topics</span></div><div class="module-progress"><i style="width:${pct}%"></i></div><b>${pct}%</b>`; units.append(row);
    });
    const week = document.getElementById("performanceWeek"); week.replaceChildren();
    const days = Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);return d;});
    const values = days.map(d=>studySessions.filter(x=>{const z=new Date(x.date);return z.toDateString()===d.toDateString();}).reduce((n,x)=>n+Number(x.durationMinutes||0),0));
    const max = Math.max(30,...values);
    days.forEach((d,i)=>{const row=document.createElement("div");row.className="week-report-row";row.innerHTML=`<span>${d.toLocaleDateString(undefined,{weekday:"short"})}</span><div class="module-progress"><i style="width:${Math.min(100,values[i]/max*100)}%"></i></div><b>${values[i]}m</b>`;week.append(row);});
    const upcoming=document.getElementById("performanceAssessments");upcoming.replaceChildren();
    const next=assessments.filter(a=>daysUntil(a.date)>=0).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,6);
    if(!next.length) upcoming.append(moduleEmpty("No upcoming assessments. Add dates in the Assessments module."));
    next.forEach(a=>{const r=document.createElement("div");r.className="simple-list-row";r.textContent=`${a.title} · ${a.unitCode||"General"} · ${a.date}`;upcoming.append(r);});
}
function getRevisionItems() {
    return courses.flatMap(c=>c.topics.filter(t=>!t.completed).map(t=>{
        const match=assessments.filter(a=>a.unitCode&&a.unitCode.toLowerCase()===c.code.toLowerCase()).sort((a,b)=>a.date.localeCompare(b.date))[0];
        const days=match?daysUntil(match.date):null; const priority=match&&days>=0&&days<=3?4:match&&days>=0&&days<=7?3:match&&days>=0&&days<=14?2:1;
        return {course:c,topic:t,assessment:match,days,priority};
    })).sort((a,b)=>b.priority-a.priority);
}
function renderRevisionCentre() {
    const items=getRevisionItems(); const all=courses.reduce((n,c)=>n+c.topics.length,0); const done=getTopicTotals().completed;
    document.getElementById("revisionRemaining").textContent=items.length; document.getElementById("revisionDone").textContent=done;
    document.getElementById("revisionUrgent").textContent=items.filter(x=>x.priority>=3).length;
    const filter=document.getElementById("revisionFilter").value; const list=document.getElementById("revisionQueue");list.replaceChildren();
    const visible=items.filter(x=>filter==="all"||(filter==="urgent"&&x.priority>=3)||(filter==="pending"&&x.priority<3));
    if(!visible.length){list.append(moduleEmpty(all?"Excellent — no topics match this revision filter.":"Add units and topics in My Courses to build your revision queue."));return;}
    visible.forEach(x=>{const row=document.createElement("div");row.className="revision-queue-row";const info=document.createElement("div");const title=document.createElement("strong");title.textContent=x.topic.name;const meta=document.createElement("small");meta.textContent=`${x.course.code} · ${x.course.name}${x.assessment?` · ${x.assessment.title} in ${x.days} day(s)`:" · No linked assessment"}`;const badge=document.createElement("span");badge.className=`priority-label priority-${x.priority}`;badge.textContent=["","Review","Upcoming","High priority","Urgent"][x.priority];info.append(title,meta);const btn=document.createElement("button");btn.className="secondary-btn";btn.type="button";btn.textContent="Mark complete";btn.addEventListener("click",()=>{x.topic.completed=true;saveCourses();renderCourses();updateDashboard();renderRevisionCentre();});row.append(info,badge,btn);list.append(row);});
}
function renderAssessmentManager() {
    const today=daysUntil(localDateKey());document.getElementById("assessmentTotal").textContent=assessments.length;
    document.getElementById("assessmentSoon").textContent=assessments.filter(a=>daysUntil(a.date)>=0&&daysUntil(a.date)<=7).length;
    document.getElementById("assessmentPast").textContent=assessments.filter(a=>daysUntil(a.date)<0).length;
    const list=document.getElementById("assessmentFullList");list.replaceChildren();const q=(document.getElementById("assessmentSearch").value||"").toLowerCase();
    const found=[...assessments].sort((a,b)=>a.date.localeCompare(b.date)).filter(a=>`${a.title} ${a.unitCode} ${a.type}`.toLowerCase().includes(q));
    if(!found.length){list.append(moduleEmpty(assessments.length?"No assessments match your search.":"No assessments have been scheduled yet."));return;}
    found.forEach(a=>{const row=document.createElement("div");row.className="assessment-manager-row";const info=document.createElement("div");const title=document.createElement("strong");title.textContent=a.title;const meta=document.createElement("small");meta.textContent=`${a.type} · ${a.unitCode||"No unit linked"} · ${a.date}`;const status=document.createElement("span");status.className="assessment-countdown";const d=daysUntil(a.date);status.textContent=d<0?`${Math.abs(d)} days past`:d===0?"Due today":`${d} days remaining`;const del=document.createElement("button");del.className="danger-btn";del.type="button";del.textContent="Delete";del.addEventListener("click",()=>{if(!confirm(`Delete ${a.title}?`))return;assessments=assessments.filter(x=>x.id!==a.id);saveAssessments();renderAssessmentManager();renderAssessments();renderRevisionCentre();});info.append(title,meta);row.append(info,status,del);list.append(row);});
}
function downloadBlob(name,content,type="text/plain") {const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function getAllAppData(){return {app:"STUDYPILOT",version:1,exportedAt:new Date().toISOString(),courses,tasks,assessments,studySessions,plannerActivities:typeof plannerActivities!=="undefined"?plannerActivities:[],academicReminders:typeof academicReminders!=="undefined"?academicReminders:[]};}
function renderReports(){const totals=getTopicTotals();document.getElementById("reportUnits").textContent=courses.length;document.getElementById("reportTopics").textContent=`${totals.completed}/${totals.total}`;document.getElementById("reportSessions").textContent=studySessions.length;document.getElementById("reportHours").textContent=(studySessions.reduce((n,x)=>n+Number(x.durationMinutes||0),0)/60).toFixed(1);const box=document.getElementById("reportUnitList");box.replaceChildren();if(!courses.length)box.append(moduleEmpty("No unit data to report yet."));courses.forEach(c=>{const r=document.createElement("div");r.className="simple-list-row";r.textContent=`${c.code} · ${c.name} — ${getProgress(c)}% complete (${c.topics.filter(t=>t.completed).length}/${c.topics.length})`;box.append(r);});}
function renderSettings(){document.getElementById("profileName").value=localStorage.getItem("studypilot_profile_name")||"";const status=document.getElementById("settingsNotificationStatus");status.textContent=!('Notification'in window)?"This browser does not support notifications.":`Browser notification permission: ${Notification.permission}.`;const profile=localStorage.getItem("studypilot_profile_name");if(profile)document.querySelector(".sidebar-footer strong").textContent=profile;}
document.getElementById("revisionFilter").addEventListener("change",renderRevisionCentre);
document.getElementById("revisionRefresh").addEventListener("click",renderRevisionCentre);
document.getElementById("assessmentSearch").addEventListener("input",renderAssessmentManager);
document.getElementById("assessmentPageForm").addEventListener("submit",e=>{e.preventDefault();const title=document.getElementById("assessmentPageTitle").value.trim(),date=document.getElementById("assessmentPageDate").value;if(!title||!date)return;assessments.push({id:createId(),title,unitCode:document.getElementById("assessmentPageUnit").value.trim().toUpperCase(),type:document.getElementById("assessmentPageType").value,date,createdAt:new Date().toISOString()});saveAssessments();e.target.reset();renderAssessmentManager();renderAssessments();renderRevisionPreview();renderDashboardInsight();});
document.getElementById("assessmentPageDate").min=localDateKey();
document.getElementById("downloadReport").addEventListener("click",()=>{const totals=getTopicTotals();const textReport=["STUDYPILOT ACADEMIC SUMMARY",`Generated: ${new Date().toLocaleString()}`,`Units: ${courses.length}`,`Topics completed: ${totals.completed}/${totals.total}`,`Assessments: ${assessments.length}`,`Study sessions: ${studySessions.length}`,`Study time (minutes): ${studySessions.reduce((n,x)=>n+Number(x.durationMinutes||0),0)}`,"","UNIT PROGRESS",...courses.map(c=>`${c.code} - ${c.name}: ${getProgress(c)}%`)].join("\n");downloadBlob("STUDYPILOT_Academic_Report.txt",textReport,"text/plain");});
function exportBackup(){downloadBlob("STUDYPILOT_Backup.json",JSON.stringify(getAllAppData(),null,2),"application/json");}
document.getElementById("downloadBackup").addEventListener("click",exportBackup);document.getElementById("settingsExport").addEventListener("click",exportBackup);
document.getElementById("restoreBackup").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.app!=="STUDYPILOT"||!Array.isArray(data.courses))throw new Error("This is not a STUDYPILOT backup.");if(!confirm("Importing replaces the current courses, tasks, assessments and study sessions. Continue?"))return;courses=data.courses;tasks=Array.isArray(data.tasks)?data.tasks:[];assessments=Array.isArray(data.assessments)?data.assessments:[];studySessions=Array.isArray(data.studySessions)?data.studySessions:[];if(Array.isArray(data.plannerActivities)){plannerActivities=data.plannerActivities;savePlannerActivities();}if(Array.isArray(data.academicReminders)){academicReminders=data.academicReminders;saveAcademicReminders();}saveCourses();saveTasks();saveAssessments();saveSessions();location.reload();}catch(err){alert(`Could not import backup: ${err.message}`);}finally{e.target.value="";}});
document.getElementById("profileSettingsForm").addEventListener("submit",e=>{e.preventDefault();const name=document.getElementById("profileName").value.trim();localStorage.setItem("studypilot_profile_name",name);renderSettings();alert("Profile saved.");});
document.getElementById("settingsEnableNotifications").addEventListener("click",async()=>{if(!('Notification'in window)){alert("This browser does not support notifications.");return;}try{await enableAcademicNotifications();renderSettings();}catch(e){renderSettings();}});
document.getElementById("clearAllData").addEventListener("click",()=>{if(!confirm("This permanently clears all STUDYPILOT data saved in this browser. Export a backup first if needed. Continue?"))return;Object.keys(localStorage).filter(k=>k.startsWith("studypilot_")||k.startsWith("studypilot-")).forEach(k=>localStorage.removeItem(k));location.reload();});

// ==========================================
// INITIALISE APPLICATION
// ==========================================

renderCourses();
renderTasks();
renderAssessments();
renderWeeklyActivity();
renderDashboardInsight();
updateDashboard();
updateTimerDisplay();
populatePlannerCourses();
renderPlanner();
renderReminders();
renderPerformance();
renderRevisionCentre();
renderAssessmentManager();
renderReports();
renderSettings();
