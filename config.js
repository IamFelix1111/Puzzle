module.exports = {
    filepath: 'index.html',
    openDevTools: false,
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
    renderer: {
        canvas: {
            id: 'mazeCanvas',
        },
        puzzle: {
            size: 20,
            rootCount: 5,
        },
        render: {
            backgroundColor: 'white',
            lineColor: 'black',
            lineWidth: 2,
        },
    }
};
