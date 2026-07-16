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
    renderAll();
}

function swapPuzzle() {
    for (let i = 0; i < config.puzzle.swapCount; i++) {
        let thisNode;
        let res;
        do {
            thisNode = Math.floor(Math.random() * config.puzzle.size * config.puzzle.size);
            const node = Node(thisNode);
            res = 0;
            if (node.x > 0) res++;
            if (node.x < config.puzzle.size - 1) res++;
            if (node.y > 0) res++;
            if (node.y < config.puzzle.size - 1) res++;
        } while (res < joinTable[thisNode].length)
        let possNbs = [];
        const node = Node(thisNode);
        if (node.x > 0) possNbs.push(thisNode - config.puzzle.size);
        if (node.x < config.puzzle.size - 1) possNbs.push(thisNode + config.puzzle.size);
        if (node.y > 0) possNbs.push(thisNode - 1);
        if (node.y < config.puzzle.size - 1) possNbs.push(thisNode + 1);
        const otherNodes = possNbs.filter(n => !joinTable[thisNode].includes(n));
        const otherNode = otherNodes[Math.floor(Math.random() * otherNodes.length)];

        let visited = new Uint8Array(config.puzzle.size * config.puzzle.size);
        let q = [];
        let flag = true;
        visited[thisNode] = 1;
        for (let nb of joinTable[thisNode]) {
            visited[nb] = 1;
            if (nb === otherNode) {
                flag = false;
                res = nb;
                break;
            }
            q.push({ node: nb, tar: nb });
        }
        while (q.length && flag) {
            const cur = q.shift();
            for (const nb of joinTable[cur.node]) {
                if (visited[nb]) continue;
                visited[nb] = 1;
                if (nb === otherNode) {
                    flag = false;
                    res = cur.tar;
                    break;
                }
                q.push({ node: nb, tar: cur.tar });
            }
        }

        joinTable[thisNode].splice(joinTable[thisNode].indexOf(res), 1);
        joinTable[res].splice(joinTable[res].indexOf(thisNode), 1);
        joinTable[otherNode].push(thisNode);
        joinTable[thisNode].push(otherNode);
    }
    renderAll();
}

window.onRegenerate = onRegenerate;//TODO
window.onRegenerate(generatePuzzle);
window.onSwap = onSwap;//TODO
window.onSwap(swapPuzzle);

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
    adjustSize();
    document.body.style.backgroundColor = config.render.backgroundColor;
    generatePuzzle();
};
