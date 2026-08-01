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

    for (let y = 1; y < config.puzzle.size; y++) {
        ctx.moveTo(
            blocksize / 2 + config.render.lineWidth,
            y * blocksize + blocksize / 2
        );
        ctx.lineTo(
            canvas.width - blocksize / 2 - config.render.lineWidth,
            y * blocksize + blocksize / 2
        );
    }
    for (let x = 1; x < config.puzzle.size; x++) {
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
    const size = config.puzzle.size;
    const total = size * size;
    const lineWidth = config.render.lineWidth;
    const half = blocksize / 2;
    for (let thisNode = 0; thisNode < total; thisNode++) {
        const x0 = Math.floor(thisNode / size);
        const y0 = thisNode % size;
        for (const nb of joinTable[thisNode]) {
            const nx = Math.floor(nb / size);
            const ny = nb % size;
            if (x0 > nx || y0 > ny) continue;
            if (x0 === nx) {
                ctx.moveTo(x0 * blocksize + half + lineWidth, ny * blocksize + half);
                ctx.lineTo(x0 * blocksize + half + blocksize - lineWidth, ny * blocksize + half);
            } else {
                ctx.moveTo(nx * blocksize + half, y0 * blocksize + half + lineWidth);
                ctx.lineTo(nx * blocksize + half, y0 * blocksize + half + blocksize - lineWidth);
            }
        }
    }

    ctx.stroke();
}

function generatePuzzle() {
    const size = config.puzzle.size;
    const total = size * size;
    const possConn = [];
    for (let x = 0; x < size; x++)
        for (let y = 0; y < size; y++) {
            if (x < size - 1)
                possConn.push({
                    start: x * size + y,
                    end: (x + 1) * size + y
                });
            if (y < size - 1)
                possConn.push({
                    start: x * size + y,
                    end: x * size + y + 1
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

/** 算法：原点偏移：选择一个有未连接边的结点作为原点，将其中一条未连接边的点作为新原点，
 * 删除新原点到旧原点路径上的第一条边，连接旧原点与新原点 */
function swapPuzzle() {
    const size = config.puzzle.size;
    const total = size * size;
    if (total <= 1) return;
    for (let i = 0; i < config.puzzle.swapCount; i++) {
        let origin;
        let unconnected = [];
        do {
            origin = Math.floor(Math.random() * total);
            const ox = Math.floor(origin / size);
            const oy = origin % size;
            const poss = [];
            if (ox > 0) poss.push(origin - size);
            if (ox < size - 1) poss.push(origin + size);
            if (oy > 0) poss.push(origin - 1);
            if (oy < size - 1) poss.push(origin + 1);
            unconnected = poss.filter(p => !joinTable[origin].includes(p));
        } while (unconnected.length === 0);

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

// window.onRegenerate = onRegenerate;//TODO
window.onRegenerate(() => {
    try {
        generatePuzzle();
        renderAll();
    } catch (err) {
        console.error(err);
    }
});

// window.onSwap = onSwap;//TODO
window.onSwap(() => {
    try {
        swapPuzzle();
        renderAll();
    } catch (err) {
        console.error(err);
    }
});

function adjustSize() {
    blocksize = Math.floor(
            Math.min(innerWidth, innerHeight)
            / (config.puzzle.size + 1)
            / config.render.lineWidth)
        * config.render.lineWidth;
    canvas.width = canvas.height = blocksize * (config.puzzle.size + 1);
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
