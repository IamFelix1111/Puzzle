const config = window.config;
let canvas;
let ctx;
let blocksize;
let joinTable;

function Node(index) {//TODO
    if (typeof index === 'number') {
        return {
            x: Math.floor(index / config.puzzle.size),
            y: index % config.puzzle.size,
            index: index,
        };
    }
    if (typeof index.index === 'number') return index;
    return {
        x: index.x,
        y: index.y,
        index: index.x * config.puzzle.size + index.y,
    };
}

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
    for (let thisNode = 0; thisNode < config.puzzle.size * config.puzzle.size; thisNode++) {
        const start = Node(thisNode);
        joinTable[thisNode].map(Node).filter(end => start.x <= end.x && start.y <= end.y).forEach(end => {
            if (start.x === end.x) {
                ctx.moveTo(
                    start.x * blocksize + blocksize / 2 + config.render.lineWidth,
                    end.y * blocksize + blocksize / 2
                );
                ctx.lineTo(
                    start.x * blocksize + blocksize / 2 + blocksize - config.render.lineWidth,
                    end.y * blocksize + blocksize / 2
                );
            } else {
                ctx.moveTo(
                    end.x * blocksize + blocksize / 2,
                    start.y * blocksize + blocksize / 2 + config.render.lineWidth
                );
                ctx.lineTo(
                    end.x * blocksize + blocksize / 2,
                    start.y * blocksize + blocksize / 2 + blocksize - config.render.lineWidth
                );
            }
        });
    }

    ctx.stroke();
}

function generatePuzzle() {
    let possConn = [];
    for (let x = 0; x < config.puzzle.size; x++)
        for (let y = 0; y < config.puzzle.size; y++) {
            if (x < config.puzzle.size - 1)
                possConn.push({
                    start: x * config.puzzle.size + y,
                    end: x * config.puzzle.size + y + config.puzzle.size
                });
            if (y < config.puzzle.size - 1)
                possConn.push({
                    start: x * config.puzzle.size + y,
                    end: x * config.puzzle.size + y + 1
                });
        }

    let parent = new Int32Array(possConn.length);
    let rank = new Int32Array(possConn.length);
    for (let i = 0; i < possConn.length; i++) {
        parent[i] = i;
        rank[i] = 0;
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

    joinTable = {};
    while (possConn.length > 0) {
        const index = Math.floor(Math.random() * possConn.length);
        const thisConn = possConn[index];
        const si = thisConn.start;
        const ei = thisConn.end;
        possConn.splice(index, 1);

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

        if (!joinTable[si]) joinTable[si] = [];
        if (!joinTable[ei]) joinTable[ei] = [];
        if (!joinTable[si].includes(ei)) joinTable[si].push(ei);
        if (!joinTable[ei].includes(si)) joinTable[ei].push(si);
    }
}

/** 算法：原点偏移：选择一个有未连接边的结点作为原点，将其中一条未连接边的点作为新原点，
 * 删除新原点到旧原点路径上的第一条边，连接旧原点与新原点 */
function swapPuzzle() {
    const total = config.puzzle.size * config.puzzle.size;
    for (let i = 0; i < config.puzzle.swapCount; i++) {
        let origin;
        let unconnected = [];
        do {
            origin = Math.floor(Math.random() * total);
            const n = Node(origin);
            const poss = [];
            if (n.x > 0) poss.push(origin - config.puzzle.size);
            if (n.x < config.puzzle.size - 1) poss.push(origin + config.puzzle.size);
            if (n.y > 0) poss.push(origin - 1);
            if (n.y < config.puzzle.size - 1) poss.push(origin + 1);
            unconnected = poss.filter(p => !joinTable[origin].includes(p));
        } while (unconnected.length === 0);

        const newOrigin = unconnected[Math.floor(Math.random() * unconnected.length)];
        const parent = new Int32Array(total);
        for (let k = 0; k < total; k++) parent[k] = -1;
        const q = [];
        q.push(newOrigin);
        parent[newOrigin] = -2;
        let found = false;
        while (q.length && !found) {
            const cur = q.shift();
            for (const nb of joinTable[cur]) {
                if (parent[nb] !== -1) continue;
                parent[nb] = cur;
                if (nb === origin) { found = true; break; }
                q.push(nb);
            }
        }

        console.assert(found, 'Not found!');//TODO
        const firstAlongPath = parent[origin];
        console.assert(firstAlongPath !== -1 && firstAlongPath !== -2);//TODO

        const idxA = joinTable[origin].indexOf(firstAlongPath);
        if (idxA !== -1) joinTable[origin].splice(idxA, 1);
        const idxB = joinTable[firstAlongPath].indexOf(origin);
        if (idxB !== -1) joinTable[firstAlongPath].splice(idxB, 1);

        if (!joinTable[origin].includes(newOrigin)) joinTable[origin].push(newOrigin);
        if (!joinTable[newOrigin].includes(origin)) joinTable[newOrigin].push(origin);
    }
}

window.onRegenerate = onRegenerate;//TODO
window.onRegenerate(() => Promise.try(generatePuzzle)
    .then(renderAll)
    .catch(console.error));

window.onSwap = onSwap;//TODO
window.onSwap(() => Promise.try(swapPuzzle)
    .then(renderAll)
    .catch(console.error));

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
