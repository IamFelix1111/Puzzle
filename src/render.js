let canvas;
let ctx;
let blocksize;

function renderAll(drawDot = true) {
    ctx.fillStyle = config.render.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = config.render.lineColor;
    ctx.lineWidth = config.render.lineWidth;
    ctx.imageSmoothingEnabled = false;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.rect(
        blocksize / 2,
        blocksize / 2,
        canvas.width - blocksize,
        canvas.height - blocksize
    );

    for (let y = 1; y < config.puzzle.height; y++) {
        ctx.moveTo(
            blocksize / 2 + config.render.lineWidth,
            y * blocksize + blocksize / 2
        );
        ctx.lineTo(
            canvas.width - blocksize / 2 - config.render.lineWidth,
            y * blocksize + blocksize / 2
        );
    }
    for (let x = 1; x < config.puzzle.width; x++) {
        ctx.moveTo(
            x * blocksize + blocksize / 2,
            blocksize / 2 + config.render.lineWidth
        );
        ctx.lineTo(x * blocksize + blocksize / 2,
            canvas.height - blocksize / 2 - config.render.lineWidth
        );
    }
    ctx.stroke();

    ctx.strokeStyle = config.render.backgroundColor;
    ctx.beginPath();
    const width = config.puzzle.width;
    const total = config.puzzle.height * width;
    for (let thisNode = 0; thisNode < total; thisNode++) {
        const x0 = Math.floor(thisNode / width);
        const y0 = thisNode % width;
        for (const nb of joinTable[thisNode]) {
            const nx = Math.floor(nb / width);
            const ny = nb % width;
            if (x0 > nx || y0 > ny) continue;
            const [[x1, y1], [x2, y2]] = channelSegment(x0, y0, nx, ny);
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
        }
    }

    ctx.stroke();

    if (drawDot)
        renderDot();
}

/** 计算连接 (x0,y0)-(nx,ny) 两个格子的通道线段（两条相邻边共享墙的开口位置），
 * 返回 [起点, 终点]。要求 start < end（左上格在前），否则交换。 */
function channelSegment(x0, y0, nx, ny) {
    const half = blocksize / 2;
    const lineWidth = config.render.lineWidth;
    if (x0 === nx)
        return [
            [y0 * blocksize + half + blocksize, x0 * blocksize + half + lineWidth],
            [y0 * blocksize + half + blocksize, x0 * blocksize + half + blocksize - lineWidth],
        ];
    if (y0 === ny)
        return [
            [y0 * blocksize + half + lineWidth, x0 * blocksize + half + blocksize],
            [y0 * blocksize + half + blocksize - lineWidth, x0 * blocksize + half + blocksize],
        ];
}

/** 返回节点 a-b 之间通道线段的 [起点, 终点] */
function edgeSegment(a, b) {
    const width = config.puzzle.width;
    let x0 = Math.floor(a / width), y0 = a % width;
    let nx = Math.floor(b / width), ny = b % width;
    if (x0 > nx || y0 > ny) {
        const t = x0; x0 = nx; nx = t;
        const u = y0; y0 = ny; ny = u;
    }
    return channelSegment(x0, y0, nx, ny);
}

function adjustSize() {
    const width = config.puzzle.width;
    const height = config.puzzle.height;
    // 墙线须落在像素网格上才能被背景色完全擦除：
    // 线宽为偶数时墙中心应在整数坐标（blocksize 取偶）；
    // 线宽为奇数时墙中心应在半像素坐标（blocksize 取奇）。
    const parity = config.render.lineWidth % 2;
    let newBlocksize = Math.floor(
        Math.min(
            innerWidth / (width + 1),
            innerHeight / (height + 1)));
    if (newBlocksize % 2 !== parity) newBlocksize -= 1;
    if (newBlocksize === blocksize) return false;
    blocksize = newBlocksize;
    canvas.width = blocksize * (width + 1);
    canvas.height = blocksize * (height + 1);
    return true;
}

window.addEventListener('resize', function onresize() {
    if (adjustSize())
        rePrepareAnimation();
});

function initRender() {
    canvas = document.getElementById(config.canvas.id);
    // 强制软件渲染（willReadFrequently 让画布留在内存里）：Firefox 的 GPU 加速画布
    // 会把一次描边里的多条线段画长半像素，用背景色擦除通道时会啃掉格点方块，留下灰点。
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    document.body.style.backgroundColor = config.render.backgroundColor;
    adjustSize();
    renderAll();
}
