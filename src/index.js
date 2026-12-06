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
        resetPlayer();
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
        initPlayer();
    } catch (err) {
        console.error(err);
    }
});
