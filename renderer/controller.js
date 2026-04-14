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


// Paste Support
document.addEventListener('paste', (e) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
            const blob = items[i].getAsFile();
            const reader = new FileReader();
            reader.onload = (event) => {
                ipcRenderer.send('create-gadget', event.target.result);
            };
            reader.readAsDataURL(blob);
        }
    }
});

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
        if (/\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(f.path)) {
            ipcRenderer.send('create-gadget', f.path);
        }
    }

});


