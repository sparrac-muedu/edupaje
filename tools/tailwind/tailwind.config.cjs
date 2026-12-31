module.exports = {
    content: [
        "../../index.html",
        "../../*.js",
        "../../js/*.js"
    ],
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                sans: [
                    'system-ui',
                    '-apple-system',
                    'Segoe UI',
                    'Roboto',
                    'Helvetica',
                    'Arial',
                    'sans-serif'
                ]
            },
            colors: {
                bgMain: '#090A0C',
                bgCard: '#111317',
                bgCardHover: '#16191F',
                borderSubtle: '#1E222A',
                accentBlue: '#3B82F6',
                accentGreen: '#10B981',
                accentGray: '#6B7280'
            }
        }
    },
    plugins: []
};
