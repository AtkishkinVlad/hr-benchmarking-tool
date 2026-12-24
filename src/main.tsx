import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { App } from '@/app'
import { store } from '@/app/store'
import { setupMocks } from '@/app/mocks/setup'
import '@/app/styles/global.css'

if (import.meta.env.VITE_USE_MOCKS === 'true') {
  // рендер после готовности моков: иначе первые запросы (me) уйдут мимо Service Worker
  void setupMocks().then(renderApp)
} else {
  renderApp()
}

function renderApp() {
  createRoot(document.querySelector('#root')!).render(
    <StrictMode>
      <Provider store={store}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Provider>
    </StrictMode>,
  )
}
