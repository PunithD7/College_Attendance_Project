function openImage(image) {
    const modal = document.getElementById("imageModal");
    const largeImage = document.getElementById("largeImage");
    const caption = document.getElementById("imageCaption");

    modal.style.display = "flex";

    largeImage.src = image.src;
    largeImage.alt = image.alt;

    caption.textContent = image.alt;

    // Prevent background scrolling
    document.body.style.overflow = "hidden";
}

function closeImage() {
    document.getElementById("imageModal").style.display = "none";

    // Restore background scrolling
    document.body.style.overflow = "auto";
}

// Clicking the enlarged image should not close the popup
document.getElementById("largeImage").addEventListener("click", function(event) {
    event.stopPropagation();
});

// Close popup using the Escape key
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeImage();
    }
});