window.onConfig = onConfig;
window.onConfig(function onConfig(config) {
const canvas = document.getElementById(config.canvas.id);
const ctx = canvas.getContext('2d');
let blocksize;

function render_full() {
    ctx.fillStyle = config.render.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = config.render.lineColor;
    ctx.lineWidth = config.render.lineWidth;
    ctx.strokeRect(blocksize / 2, blocksize / 2, canvas.width - blocksize, canvas.height - blocksize);


}

function render_all() {
    render_full();
}

function generatePuzzle() {

}

window.onRegenerate = onRegenerate;
window.onRegenerate(generatePuzzle);

window.onresize = function onresize() {
    canvas.width = canvas.height = Math.min(innerWidth, innerHeight);
    blocksize = canvas.width / (config.puzzle.size + 1);
    render_all();
};

(window.onload = function onload() {
    onresize(undefined);
    document.body.style.backgroundColor = config.render.backgroundColor;
})();
});
