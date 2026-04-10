const { ipcRenderer } = require('electron');

const addRefBtn = document.getElementById('add-ref');
const closeBtn = document.getElementById('main-close-btn');

addRefBtn.addEventListener('click', async () => {
    const filePaths = await ipcRenderer.invoke('open-file');
    if (filePaths && filePaths.length > 0) {
        filePaths.forEach(path => {
            ipcRenderer.send('create-gadget', path);
        });
    }
});

closeBtn.addEventListener('click', () => {
    ipcRenderer.send('close-window');
});

window.minimize = () => {
    ipcRenderer.send('minimize-window');
};


// Drag and Drop Support
document.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
});

document.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();

    for (const f of e.dataTransfer.files) {
        // Simple check for image extension
        if (/\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(f.path)) {
            ipcRenderer.send('create-gadget', f.path);
        }
    }
});

