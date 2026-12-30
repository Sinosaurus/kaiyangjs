import { createApp } from 'vue';
import './styles/shells.css';
import { loadPlaygroundLocale, resolveInitialPlaygroundLocale } from './i18n';
import App from './App.vue';

const initialLocale = resolveInitialPlaygroundLocale();
void loadPlaygroundLocale(initialLocale).finally(() => {
  createApp(App).mount('#app');
});
