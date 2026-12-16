import { createRoot } from 'react-dom/client';
import { App } from './routes';
import './styles/authentication.css';
import '../franchise/styles/franchise.css';
import '../franchise/styles/franchise_hq.css';
const root = document.getElementById('root');
if (!root) throw new Error('Missing app root');
createRoot(root).render(<App />);
