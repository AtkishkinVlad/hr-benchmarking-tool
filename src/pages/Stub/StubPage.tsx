import { Fragment, type ReactNode } from 'react'
import { ScrollArea } from '@/shared/ui'
import styles from './StubPage.module.css'
import { PageHeader } from '@/shared/ui'
import { StateMessage, StateTitle } from '@/shared/ui'
import { Button } from '@/shared/ui'

interface StubPageProperties {
  title: string
  icon: ReactNode
}

export default function StubPage({ title, icon }: StubPageProperties) {
  return (
    <Fragment>
      <PageHeader title={title} />
      <ScrollArea>
        <StateMessage column>
          <span className={styles.icon}>{icon}</span>
          <StateTitle>Раздел «{title}» находится в разработке</StateTitle>
          <p className={styles.note}>Он появится в одной из следующих версий сервиса.</p>
          <Button to="/">Вернуться к диалогам</Button>
        </StateMessage>
      </ScrollArea>
    </Fragment>
  )
}
