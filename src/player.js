/** 玩家圆点：初始位于左上角（节点 0），用 WASD / 方向键沿迷宫通道移动，不可穿墙。 */

let playerNode = config.player.start;

/** 按键名（小写）→ [列增量, 行增量] */
const keyDirs = {
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0],
    arrowup: [0, -1],
    arrowdown: [0, 1],
    arrowleft: [-1, 0],
    arrowright: [1, 0],
};

/** 尝试把圆点向 (dCol, dRow) 方向移动一格；越界或隔墙则原地不动。 */
function tryMovePlayer(dCol, dRow) {
    const width = config.puzzle.width;
    const row = Math.floor(playerNode / width);
    const col = playerNode % width;
    const nRow = row + dRow;
    const nCol = col + dCol;
    if (nRow < 0 || nRow >= config.puzzle.height || nCol < 0 || nCol >= width)
        return false;
    const target = nRow * width + nCol;
    if (!joinTable[playerNode].includes(target))
        return false;
    playerNode = target;
    // 墙动画播放中不整帧重绘：动画帧每帧都会补画圆点
    if (activeAnimation) return true;
    renderAll();
    return true;
}

/** 绘制圆点；须在迷宫与墙片之后调用，保证叠在最上层。 */
function renderDot() {
    const width = config.puzzle.width;
    const row = Math.floor(playerNode / width);
    const col = playerNode % width;
    ctx.fillStyle = config.player.color;
    ctx.beginPath();
    ctx.arc(
        (col + 1) * blocksize,
        (row + 1) * blocksize,
        blocksize * config.player.radius,
        0, Math.PI * 2);
    ctx.fill();
}

/** 重新生成谜题时把圆点放回起点。 */
function resetPlayer() {
    playerNode = config.player.start;
}

function initPlayer() {
    window.addEventListener('keydown', function onkeydown(e) {
        try {
            const dir = keyDirs[e.key.toLowerCase()];
            if (!dir) return;
            e.preventDefault();
            tryMovePlayer(dir[0], dir[1]);
        } catch (err) {
            console.error(err);
        }
    });
}
