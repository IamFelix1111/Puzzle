if (typeof regenerateButton === 'undefined')
    regenerateButton = {
        addEventListener(type, listener) {
            console.error(`regenerateButton is not defined. regenerateButton.addEventListener(${type}, ${listener}) called.`);
        }
    };

regenerateButton.addEventListener('click', function onRegenerate() {
    try {
        cancelAnim();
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
