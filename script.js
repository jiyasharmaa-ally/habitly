
// Default habits
const defaultHabits = [
    {
        id: 1,
        name: "Read 10 pages",
        emoji: "📚",
        completedDates: []
    },
    {
        id: 2,
        name: "Drink water",
        emoji: "💧",
        completedDates: []
    },
    {
        id: 3,
        name: "Exercise",
        emoji: "🏃",
        completedDates: []
    },
    {
        id: 4,
        name: "Meditate",
        emoji: "🧘",
        completedDates: []
    },
    {
        id: 5,
        name: "Write journal",
        emoji: "✍️",
        completedDates: []
    }
];

// Get today's date
const today = new Date().toLocaleDateString("en-CA");

// Select HTML elements
const habitList = document.getElementById("habit-list");
const habitInput = document.getElementById("habit-input");
const addButton = document.getElementById("add-button");
const formMessage = document.getElementById("form-message");

const doneCount = document.getElementById("done-count");
const totalCount = document.getElementById("total-count");
const leftCount = document.getElementById("left-count");

const emojiButtons = document.querySelectorAll(".emoji-picker button");

const quoteText = document.getElementById("quote-text");
const quoteAuthor = document.getElementById("quote-author");

// Selected emoji
let selectedEmoji = "⭐";

// Load habits from localStorage
let habits = defaultHabits;

try {
    const savedHabits = localStorage.getItem("habitly-habits");

    if (savedHabits !== null) {
        const parsedHabits = JSON.parse(savedHabits);

        if (Array.isArray(parsedHabits)) {
            habits = parsedHabits;
        }
    }
} catch (error) {
    console.log("Could not load saved habits.");
}

// Save habits
function saveHabits() {
    try {
        localStorage.setItem("habitly-habits", JSON.stringify(habits));
    } catch (error) {
        console.log("Could not save habits.");
    }
}

// Create a habit card
function createHabitCard(habit) {
    const isCompleted = habit.completedDates.includes(today);

    const card = document.createElement("div");
    card.className = isCompleted
        ? "habit-card completed"
        : "habit-card";

    card.innerHTML = `
        <div class="habit-info">
            <span class="habit-emoji">${habit.emoji}</span>

            <div>
                <h3>${escapeHTML(habit.name)}</h3>
                <p>${isCompleted ? "Completed today" : "Keep going!"}</p>
            </div>
        </div>

        <div class="habit-actions">
            <button class="complete-button" data-id="${habit.id}">
                ${isCompleted ? "Completed ✓" : "Complete"}
            </button>

            <button class="delete-button" data-id="${habit.id}">
                Delete
            </button>
        </div>
    `;

    return card;
}

// Prevent HTML from being entered as a habit name
function escapeHTML(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Render all habits
function renderHabits() {
    habitList.innerHTML = "";

    if (habits.length === 0) {
        habitList.innerHTML = `
            <div class="empty-state">
                <h3>No habits yet!</h3>
                <p>Add your first habit and start building a routine.</p>
            </div>
        `;
    } else {
        habits.forEach(function(habit) {
            const card = createHabitCard(habit);
            habitList.appendChild(card);
        });
    }

    updateSummary();
}

// Update summary numbers
function updateSummary() {
    const completed = habits.filter(function(habit) {
        return habit.completedDates.includes(today);
    }).length;

    const total = habits.length;
    const remaining = total - completed;

    doneCount.textContent = completed;
    totalCount.textContent = total;
    leftCount.textContent = remaining;
}

// Add a new habit
function addHabit() {
    const habitName = habitInput.value.trim();

    formMessage.textContent = "";

    if (habitName === "") {
        formMessage.textContent = "Please enter a habit name.";
        return;
    }

    const alreadyExists = habits.some(function(habit) {
        return habit.name.toLowerCase() === habitName.toLowerCase();
    });

    if (alreadyExists) {
        formMessage.textContent = "This habit already exists!";
        return;
    }

    const newHabit = {
        id: Date.now(),
        name: habitName,
        emoji: selectedEmoji,
        completedDates: []
    };

    habits.push(newHabit);

    saveHabits();
    renderHabits();

    habitInput.value = "";
    formMessage.textContent = "";
}

// Add button click
addButton.addEventListener("click", addHabit);

// Add habit using Enter key
habitInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        addHabit();
    }
});

// Emoji picker
emojiButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        emojiButtons.forEach(function(btn) {
            btn.classList.remove("selected");
        });

        button.classList.add("selected");
        selectedEmoji = button.dataset.emoji;
    });
});

// Complete and delete habits
habitList.addEventListener("click", function(event) {
    const id = Number(event.target.dataset.id);

    if (!id) {
        return;
    }

    // Complete button
    if (event.target.classList.contains("complete-button")) {
        const habit = habits.find(function(item) {
            return item.id === id;
        });

        if (habit) {
            if (habit.completedDates.includes(today)) {
                habit.completedDates = habit.completedDates.filter(function(date) {
                    return date !== today;
                });
            } else {
                habit.completedDates.push(today);
            }

            saveHabits();
            renderHabits();
        }
    }

    // Delete button
    if (event.target.classList.contains("delete-button")) {
        const confirmDelete = confirm("Are you sure you want to delete this habit?");

        if (confirmDelete) {
            habits = habits.filter(function(habit) {
                return habit.id !== id;
            });

            saveHabits();
            renderHabits();
        }
    }
});

// Fetch daily quote
async function loadQuote() {
    quoteText.textContent = "Loading quote...";
    quoteAuthor.textContent = "";

    try {
        const response = await fetch("https://dummyjson.com/quotes/random");

        if (!response.ok) {
            throw new Error("Could not fetch quote");
        }

        const data = await response.json();

        quoteText.textContent = `"${data.quote}"`;
        quoteAuthor.textContent = "- " + data.author;

    } catch (error) {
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
            }
        ];

        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

        quoteText.textContent = `"${randomQuote.quote}"`;
        quoteAuthor.textContent = "- " + randomQuote.author;
    }
}

// Initial rendering
renderHabits();
loadQuote();
