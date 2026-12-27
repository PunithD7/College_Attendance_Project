function showCourse(courseId) {
    // Hide all course sections
    const sections = document.querySelectorAll(".course-section");

    sections.forEach(function(section) {
        section.style.display = "none";
    });

    // Display the selected course
    document.getElementById(courseId).style.display = "block";
}