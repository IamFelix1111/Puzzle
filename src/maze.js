let joinTable;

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
    for (let i = 0; i < total; i++)
        parent[i] = i;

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
 * 连接旧原点与新原点。
 * 玩家附近的格子（isNearPlayer）不会作为 origin、newOrigin 或 firstAlongPath 出现。 */
function swapPuzzle() {
    const width = config.puzzle.width;
    const total = config.puzzle.height * width;
    const swaps = [];
    const usedNodes = new Set();
    if (total <= 1) return swaps;
    const parent = new Int32Array(total);
    const stamp = new Int32Array(total);
    const queue = [];
    let gen = 0;
    for (let i = 0; i < config.puzzle.swap.count; i++) {
        let swap;
        for (let attempt = 0; attempt < total * 8; attempt++) {
            let newOrigin;
            let unconnected = [];
            for (let k = 0; k < total; k++) {
                newOrigin = Math.floor(Math.random() * total);
                if (usedNodes.has(newOrigin) || isNearPlayer(newOrigin)) continue;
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
            if (unconnected.length === 0) continue;

            const free = unconnected.filter(p => !usedNodes.has(p) && !isNearPlayer(p));
            if (free.length === 0) continue;
            const origin = free[Math.floor(Math.random() * free.length)];

            gen++;
            queue.length = 0;
            queue.push(newOrigin);
            stamp[newOrigin] = gen;
            let found = false;
            let head = 0;
            while (head < queue.length && !found) {
                const cur = queue[head++];
                for (const nb of joinTable[cur]) {
                    if (stamp[nb] === gen) continue;
                    stamp[nb] = gen;
                    parent[nb] = cur;
                    if (nb === origin) { found = true; break; }
                    queue.push(nb);
                }
            }
            if (!found) continue;

            const firstAlongPath = parent[origin];
            if (usedNodes.has(firstAlongPath) || isNearPlayer(firstAlongPath)) continue;

            swap = { origin, newOrigin, firstAlongPath };
            break;
        }
        if (!swap) return swaps;

        const { origin, newOrigin, firstAlongPath } = swap;
        const idxA = joinTable[origin].indexOf(firstAlongPath);
        if (idxA !== -1) joinTable[origin].splice(idxA, 1);
        const idxB = joinTable[firstAlongPath].indexOf(origin);
        if (idxB !== -1) joinTable[firstAlongPath].splice(idxB, 1);

        joinTable[origin].push(newOrigin);
        joinTable[newOrigin].push(origin);

        usedNodes.add(origin);
        usedNodes.add(newOrigin);
        usedNodes.add(firstAlongPath);

        swaps.push({ origin, newOrigin, firstAlongPath });
    }
    return swaps;
}
