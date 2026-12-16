import { renderToString } from 'react-dom/server';
import App from './App';

export const renderPage = (path: string): string => renderToString(<App initialPath={path} />);
