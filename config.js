if (typeof module !== 'undefined') module.exports = {
    filepath: 'index.html',
    removeMenu: false,
    openDevTools: true,
    browser: {
        width: 630,
        height: 630,
        useContentSize: true,
        webPreferences: {
            preload: require('path').join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    },
};

if (typeof window !== 'undefined') window.config = {
    canvas: {
        id: 'mazeCanvas',
    },
    puzzle: {
        height: 20,
        width: 20,
        swapCount: 5,
        swapInterval: 2000,
        swapAnimation: {
            duration: 1000,
        },
    },
    render: {
        backgroundColor: 'white',
        lineColor: 'black',
        lineWidth: 2,
    },
};
