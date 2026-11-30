/* STUDY OS — WORKSPACE NAVIGATION */
(function () {
    "use strict";

    const dashboardMain = document.querySelector("#appContainer main");
    const workspacePages = document.getElementById("workspacePages");
    const pageSections = document.querySelectorAll("[data-workspace-page]");
    const headerLabel = document.querySelector(".greeting p");
    const headerTitle = document.getElementById("userGreeting");
    const headerDescription = document.querySelector(".greeting span");

    if (!dashboardMain || !workspacePages || !pageSections.length) {
        console.error("Study OS navigation could not start: required HTML sections are missing.");
        return;
    }

    const pageHeaders = {
        planner: {
            label: "YOUR STUDY PLAN",
            title: "Study Planner",
            description: "Plan your sessions and stay on top of your subjects."
        },
        "practice-study": {
            label: "LEARN AND PREPARE",
            title: "Practice & Study",
            description: "Choose how you want to learn or test your preparation."
        },
        "quiz-centre": {
            label: "TEST YOUR KNOWLEDGE",
            title: "Quiz Centre",
            description: "Build confidence through regular practice."
        },
        "my-notes": {
            label: "YOUR STUDY MATERIAL",
            title: "My Notes",
            description: "Keep your important notes organised and easy to find."
        },
        "jamb-guide": {
            label: "ADMISSION SUPPORT",
            title: "JAMB Guide",
            description: "Get guidance for registration, examinations and admission."
        },
        account: {
            label: "PERSONAL SETTINGS",
            title: "Account Centre",
            description: "Review your profile and saved information."
        }
    };

    const validPages = new Set(Object.keys(pageHeaders));

    function setHeader(label, title, description) {
        if (headerLabel) headerLabel.textContent = label;
        if (headerTitle) headerTitle.textContent = title;
        if (headerDescription) headerDescription.textContent = description;
    }

    function restoreDashboardHeader() {
        let firstName = "there";

        try {
            const profile = JSON.parse(
                localStorage.getItem("studyOSProfile") || "{}"
            );

            if (profile.fullName) {
                firstName = profile.fullName.trim().split(/\s+/)[0];
            }
        } catch (error) {
            console.warn("Dashboard greeting could not be restored:", error);
        }

        setHeader(
            "WELCOME BACK",
            `Welcome, ${firstName}`,
            "Ready to make progress today?"
        );
    }

    function showDashboard() {
        dashboardMain.hidden = false;
        workspacePages.hidden = true;

        pageSections.forEach(section => {
            section.hidden = true;
        });

        restoreDashboardHeader();

        document.querySelectorAll(".sidebar-link, .nav-item").forEach(link => {
            link.classList.toggle(
                "active",
                link.dataset.page === "home"
            );
        });
    }

    function openWorkspacePage(pageName) {
        if (!validPages.has(pageName)) return;

        dashboardMain.hidden = true;
        workspacePages.hidden = false;

        pageSections.forEach(section => {
            section.hidden = section.dataset.workspacePage !== pageName;
        });

        const header = pageHeaders[pageName];

        setHeader(
            header.label,
            header.title,
            header.description
        );

        const activeSection = document.querySelector(
            `[data-workspace-page="${pageName}"]`
        );

        const localHeading = activeSection &&
            activeSection.querySelector(".workspace-page-heading");

        if (localHeading) localHeading.hidden = true;

        document.querySelectorAll(".sidebar-link, .nav-item").forEach(link => {
            link.classList.toggle(
                "active",
                link.dataset.page === pageName
            );
        });

        if (
            pageName === "account" &&
            typeof window.renderStudyOSAccount === "function"
        ) {
            window.renderStudyOSAccount();
        }

        if (window.lucide) {
            window.lucide.createIcons();
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    document.addEventListener("click", function (event) {
        const target = event.target;

        if (!(target instanceof Element)) return;

        const backButton = target.closest("[data-back-home]");

        if (backButton) {
            showDashboard();
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        const feature = target.closest("[data-open-page]");

        if (feature) {
            openWorkspacePage(feature.dataset.openPage);
            return;
        }

        const pageLink = target.closest("[data-page]");

        if (pageLink && pageLink.dataset.page === "home") {
            event.preventDefault();
            showDashboard();
        } else if (
            pageLink &&
            validPages.has(pageLink.dataset.page)
        ) {
            event.preventDefault();
            openWorkspacePage(pageLink.dataset.page);
        }
    });

    document.addEventListener("keydown", function (event) {
        if (
            (event.key === "Enter" || event.key === " ") &&
            event.target instanceof Element &&
            event.target.matches("[data-open-page]")
        ) {
            event.preventDefault();
            openWorkspacePage(event.target.dataset.openPage);
        }
    });

    const accountButton = document.getElementById("openAccount");

    if (accountButton) {
        accountButton.addEventListener("click", () => {
            openWorkspacePage("account");
        });
    }
})();