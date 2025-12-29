
// G:\backup\ref-images-app\public\script.js
document.addEventListener("DOMContentLoaded", () => {
    loadProjects();
    loadMedia();
});

function loadProjects() {
    let savedProject = localStorage.getItem("currentProject") || "Default Project";
    let selector = document.getElementById("projectSelector");
    selector.innerHTML = `<option value="${savedProject}" selected>${savedProject}</option>`;
}

function changeProject() {
    let selectedProject = document.getElementById("projectSelector").value;
    localStorage.setItem("currentProject", selectedProject);
    location.reload();
}

function createNewProject() {
    let title = prompt("Enter new project title:");
    if (title) {
        localStorage.setItem("currentProject", title);
        location.reload();
    }
}

function deleteProject() {
    let selectedProject = document.getElementById("projectSelector").value;
    if (confirm(`Are you sure you want to delete project "${selectedProject}"?`)) {
        localStorage.removeItem("currentProject");
        location.reload();
    }
}

document.getElementById("uploadForm").addEventListener("submit", (e) => {
    e.preventDefault();
    let files = document.getElementById("fileInput").files;
    if (files.length > 0) {
        for (let file of files) {
            let url = URL.createObjectURL(file);
            saveMedia(url, file.type.includes("video") ? "video" : "image");
        }
    }
});

function saveMedia(url, type) {
    let container = document.getElementById("container");
    let mediaItem = document.createElement("div");
    mediaItem.className = "media-item";
    mediaItem.style.left = "50px";
    mediaItem.style.top = "50px";
    mediaItem.innerHTML = type === "image" ? `<img src="${url}" alt="Image">` : `<video src="${url}" controls></video>`;
    
    let deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.innerText = "×";
    deleteBtn.onclick = () => mediaItem.remove();
    
    mediaItem.appendChild(deleteBtn);
    container.appendChild(mediaItem);
}



// 
