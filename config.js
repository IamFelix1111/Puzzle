try { module.exports ={
    filepath: 'index.html',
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
};}
catch (ReferenceError) {  }

try { window.config = {
    canvas: {
        id: 'mazeCanvas',
    },
    puzzle: {
        size: 20,
        swapCount: 5,
    },
    render: {
        backgroundColor: 'white',
        lineColor: 'black',
        lineWidth: 2,
    },
};}
catch (ReferenceError) {  }
