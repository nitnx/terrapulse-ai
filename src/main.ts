import './ui/styles.css'
import { mountTerraPulseApp } from './ui/app'

const root = document.querySelector<HTMLElement>('#app')
if (root) {
  mountTerraPulseApp(root)
}
