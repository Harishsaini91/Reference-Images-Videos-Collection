
// H:\Reference-Images-Videos-Collection\ref-images-videos\public\script2.js
document.addEventListener("DOMContentLoaded", () => {
    const selector = document.getElementById("projectSelector");
    const projectInput = document.getElementById("projectTitleInput");

    const savedProject = localStorage.getItem("currentProject");

    if (savedProject && selector) {
        selector.value = savedProject;
        projectInput.value = savedProject;
    } else if (selector) {
        localStorage.setItem("currentProject", selector.value);
        projectInput.value = selector.value;
    }

    enableDragZoom();
    enableHover();
});

/* ---------- PROJECT ---------- */
function changeProject() {
    const p = document.getElementById("projectSelector").value;
    localStorage.setItem("currentProject", p);
    window.location.href = "/?project=" + encodeURIComponent(p);
}

async function createNewProject() {
    const title = prompt("Enter project title");
    if (!title) return;

    await fetch("/create-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectTitle: title })
    });

    localStorage.setItem("currentProject", title);
    window.location.href = "/?project=" + encodeURIComponent(title);
}

async function deleteProject() {
    const p = document.getElementById("projectSelector").value;
    if (!confirm(`Delete project "${p}"?`)) return;

    await fetch("/delete-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectTitle: p })
    });

    localStorage.removeItem("currentProject");
    window.location.href = "/";
}

async function deleteMedia(id) {
    const res = await fetch(`/delete/${id}`, { method: "POST" });
    const data = await res.json();

    if (data.success) {
        location.reload(); // reload so DB & UI stay in sync
    } else {
        alert("Delete failed. Please try again.");
    }
}


/* ---------- DRAG + ZOOM ---------- */
function enableDragZoom() {
    document.querySelectorAll(".media-item").forEach(item => {
        let dragging = false, ox = 0, oy = 0;

        item.addEventListener("pointerdown", e => {
            dragging = true;
            ox = e.clientX - item.offsetLeft;
            oy = e.clientY - item.offsetTop;

            const move = e => {
                if (!dragging) return;
                item.style.left = `${e.clientX - ox}px`;
                item.style.top = `${e.clientY - oy}px`;
            };

            const up = () => {
                dragging = false;
                document.removeEventListener("pointermove", move);
                document.removeEventListener("pointerup", up);
            };

            document.addEventListener("pointermove", move);
            document.addEventListener("pointerup", up);
        });

        item.addEventListener("wheel", e => {
            e.preventDefault();
            const s = getScale(item);
            const ns = e.deltaY > 0 ? s * 0.9 : s * 1.1;
            item.style.transform = `scale(${ns})`;
        });
    });
}

function getScale(el) {
    const t = window.getComputedStyle(el).transform;
    return t !== "none" ? parseFloat(t.split("(")[1].split(",")[0]) : 1;
}

/* ---------- HOVER ---------- */
function enableHover() {
    document.querySelectorAll("img, video").forEach(m => {
        let timer;

        m.addEventListener("mouseenter", () => {
            timer = setTimeout(() => m.classList.add("hover-border"), 1500);
        });

        m.addEventListener("mouseleave", () => {
            clearTimeout(timer);
            m.classList.remove("hover-border");
            if (m.tagName === "VIDEO") m.controls = false;
        });

        m.addEventListener("click", () => {
            if (m.tagName === "VIDEO") m.controls = true;
        });
    });
}
