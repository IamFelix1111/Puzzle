/** 玩家圆点：初始位于左上角（节点 0），用 WASD / 方向键沿迷宫通道移动，不可穿墙。
 * 移动时圆点从当前视觉位置滑到目标格心：单次移动历时 moveDuration；
 * 按住不放（keydown 自动重复）时历时两次移动的间隔，连续移动因此衔接成匀速滑动。 */

let playerNode = config.player.start;
/** 进行中的移动动画 { fromCol, fromRow, toCol, toRow, start, duration }，格坐标含小数 */
let moveAnim = null;
let moveGen = 0;
/** 上一次收到移动按键的时刻，以及它是否为按住不放产生的自动重复 */
let lastKeyTime = 0;
let lastKeyRepeat = false;
/** 最近测得的连续移动间隔 */
let repeatInterval = 0;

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

/** 圆点当前的视觉位置（格坐标，含小数）；没有移动动画时即玩家所在格。 */
function dotPos() {
    const m = moveAnim;
    const width = config.puzzle.width;
    if (!m)
        return { col: playerNode % width, row: Math.floor(playerNode / width) };
    const t = Math.min(1, Math.max(0, (performance.now() - m.start) / m.duration));
    return {
        col: m.fromCol + (m.toCol - m.fromCol) * t,
        row: m.fromRow + (m.toRow - m.fromRow) * t,
    };
}

/** 让圆点用 duration 毫秒从格坐标 from 滑到 (col, row)。
 * 上一段动画还没播完时以圆点此刻的视觉位置为起点，因此不会跳动。 */
function startMoveAnimation(from, col, row, duration) {
    moveAnim = {
        fromCol: from.col, fromRow: from.row,
        toCol: col, toRow: row,
        start: performance.now(), duration,
    };
    const gen = ++moveGen;
    function frame(now) {
        if (gen !== moveGen) return;
        if (now >= moveAnim.start + moveAnim.duration)
            moveAnim = null;
        // 墙动画播放中不整帧重绘：它的每一帧都会连同圆点一起画
        if (!activeAnimation) renderAll();
        if (moveAnim) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}

/** 本次移动的滑动时长。按住不放时取与上一次移动的间隔；
 * 系统重复延迟后的第一次重复还没有可取的间隔，沿用最近测得的重复间隔（没有则用 moveDuration）。 */
function nextMoveDuration(repeat) {
    const now = performance.now();
    const interval = now - lastKeyTime;
    lastKeyTime = now;
    let duration = config.player.moveDuration;
    if (repeat && lastKeyRepeat)
        duration = repeatInterval = interval;
    else if (repeat)
        duration = repeatInterval || duration;
    lastKeyRepeat = repeat;
    return duration;
}

/** 尝试把圆点向 (dCol, dRow) 方向移动一格，滑动历时 duration 毫秒；越界或隔墙则原地不动。 */
function tryMovePlayer(dCol, dRow, duration) {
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
    const from = dotPos();
    playerNode = target;
    if (duration > 0)
        startMoveAnimation(from, nCol, nRow, duration);
    else if (!activeAnimation)
        renderAll();
    return true;
}

/** 绘制圆点；须在迷宫与墙片之后调用，保证叠在最上层。 */
function renderDot() {
    const pos = dotPos();
    ctx.fillStyle = config.player.color;
    ctx.beginPath();
    ctx.arc(
        (pos.col + 1) * blocksize,
        (pos.row + 1) * blocksize,
        blocksize * config.player.radius,
        0, Math.PI * 2);
    ctx.fill();
}

/** 重新生成谜题时把圆点放回起点。 */
function resetPlayer() {
    moveGen++;
    moveAnim = null;
    playerNode = config.player.start;
}

/** node 是否在玩家附近：与玩家所在格的行、列偏移都不超过 config.player.protectRadius。 */
function isNearPlayer(node) {
    const width = config.puzzle.width;
    const radius = config.player.protectRadius || 0;
    return Math.abs(Math.floor(node / width) - Math.floor(playerNode / width)) <= radius
        && Math.abs(node % width - playerNode % width) <= radius;
}

function initPlayer() {
    window.addEventListener('keydown', function onkeydown(e) {
        try {
            const dir = keyDirs[e.key.toLowerCase()];
            if (!dir) return;
            e.preventDefault();
            tryMovePlayer(dir[0], dir[1], nextMoveDuration(e.repeat));
        } catch (err) {
            console.error(err);
        }
    });
}
