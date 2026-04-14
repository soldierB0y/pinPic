const { ipcRenderer } = require('electron');
const { pathToFileURL } = require('url');

const refImg = document.getElementById('ref-image');
const pinBtn = document.getElementById('pin-btn');
const closeBtn = document.getElementById('title-close-btn');
const opacitySlider = document.getElementById('opacity-slider');
const gadgetBody = document.getElementById('gadget-body');


let isPinned = false;

ipcRenderer.on('load-image', (event, imagePath, initialPin = false, initialOpacity = 1) => {
    // Handle data URLs or local files
    if (imagePath.startsWith('data:')) {
        refImg.src = imagePath;
    } else {
        // Robust on Windows (spaces, backslashes, unicode)
        refImg.src = pathToFileURL(imagePath).href;
    }

    isPinned = initialPin;
    if (isPinned) {
        gadgetBody.classList.add('is-pinned');
    }

    opacitySlider.value = initialOpacity;
    refImg.parentElement.style.opacity = initialOpacity;
});

pinBtn.addEventListener('click', () => {
    isPinned = !isPinned;
    togglePin();
});

function togglePin() {
    if (isPinned) {
        gadgetBody.classList.add('is-pinned');
        ipcRenderer.send(`toggle-pin-window`, true);
    } else {
        gadgetBody.classList.remove('is-pinned');
        ipcRenderer.send(`toggle-pin-window`, false);
    }
}

closeBtn.addEventListener('click', () => {
    ipcRenderer.send(`close-window`);
});

opacitySlider.addEventListener('input', (e) => {
    const opacity = e.target.value;
    refImg.parentElement.style.opacity = opacity;
    ipcRenderer.send('update-opacity', opacity);
});


// Listen for global "Unlock All" from Main Process
ipcRenderer.on('force-unlock', () => {
    if (isPinned) {
        isPinned = false;
        togglePin();
    }
});
