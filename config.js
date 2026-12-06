if (typeof module !== 'undefined') module.exports = {
    filepath: 'src/index.html',
    // urlPath: 'https://puzzle-iamfelix1111.netlify.app/',
    removeMenu: false,
    openDevTools: true,
    browser: {
        width: 630,
        height: 630,
        minWidth: 210,
        minHeight: 210,
        useContentSize: true,
        webPreferences: {
            preload: require('path').join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    },
    menu: (webContents) => [
        {
            label: 'Regenerate',
            click() {
                webContents.send('regenerate');
            },
        },
    ]
};

const config = {
    canvas: {
        id: 'mazeCanvas',
        prev: {
            id: 'prevCanvas',
        }
    },
    puzzle: {
        height: 20,
        width: 20,
        swap: {
            count: 10,
            interval: 1000,
            animation: {
                duration: 500,
            },
        },
    },
    player: {
        start: 0,
        color: 'black',
        radius: 0.25,
        // 单次移动的滑动时长（毫秒，0 为瞬移）；按住不放连续移动时取两次移动的间隔
        moveDuration: 100,
        // 保护半径（格）：与玩家所在格的行、列偏移都不超过它的格子不会出现在 swap 中
        protectRadius: 2,
    },
    render: {
        backgroundColor: 'white',
        lineColor: 'black',
        lineWidth: 2,
    },
};
