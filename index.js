const config = window.config;
let canvas;
let ctx;
let blocksize;
let joinTable;

function renderAll() {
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
}

/** 计算连接 (x0,y0)-(nx,ny) 两个格子的通道线段（两条相邻边共享墙的开口位置），
 * 返回 [起点, 终点] */
function channelSegment(x0, y0, nx, ny) {
    window._ = ny;//TODO: 屏蔽警告
    const half = blocksize / 2;
    const lineWidth = config.render.lineWidth;
    if (x0 === nx)
        return [
            [y0 * blocksize + half + blocksize, x0 * blocksize + half + lineWidth],
            [y0 * blocksize + half + blocksize, x0 * blocksize + half + blocksize - lineWidth],
        ];
    return [
        [y0 * blocksize + half + lineWidth, x0 * blocksize + half + blocksize],
        [y0 * blocksize + half + blocksize - lineWidth, x0 * blocksize + half + blocksize],
    ];
}

/** 把当前画布内容复制到离屏 canvas（用于动画期间恢复动画前的迷宫画面） */
function captureCanvas() {
    const offCanvas = document.createElement('canvas');
    offCanvas.width = canvas.width;
    offCanvas.height = canvas.height;
    offCanvas.getContext('2d').drawImage(canvas, 0, 0);
    return offCanvas;
}

/** 绘制 swap 产生的变化：所有墙片移动动画并行播放。
 * prevCanvas 是动画前画面；其 origin 的两条相关边被擦成开口（既无新增的墙也无删除的墙），
 * 每帧恢复该画面并叠加移动的墙片，动画结束后渲染最终状态。 */
function renderSwapDiffs(swaps, prevCanvas) {
    if (swaps.length === 0) return;
    const anim = config.puzzle.swapAnimation;
    if (!anim || anim.duration <= 0) {
        renderAll();
        return;
    }
    // 离屏画面中，把 origin 的 newOrigin 边和 firstAlongPath 边都擦成通道开口
    const offCtx = prevCanvas.getContext('2d');
    offCtx.strokeStyle = config.render.backgroundColor;
    offCtx.lineWidth = config.render.lineWidth;
    offCtx.lineCap = 'square';
    offCtx.lineJoin = 'miter';
    for (const s of swaps) {
        for (const b of [s.newOrigin, s.firstAlongPath]) {
            const [[x1, y1], [x2, y2]] = edgeSegment(s.origin, b);
            offCtx.beginPath();
            offCtx.moveTo(x1, y1);
            offCtx.lineTo(x2, y2);
            offCtx.stroke();
        }
    }

    const anims = swaps.map(prepareAnimation);
    const duration = anim.duration;
    const start = performance.now();
    function frame(now) {
        const t = Math.min(1, (now - start) / duration);
        ctx.drawImage(prevCanvas, 0, 0); // 恢复画面（两条相关边均为开口）
        for (const a of anims) drawWall(a, t);
        if (t < 1)
            requestAnimationFrame(frame);
        else
            renderAll(); // 动画结束后再渲染最终状态
    }
    requestAnimationFrame(frame);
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

/** 返回节点 a 到 b 的单位方向（行/列差） */
function neighborDir(a, b) {
    const width = config.puzzle.width;
    return {
        dx: Math.sign(Math.floor(b / width) - Math.floor(a / width)),
        dy: Math.sign((b % width) - (a % width)),
    };
}

function midPoint(seg) {
    return {
        x: (seg[0][0] + seg[1][0]) / 2,
        y: (seg[0][1] + seg[1][1]) / 2,
    };
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function lerpAngle(a0, a1, t) {
    let d = a1 - a0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return a0 + d * t;
}

/** 预计算一次 swap 的动画参数。
 * 黑墙片初始位于 newOrigin 方向（swap 前闭合），最终移动到 firstAlongPath 方向堵住旧通道。
 * 动画类型由连接决定：两条边相对原点方向相反（同一直线）时平移，否则旋转。
 * 旋转时墙片绕两条边共享的格子角旋转。 */
function prepareAnimation(swap) {
    const { origin, newOrigin, firstAlongPath } = swap;
    const width = config.puzzle.width;
    const ox = Math.floor(origin / width), oy = origin % width;

    const d1 = neighborDir(origin, firstAlongPath);
    const d2 = neighborDir(origin, newOrigin);
    const type = (d1.dx === -d2.dx && d1.dy === -d2.dy) ? 'translate' : 'rotate';

    let pivotX, pivotY;
    if (type === 'rotate') {
        // 旋转中心：两条边共享的格子角。
        // X 偏移由水平边（dy 非零，列方向邻居）决定，Y 偏移由垂直边（dx 非零，行方向邻居）决定
        const hD = d1.dy !== 0 ? d1 : d2;
        const vD = d1.dx !== 0 ? d1 : d2;
        pivotX = (oy + 1) * blocksize + (hD.dy > 0 ? 1 : -1) * blocksize / 2;
        pivotY = (ox + 1) * blocksize + (vD.dx > 0 ? 1 : -1) * blocksize / 2;
    } else {
        // 平移不需要旋转中心，取格子中心
        pivotX = (oy + 1) * blocksize;
        pivotY = (ox + 1) * blocksize;
    }

    const segFrom = edgeSegment(origin, newOrigin);
    const segTo = edgeSegment(origin, firstAlongPath);
    const cFrom = midPoint(segFrom);
    const cTo = midPoint(segTo);
    const angleFrom = Math.atan2(segFrom[1][1] - segFrom[0][1], segFrom[1][0] - segFrom[0][0]);
    const angleTo = Math.atan2(segTo[1][1] - segTo[0][1], segTo[1][0] - segTo[0][0]);

    return { pivotX, pivotY, cFrom, cTo, angleFrom, angleTo, type };
}

/** 按进度 t 绘制一条移动中的墙片 */
function drawWall(a, t) {
    const halfLen = (blocksize - 2 * config.render.lineWidth) / 2;
    let cx, cy, angle;
    if (a.type === 'rotate') {
        const rFrom = Math.hypot(a.cFrom.x - a.pivotX, a.cFrom.y - a.pivotY);
        const rTo = Math.hypot(a.cTo.x - a.pivotX, a.cTo.y - a.pivotY);
        const radFrom = Math.atan2(a.cFrom.y - a.pivotY, a.cFrom.x - a.pivotX);
        const radTo = Math.atan2(a.cTo.y - a.pivotY, a.cTo.x - a.pivotX);
        const r = lerp(rFrom, rTo, t);
        const rad = lerpAngle(radFrom, radTo, t);
        cx = a.pivotX + r * Math.cos(rad);
        cy = a.pivotY + r * Math.sin(rad);
        angle = lerpAngle(a.angleFrom, a.angleTo, t);
    } else {
        cx = lerp(a.cFrom.x, a.cTo.x, t);
        cy = lerp(a.cFrom.y, a.cTo.y, t);
        angle = lerpAngle(a.angleFrom, a.angleTo, t);
    }
    ctx.strokeStyle = config.render.lineColor;
    ctx.lineWidth = config.render.lineWidth;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(cx - halfLen * Math.cos(angle), cy - halfLen * Math.sin(angle));
    ctx.lineTo(cx + halfLen * Math.cos(angle), cy + halfLen * Math.sin(angle));
    ctx.stroke();
}

function generatePuzzle() {
    const width = config.puzzle.width;
    const height = config.puzzle.height;
    const total = height * width;
    const possConn = [];
    for (let x = 0; x < height; x++)
        for (let y = 0; y < width; y++) {
            if (x < height - 1)
                possConn.push({
                    start: x * width + y,
                    end: (x + 1) * width + y
                });
            if (y < width - 1)
                possConn.push({
                    start: x * width + y,
                    end: x * width + y + 1
                });
        }

    const parent = new Int32Array(total);
    const rank = new Int32Array(total);
    for (let i = 0; i < total; i++) {
        parent[i] = i;
    }

    function find(x) {
        let root = x;
        while (parent[root] !== root)
            root = parent[root];
        while (parent[x] !== x) {
            const next = parent[x];
            parent[x] = root;
            x = next;
        }
        return root;
    }

    joinTable = Array.from({ length: total }, () => []);
    while (possConn.length > 0) {
        const index = Math.floor(Math.random() * possConn.length);
        const thisConn = possConn[index];
        possConn[index] = possConn[possConn.length - 1];
        possConn.pop();
        const si = thisConn.start;
        const ei = thisConn.end;

        const a = find(si);
        const b = find(ei);
        if (a === b) continue;
        const rankA = rank[a];
        const rankB = rank[b];
        if (rankA < rankB) parent[a] = b;
        else if (rankA > rankB) parent[b] = a;
        else {
            parent[b] = a;
            rank[a]++;
        }

        joinTable[si].push(ei);
        joinTable[ei].push(si);
    }
}

/** 算法：原点偏移：
 * 选择一个有未连接边的结点作为新原点，
 * 将其中一条未连接边的点作为旧原点，
 * 删除新原点到旧原点路径上的第一条边，
 * 连接旧原点与新原点 */
function swapPuzzle() {
    const width = config.puzzle.width;
    const total = config.puzzle.height * width;
    const swaps = [];
    if (total <= 1) return swaps;
    for (let i = 0; i < config.puzzle.swapCount; i++) {
        let newOrigin;
        let unconnected = [];
        for (let attempt = 0; attempt < total; attempt++) {
            newOrigin = Math.floor(Math.random() * total);
            const ox = Math.floor(newOrigin / width);
            const oy = newOrigin % width;
            const poss = [];
            if (ox > 0) poss.push(newOrigin - width);
            if (ox < config.puzzle.height - 1) poss.push(newOrigin + width);
            if (oy > 0) poss.push(newOrigin - 1);
            if (oy < width - 1) poss.push(newOrigin + 1);
            unconnected = poss.filter(p => !joinTable[newOrigin].includes(p));
            if (unconnected.length > 0) break;
        }
        if (unconnected.length === 0) return swaps;

        const origin = unconnected[Math.floor(Math.random() * unconnected.length)];
        const parent = new Int32Array(total);
        parent.fill(-1);
        const q = [newOrigin];
        parent[newOrigin] = -2;
        let found = false;
        let head = 0;
        while (head < q.length && !found) {
            const cur = q[head++];
            for (const nb of joinTable[cur]) {
                if (parent[nb] !== -1) continue;
                parent[nb] = cur;
                if (nb === origin) { found = true; break; }
                q.push(nb);
            }
        }

        // console.assert(found, 'Not found!');//TODO
        const firstAlongPath = parent[origin];
        // console.assert(firstAlongPath !== -1 && firstAlongPath !== -2);//TODO

        const idxA = joinTable[origin].indexOf(firstAlongPath);
        if (idxA !== -1) joinTable[origin].splice(idxA, 1);
        const idxB = joinTable[firstAlongPath].indexOf(origin);
        if (idxB !== -1) joinTable[firstAlongPath].splice(idxB, 1);

        joinTable[origin].push(newOrigin);
        joinTable[newOrigin].push(origin);

        swaps.push({ origin, newOrigin, firstAlongPath });
    }
    return swaps;
}

window.onRegenerate = onRegenerate;//TODO: 屏蔽警告
window.onRegenerate(() => {
    try {
        generatePuzzle();
        renderAll();
    } catch (err) {
        console.error(err);
    }
});

window.onSwap = onSwap;//TODO: 屏蔽警告
window.onSwap(() => {
    try {
        const anim = config.puzzle.swapAnimation;
        const prev = (anim && anim.duration > 0) ? captureCanvas() : null;
        renderSwapDiffs(swapPuzzle(), prev);
    } catch (err) {
        console.error(err);
    }
});

function adjustSize() {
    const width = config.puzzle.width;
    const height = config.puzzle.height;
    blocksize = Math.floor(
            Math.min(
                innerWidth / (width + 1),
                innerHeight / (height + 1))
            / config.render.lineWidth)
        * config.render.lineWidth;
    canvas.width = blocksize * (width + 1);
    canvas.height = blocksize * (height + 1);
}

window.onresize = function onresize() {
    adjustSize();
    renderAll();
};

window.onload = function onload() {
    canvas = document.getElementById(config.canvas.id);
    ctx = canvas.getContext('2d');
    document.body.style.backgroundColor = config.render.backgroundColor;
    adjustSize();
    generatePuzzle();
    renderAll();
    const interval = config.puzzle.swapInterval;
    if (interval > 0)
        setInterval(() => {
            try {
                const anim = config.puzzle.swapAnimation;
                const prev = (anim && anim.duration > 0) ? captureCanvas() : null;
                renderSwapDiffs(swapPuzzle(), prev);
            } catch (err) {
                console.error(err);
            }
        }, interval);
};
