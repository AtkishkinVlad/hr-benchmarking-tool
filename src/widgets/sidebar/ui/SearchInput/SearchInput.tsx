import { setQuery } from '@/entities/conversation'
import { useAppDispatch, useAppSelector } from '@/shared/lib/redux'
import { SearchIcon } from '@/shared/ui'
import styles from './SearchInput.module.css'

export default function SearchInput() {
  const dispatch = useAppDispatch()
  const query = useAppSelector((s) => s.conversations.query)

  return (
    <label className={styles.search}>
      <SearchIcon size={18} />
      <input
        type="text"
        value={query}
        placeholder="Поиск по истории"
        aria-label="Поиск по истории диалогов"
        onChange={(e) => dispatch(setQuery(e.target.value))}
      />
    </label>
  )
}
