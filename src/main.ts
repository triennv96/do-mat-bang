import { render } from 'preact';
import { html } from 'htm/preact';
import { App } from './ve/app.ts';
import './style.css';

render(html`<${App} />`, document.getElementById('app')!);
