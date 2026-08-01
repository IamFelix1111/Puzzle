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
    const lineWidth = config.render.lineWidth;
    const half = blocksize / 2;
    let channelCount = 0;
    for (let thisNode = 0; thisNode < total; thisNode++) {
        const x0 = Math.floor(thisNode / width);
        const y0 = thisNode % width;
        for (const nb of joinTable[thisNode]) {
            const nx = Math.floor(nb / width);
            const ny = nb % width;
            if (x0 > nx || y0 > ny) continue;
            if (x0 === nx) {
                // 水平边：擦除两格之间的垂直共享墙（画垂直白线）
                const cx = y0 * blocksize + half + blocksize;
                const cy = x0 * blocksize + half;
                ctx.moveTo(cx, cy + lineWidth);
                ctx.lineTo(cx, cy + blocksize - lineWidth);
                if (thisNode < 6) console.debug(`[render] H-edge node ${thisNode}(${x0},${y0})-${nb}(${nx},${ny}) white V-line x=${cx}, y=${cy + lineWidth}..${cy + blocksize - lineWidth}`);
            } else {
                // 垂直边：擦除两格之间的水平共享墙（画水平白线）
                const cx = y0 * blocksize + half;
                const cy = x0 * blocksize + half + blocksize;
                ctx.moveTo(cx + lineWidth, cy);
                ctx.lineTo(cx + blocksize - lineWidth, cy);
                if (thisNode < 6) console.debug(`[render] V-edge node ${thisNode}(${x0},${y0})-${nb}(${nx},${ny}) white H-line y=${cy}, x=${cx + lineWidth}..${cx + blocksize - lineWidth}`);
            }
            channelCount++;
        }
    }
    console.debug(`[render] channels drawn: ${channelCount}`);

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
    let dbgEdges = 0;
    for (let i = 0; i < total; i++) dbgEdges += joinTable[i].length;
    console.debug(`[gen] size=${height}x${width} total=${total} joinEdges=${dbgEdges / 2} posConn=${possConn.length}`);
    if (height < 4 && width < 4) console.debug(`[gen] joinTable=${JSON.stringify(joinTable)}`);
}

/** 算法：原点偏移：选择一个有未连接边的结点作为原点，将其中一条未连接边的点作为新原点，
 * 删除新原点到旧原点路径上的第一条边，连接旧原点与新原点 */
function swapPuzzle() {
    const width = config.puzzle.width;
    const total = config.puzzle.height * width;
    if (total <= 1) return;
    for (let i = 0; i < config.puzzle.swapCount; i++) {
        let origin;
        let unconnected = [];
        for (let attempt = 0; attempt < total; attempt++) {
            origin = Math.floor(Math.random() * total);
            const ox = Math.floor(origin / width);
            const oy = origin % width;
            const poss = [];
            if (ox > 0) poss.push(origin - width);
            if (ox < config.puzzle.height - 1) poss.push(origin + width);
            if (oy > 0) poss.push(origin - 1);
            if (oy < width - 1) poss.push(origin + 1);
            unconnected = poss.filter(p => !joinTable[origin].includes(p));
            if (unconnected.length > 0) break;
        }
        if (unconnected.length === 0) return; // 图已饱和，无可交换的边

        const newOrigin = unconnected[Math.floor(Math.random() * unconnected.length)];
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
    }
}

window.onRegenerate = onRegenerate;//TODO
window.onRegenerate(() => {
    try {
        generatePuzzle();
        renderAll();
    } catch (err) {
        console.error(err);
    }
});

window.onSwap = onSwap;//TODO
window.onSwap(() => {
    try {
        swapPuzzle();
        renderAll();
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
    console.debug(`[render] blocksize=${blocksize} canvas=${canvas.width}x${canvas.height} inner=${innerWidth}x${innerHeight}`);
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
};
