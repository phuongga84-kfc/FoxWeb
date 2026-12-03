import React from 'react';
import {createRoot} from 'react-dom/client';
import {FoxLabsLearningLab} from './components/generated/FoxLabsLearningLab';
import './base.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><FoxLabsLearningLab /></React.StrictMode>);
