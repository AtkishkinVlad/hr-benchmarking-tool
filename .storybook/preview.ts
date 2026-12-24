import type { Preview } from '@storybook/react-vite'
import '@/app/styles/global.css'

const preview: Preview = {
  parameters: {
    options: {
      storySort: {
        method: 'alphabetical',
        order: ['Shared'],
      },
    },
    a11y: {},
  },
  tags: ['autodocs'],
}

export default preview
