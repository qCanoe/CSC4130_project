import './styles.css';
import { installEvents } from './events';
import { placeInd, render, resetInd } from './ui/render';
import { installTooltips } from './ui/tooltip';

// region swaps use View Transitions where the browser has them; CSS entrance animations are the fallback
if ('startViewTransition' in document) document.documentElement.classList.add('has-vt');

installTooltips();
installEvents();
addEventListener('resize', resetInd);
document.fonts?.ready.then(placeInd);

render();
// entrance motion is for changes, not for the first paint
requestAnimationFrame(() => document.body.classList.add('ready'));
