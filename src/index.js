regenerateButton.addEventListener('click', function onRegenerate() {
    try {
        generatePuzzle();
        renderAll();
    } catch (err) {
        console.error(err);
    }
});

window.addEventListener('load', function onload() {
    try {
        generatePuzzle();
        initRender();
        initAnim();
    } catch (err) {
        console.error(err);
    }
});
