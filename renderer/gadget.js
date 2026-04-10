const { ipcRenderer } = require('electron');

const refImg = document.getElementById('ref-image');
const pinBtn = document.getElementById('pin-btn');
const closeBtn = document.getElementById('title-close-btn');
const opacitySlider = document.getElementById('opacity-slider');
const gadgetBody = document.getElementById('gadget-body');


let isPinned = false;

ipcRenderer.on('load-image', (event, imagePath) => {
    refImg.src = `file://${imagePath}`;
});

pinBtn.addEventListener('click', () => {
    isPinned = !isPinned;
    togglePin();
});

function togglePin() {
    if (isPinned) {
        gadgetBody.classList.add('is-pinned');
        // Tell main to set click-thru
        ipcRenderer.send(`toggle-pin-window`, true);
    } else {
        gadgetBody.classList.remove('is-pinned');
        // Tell main to disable click-thru
        ipcRenderer.send(`toggle-pin-window`, false);
    }
}

closeBtn.addEventListener('click', () => {
    ipcRenderer.send(`close-window`);
});

opacitySlider.addEventListener('input', (e) => {
    refImg.parentElement.style.opacity = e.target.value;
});

// Listen for global "Unlock All" from Main Process
ipcRenderer.on('force-unlock', () => {
    if (isPinned) {
        isPinned = false;
        togglePin();
    }
});
