import type { AskFn } from '@/features/ask-question'
import { setDraft } from '@/entities/conversation'
import { useAppDispatch } from '@/shared/lib/redux'
import { BarChartIcon, Button, SparkleIcon } from '@/shared/ui'
import styles from './WelcomeScreen.module.css'

const CARDS = [
  { title: 'Сравнить предприятия', subtitle: 'За один и тот же период', prompt: 'Сравни предприятия по текучести за ' },
  { title: 'Сравнить с планом', subtitle: 'Найти различия в значениях', prompt: 'Сравни факт с планом по текучести за ' },
  { title: 'Посмотреть динамику', subtitle: 'Что изменилось со временем', prompt: 'Покажи динамику текучести за ' },
]

const DEVIATIONS_QUESTION = 'Найди отклонения в доступных данных.'

interface WelcomeScreenProperties {
  onAsk: AskFn
  busy: boolean
}

export default function WelcomeScreen({ onAsk, busy }: WelcomeScreenProperties) {
  const dispatch = useAppDispatch()

  const prefill = (text: string) => {
    dispatch(setDraft(text))
    setTimeout(() => {
      const element = document.querySelector('#composer-input') as HTMLTextAreaElement | null
      if (!element) {return}
      element.focus()
      element.setSelectionRange(text.length, text.length)
    }, 0)
  }

  return (
    <div className={styles.welcome}>
      <h2 className={styles.title}>
        Что хотите узнать
        <br />о HR‑показателях?
      </h2>
      <p className={styles.subtitle}>
        Сравнивайте предприятия, план и факт.
        <br />
        Находите изменения и разбирайтесь в данных через диалог.
      </p>

      <div className={styles.cards}>
        {CARDS.map((card) => (
          <button key={card.title} type="button" className={styles.card} onClick={() => prefill(card.prompt)}>
            <BarChartIcon size={20} />
            <span>
              <span className={styles.cardTitle}>{card.title}</span>
              <span className={styles.cardSubtitle}>{card.subtitle}</span>
            </span>
          </button>
        ))}
      </div>

      <Button className={styles.cta} disabled={busy} onClick={() => void onAsk(DEVIATIONS_QUESTION)}>
        <SparkleIcon size={18} />
        Найти отклонения
      </Button>
      <p className={styles.caption}>Обзор доступных данных и заметных изменений</p>
    </div>
  )
}
