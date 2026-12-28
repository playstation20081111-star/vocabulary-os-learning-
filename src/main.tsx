import {createRoot} from 'react-dom/client';
import {initAppUpdater} from './app/pwa-updater';
import App from './App.tsx';
import './index.css';

initAppUpdater();

createRoot(document.getElementById('root')!).render(<App />);
