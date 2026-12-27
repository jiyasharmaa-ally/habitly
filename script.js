// ==========================================
// CONSTANTS & DOM REFERENCES
// ==========================================

const THEME_STORAGE_KEY = "habitly-theme";
const HABITS_STORAGE_KEY = "habitly-habits";

const defaultHabits = [
    { id: 1, name: "Read 10 pages", emoji: "📚", completedDates: [] },
    { id: 2, name: "Drink water", emoji: "💧", completedDates: [] },
    { id: 3, name: "Exercise", emoji: "🏃", completedDates: [] },
    { id: 4, name: "Meditate", emoji: "🧘", completedDates: [] },
    { id: 5, name: "Write journal", emoji: "✍️", completedDates: [] }
];

const quoteFallbackList = [
    { quote: "Small steps every day lead to big results.", author: "Unknown" },
    { quote: "Success is the sum of small efforts repeated daily.", author: "Robert Collier" },
    { quote: "Great things are done by a series of small things brought together.", author: "Vincent van Gogh" },
    { quote: "The secret of getting ahead is getting started.", author: "Mark Twain" }
];

const habitList = document.getElementById("habit-list");
const habitInput = document.getElementById("habit-input");
const addButton = document.getElementById("add-button");
const message = document.getElementById("message");

const doneCount = document.getElementById("done-count");
const totalCount = document.getElementById("total-count");
const leftCount = document.getElementById("left-count");
const bestStreakElement = document.getElementById("best-streak");
const weekPercentage = document.getElementById("week-percentage");

const weeklyChart = document.getElementById("weekly-chart");
const emojiButtons = document.querySelectorAll(".emoji-option");
const filterButtons = document.querySelectorAll(".filter-button");
const quoteText = document.getElementById("quote-text");
const quoteAuthor = document.getElementById("quote-author");

const themeToggle = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");

let selectedEmoji = "⭐";
let currentFilter = "all";
let lastCompletedHabitId = null;
let previousBestStreak = null;
let previousWeekPercent = null;

// ==========================================
// THEME MANAGEMENT
// ==========================================

function getPreferredTheme() {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === "dark" || saved === "light") {
            return saved;
        }
    } catch (error) {
        // Ignore storage errors and fall back to system setting
    }

    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

function applyTheme(theme, persist = false) {
    const normalized = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = normalized;

    if (themeToggle) {
        const isDark = normalized === "dark";
        themeToggle.setAttribute("aria-pressed", String(isDark));
        themeToggle.setAttribute(
            "aria-label",
            isDark ? "Switch to light mode" : "Switch to dark mode"
        );
    }

    if (themeLabel) {
        themeLabel.textContent = normalized === "dark" ? "Light" : "Dark";
    }

    if (persist) {
        try {
            localStorage.setItem(THEME_STORAGE_KEY, normalized);
        } catch (error) {
            // Ignore storage quota/privacy errors
        }
    }
}

function initTheme() {
    applyTheme(getPreferredTheme(), false);

    if (themeToggle) {
        themeToggle.addEventListener("click", function () {
            const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
            const next = current === "dark" ? "light" : "dark";
            applyTheme(next, true);
        });
    }

    if (window.matchMedia) {
        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        const handleSystemChange = function (event) {
            try {
                if (localStorage.getItem(THEME_STORAGE_KEY)) {
                    return;
                }
            } catch (error) {
                // Proceed if storage is unavailable
            }
            applyTheme(event.matches ? "dark" : "light", false);
        };

        if (typeof mediaQuery.addEventListener === "function") {
            mediaQuery.addEventListener("change", handleSystemChange);
        }
    }
}

// ==========================================
// DATE & STORAGE HELPERS
// ==========================================

function getDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

const today = getDateString(new Date());

function getPastDate(daysAgo) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return getDateString(date);
}

function loadHabits() {
    try {
        const savedHabits = localStorage.getItem(HABITS_STORAGE_KEY);
        if (savedHabits === null) {
            return defaultHabits;
        }

        const parsed = JSON.parse(savedHabits);
        if (!Array.isArray(parsed)) {
            return defaultHabits;
        }

        return parsed
            .filter(function (habit) {
                return habit && typeof habit.id === "number" && typeof habit.name === "string";
            })
            .map(function (habit) {
                return {
                    ...habit,
                    emoji: habit.emoji || "⭐",
                    completedDates: Array.isArray(habit.completedDates)
                        ? [...new Set(habit.completedDates.filter(function (date) {
                            return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
                        }))]
                        : []
                };
            });
    } catch (error) {
        return defaultHabits;
    }
}

let habits = loadHabits();

function saveHabits() {
    try {
        localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
    } catch (error) {
        // Ignore storage errors
    }
}

function escapeHTML(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ==========================================
// STREAK & MOTION HELPERS
// ==========================================

function calculateCurrentStreak(habit) {
    const completedDates = new Set(habit.completedDates);
    const date = new Date();

    if (!completedDates.has(today)) {
        date.setDate(date.getDate() - 1);
    }

    let streak = 0;
    while (completedDates.has(getDateString(date))) {
        streak++;
        date.setDate(date.getDate() - 1);
    }

    return streak;
}

function calculateBestStreak(habit) {
    const dates = [...new Set(habit.completedDates)].sort();
    let bestStreak = 0;
    let currentStreak = 0;
    let previousDate = null;

    dates.forEach(function (dateString) {
        const currentDate = new Date(dateString + "T00:00:00");
        if (previousDate) {
            const diffDays = (currentDate - previousDate) / (1000 * 60 * 60 * 24);
            currentStreak = diffDays === 1 ? currentStreak + 1 : 1;
        } else {
            currentStreak = 1;
        }

        bestStreak = Math.max(bestStreak, currentStreak);
        previousDate = currentDate;
    });

    return bestStreak;
}

function triggerBump(element, className) {
    if (!element) {
        return;
    }
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
}

// ==========================================
// RENDERING
// ==========================================

function createHabitCard(habit, index) {
    const isCompleted = habit.completedDates.includes(today);
    const currentStreak = calculateCurrentStreak(habit);
    const shouldPop = habit.id === lastCompletedHabitId;

    const card = document.createElement("div");
    card.className = isCompleted
        ? "habit-card completed animate-in"
        : "habit-card animate-in";
    card.style.animationDelay = `${Math.min(index * 45, 270)}ms`;

    const safeName = escapeHTML(habit.name);
    const safeEmoji = escapeHTML(habit.emoji);

    card.innerHTML = `
        <div class="habit-info">
            <span class="habit-emoji" aria-hidden="true">${safeEmoji}</span>
            <div>
                <h3>${safeName}</h3>
                <p>${isCompleted ? "Completed today" : "Keep going!"}</p>
                <span class="habit-streak">
                    🔥 ${currentStreak} day${currentStreak === 1 ? "" : "s"} streak
                </span>
            </div>
        </div>

        <div class="habit-actions">
            <button
                class="complete-button${shouldPop ? " pop" : ""}"
                type="button"
                data-id="${habit.id}"
                aria-label="${isCompleted ? `Undo completion for ${safeName}` : `Complete ${safeName}`}"
                aria-pressed="${isCompleted}"
            >
                ${isCompleted ? "Completed ✓" : "Complete"}
            </button>

            <button
                class="delete-button"
                type="button"
                data-id="${habit.id}"
                aria-label="Delete ${safeName}"
            >
                Delete
            </button>
        </div>
    `;

    return card;
}

function renderHabits() {
    habitList.innerHTML = "";

    let filteredHabits = habits;
    if (currentFilter === "done") {
        filteredHabits = habits.filter(function (habit) {
            return habit.completedDates.includes(today);
        });
    } else if (currentFilter === "pending") {
        filteredHabits = habits.filter(function (habit) {
            return !habit.completedDates.includes(today);
        });
    }

    if (filteredHabits.length === 0) {
        let emptyMessage = "Add your first habit and start building a routine.";
        if (currentFilter === "done") {
            emptyMessage = "You haven't completed any habits today yet.";
        } else if (currentFilter === "pending") {
            emptyMessage = "Amazing! All your habits are completed today.";
        }

        habitList.innerHTML = `
            <div class="empty-state">
                <h3>No habits to show!</h3>
                <p>${emptyMessage}</p>
            </div>
        `;
    } else {
        filteredHabits.forEach(function (habit, index) {
            habitList.appendChild(createHabitCard(habit, index));
        });
    }

    lastCompletedHabitId = null;
    updateSummary();
    generateWeeklyChart();
}

function updateSummary() {
    const completed = habits.filter(function (habit) {
        return habit.completedDates.includes(today);
    }).length;
    const total = habits.length;
    const remaining = total - completed;

    doneCount.textContent = completed;
    totalCount.textContent = total;
    leftCount.textContent = remaining;

    let bestStreak = 0;
    habits.forEach(function (habit) {
        bestStreak = Math.max(bestStreak, calculateBestStreak(habit));
    });

    bestStreakElement.textContent = `${bestStreak} day${bestStreak === 1 ? "" : "s"}`;

    let weeklyCompleted = 0;
    for (let i = 0; i < 7; i++) {
        const date = getPastDate(i);
        habits.forEach(function (habit) {
            if (habit.completedDates.includes(date)) {
                weeklyCompleted++;
            }
        });
    }

    const totalPossible = total * 7;
    const percentage = totalPossible > 0
        ? Math.round((weeklyCompleted / totalPossible) * 100)
        : 0;

    weekPercentage.textContent = `${percentage}%`;

    if (previousBestStreak !== null && bestStreak !== previousBestStreak) {
        triggerBump(bestStreakElement, "streak-bump");
    }
    if (previousWeekPercent !== null && percentage !== previousWeekPercent) {
        triggerBump(weekPercentage, "streak-bump");
    }

    previousBestStreak = bestStreak;
    previousWeekPercent = percentage;
}

function generateWeeklyChart() {
    weeklyChart.innerHTML = "";

    const days = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        days.push({
            date: getDateString(date),
            label: date.toLocaleDateString("en-US", { weekday: "short" })
        });
    }

    days.forEach(function (day, index) {
        const completed = habits.filter(function (habit) {
            return habit.completedDates.includes(day.date);
        }).length;
        const total = habits.length;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

        const dayElement = document.createElement("div");
        dayElement.className = "chart-day";
        dayElement.innerHTML = `
            <span class="chart-value">${percentage}%</span>
            <div class="chart-bar-wrapper">
                <div
                    class="chart-bar animate-grow"
                    style="height: ${percentage}%; animation-delay: ${index * 55}ms;"
                    title="${completed} of ${total} habits completed"
                ></div>
            </div>
            <span class="chart-label">${day.label}</span>
        `;

        weeklyChart.appendChild(dayElement);
    });
}

// ==========================================
// ACTIONS & EVENTS
// ==========================================

function addHabit() {
    const habitName = habitInput.value.trim();
    message.textContent = "";

    if (habitName === "") {
        message.textContent = "Please enter a habit name.";
        habitInput.focus();
        return;
    }

    const alreadyExists = habits.some(function (habit) {
        return habit.name.toLowerCase() === habitName.toLowerCase();
    });

    if (alreadyExists) {
        message.textContent = "This habit already exists!";
        return;
    }

    habits.push({
        id: Date.now(),
        name: habitName,
        emoji: selectedEmoji,
        completedDates: []
    });

    saveHabits();
    renderHabits();
    habitInput.value = "";
}

addButton.addEventListener("click", addHabit);

habitInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        addHabit();
    }
});

emojiButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        emojiButtons.forEach(function (btn) {
            btn.classList.remove("selected");
            btn.setAttribute("aria-pressed", "false");
        });

        button.classList.add("selected");
        button.setAttribute("aria-pressed", "true");
        selectedEmoji = button.dataset.emoji;
    });
});

filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        currentFilter = button.dataset.filter;

        filterButtons.forEach(function (btn) {
            const isActive = btn === button;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-pressed", String(isActive));
        });

        renderHabits();
    });
});

habitList.addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button || !habitList.contains(button)) {
        return;
    }

    const id = Number(button.dataset.id);
    if (!id) {
        return;
    }

    if (button.classList.contains("complete-button")) {
        const habit = habits.find(function (item) {
            return item.id === id;
        });

        if (!habit) {
            return;
        }

        const alreadyDone = habit.completedDates.includes(today);
        if (alreadyDone) {
            habit.completedDates = habit.completedDates.filter(function (date) {
                return date !== today;
            });
            lastCompletedHabitId = null;
        } else {
            habit.completedDates.push(today);
            lastCompletedHabitId = habit.id;
        }

        saveHabits();
        renderHabits();
        return;
    }

    if (button.classList.contains("delete-button")) {
        if (confirm("Are you sure you want to delete this habit?")) {
            habits = habits.filter(function (habit) {
                return habit.id !== id;
            });
            saveHabits();
            renderHabits();
        }
    }
});

// ==========================================
// DAILY MOTIVATION
// ==========================================

async function loadQuote() {
    quoteText.textContent = "Loading quote...";
    quoteAuthor.textContent = "";

    try {
        const response = await fetch("https://dummyjson.com/quotes/random");
        if (!response.ok) {
            throw new Error("Quote request failed");
        }
        const data = await response.json();
        quoteText.textContent = `"${data.quote}"`;
        quoteAuthor.textContent = `- ${data.author}`;
    } catch (error) {
        const randomQuote = quoteFallbackList[Math.floor(Math.random() * quoteFallbackList.length)];
        quoteText.textContent = `"${randomQuote.quote}"`;
        quoteAuthor.textContent = `- ${randomQuote.author}`;
    }
}

// ==========================================
// INIT
// ==========================================

document.getElementById("current-date").textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

initTheme();
renderHabits();
loadQuote();
