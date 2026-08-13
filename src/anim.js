let prevCanvas;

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

/** 绘制 swap 产生的变化：所有墙片移动动画并行播放。
 * prevCanvas（全局）是动画前画面；其 origin 的两条相关边被擦成开口（既无新增的墙也无删除的墙），
 * 每帧恢复该画面并叠加移动的墙片，动画结束后渲染最终状态。 */
function renderSwapDiffs(swaps) {
    if (swaps.length === 0) return;
    const anim = config.puzzle.swap.animation;
    if (!anim || anim.duration <= 0) {
        renderAll();
        return;
    }
    const offCtx = prevCanvas.getContext('2d');
    offCtx.strokeStyle = config.render.backgroundColor;
    offCtx.lineWidth = config.render.lineWidth;
    offCtx.lineCap = 'square';
    offCtx.lineJoin = 'miter';
    offCtx.beginPath();
    for (const s of swaps)
        for (const b of [s.newOrigin, s.firstAlongPath]) {
            const [[x1, y1], [x2, y2]] = edgeSegment(s.origin, b);
            offCtx.moveTo(x1, y1);
            offCtx.lineTo(x2, y2);
        }
    offCtx.stroke();

    const anims = swaps.map(prepareAnimation);
    const duration = anim.duration;
    const start = performance.now();
    function frame(now) {
        const t = Math.min(1, (now - start) / duration);
        ctx.drawImage(prevCanvas, 0, 0);
        ctx.strokeStyle = config.render.lineColor;
        ctx.beginPath();
        for (const a of anims) drawWall(a, t);
        ctx.stroke();
        if (t < 1)
            requestAnimationFrame(frame);
        else
            renderAll();
    }
    requestAnimationFrame(frame);
}

function initAnim() {
    const anim = config.puzzle.swap.animation;
    if (anim && anim.duration > 0)
        prevCanvas = document.getElementById(config.canvas.prev.id);
    const interval = (anim && anim.interval) || config.puzzle.swap.interval;
    if (interval > 0)
        setInterval(() => {
            try {
                if (anim && anim.duration > 0) {
                    prevCanvas.width = canvas.width;
                    prevCanvas.height = canvas.height;
                    prevCanvas.getContext('2d').drawImage(canvas, 0, 0);
                }

                renderSwapDiffs(swapPuzzle());
            } catch (err) {
                console.error(err);
            }
        }, interval);
}
