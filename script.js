
// ==========================================
// DEFAULT HABITS
// ==========================================

const defaultHabits = [
    { id: 1, name: "Read 10 pages", emoji: "📚", completedDates: [] },
    { id: 2, name: "Drink water", emoji: "💧", completedDates: [] },
    { id: 3, name: "Exercise", emoji: "🏃", completedDates: [] },
    { id: 4, name: "Meditate", emoji: "🧘", completedDates: [] },
    { id: 5, name: "Write journal", emoji: "✍️", completedDates: [] }
];


// ==========================================
// DATE FUNCTIONS
// ==========================================

// Get date in YYYY-MM-DD format (local timezone)
function getDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

const today = getDateString(new Date());


// Get date for a specific number of days ago
function getPastDate(daysAgo) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    return getDateString(date);
}


// ==========================================
// HTML ELEMENTS
// ==========================================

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


// ==========================================
// CURRENT DATE DISPLAY
// ==========================================

document.getElementById("current-date").textContent =
    new Date().toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });


// ==========================================
// SELECTED EMOJI AND FILTER
// ==========================================

let selectedEmoji = "⭐";
let currentFilter = "all";


// ==========================================
// LOAD HABITS FROM LOCAL STORAGE
// ==========================================

let habits = defaultHabits;

try {
    const savedHabits = localStorage.getItem("habitly-habits");

    if (savedHabits !== null) {
        const parsedHabits = JSON.parse(savedHabits);

        if (Array.isArray(parsedHabits)) {
            habits = parsedHabits
                .filter(function(habit) {
                    return habit &&
                        typeof habit.id === "number" &&
                        typeof habit.name === "string";
                })
                .map(function(habit) {
                    return {
                        ...habit,
                        emoji: habit.emoji || "⭐",
                        completedDates: Array.isArray(habit.completedDates)
                            ? [...new Set(habit.completedDates.filter(function(date) {
                                return typeof date === "string" &&
                                    /^\d{4}-\d{2}-\d{2}$/.test(date);
                            }))]
                            : []
                    };
                });
        }
    }
} catch (error) {
    console.log("Could not load saved habits.");
}


// ==========================================
// SAVE HABITS
// ==========================================

function saveHabits() {
    try {
        localStorage.setItem(
            "habitly-habits",
            JSON.stringify(habits)
        );
    } catch (error) {
        console.log("Could not save habits.");
    }
}


// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(text) {
    const div = document.createElement("div");
    div.textContent = text;

    return div.innerHTML;
}


// ==========================================
// CALCULATE CURRENT STREAK
// ==========================================

function calculateCurrentStreak(habit) {

    const completedDates = new Set(habit.completedDates);

    let date = new Date();

    // If today is not completed, check from yesterday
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


// ==========================================
// CALCULATE BEST STREAK
// ==========================================

function calculateBestStreak(habit) {

    const dates = [...new Set(habit.completedDates)].sort();

    let bestStreak = 0;
    let currentStreak = 0;
    let previousDate = null;

    dates.forEach(function(dateString) {

        const currentDate = new Date(dateString + "T00:00:00");

        if (previousDate) {

            const difference =
                (currentDate - previousDate) / (1000 * 60 * 60 * 24);

            if (difference === 1) {
                currentStreak++;
            } else {
                currentStreak = 1;
            }

        } else {
            currentStreak = 1;
        }

        bestStreak = Math.max(bestStreak, currentStreak);

        previousDate = currentDate;
    });

    return bestStreak;
}


// ==========================================
// CREATE HABIT CARD
// ==========================================

function createHabitCard(habit) {

    const isCompleted = habit.completedDates.includes(today);

    const currentStreak = calculateCurrentStreak(habit);

    const card = document.createElement("div");

    card.className = isCompleted
        ? "habit-card completed"
        : "habit-card";

    card.innerHTML = `
        <div class="habit-info">

            <span class="habit-emoji">
                ${escapeHTML(habit.emoji)}
            </span>

            <div>
                <h3>${escapeHTML(habit.name)}</h3>

                <p>
                    ${isCompleted ? "Completed today" : "Keep going!"}
                </p>

                <span class="habit-streak">
                    🔥 ${currentStreak} day${currentStreak === 1 ? "" : "s"} streak
                </span>

            </div>

        </div>

        <div class="habit-actions">

            <button
                class="complete-button"
                type="button"
                data-id="${habit.id}"
            >
                ${isCompleted ? "Completed ✓" : "Complete"}
            </button>

            <button
                class="delete-button"
                type="button"
                data-id="${habit.id}"
            >
                Delete
            </button>

        </div>
    `;

    return card;
}


// ==========================================
// RENDER HABITS WITH FILTERS
// ==========================================

function renderHabits() {

    habitList.innerHTML = "";

    let filteredHabits = habits;

    if (currentFilter === "done") {

        filteredHabits = habits.filter(function(habit) {
            return habit.completedDates.includes(today);
        });

    } else if (currentFilter === "pending") {

        filteredHabits = habits.filter(function(habit) {
            return !habit.completedDates.includes(today);
        });

    }


    if (filteredHabits.length === 0) {

        let emptyMessage = "Add your first habit and start building a routine.";

        if (currentFilter === "done") {
            emptyMessage = "You haven't completed any habits today yet.";
        }

        if (currentFilter === "pending") {
            emptyMessage = "Amazing! All your habits are completed today.";
        }

        habitList.innerHTML = `
            <div class="empty-state">
                <h3>No habits to show!</h3>
                <p>${emptyMessage}</p>
            </div>
        `;

    } else {

        filteredHabits.forEach(function(habit) {

            const card = createHabitCard(habit);

            habitList.appendChild(card);

        });

    }

    updateSummary();
    generateWeeklyChart();
}


// ==========================================
// UPDATE SUMMARY STATISTICS
// ==========================================

function updateSummary() {

    const completed = habits.filter(function(habit) {
        return habit.completedDates.includes(today);
    }).length;

    const total = habits.length;

    const remaining = total - completed;

    // Today's statistics
    doneCount.textContent = completed;
    totalCount.textContent = total;
    leftCount.textContent = remaining;


    // Best streak across all habits
    let bestStreak = 0;

    habits.forEach(function(habit) {

        const streak = calculateBestStreak(habit);

        bestStreak = Math.max(bestStreak, streak);

    });

    bestStreakElement.textContent =
        `${bestStreak} day${bestStreak === 1 ? "" : "s"}`;


    // Weekly completion percentage
    let weeklyCompleted = 0;

    for (let i = 0; i < 7; i++) {

        const date = getPastDate(i);

        habits.forEach(function(habit) {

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
}


// ==========================================
// GENERATE WEEKLY PROGRESS CHART
// ==========================================

function generateWeeklyChart() {

    weeklyChart.innerHTML = "";

    const days = [];

    // Generate the last 7 days
    for (let i = 6; i >= 0; i--) {

        const date = new Date();

        date.setDate(date.getDate() - i);

        days.push({
            date: getDateString(date),
            label: date.toLocaleDateString("en-US", {
                weekday: "short"
            })
        });

    }


    days.forEach(function(day) {

        const completed = habits.filter(function(habit) {
            return habit.completedDates.includes(day.date);
        }).length;

        const total = habits.length;

        const percentage = total > 0
            ? Math.round((completed / total) * 100)
            : 0;


        const dayElement = document.createElement("div");

        dayElement.className = "chart-day";

        dayElement.innerHTML = `

            <span class="chart-value">
                ${percentage}%
            </span>

            <div class="chart-bar-wrapper">

                <div
                    class="chart-bar"
                    style="height: ${percentage}%"
                    title="${completed} of ${total} habits completed"
                ></div>

            </div>

            <span class="chart-label">
                ${day.label}
            </span>

        `;

        weeklyChart.appendChild(dayElement);

    });

}


// ==========================================
// ADD NEW HABIT
// ==========================================

function addHabit() {

    const habitName = habitInput.value.trim();

    message.textContent = "";


    // Empty input validation
    if (habitName === "") {

        message.textContent = "Please enter a habit name.";

        habitInput.focus();

        return;
    }


    // Duplicate habit validation
    const alreadyExists = habits.some(function(habit) {

        return habit.name.toLowerCase() === habitName.toLowerCase();

    });

    if (alreadyExists) {

        message.textContent = "This habit already exists!";

        return;
    }


    // Create new habit
    const newHabit = {

        id: Date.now(),

        name: habitName,

        emoji: selectedEmoji,

        completedDates: []

    };


    habits.push(newHabit);

    saveHabits();

    renderHabits();


    // Reset input
    habitInput.value = "";

    message.textContent = "";

}


// Add button event
addButton.addEventListener("click", addHabit);


// Add habit using Enter key
habitInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        addHabit();
    }

});


// ==========================================
// EMOJI SELECTION
// ==========================================

emojiButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        emojiButtons.forEach(function(btn) {

            btn.classList.remove("selected");

        });

        button.classList.add("selected");

        selectedEmoji = button.dataset.emoji;

    });

});


// ==========================================
// HABIT FILTERS
// ==========================================

filterButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        currentFilter = button.dataset.filter;


        // Update active filter button
        filterButtons.forEach(function(btn) {

            const isActive = btn === button;

            btn.classList.toggle("active", isActive);

            btn.setAttribute("aria-pressed", isActive);

        });


        // Render filtered habits
        renderHabits();

    });

});


// ==========================================
// COMPLETE AND DELETE HABITS
// ==========================================

habitList.addEventListener("click", function(event) {

    const button = event.target.closest("button");

    if (!button || !habitList.contains(button)) {
        return;
    }

    const id = Number(button.dataset.id);

    if (!id) {
        return;
    }


    // Complete or undo habit
    if (button.classList.contains("complete-button")) {

        const habit = habits.find(function(item) {
            return item.id === id;
        });

        if (habit) {

            if (habit.completedDates.includes(today)) {

                // Undo completion
                habit.completedDates = habit.completedDates.filter(
                    function(date) {
                        return date !== today;
                    }
                );

            } else {

                // Mark as completed
                habit.completedDates.push(today);

            }

            saveHabits();

            renderHabits();

        }

    }


    // Delete habit
    if (button.classList.contains("delete-button")) {

        const confirmDelete = confirm(
            "Are you sure you want to delete this habit?"
        );

        if (confirmDelete) {

            habits = habits.filter(function(habit) {
                return habit.id !== id;
            });

            saveHabits();

            renderHabits();

        }

    }

});


// ==========================================
// DAILY MOTIVATIONAL QUOTE API
// ==========================================

async function loadQuote() {

    quoteText.textContent = "Loading quote...";

    quoteAuthor.textContent = "";

    try {

        const response = await fetch(
            "https://dummyjson.com/quotes/random"
        );

        if (!response.ok) {
            throw new Error("Could not fetch quote");
        }

        const data = await response.json();

        quoteText.textContent = `"${data.quote}"`;

        quoteAuthor.textContent = "- " + data.author;

    } catch (error) {

        console.log("Could not fetch daily quote.");

        // Fallback quotes
        const quotes = [

            {
                quote: "Small steps every day lead to big results.",
                author: "Unknown"
            },

            {
                quote: "Success is the sum of small efforts repeated daily.",
                author: "Robert Collier"
            },

            {
                quote: "Great things are done by a series of small things brought together.",
                author: "Vincent van Gogh"
            },

            {
                quote: "The secret of getting ahead is getting started.",
                author: "Mark Twain"
            }

        ];


        const randomQuote =
            quotes[Math.floor(Math.random() * quotes.length)];

        quoteText.textContent = `"${randomQuote.quote}"`;

        quoteAuthor.textContent = "- " + randomQuote.author;

    }

}


// ==========================================
// INITIAL SETUP
// ==========================================

renderHabits();

loadQuote();
