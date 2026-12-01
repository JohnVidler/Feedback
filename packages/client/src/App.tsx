import { Create } from './views/Create.tsx'
import { Landing } from './views/Landing.tsx'
import { Manage } from './views/Manage.tsx'
import { Screen } from './views/Screen.tsx'
import { Voter } from './views/Voter.tsx'
import { Notice } from './components/ui.tsx'
import { usePath } from './router.ts'

export default function App() {
  const path = usePath()
  const [, view, code] = path.split('/')
  const valid = /^\d{4}$/.test(code ?? '')
  if (path === '/') return <Landing />
  if (view === 'new') return <Create />
  if (valid && view === 'r') return <Voter code={code} />
  if (valid && view === 'manage') return <Manage code={code} />
  if (valid && view === 'screen') return <Screen code={code} />
  return <Notice>Page not found</Notice>
}
