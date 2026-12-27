// Programme buttons and course sections
const courseButtons = document.querySelectorAll(
    ".course-card button[data-course]"
);

const courseSections = document.querySelectorAll(
    ".course-details"
);

// Language buttons and language sections
const languageButtons = document.querySelectorAll(
    ".language-menu button[data-language]"
);

const languageSections = document.querySelectorAll(
    ".language-details"
);

// Show selected programme
courseButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        const courseId = button.dataset.course;
        const selectedSection = document.getElementById(courseId);

        // Hide all course sections
        courseSections.forEach(function(section) {
            section.hidden = true;
        });

        // Reset all programme buttons
        courseButtons.forEach(function(item) {
            item.classList.remove("active");
            item.setAttribute("aria-expanded", "false");
        });

        // Reset language menu when switching programmes
        languageSections.forEach(function(section) {
            section.hidden = true;
        });

        languageButtons.forEach(function(item) {
            item.classList.remove("active");
            item.setAttribute("aria-pressed", "false");
        });

        // Display the selected programme
        if (selectedSection) {
            selectedSection.hidden = false;
            button.classList.add("active");
            button.setAttribute("aria-expanded", "true");

            selectedSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });

    button.setAttribute("aria-expanded", "false");
});

// Show selected language
languageButtons.forEach(function(button) {
    button.addEventListener("click",function() {
        const languageId = button.dataset.language;
        const selectedLanguage = document.getElementById(languageId);

        // Hide all language sections
        languageSections.forEach(function(section) {
            section.hidden = true;
        });

        // Reset all language buttons
        languageButtons.forEach(function(item) {
            item.classList.remove("active");
            item.setAttribute("aria-pressed", "false");
        });

        // Display selected language and teachers
        if (selectedLanguage) {
            selectedLanguage.hidden = false;
            button.classList.add("active");
            button.setAttribute("aria-pressed", "true");
        }
    });

    button.setAttribute("aria-pressed", "false");
});