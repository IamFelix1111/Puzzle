window.onConfig = onConfig;
window.onConfig(function onConfig(config) {
const canvas = document.getElementById(config.canvas.id);
const ctx = canvas.getContext('2d');
let blocksize;
let conn = [];
let trees_parent = [];

function render_full() {
    ctx.fillStyle = config.render.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = config.render.lineColor;
    ctx.lineWidth = config.render.lineWidth;
    ctx.imageSmoothingEnabled = false;
    ctx.lineCap = 'square';
    ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.rect(blocksize / 2, blocksize / 2, canvas.width - blocksize, canvas.height - blocksize);
    for (let y = 1; y < config.puzzle.size; y++)
    {
        ctx.moveTo(blocksize / 2, y * blocksize + blocksize / 2);
        ctx.lineTo(canvas.width - blocksize / 2, y * blocksize + blocksize / 2);
    }
    for (let x = 1; x < config.puzzle.size; x++)
    {
        ctx.moveTo(x * blocksize + blocksize / 2, blocksize / 2);
        ctx.lineTo(x * blocksize + blocksize / 2, canvas.height - blocksize / 2);
    }
    ctx.stroke();
}

function render_all() {
    render_full();
    ctx.strokeStyle = config.render.backgroundColor;
    ctx.beginPath();
    for (let this_conn of conn) {
        if (this_conn.end.x === this_conn.start.x) {
            ctx.moveTo(this_conn.start.x * blocksize + blocksize / 2 + config.render.lineWidth,
                this_conn.end.y * blocksize + blocksize / 2);
            ctx.lineTo(this_conn.start.x * blocksize + blocksize / 2 + blocksize - config.render.lineWidth,
                this_conn.end.y * blocksize + blocksize / 2);
        }
        else {
            ctx.moveTo(this_conn.end.x * blocksize + blocksize / 2,
                this_conn.start.y * blocksize + blocksize / 2 + config.render.lineWidth);
            ctx.lineTo(this_conn.end.x * blocksize + blocksize / 2,
                this_conn.start.y * blocksize + blocksize / 2 + blocksize - config.render.lineWidth);
        }
    }
    ctx.stroke();
}

function getIndex(node) {
    return node.x * config.puzzle.size + node.y;
}

function getNeighbors(node) {
    return conn.filter(value => (value.start.x === node.x && value.start.y === node.y)
        || (value.end.x === node.x && value.end.y === node.y))
        .map(value => (value.start.x === node.x && value.start.y === node.y) ? value.end : value.start);
}

function generatePuzzle() {
    let could_conn = [];
    for (let x = 0; x < config.puzzle.size; x++)
        for (let y = 0; y < config.puzzle.size; y++)
        {
            if (x < config.puzzle.size - 1)
                could_conn.push({start: {x: x, y: y}, end: {x: x + 1, y: y}});
            if (y < config.puzzle.size - 1)
                could_conn.push({start: {x: x, y: y}, end: {x: x, y: y + 1}});
        }
    let parent = new Int32Array(could_conn.length);
    let rank = new Int32Array(could_conn.length);
    (function dus_constructor() {
        for (let i = 0; i < could_conn.length; i++) {
            parent[i] = i;
            rank[i] = 0;
        }
    })();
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
    conn = [];
    while(could_conn.length > 0) {
        let this_conn = could_conn[Math.floor(Math.random() * could_conn.length)];
        let start_index = getIndex(this_conn.start);
        let end_index = getIndex(this_conn.end);
        if (find(start_index) !== find(end_index)) {
            (function union(a, b) {
                a = find(a);
                b = find(b);
                if (a === b) {
                    return;
                }
                const rankA = rank[a];
                const rankB = rank[b];
                if (rankA < rankB)
                    parent[a] = b;
                else if (rankA > rankB)
                    parent[b] = a;
                else {
                    parent[b] = a;
                    rank[a]++;
                }
            })(start_index, end_index);
            conn.push(this_conn);
        }
        could_conn.splice(could_conn.indexOf(this_conn), 1);
    }
    render_all();
    trees_parent = [];
    for (let i = 0; i < config.puzzle.rootCount; i++) {
        let root;
        while (true) {
            root = {
                x: Math.floor(Math.random() * config.puzzle.size),
                y: Math.floor(Math.random() * config.puzzle.size)
            }
            let neighborCount = getNeighbors(root).length;
            if(neighborCount !== 4 && (neighborCount !== 2
                ||(root.x !== 0 && root.y !== 0
                    && root.x !== config.puzzle.size - 1
                    && root.y !== config.puzzle.size - 1
            ))) break;
        }
        let tree_parent = new Int32Array(config.puzzle.size * config.puzzle.size);
        (function dfs(this_node)
        {
            for (let next_node of getNeighbors(this_node)) {
                if (next_node.x === this_node.x && next_node.y === this_node.y) continue;
                tree_parent[getIndex(next_node)] = this_node;
                dfs(next_node);
            }
        })(root);
        trees_parent.push(tree_parent);
    }
}

function swapPuzzle() {

}

window.onRegenerate = onRegenerate;
window.onRegenerate(generatePuzzle);
window.onSwap = onSwap;
window.onSwap(swapPuzzle);

window.onresize = function onresize() {
    blocksize = Math.floor(Math.min(innerWidth, innerHeight)
            / (config.puzzle.size + 1)
            / config.render.lineWidth)
        * config.render.lineWidth;
    canvas.width = canvas.height = blocksize * (config.puzzle.size + 1);
    render_all();
};

(window.onload = function onload() {
    onresize(undefined);
    document.body.style.backgroundColor = config.render.backgroundColor;
    generatePuzzle();
})();
});
