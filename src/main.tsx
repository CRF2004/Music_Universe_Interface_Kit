import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {parseSliceEntry} from './slice/sliceEntry';

// The painted short can run without WebGL, desktop input or remote fonts.
const entry = parseSliceEntry(location.search) === 'golden'
  ? import('./golden/GoldenSlice')
  : import('./App.tsx');
const root = createRoot(document.getElementById('root')!);
entry.then(({default: App}) => root.render(<StrictMode><App /></StrictMode>));
