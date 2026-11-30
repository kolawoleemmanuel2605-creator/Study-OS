/* STUDY OS — ACCOUNT AND PROFILE */
(function () {
    "use strict";

    function readProfile() {
        try { return JSON.parse(localStorage.getItem("studyOSProfile") || "{}"); }
        catch (error) {
            console.warn("Could not read saved profile:", error);
            return {};
        }
    }

    function renderAccount() {
        const nameNode = document.getElementById("accountDisplayName");
        const emailNode = document.getElementById("accountDisplayEmail");
        const avatarNode = document.getElementById("accountAvatarSmall");
        const detailsNode = document.getElementById("accountDetailsList");
        if (!nameNode || !emailNode || !avatarNode || !detailsNode) return;

        const profile = readProfile();
        nameNode.textContent = profile.fullName || "Study OS User";
        emailNode.textContent = profile.email || "No email saved";

        if (typeof window.renderStudyAvatar === "function") {
            window.renderStudyAvatar(avatarNode, profile.avatarId || "student");
        }

        const fields = [
            ["Examination", profile.examType || "Not provided"],
            ["Examination year", profile.examYear || "Not provided"],
            ["Examination date", profile.examDate || "Not provided"],
            ["Department", profile.courseCategory || "Not provided"],
            ["Preferred course", profile.preferredCourse || "Not provided"],
            ["O'level status", profile.olevelStatus || "Not provided"],
            ["Daily study target", profile.dailyStudyTime ? `${profile.dailyStudyTime} hours` : "Not provided"]
        ];

        detailsNode.replaceChildren();

        fields.forEach(([label, value]) => {
            const row = document.createElement("div");
            row.className = "account-detail-row";

            const labelNode = document.createElement("span");
            labelNode.textContent = label;

            const valueNode = document.createElement("strong");
            valueNode.textContent = value;

            row.append(labelNode, valueNode);
            detailsNode.appendChild(row);
        });

        if (Array.isArray(profile.institutions) && profile.institutions.length) {
            const row = document.createElement("div");
            row.className = "account-detail-row account-institutions-row";

            const labelNode = document.createElement("span");
            labelNode.textContent = "Selected institutions";

            const valueNode = document.createElement("strong");
            valueNode.textContent = profile.institutions.join(", ");

            row.append(labelNode, valueNode);
            detailsNode.appendChild(row);
        }
    }

    window.renderStudyOSAccount = renderAccount;

    const editModal = document.getElementById("editProfileModal");
    const editForm = document.getElementById("editProfileForm");
    let editAvatarId = "student";

    function chooseAvatar(id) {
        editAvatarId = id;

        document.querySelectorAll("[data-edit-avatar-choice]").forEach(button => {
            const selected = button.dataset.editAvatarChoice === id;
            button.classList.toggle("selected", selected);
            button.setAttribute("aria-pressed", String(selected));
        });
    }

    function closeEditModal() {
        if (editModal) editModal.hidden = true;
    }

    function openEditModal() {
        const profile = readProfile();

        const fields = {
            editFullName: profile.fullName || "",
            editEmail: profile.email || "",
            editDepartment: profile.courseCategory || "",
            editCourse: profile.preferredCourse || "",
            editExamDate: profile.examDate || "",
            editDailyTarget: String(profile.dailyStudyTime || "3")
        };

        Object.entries(fields).forEach(([id, value]) => {
            const field = document.getElementById(id);
            if (field) field.value = value;
        });

        chooseAvatar(profile.avatarId || "student");

        if (editModal) editModal.hidden = false;
        if (window.lucide) window.lucide.createIcons();
    }

    const openButton = document.getElementById("openEditProfile");

    if (openButton) {
        openButton.addEventListener("click", openEditModal);
    }

    ["closeEditProfile", "cancelEditProfile"].forEach(id => {
        const button = document.getElementById(id);
        if (button) button.addEventListener("click", closeEditModal);
    });

    if (editModal) {
        editModal.addEventListener("click", event => {
            if (event.target === editModal) closeEditModal();
        });
    }

    document.querySelectorAll("[data-edit-avatar-choice]").forEach(button => {
        button.addEventListener("click", () => {
            chooseAvatar(button.dataset.editAvatarChoice);
        });
    });

    if (editForm) {
        editForm.addEventListener("submit", event => {
            event.preventDefault();

            const profile = readProfile();

            profile.fullName = document.getElementById("editFullName").value.trim();
            profile.email = document.getElementById("editEmail").value.trim();
            profile.avatarId = editAvatarId;
            profile.courseCategory = document.getElementById("editDepartment").value;
            profile.preferredCourse = document.getElementById("editCourse").value.trim();
            profile.examDate = document.getElementById("editExamDate").value;
            profile.dailyStudyTime = document.getElementById("editDailyTarget").value || "3";

            if (!profile.fullName) {
                alert("Please enter your full name.");
                return;
            }

            let saved = false;

            try {
                localStorage.setItem("studyOSProfile", JSON.stringify(profile));
                saved = true;
            } catch (error) {
                console.warn("Profile could not be saved:", error);
            }

            if (!saved) {
                alert("Your changes could not be saved. Please check browser storage.");
                return;
            }

            renderAccount();

            window.dispatchEvent(
                new CustomEvent("studyos:profile-updated", { detail: profile })
            );

            closeEditModal();
        });
    }
})();