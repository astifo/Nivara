import React from '../frontend/node_modules/react/index.js'
import {createRoot} from '../frontend/node_modules/react-dom/client.js'
import App from '../frontend/app/page.tsx'
import '../frontend/app/globals.css'
createRoot(document.getElementById('root')).render(React.createElement(App))
