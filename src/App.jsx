import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import logoSrc from './assets/Logo.png'
import QuizNavigation from './QuizNavigation.jsx'

async function api(path, options = {}, csrfToken = '') {
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (csrfToken && !['GET', 'HEAD'].includes(options.method || 'GET')) {
    headers.set('X-CSRF-Token', csrfToken)
  }

  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers,
  })
  const payload = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : {}

  if (!response.ok) {
    throw new Error(payload.error || 'The request could not be completed.')
  }
  return payload
}

function App() {
  const [auth, setAuth] = useState(null)
  const [ready, setReady] = useState(false)
  const [startupError, setStartupError] = useState('')

  useEffect(() => {
    api('/api/auth/session')
      .then((session) => {
        if (session.authenticated) {
          setAuth({ user: session.user, csrfToken: session.csrfToken })
        }
      })
      .catch((error) => setStartupError(error.message))
      .finally(() => setReady(true))
  }, [])

  if (!ready) {
    return <div className="app-loading">Loading QuizCraft AI…</div>
  }

  if (startupError) {
    return <div className="app-loading">{startupError}</div>
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={auth
            ? <Navigate to="/" replace />
            : <LoginPage setAuth={setAuth} />}
        />
        <Route
          path="/register"
          element={auth
            ? <Navigate to="/" replace />
            : <RegisterPage />}
        />
        <Route element={<RequireAuth auth={auth} />}>
          <Route element={<SiteLayout auth={auth} setAuth={setAuth} />}>
            <Route path="/" element={<HomePage user={auth?.user} />} />
            <Route path="/index" element={<Navigate to="/" replace />} />
            <Route path="/setup" element={<SetupPage auth={auth} />} />
            <Route path="/quiz" element={<QuizPage auth={auth} />} />
            <Route path="/result" element={<ResultPage />} />
            <Route path="/profile" element={<ProfilePage auth={auth} setAuth={setAuth} />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to={auth ? '/' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  )
}

function RequireAuth({ auth }) {
  const location = useLocation()
  if (!auth) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <SiteOutlet />
}

function SiteOutlet() {
  return <Outlet />
}

function SiteLayout({ auth, setAuth }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function logout() {
    try {
      await api('/api/auth/logout', { method: 'POST' }, auth.csrfToken)
      setAuth(null)
      navigate('/login', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <>
      <header className="site-header">
        <Link className="brand site-brand" to="/" aria-label="QuizCraft AI home">
          <img className="brand-logo" src={logoSrc} alt="QuizCraft AI" />
        </Link>
        <div className="header-actions">
          <span className="header-note">Learn something new today</span>
          <Link className="profile-link" to="/profile">
            <span className="profile-avatar">
              {auth.user.name?.[0]?.toUpperCase() || 'U'}
            </span>
            <span>Profile</span>
          </Link>
          <button className="header-logout-button" onClick={logout} type="button">
            Log out
          </button>
        </div>
      </header>
      <main className="page">
        {error && <div className="api-error" role="alert">{error}</div>}
        <Outlet />
      </main>
      <footer className="site-footer">A little practice goes a long way.</footer>
    </>
  )
}

function AuthShell({ children, registering = false }) {
  return (
    <div className="login-container">
      <aside className="welcome-section">
        <Link className="brand auth-brand" to="/login" aria-label="QuizCraft AI">
          <img className="brand-logo auth-brand-logo" src={logoSrc} alt="QuizCraft AI" />
        </Link>
        <div className="welcome-content">
          <h1>
            {registering
              ? 'Start your learning journey.'
              : <>Learn smarter.<br />Test yourself.</>}
          </h1>
          <p>
            {registering
              ? 'Create an account and experience AI-powered question generation.'
              : 'Generate intelligent quizzes, practice different topics, and track your learning progress with AI.'}
          </p>
          <div className="welcome-tag">
            {registering ? 'Learn. Practice. Improve.' : 'Your AI-powered learning companion'}
          </div>
        </div>
        <div className="welcome-footer">© 2026 QuizCraft AI. All rights reserved.</div>
      </aside>
      <section className="form-section">
        <div className="login-box">
          <Link className="mobile-brand auth-brand" to="/login" aria-label="QuizCraft AI">
            <img className="brand-logo auth-brand-logo" src={logoSrc} alt="QuizCraft AI" />
          </Link>
          {children}
        </div>
      </section>
    </div>
  )
}

function LoginPage({ setAuth }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const notice = location.state?.notice

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    try {
      const response = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
          remember: form.get('remember') === 'on',
        }),
      })
      setAuth({ user: response.user, csrfToken: response.csrfToken })
      navigate(location.state?.from || '/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <h1>Welcome back!</h1>
      <p className="subtitle">Enter your details to access your account.</p>
      {notice && <div className="auth-notice" role="status">{notice}</div>}
      {error && <div className="api-error" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <div className="form-group">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" placeholder="Enter your email" autoComplete="email" required />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required />
        </div>
        <div className="form-options">
          <label className="remember">
            <input name="remember" type="checkbox" />
            Remember me
          </label>
        </div>
        <button className="login-button" disabled={busy} type="submit">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="signup-text">
        Don’t have an account? <Link to="/register">Create account</Link>
      </p>
    </AuthShell>
  )
}

function RegisterPage() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    try {
      const response = await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          password: form.get('password'),
        }),
      })
      navigate('/login', { replace: true, state: { notice: response.message } })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell registering>
      <h1>Create account</h1>
      <p className="subtitle">Enter your details to get started.</p>
      {error && <div className="api-error" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <div className="form-group">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" type="text" placeholder="Enter your name" autoComplete="name" required />
        </div>
        <div className="form-group">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" placeholder="Enter your email" autoComplete="email" required />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" placeholder="Create a password" autoComplete="new-password" minLength={8} required />
        </div>
        <button className="login-button" disabled={busy} type="submit">
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="signup-text">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  )
}

function HomePage({ user }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">YOUR PERSONAL QUIZ</span>
          <h1>Make learning<br />feel like a game.</h1>
          <p>Hi {user?.name?.split(' ')[0]}, create a quiz from a topic or upload a PDF to practice from your study material.</p>
          <Link className="button button-primary" to="/setup">
            Create a quiz <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-sparkle sparkle-one">✦</div>
          <div className="art-card">
            <div className="art-card-top"><span>QUICK QUIZ</span><span className="art-dots">•••</span></div>
            <div className="art-question">What will you<br />learn today?</div>
            <div className="art-option"><span className="art-check">✓</span> Something interesting</div>
            <div className="art-option muted-option"><span className="art-circle" /> A new challenge</div>
          </div>
          <div className="art-sparkle sparkle-two">✦</div>
        </div>
      </section>
      <section className="feature-row" aria-label="How it works">
        <article className="feature">
          <span className="feature-number">01</span>
          <h2>Choose your topic</h2>
          <p>Study what you care about, from science to history.</p>
        </article>
        <article className="feature">
          <span className="feature-number">02</span>
          <h2>Answer at your pace</h2>
          <p>Take a moment with each question and trust your thinking.</p>
        </article>
        <article className="feature">
          <span className="feature-number">03</span>
          <h2>See how you did</h2>
          <p>Get your score as soon as you finish the quiz.</p>
        </article>
      </section>
    </>
  )
}

function SetupPage({ auth }) {
  const navigate = useNavigate()
  const [sourceMode, setSourceMode] = useState('topic')
  const [selectedFile, setSelectedFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function choosePdf(file) {
    setError('')
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setSelectedFile(null)
      setError('Choose a PDF file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null)
      setError('The PDF must be 10 MB or smaller.')
      return
    }
    setSelectedFile(file)
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)

    if (sourceMode === 'pdf' && !selectedFile) {
      setError('Choose a PDF file to upload.')
      return
    }

    setBusy(true)
    try {
      if (sourceMode === 'pdf') {
        const upload = new FormData()
        upload.set('file', selectedFile)
        upload.set('num_questions', form.get('num_questions'))
        upload.set('difficulty', form.get('difficulty'))
        await api('/api/quiz/from-pdf', {
          method: 'POST',
          body: upload,
        }, auth.csrfToken)
      } else {
        await api('/api/quiz', {
          method: 'POST',
          body: JSON.stringify({
            subject: form.get('subject'),
            topic: form.get('topic'),
            num_questions: Number(form.get('num_questions')),
            difficulty: form.get('difficulty'),
          }),
        }, auth.csrfToken)
      }
      navigate('/quiz')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="form-layout">
      <div className="form-intro">
        <span className="eyebrow">FIRST, THE DETAILS</span>
        <h1>Build your<br />next quiz.</h1>
        <p>Tell us what you want to learn. We’ll take it from there.</p>
        <Link className="text-link" to="/">← Back to home</Link>
      </div>
      <form className="panel form-panel" onSubmit={submit}>
        <div className="panel-heading">
          <span className="step-tag">QUIZ SOURCE</span>
          <h2>How would you like to create it?</h2>
        </div>
        {error && <div className="error-message" role="alert">{error}</div>}
        <div className="source-tabs" role="tablist" aria-label="Quiz source">
          <button
            className={`source-tab ${sourceMode === 'topic' ? 'active' : ''}`}
            type="button"
            role="tab"
            aria-selected={sourceMode === 'topic'}
            onClick={() => setSourceMode('topic')}
          >
            Enter a topic
          </button>
          <button
            className={`source-tab ${sourceMode === 'pdf' ? 'active' : ''}`}
            type="button"
            role="tab"
            aria-selected={sourceMode === 'pdf'}
            onClick={() => setSourceMode('pdf')}
          >
            Upload a PDF
          </button>
        </div>
        {sourceMode === 'topic' ? (
          <>
            <label className="field">
              <span>Subject</span>
              <input name="subject" placeholder="e.g. Biology" required />
            </label>
            <label className="field">
              <span>Topic</span>
              <input name="topic" placeholder="e.g. The human heart" required />
            </label>
          </>
        ) : (
          <div className="pdf-source">
            <span className="field-label">Upload your study material</span>
            <label
              className={`upload-dropzone ${dragging ? 'dragging' : ''} ${selectedFile ? 'has-file' : ''}`}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                choosePdf(event.dataTransfer.files?.[0])
              }}
            >
              <input
                className="upload-input"
                type="file"
                accept=".pdf,application/pdf"
                aria-label="Choose a PDF file"
                onChange={(event) => choosePdf(event.target.files?.[0])}
              />
              <span className="upload-icon" aria-hidden="true">
                {selectedFile ? '✓' : '↑'}
              </span>
              <strong>{selectedFile ? selectedFile.name : 'Choose or drop a PDF file'}</strong>
              <span className="upload-caption">
                {selectedFile
                  ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Click to change`
                  : 'PDF only · Up to 10 MB'}
              </span>
            </label>
            <p className="privacy-note">
              Up to 30,000 characters of text are sent to Google AI; the PDF is not saved. Scanned PDFs need OCR.
            </p>
          </div>
        )}
        <div className="settings-heading">
          <span className="step-tag">QUIZ SETTINGS</span>
          <span className="settings-caption">Customize your practice</span>
        </div>
        <div className="field-row">
          <label className="field">
            <span>Number of questions</span>
            <input name="num_questions" type="number" min="1" max="20" defaultValue="5" required />
          </label>
          <label className="field">
            <span>Difficulty</span>
            <select name="difficulty" defaultValue="medium">
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>
        <button className="button button-primary button-full" disabled={busy} type="submit">
          {busy
            ? 'Generating your quiz…'
            : <>Generate questions from {sourceMode === 'pdf' ? 'PDF' : 'topic'} <span aria-hidden="true">→</span></>}
        </button>
        <p className="form-footnote">Your quiz will be ready in just a moment.</p>
      </form>
    </section>
  )
}

function QuizPage({ auth }) {
  const navigate = useNavigate()
  const [quiz, setQuiz] = useState(null)
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('/api/quiz')
      .then((response) => {
        setQuiz(response)
        setSelected(response.selected_answer || '')
      })
      .catch((requestError) => {
        setError(requestError.message)
        if (requestError.message === 'Start a quiz first.') navigate('/setup', { replace: true })
      })
  }, [navigate])

  async function navigateToQuestion(questionIndex) {
    const questionNumber = questionIndex + 1
    if (busy || questionNumber === quiz.question_number) return
    setBusy(true)
    setError('')
    try {
      const body = { question_number: questionNumber }
      if (selected) body.option = selected
      const response = await api('/api/quiz/navigate', {
        method: 'POST',
        body: JSON.stringify(body),
      }, auth.csrfToken)
      setQuiz(response)
      setSelected(response.selected_answer || '')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!selected) return
    setBusy(true)
    setError('')
    try {
      const response = await api('/api/quiz/answer', {
        method: 'POST',
        body: JSON.stringify({ option: selected }),
      }, auth.csrfToken)
      if (response.completed) {
        navigate('/result', { replace: true })
      } else {
        setQuiz(response)
        setSelected(response.selected_answer || '')
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  if (!quiz) {
    return <section className="quiz-layout">{error ? <div className="api-error">{error}</div> : 'Loading question…'}</section>
  }

  return (
    <section className="quiz-layout quiz-with-sidebar">
      <QuizNavigation
        totalQuestions={quiz.total}
        currentQuestion={quiz.question_number - 1}
        answers={Object.fromEntries(
          quiz.answered_questions.map((questionNumber) => [questionNumber - 1, true]),
        )}
        onNavigate={navigateToQuestion}
        disabled={busy}
      />

      <div className="quiz-main">
        <div className="quiz-heading">
          <span className="eyebrow">TAKE YOUR TIME</span>
          <p className="question-count">QUESTION <strong>{quiz.question_number}</strong> / {quiz.total}</p>
        </div>
        <form className="panel quiz-panel" onSubmit={submit}>
          {error && <div className="api-error" role="alert">{error}</div>}
          <h1>{quiz.question.question}</h1>
          <p className="answer-hint">Choose one answer</p>
          <div className="option-list">
            {quiz.question.options.map((option, index) => {
              const letter = 'ABCD'[index]
              return (
                <label className="answer-option" key={`${letter}-${option}`}>
                  <input
                    type="radio"
                    name="option"
                    value={letter}
                    checked={selected === letter}
                    onChange={() => setSelected(letter)}
                    disabled={busy}
                    required
                  />
                  <span className="option-letter">{letter}</span>
                  <span className="option-text">{option}</span>
                </label>
              )
            })}
          </div>
          <button className="button button-primary button-full" disabled={!selected || busy} type="submit">
            {busy ? 'Saving answer…' : <>Submit answer <span aria-hidden="true">→</span></>}
          </button>
        </form>
      </div>
    </section>
  )
}

function ResultPage() {
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/api/results')
      .then(setResult)
      .catch((requestError) => setError(requestError.message))
  }, [])

  if (error) {
    return (
      <section className="result-wrap">
        <div className="api-error" role="alert">{error}</div>
        <Link className="button button-primary" to="/setup">Start a quiz</Link>
      </section>
    )
  }
  if (!result) return <section className="result-wrap">Loading your score…</section>

  return (
    <section className="result-wrap">
      <div className="result-icon" aria-hidden="true">✓</div>
      <span className="eyebrow">QUIZ COMPLETE</span>
      <h1>Nice work!</h1>
      <p className="result-copy">Here’s how you did on your quiz.</p>
      <div className="score-card">
        <span className="score-label">YOUR SCORE</span>
        <p className="score"><strong>{result.score}</strong><span> / {result.total}</span></p>
        <p className="score-caption">correct answers · {Math.round(result.percentage)}%</p>
      </div>
      <div className="result-review">
        <details>
          <summary>Review your answers</summary>
          <AnswerReview answers={result.review} />
        </details>
      </div>
      <Link className="button button-primary" to="/setup">Try another quiz <span aria-hidden="true">→</span></Link>
      <Link className="text-link result-home" to="/">Back to home</Link>
    </section>
  )
}

function AnswerReview({ answers }) {
  return (
    <div className="test-review">
      {answers.map((answer, questionIndex) => (
        <article className="review-question" key={`${questionIndex}-${answer.question}`}>
          <h3>{questionIndex + 1}. {answer.question}</h3>
          <ul>
            {answer.options.map((option, optionIndex) => {
              const letter = 'ABCD'[optionIndex]
              const correct = letter === answer.correct_answer
              const selected = letter === answer.selected_answer
              return (
                <li className={correct ? 'correct-option' : selected ? 'wrong-option' : ''} key={`${letter}-${option}`}>
                  <span>{letter})</span> {option}
                  {correct && <strong>Correct</strong>}
                  {!correct && selected && <strong>Your answer</strong>}
                </li>
              )
            })}
          </ul>
        </article>
      ))}
    </div>
  )
}

function ProfilePage({ auth, setAuth }) {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('/api/profile')
      .then((response) => setProfile(response))
      .catch((requestError) => setError(requestError.message))
  }, [])

  async function deleteAccount() {
    if (!window.confirm('Are you sure you want to permanently delete your account and all test history?')) return
    setBusy(true)
    setError('')
    try {
      await api('/api/account', { method: 'DELETE' }, auth.csrfToken)
      setAuth(null)
      navigate('/login', {
        replace: true,
        state: { notice: 'Your account and test history have been deleted.' },
      })
    } catch (requestError) {
      setError(requestError.message)
      setBusy(false)
    }
  }

  if (error && !profile) return <div className="api-error" role="alert">{error}</div>
  if (!profile) return <div>Loading your profile…</div>

  return (
    <section className="profile-page">
      <div className="profile-heading">
        <div>
          <span className="eyebrow">YOUR LEARNING SPACE</span>
          <h1>My profile</h1>
          <p>{profile.user.name} <span className="profile-email">{profile.user.email}</span></p>
        </div>
        <Link className="button button-primary" to="/setup">Start a new quiz <span aria-hidden="true">→</span></Link>
      </div>
      {error && <div className="api-error" role="alert">{error}</div>}
      <section className="dashboard-grid" aria-label="Quiz performance summary">
        <article className="stat-card">
          <span className="stat-label">QUIZZES TAKEN</span>
          <strong>{profile.dashboard.test_count}</strong>
          <span className="stat-caption">completed tests</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">AVERAGE SCORE</span>
          <strong>{profile.dashboard.average}<small>%</small></strong>
          <span className="stat-caption">across all quizzes</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">PERSONAL BEST</span>
          <strong>{Math.round(profile.dashboard.best)}<small>%</small></strong>
          <span className="stat-caption">highest quiz score</span>
        </article>
      </section>

      {profile.tests.length ? (
        <>
          <section className="profile-section">
            <div className="section-heading">
              <div><span className="step-tag">YOUR PROGRESS</span><h2>Recent scores</h2></div>
              <span className="muted-caption">Newest first</span>
            </div>
            <div className="progress-chart" role="list" aria-label="Recent quiz scores">
              {profile.tests.slice(0, 8).map((test) => (
                <article className="progress-item" key={test.id} role="listitem" title={`${test.topic}: ${Math.round(test.percentage)}%`}>
                  <span>{test.topic}</span>
                  <progress className="progress-track" max="100" value={test.percentage} aria-label={`${test.topic} score`} />
                  <strong>{Math.round(test.percentage)}%</strong>
                </article>
              ))}
            </div>
          </section>
          <section className="profile-section">
            <div className="section-heading">
              <div><span className="step-tag">YOUR TESTS</span><h2>Test history</h2></div>
              <span className="muted-caption">{profile.tests.length} total</span>
            </div>
            <div className="history-list">
              {profile.tests.map((test) => (
                <details className="history-item" key={test.id}>
                  <summary>
                    <span className="history-topic">
                      <strong>{test.topic}</strong>
                      <small>{test.subject || 'Quiz'}{test.difficulty ? ` · ${test.difficulty[0].toUpperCase()}${test.difficulty.slice(1)}` : ''} · {test.created_at}</small>
                    </span>
                    <span className="history-score">{test.score}/{test.total_questions} <small>({Math.round(test.percentage)}%)</small></span>
                    <span className="history-chevron" aria-hidden="true">⌄</span>
                  </summary>
                  <AnswerReview answers={test.answers} />
                </details>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section className="empty-history panel">
          <span className="empty-icon" aria-hidden="true">✦</span>
          <h2>Your progress starts here</h2>
          <p>After you finish a quiz, your score and answer review will show up here.</p>
          <Link className="button button-primary" to="/setup">Take your first quiz <span aria-hidden="true">→</span></Link>
        </section>
      )}

      <section className="danger-zone">
        <div>
          <span className="step-tag">ACCOUNT</span>
          <h2>Delete your account</h2>
          <p>This permanently deletes your account and all saved test history.</p>
        </div>
        <button className="button button-danger" disabled={busy} onClick={deleteAccount} type="button">
          {busy ? 'Deleting…' : 'Delete account'}
        </button>
      </section>
    </section>
  )
}

export default function AppRoot() {
  return <App />
}
