if (typeof module !== 'undefined') module.exports = {
    filepath: 'src/index.html',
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
    },
    render: {
        backgroundColor: 'white',
        lineColor: 'black',
        lineWidth: 2,
    },
};
