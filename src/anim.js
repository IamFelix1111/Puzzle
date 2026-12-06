let prevCanvas;
let animGen = 0;
let activeAnimation = null;

/** 停止当前动画并标记后续帧失效。用于重新生成（谜题完全改变）。 */
function cancelAnim() {
    animGen++;
    activeAnimation = null;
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
        const hD = d1.dy !== 0 ? d1 : d2;
        const vD = d1.dx !== 0 ? d1 : d2;
        pivotX = (oy + 1) * blocksize + (hD.dy > 0 ? 1 : -1) * blocksize / 2;
        pivotY = (ox + 1) * blocksize + (vD.dx > 0 ? 1 : -1) * blocksize / 2;
    } else {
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
        angle = a.angleFrom + (rad - radFrom);
    } else {
        cx = lerp(a.cFrom.x, a.cTo.x, t);
        cy = lerp(a.cFrom.y, a.cTo.y, t);
        angle = lerpAngle(a.angleFrom, a.angleTo, t);
    }
    ctx.moveTo(cx - halfLen * Math.cos(angle), cy - halfLen * Math.sin(angle));
    ctx.lineTo(cx + halfLen * Math.cos(angle), cy + halfLen * Math.sin(angle));
}

/** 渲染并快照"基准帧"：完整迷宫，但把本次 swap 涉及的两条边都打开。
 * swap 后 newOrigin 边已打开，而 firstAlongPath 边已闭合（墙片最终要堵住它）。
 * 基准帧需要两条边都处于打开状态：墙片在动画中从 newOrigin 移向 firstAlongPath。
 * 因此临时把 firstAlongPath 边加入 joinTable 使其渲染为开口，渲染完立即恢复。 */
function snapshotBaseFrame(swaps) {
    const added = [];
    for (const s of swaps) {
        const a = s.origin, b = s.firstAlongPath;
        joinTable[a].push(b);
        joinTable[b].push(a);
        added.push([a, b]);
    }
    try {
        renderAll(false); // 基准帧不画圆点：动画帧在其上叠画，保证圆点位于墙片之上
    } finally {
        for (const [a, b] of added) {
            joinTable[a].splice(joinTable[a].indexOf(b), 1);
            joinTable[b].splice(joinTable[b].indexOf(a), 1);
        }
    }
    prevCanvas.width = canvas.width;
    prevCanvas.height = canvas.height;
    prevCanvas.getContext('2d').drawImage(canvas, 0, 0);
}

/** 开始播放一次 swap 的动画。 */
function startAnimation(swaps) {
    if (swaps.length === 0) return;
    const anim = config.puzzle.swap.animation;
    if (!anim || anim.duration <= 0) {
        renderAll();
        return;
    }
    snapshotBaseFrame(swaps);
    activeAnimation = {
        swaps,
        anims: swaps.map(prepareAnimation),
        duration: anim.duration,
        start: performance.now(),
    };
    const gen = ++animGen;
    function frame(now) {
        if (gen !== animGen) return;
        const a = activeAnimation;
        const t = Math.min(1, (now - a.start) / a.duration);
        ctx.drawImage(prevCanvas, 0, 0);
        ctx.strokeStyle = config.render.lineColor;
        ctx.beginPath();
        for (const w of a.anims) drawWall(w, t);
        ctx.stroke();
        renderDot();
        if (t < 1) {
            requestAnimationFrame(frame);
        } else {
            activeAnimation = null;
            renderAll();
        }
    }
    requestAnimationFrame(frame);
}

/** 窗口大小改变后：按新尺寸重建基准帧并重算动画几何，
 * 保持当前进度 t 不变继续播放；无动画时直接重绘。 */
function rePrepareAnimation() {
    const a = activeAnimation;
    if (!a) {
        renderAll();
        return;
    }
    snapshotBaseFrame(a.swaps);
    a.anims = a.swaps.map(prepareAnimation);
}

function initAnim() {
    const anim = config.puzzle.swap.animation;
    if (anim && anim.duration > 0)
        prevCanvas = document.getElementById(config.canvas.prev.id);
    const interval = (anim && anim.interval) || config.puzzle.swap.interval;
    if (interval > 0)
        setInterval(() => {
            try {
                startAnimation(swapPuzzle());
            } catch (err) {
                console.error(err);
            }
        }, interval);
}
