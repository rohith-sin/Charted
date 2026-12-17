import { useEffect, useState, type FormEvent } from 'react'
import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react'
import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../amplify/data/resource'
import './App.css'

const client = generateClient<Schema>()

type Todo = Schema['Todo']['type']

// Temporary smoke test for auth + data. Replace with Charted's real screens.
function Todos() {
  const { user, signOut } = useAuthenticator((ctx) => [ctx.user])
  const [todos, setTodos] = useState<Todo[]>([])
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // observeQuery returns the owner's items and stays in sync with creates and deletes.
    const sub = client.models.Todo.observeQuery().subscribe({
      next: ({ items }) => setTodos([...items]),
      error: (e: unknown) => setError(String(e)),
    })
    return () => sub.unsubscribe()
  }, [])

  async function add(e: FormEvent) {
    e.preventDefault()
    const text = content.trim()
    if (!text) return
    const { errors } = await client.models.Todo.create({ content: text })
    if (errors?.length) setError(errors.map((x) => x.message).join('; '))
    else setContent('')
  }

  async function remove(id: string) {
    const { errors } = await client.models.Todo.delete({ id })
    if (errors?.length) setError(errors.map((x) => x.message).join('; '))
  }

  return (
    <main style={{ maxWidth: 480, margin: '2rem auto', padding: '0 1rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Charted</h1>
        <button type="button" onClick={signOut}>
          Sign out
        </button>
      </header>
      <p>Signed in as {user?.signInDetails?.loginId ?? user?.username}</p>

      <form onSubmit={add} style={{ display: 'flex', gap: 8 }}>
        <input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="New todo"
          aria-label="New todo"
          style={{ flex: 1 }}
        />
        <button type="submit">Add</button>
      </form>

      {error && <p role="alert">{error}</p>}

      <ul>
        {todos.map((t) => (
          <li key={t.id}>
            {t.content}{' '}
            <button type="button" onClick={() => remove(t.id)} aria-label={`Delete ${t.content}`}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      {todos.length === 0 && <p>No todos yet.</p>}
    </main>
  )
}

export default function App() {
  return <Authenticator>{() => <Todos />}</Authenticator>
}
