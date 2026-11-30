// STUDY TIMER

let startTime = null;
let timerInterval = null;
let elapsedSeconds = 0;
let isRunning = false;


/* =====================================
   SAFE STORAGE SYSTEM
===================================== */

function getStoredItem(key) {
    try {
        return window.localStorage.getItem(key);
    } catch (error) {
        console.warn("Storage unavailable:", error);
        return null;
    }
}

function setStoredItem(key, value) {
    try {
        window.localStorage.setItem(key, value);
        return true;
    } catch (error) {
        console.warn("Storage unavailable:", error);
        return false;
    }
}


/* =====================================
   STUDY HISTORY STORAGE SYSTEM
===================================== */

// GET SAVED STUDY HISTORY

function getStudyHistory() {

    try {

        const savedHistory =
            getStoredItem("studyHistory");

        const history = savedHistory
            ? JSON.parse(savedHistory)
            : [];

        return Array.isArray(history) ? history : [];

    } catch (error) {

        console.warn(
            "Unable to retrieve study history:",
            error
        );

        return [];

    }

}


// SAVE STUDY HISTORY

function saveStudyHistory(history) {

    return setStoredItem(
        "studyHistory",
        JSON.stringify(history)
    );

}


function recordStudySession(start, end) {

    const duration = Math.floor(
        (end - start) / 1000
    );

    // Ignore invalid sessions
    if (duration <= 0) return;

    const history = getStudyHistory();

    const session = {
        id: Date.now(),
        date: new Date(start).toLocaleDateString(),
        startTime: new Date(start).toLocaleTimeString(),
        endTime: new Date(end).toLocaleTimeString(),
        duration: duration
    };

    history.push(session);

    saveStudyHistory(history);

}


// DAILY STUDY TARGET

let dailyTargetHours =
    Number(getStoredItem("dailyTargetHours")) || 3;
    
// FORMAT STUDY TIME


function formatTime(seconds) {

    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor(
        (seconds % 3600) / 60
    );

    const remainingSeconds = Math.floor(seconds % 60);

    return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(remainingSeconds).padStart(2, "0")}s`;
}


// UPDATE TIMER DISPLAY


function updateTimerDisplay() {

    let currentSeconds = elapsedSeconds;

    if (isRunning) {
        currentSeconds += Math.floor(
            (Date.now() - startTime) / 1000
        );
    }

    // UPDATE STUDY TIME

    document.getElementById("studyTime").textContent =
        formatTime(currentSeconds);


    // CALCULATE DAILY PROGRESS

    const targetSeconds = dailyTargetHours * 3600;

    const progress = Math.min(
        currentSeconds / targetSeconds,
        1
    );

    const percentage = Math.round(progress * 100);


    // UPDATE PERCENTAGE

    document.getElementById("ringPercent").textContent =
        percentage + "%";

    document.getElementById("studyPercentage").textContent =
        percentage + "% completed";


    // UPDATE CIRCULAR RING

    const circumference = 314;

    const offset = circumference -
        (progress * circumference);

    document.querySelector(".ring-progress").style.strokeDashoffset =
        offset;
}



// START STUDYING

function startTimer() {
    if (isRunning) return;

    startTime = Date.now();
    isRunning = true;

    document.querySelector(".start-study-btn").textContent =
        "■ Stop Studying";

    timerInterval = setInterval(updateTimerDisplay, 1000);
}


// STOP STUDYING


function stopTimer() {
    if (!isRunning) return;

    const endTime = Date.now();

    elapsedSeconds += Math.floor(
        (endTime - startTime) / 1000
    );

    // RECORD COMPLETED SESSION
    recordStudySession(startTime, endTime);

    isRunning = false;

    clearInterval(timerInterval);

    document.querySelector(".start-study-btn").textContent =
        "▶ Start Studying";

    updateTimerDisplay();
}


/* =====================================
   DISPLAY ORGANIZED STUDY HISTORY
===================================== */

function displayStudyHistory() {

    const historyList =
        document.getElementById("historyList");

    const history = getStudyHistory();

    historyList.innerHTML = "";

    if (history.length === 0) {

        historyList.textContent =
            "No study sessions recorded yet.";

        return;
    }

    // GROUP SESSIONS BY DATE

    const groupedHistory = {};

    history.forEach(session => {

        if (!groupedHistory[session.date]) {
            groupedHistory[session.date] = [];
        }

        groupedHistory[session.date].push(session);

    });


    // SORT DATES

    const sortedDates = Object.keys(groupedHistory)
        .sort((a, b) => {

            const latestA = Math.max(
                ...groupedHistory[a].map(s => s.id)
            );

            const latestB = Math.max(
                ...groupedHistory[b].map(s => s.id)
            );

            return latestB - latestA;

        });


    // DISPLAY DATE GROUPS

    sortedDates.forEach(date => {

        const sessions = groupedHistory[date];

        const dailyTotal = sessions.reduce(
            (total, session) =>
                total + Number(session.duration || 0),
            0
        );

        const dateGroup = document.createElement("div");

        dateGroup.className = "history-date-group";

        const dateHeader = document.createElement("div");

        dateHeader.className = "history-date-header";

        const dateTitle = document.createElement("h4");

        dateTitle.textContent = date;

        const totalTime = document.createElement("span");

        totalTime.textContent = formatTime(dailyTotal);

        dateHeader.appendChild(dateTitle);
        dateHeader.appendChild(totalTime);

        dateGroup.appendChild(dateHeader);


        // SORT INDIVIDUAL SESSIONS

        sessions.sort((a, b) => b.id - a.id);


        sessions.forEach(session => {

            const sessionItem =
                document.createElement("div");

            sessionItem.className = "history-session";

            const sessionInfo =
                document.createElement("div");

            sessionInfo.className = "history-session-info";

            const sessionName =
                document.createElement("h5");

            sessionName.textContent = "Study Session";

            const sessionTime =
                document.createElement("p");

            sessionTime.textContent =
                `${session.startTime} - ${session.endTime}`;

            const sessionDuration =
                document.createElement("strong");

            sessionDuration.textContent =
                formatTime(session.duration);

            const deleteButton =
                document.createElement("button");

            deleteButton.textContent = "Delete";

            deleteButton.className = "delete-session-btn";

            deleteButton.dataset.sessionId = session.id;

            sessionInfo.appendChild(sessionName);
            sessionInfo.appendChild(sessionTime);

            sessionItem.appendChild(sessionInfo);
            sessionItem.appendChild(sessionDuration);
            sessionItem.appendChild(deleteButton);

            dateGroup.appendChild(sessionItem);

        });

        historyList.appendChild(dateGroup);

    });

}


/* =====================================
   DELETE STUDY SESSION
===================================== */


/* =====================================
   CUSTOM DELETE CONFIRMATION
===================================== */

const deleteConfirmModal =
    document.getElementById("deleteConfirmModal");

const cancelDelete =
    document.getElementById("cancelDelete");

const confirmDelete =
    document.getElementById("confirmDelete");

let pendingSessionId = null;


// OPEN CONFIRMATION MODAL

document.getElementById("historyList")
    .addEventListener("click", function(event) {

        if (!event.target.classList.contains(
            "delete-session-btn"
        )) return;

        pendingSessionId =
            event.target.dataset.sessionId;

        deleteConfirmModal.style.display = "flex";

    });


// CANCEL DELETION

cancelDelete.addEventListener("click", function() {

    pendingSessionId = null;

    deleteConfirmModal.style.display = "none";

});


// CONFIRM DELETION

confirmDelete.addEventListener("click", function() {

    if (pendingSessionId === null) return;

    let history = getStudyHistory();

    history = history.filter(session =>
        String(session.id) !== String(pendingSessionId)
    );

    const saved = saveStudyHistory(history);

    if (!saved) {

        alert("Unable to delete session. Please try again.");

        return;

    }

    pendingSessionId = null;

    deleteConfirmModal.style.display = "none";

    displayStudyHistory();

});


// CLOSE WHEN CLICKING OUTSIDE

deleteConfirmModal.addEventListener("click", function(event) {

    if (event.target === deleteConfirmModal) {

        pendingSessionId = null;

        deleteConfirmModal.style.display = "none";

    }

});


// CONNECT START/STOP BUTTON

const startButton = document.querySelector(".start-study-btn");

if (startButton) {
    startButton.addEventListener("click", function () {

        if (isRunning) {
            stopTimer();
        } else {
            startTimer();
        }

    });
} else {
    console.error("Start Study button not found in HTML.");
}
// ROTARY DAILY TARGET PICKER

const targetModal = document.getElementById("targetModal");

const hoursDial = document.getElementById("hoursDial");
const minutesDial = document.getElementById("minutesDial");

let selectedHours = 3;
let selectedMinutes = 0;


// FORMAT NUMBERS

function padNumber(number) {
    return String(number).padStart(2, "0");
}


// CREATE ROTARY DIAL

function createDial(svg, max, getValue, setValue) {

    const C = 80;
    const R = 62;

    svg.innerHTML = `
        <circle class="track" cx="80" cy="80" r="62"/>

        <circle
            class="arc"
            cx="80"
            cy="80"
            r="62"
            pathLength="100"
            transform="rotate(-90 80 80)"
        />

        <circle class="knob" r="11"/>

        <text class="num" x="80" y="82"></text>
    `;

    const arc = svg.querySelector(".arc");
    const knob = svg.querySelector(".knob");
    const number = svg.querySelector(".num");


    // DRAW DIAL

    function draw() {

        const value = getValue();

        const angle = value / max * 360;

        const radians =
            (angle - 90) * Math.PI / 180;

        const x = C + R * Math.cos(radians);
        const y = C + R * Math.sin(radians);

        knob.setAttribute("cx", x);
        knob.setAttribute("cy", y);

        arc.setAttribute(
            "stroke-dasharray",
            `${value / max * 100} 100`
        );

        number.textContent = padNumber(value);

        svg.setAttribute("aria-valuenow", value);

    }


    // GET VALUE FROM TOUCH POSITION

    function getValueFromPoint(event) {

        const rect = svg.getBoundingClientRect();

        const dx =
            event.clientX - (rect.left + rect.width / 2);

        const dy =
            event.clientY - (rect.top + rect.height / 2);

        let angle =
            Math.atan2(dx, -dy) * 180 / Math.PI;

        if (angle < 0) {
            angle += 360;
        }

        const value =
            Math.round(angle / 360 * max) % max;

        setValue(value);

    }


    // TOUCH AND MOUSE CONTROLS

    let isDragging = false;

    svg.addEventListener("pointerdown", function(event) {

        event.preventDefault();

        isDragging = true;

        svg.setPointerCapture(event.pointerId);

        getValueFromPoint(event);

    });


    svg.addEventListener("pointermove", function(event) {

        if (!isDragging) return;

        getValueFromPoint(event);

    });


    svg.addEventListener("pointerup", function() {

        isDragging = false;

    });


    svg.addEventListener("pointercancel", function() {

        isDragging = false;

    });


    // KEYBOARD CONTROLS

    svg.addEventListener("keydown", function(event) {

        let change = 0;

        if (
            event.key === "ArrowUp" ||
            event.key === "ArrowRight"
        ) {
            change = 1;
        }

        if (
            event.key === "ArrowDown" ||
            event.key === "ArrowLeft"
        ) {
            change = -1;
        }

        if (change !== 0) {

            event.preventDefault();

            setValue(
                (getValue() + change + max) % max
            );

        }

    });


    // MOUSE WHEEL CONTROL

    svg.addEventListener("wheel", function(event) {

        event.preventDefault();

        const change = event.deltaY < 0 ? 1 : -1;

        setValue(
            (getValue() + change + max) % max
        );

    }, { passive: false });


    return draw;

}


// UPDATE BOTH DIALS

let drawHours;
let drawMinutes;

function updateDialDisplay() {

    drawHours();
    drawMinutes();

}


// CREATE HOURS DIAL

drawHours = createDial(
    hoursDial,
    24,

    function() {
        return selectedHours;
    },

    function(value) {

        selectedHours = value;

        updateDialDisplay();

    }
);


// CREATE MINUTES DIAL

drawMinutes = createDial(
    minutesDial,
    60,

    function() {
        return selectedMinutes;
    },

    function(value) {

        selectedMinutes = value;

        updateDialDisplay();

    }
);


// OPEN TARGET MODAL

document.getElementById("openTargetModal")
    .addEventListener("click", function() {

        const totalMinutes =
            Math.round(dailyTargetHours * 60);

        selectedHours = Math.min(
            23,
            Math.floor(totalMinutes / 60)
        );

        selectedMinutes = Math.min(
            59,
            totalMinutes - selectedHours * 60
        );

        targetModal.style.display = "flex";

        updateDialDisplay();

    });


// CANCEL

document.getElementById("cancelTarget")
    .addEventListener("click", function() {

        targetModal.style.display = "none";

    });


// SAVE TARGET

document.getElementById("saveTarget")
    .addEventListener("click", function() {

        const totalMinutes =
            selectedHours * 60 + selectedMinutes;

        if (totalMinutes === 0) {

            alert("Your daily target must be greater than zero.");

            return;

        }

        dailyTargetHours = totalMinutes / 60;

        setStoredItem(
    "dailyTargetHours",
    dailyTargetHours
);

        document.getElementById("dailyTarget").textContent =
            `${selectedHours}h ${padNumber(selectedMinutes)}m`;

        updateTimerDisplay();

        targetModal.style.display = "none";

    });


// LOAD SAVED TARGET

const savedTotalMinutes =
    Math.round(dailyTargetHours * 60);

const savedHours = Math.min(
    23,
    Math.floor(savedTotalMinutes / 60)
);

const savedMinutes = Math.min(
    59,
    savedTotalMinutes - savedHours * 60
);

document.getElementById("dailyTarget").textContent =
    `${savedHours}h ${padNumber(savedMinutes)}m`;

updateDialDisplay();

updateTimerDisplay();


/* =====================================
   DESKTOP SIDEBAR TOGGLE
===================================== */
const sidebarToggle = document.getElementById("sidebarToggle");

if (sidebarToggle) {
    sidebarToggle.addEventListener("click", function () {

        document.body.classList.toggle("sidebar-collapsed");

        const isCollapsed = document.body.classList.contains("sidebar-collapsed");

        sidebarToggle.setAttribute(
            "aria-label",
            isCollapsed ? "Expand sidebar" : "Collapse sidebar"
        );

    });
}


/* =====================================
   OVERALL STUDY PROGRESS
===================================== */

function updateOverallProgress() {

    // Get saved study tasks
    let tasks = [];

    const savedTasks = getStoredItem("studyTasks");

    try {
        tasks = savedTasks ? JSON.parse(savedTasks) : [];

        if (!Array.isArray(tasks)) {
            tasks = [];
        }

    } catch (error) {
        tasks = [];
        console.warn("Invalid study task data:", error);
    }

    // Count total and completed tasks
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(task =>
        task.completed === true ||
        task.status === "completed"
    ).length;

    // Calculate percentage
    const percentage = totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);

    // Get HTML elements
    const progressPercent = document.getElementById(
        "overallProgressPercent"
    );

    const progressFill = document.getElementById(
        "overallProgressFill"
    );

    const progressText = document.getElementById(
        "overallProgressText"
    );

    // Update dashboard
    if (progressPercent) {
        progressPercent.textContent = percentage + "%";
    }

    if (progressFill) {
        progressFill.style.width = percentage + "%";
    }

    if (progressText) {
        progressText.textContent = totalTasks === 0
            ? "No study tasks planned yet"
            : `${completedTasks} of ${totalTasks} tasks completed`;
    }
}

// Run when page loads
updateOverallProgress();

console.log("STUDY OS HTML CHECK:", {
    startButton: !!document.querySelector(".start-study-btn"),
    hoursDial: !!document.getElementById("hoursDial"),
    minutesDial: !!document.getElementById("minutesDial"),
    targetButton: !!document.getElementById("openTargetModal"),
    sidebar: !!document.getElementById("sidebarToggle")
});

    // STUDY HISTORY MODAL

const historyModal = document.getElementById("historyModal");
const openHistory = document.getElementById("openHistory");
const closeHistory = document.getElementById("closeHistory");

if (openHistory && historyModal) {
    openHistory.addEventListener("click", () => {

        displayStudyHistory();

        historyModal.style.display = "flex";

    });
}

if (closeHistory && historyModal) {
    closeHistory.addEventListener("click", () => {
        historyModal.style.display = "none";
    });
}

if (historyModal) {
    historyModal.addEventListener("click", (event) => {
        if (event.target === historyModal) {
            historyModal.style.display = "none";
        }
    });
}

// RENDER LUCIDE ICONS

if (window.lucide) {
    lucide.createIcons();
}

/* =========================================
   STUDY OS — INTRODUCTION & ONBOARDING
========================================= */

(function () {

    "use strict";

    /* SAFE STORAGE */

    function onboardingGet(key) {
        try {
            return localStorage.getItem(key);
        } catch (error) {
            console.warn("Storage unavailable:", error);
            return null;
        }
    }

    function onboardingSave(key, value) {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (error) {
            console.warn("Could not save data:", error);
            return false;
        }
    }


    /* ELEMENTS */

    const introScreen = document.getElementById("introScreen");
    const onboardingScreen = document.getElementById("onboardingScreen");
    const appContainer = document.getElementById("appContainer");

    const introSlides = document.querySelectorAll(".intro-slide");
    const introDots = document.querySelectorAll(".intro-dot");

    const skipIntro = document.getElementById("skipIntro");
    const nextIntro = document.getElementById("nextIntro");

    const onboardingSteps = document.querySelectorAll(".onboarding-step");

    const nextOnboarding = document.getElementById("nextOnboarding");
    const previousOnboarding = document.getElementById("previousOnboarding");
    const finishOnboarding = document.getElementById("finishOnboarding");

    const stepText = document.getElementById("onboardingStepText");
    const progressFill = document.getElementById("onboardingProgressFill");


    /* STATE */

    let currentSlide = 0;
    let currentStep = 1;

    const totalSlides = introSlides.length;
    const totalSteps = 6;


    /* SCREEN MANAGEMENT */

    function showScreen(screen) {

        introScreen.hidden = screen !== "intro";
        onboardingScreen.hidden = screen !== "onboarding";
        appContainer.hidden = screen !== "dashboard";

    }


    /* =========================================
       INTRODUCTION SLIDES
    ========================================= */

    function showIntroSlide(index) {

        currentSlide = index;

        introSlides.forEach((slide, i) => {
            slide.classList.toggle("active", i === index);
        });

        introDots.forEach((dot, i) => {
            dot.classList.toggle("active", i === index);
        });

        nextIntro.innerHTML = index === totalSlides - 1
            ? 'Get Started <i data-lucide="arrow-right"></i>'
            : 'Next <i data-lucide="arrow-right"></i>';

        if (window.lucide) {
            lucide.createIcons();
        }

    }


    function openOnboarding() {

        showScreen("onboarding");
        showOnboardingStep(1);

    }


    nextIntro.addEventListener("click", function () {

        if (currentSlide < totalSlides - 1) {

            showIntroSlide(currentSlide + 1);

        } else {

            openOnboarding();

        }

    });


    skipIntro.addEventListener("click", openOnboarding);


    /* =========================================
       ONBOARDING NAVIGATION
    ========================================= */

    function showOnboardingStep(step) {

        currentStep = step;

        onboardingSteps.forEach(item => {

            const itemStep = item.dataset.step;

            item.classList.toggle(
                "active",
                itemStep === String(step)
            );

        });


        const isComplete = step === "complete";

        previousOnboarding.hidden = false;
        nextOnboarding.hidden = isComplete;
        finishOnboarding.hidden = !isComplete;

        previousOnboarding.hidden = step === 1;

        stepText.textContent = isComplete
            ? "SETUP COMPLETE"
            : `STEP ${step} OF ${totalSteps}`;

        progressFill.style.width = isComplete
            ? "100%"
            : `${(step / totalSteps) * 100}%`;

        if (window.lucide) {
            lucide.createIcons();
        }

    }


    function validateCurrentStep() {

        if (currentStep === 1) {

            const name = document.getElementById("candidateName").value.trim();
            const email = document.getElementById("candidateEmail");

            if (!name) {
                alert("Please enter your full name.");
                return false;
            }

            if (email.value.trim() && !email.checkValidity()) {
                alert("Please enter a valid email address.");
                email.focus();
                return false;
            }

        }

        return true;

    }


    nextOnboarding.addEventListener("click", function () {

        if (!validateCurrentStep()) return;

        if (currentStep < totalSteps) {

            showOnboardingStep(currentStep + 1);

        } else {

            generateOnboardingSummary();
            showOnboardingStep("complete");

        }

    });


    previousOnboarding.addEventListener("click", function () {

        if (currentStep === "complete") {

            showOnboardingStep(6);

        } else if (currentStep > 1) {

            showOnboardingStep(currentStep - 1);

        }

    });


    /* =========================================
       INSTITUTION SEARCH
    ========================================= */

    const institutionSearch = document.getElementById("institutionSearch");
    const institutionResults = document.getElementById("institutionSearchResults");
    const institutionCount = document.getElementById("selectedInstitutionCount");

    const institutionSuggestions = document.querySelector(".institution-suggestions");


    function updateInstitutionCount() {

        const selected = document.querySelectorAll(
            'input[name="institutions"]:checked'
        );

        institutionCount.textContent =
            `${selected.length} institution${selected.length === 1 ? "" : "s"} selected`;

    }


    function createInstitutionOption(name) {

        const label = document.createElement("label");
        label.className = "institution-option";

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.name = "institutions";
        checkbox.value = name;

        const span = document.createElement("span");
        span.textContent = name;

        label.appendChild(checkbox);
        label.appendChild(span);

        checkbox.addEventListener("change", updateInstitutionCount);

        return label;

    }


    institutionSearch.addEventListener("input", function () {

        const query = this.value.trim().toLowerCase();

        institutionResults.innerHTML = "";

        const options = institutionSuggestions.querySelectorAll(
            ".institution-option"
        );

        let matches = 0;

        options.forEach(option => {

            const text = option.textContent.toLowerCase();

            const matched = !query || text.includes(query);

            option.style.display = matched ? "flex" : "none";

            if (matched) matches++;

        });


        if (query && matches === 0) {

            const message = document.createElement("p");

            message.textContent = "No matching suggestion found.";

            message.style.color = "#AFC9ED";
            message.style.fontSize = "13px";

            const addButton = document.createElement("button");

            addButton.type = "button";
            addButton.textContent = `Add "${this.value.trim()}"`;

            addButton.style.cssText =
                "padding:12px;background:#287CE0;color:white;border:0;border-radius:10px;margin-top:10px;cursor:pointer;";

            addButton.addEventListener("click", function () {

                const name = institutionSearch.value.trim();

                if (!name) return;

                const existing = Array.from(
                    document.querySelectorAll('input[name="institutions"]')
                ).some(input => input.value.toLowerCase() === name.toLowerCase());

                if (!existing) {

                    const option = createInstitutionOption(name);

                    institutionSuggestions.appendChild(option);

                    option.querySelector("input").checked = true;

                }

                institutionSearch.value = "";
                institutionResults.innerHTML = "";

                institutionSuggestions.querySelectorAll(
                    ".institution-option"
                ).forEach(option => {
                    option.style.display = "flex";
                });

                updateInstitutionCount();

            });

            institutionResults.appendChild(message);
            institutionResults.appendChild(addButton);

        }

    });


    document.querySelectorAll('input[name="institutions"]').forEach(input => {

        input.addEventListener("change", updateInstitutionCount);

    });


    /* =========================================
       PROFILE PICTURE
    ========================================= */

    function readProfilePicture() {

        return new Promise((resolve, reject) => {

            const fileInput = document.getElementById("candidatePicture");
            const file = fileInput.files[0];

            if (!file) {
                resolve("");
                return;
            }

            if (!file.type.startsWith("image/")) {
                reject(new Error("Please select a valid image."));
                return;
            }

            if (file.size > 1024 * 1024) {
                reject(new Error("Please select an image smaller than 1 MB."));
                return;
            }

            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Could not read the image."));

            reader.readAsDataURL(file);

        });

    }


    /* =========================================
       COLLECT PROFILE DATA
    ========================================= */

    async function collectProfileData() {

        const selectedInstitutions = Array.from(
            document.querySelectorAll('input[name="institutions"]:checked')
        ).map(input => input.value);


        const picture = await readProfilePicture();


        return {

            fullName: document.getElementById("candidateName").value.trim(),

            email: document.getElementById("candidateEmail").value.trim(),

            profilePicture: picture,

            examYear: document.getElementById("examYear").value,

            examType: document.getElementById("examType").value,

            examGoal: document.getElementById("examGoal").value,

            examDate: document.getElementById("examDate").value,

            courseCategory: document.getElementById("courseCategory").value,

            preferredCourse: document.getElementById("preferredCourse").value.trim(),

            institutions: selectedInstitutions,

            olevelStatus: document.getElementById("olevelStatus").value,

            olevelExam: document.getElementById("olevelExam").value,

            olevelSubjects: document.getElementById("olevelSubjects").value.trim(),

            dailyStudyTime: document.getElementById("dailyStudyTime").value || "3",

            preparationLevel: document.getElementById("preparationLevel").value,

            guidancePreference: document.getElementById("guidancePreference").value

        };

    }


    /* =========================================
       ONBOARDING SUMMARY
    ========================================= */

    function generateOnboardingSummary() {

        const name = document.getElementById("candidateName").value.trim();

        const course = document.getElementById("preferredCourse").value.trim();

        const year = document.getElementById("examYear").value;

        const summary = document.getElementById("onboardingSummary");

        summary.innerHTML = "";

        const heading = document.createElement("h3");
        heading.textContent = `Welcome, ${name}!`;

        const details = document.createElement("p");

        details.textContent =
            `Examination: ${year} UTME | Course: ${course || "Not selected"} | Daily study target: ${document.getElementById("dailyStudyTime").value || "3"} hours`;

        summary.appendChild(heading);
        summary.appendChild(details);

    }


    /* =========================================
       DASHBOARD PERSONALISATION
    ========================================= */

    function updateDashboard(profile) {

        const greeting = document.getElementById("userGreeting");

        greeting.textContent = `Welcome, ${profile.fullName.split(" ")[0]}`;

        const avatar = document.getElementById("openAccount");

        const initials = profile.fullName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join("");

        avatar.textContent = initials || "ST";


        if (profile.profilePicture) {

            avatar.style.backgroundImage = `url("${profile.profilePicture}")`;
            avatar.style.backgroundSize = "cover";
            avatar.style.backgroundPosition = "center";
            avatar.textContent = "";

        }


        const target = document.getElementById("dailyTarget");

        if (target) {
            target.textContent = `${profile.dailyStudyTime || 3} hours`;
        }


        updateExamCountdown(profile.examDate);

    }


    /* =========================================
       EXAM COUNTDOWN
    ========================================= */

    function updateExamCountdown(examDate) {

        const countdown = document.getElementById("examCountdown");
        const message = document.getElementById("examCountdownMessage");

        if (!examDate) {

            countdown.textContent = "Date not confirmed";

            message.textContent =
                "Your examination date will appear here when confirmed.";

            return;

        }


        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const exam = new Date(`${examDate}T00:00:00`);

        if (Number.isNaN(exam.getTime())) return;

        const difference = Math.ceil(
            (exam.getTime() - today.getTime()) / 86400000
        );


        if (difference > 0) {

            countdown.textContent = `${difference} DAYS TO EXAM`;

            message.textContent =
                "Keep preparing. Every study session counts.";

        } else if (difference === 0) {

            countdown.textContent = "EXAMINATION DAY";

            message.textContent = "Your examination is scheduled for today.";

        } else {

            countdown.textContent = "EXAMINATION DATE PASSED";

            message.textContent = "Your saved examination date has passed.";

        }

    }


    /* =========================================
       FINISH ONBOARDING
    ========================================= */

    finishOnboarding.addEventListener("click", async function () {

        finishOnboarding.disabled = true;
        finishOnboarding.textContent = "Setting up...";

        try {

            const profile = await collectProfileData();

            const saved = onboardingSave(
                "studyOSProfile",
                JSON.stringify(profile)
            );

            if (!saved) {
                throw new Error("Your profile could not be saved. Check your browser storage.");
            }

            onboardingSave("studyOSOnboardingComplete", "true");


            // Keep the existing daily target system in sync.

            onboardingSave(
                "dailyTargetHours",
                profile.dailyStudyTime || "3"
            );


            updateDashboard(profile);

            showScreen("dashboard");

            if (window.lucide) {
                lucide.createIcons();
            }

        } catch (error) {

            alert(error.message || "Something went wrong while saving your profile.");

            finishOnboarding.disabled = false;

            finishOnboarding.innerHTML =
                'Enter Study OS <i data-lucide="arrow-right"></i>';

            if (window.lucide) {
                lucide.createIcons();
            }

        }

    });


    /* =========================================
       RETURNING USER
    ========================================= */

    function initialiseStudyOS() {

        const completed = onboardingGet("studyOSOnboardingComplete");

        const savedProfile = onboardingGet("studyOSProfile");

        if (completed === "true" && savedProfile) {

            try {

                const profile = JSON.parse(savedProfile);

                updateDashboard(profile);

                showScreen("dashboard");

            } catch (error) {

                console.warn("Saved profile could not be loaded:", error);

                showScreen("intro");

            }

        } else {

            showScreen("intro");

            showIntroSlide(0);

        }

    }


    /* INITIALISE */

    updateInstitutionCount();

    initialiseStudyOS();

})();
