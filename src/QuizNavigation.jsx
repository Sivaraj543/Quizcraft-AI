import "./QuizNavigation.css"

const QuizNavigation = ({
  totalQuestions,
  currentQuestion,
  answers = {},
  onNavigate,
  disabled = false,
}) => {
  const answeredCount = Object.keys(answers).filter(
    (key) => answers[key] !== undefined
      && answers[key] !== null
      && answers[key] !== "",
  ).length

  const progress = totalQuestions > 0
    ? (answeredCount / totalQuestions) * 100
    : 0

  return (
    <aside className="quiz-navigation" aria-label="Quiz progress">
      <h3>Progress</h3>
      <p>Answered {answeredCount}/{totalQuestions}</p>

      <div
        className="progress-bar"
        role="progressbar"
        aria-label="Quiz progress"
        aria-valuemin="0"
        aria-valuemax={totalQuestions}
        aria-valuenow={answeredCount}
      >
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <h3 className="navigation-title">Question Navigation</h3>

      <div className="question-grid" aria-label="Question navigation">
        {Array.from({ length: totalQuestions }, (_, index) => {
          const isCurrent = index === currentQuestion
          const isAnswered = answers[index] !== undefined
            && answers[index] !== null
            && answers[index] !== ""

          let status = "not-answered"
          if (isCurrent) {
            status = "current"
          } else if (isAnswered) {
            status = "answered"
          }

          return (
            <button
              type="button"
              key={index}
              className={`question-number ${status}`}
              disabled={disabled}
              onClick={() => onNavigate(index)}
              aria-label={`Go to question ${index + 1}`}
              aria-current={isCurrent ? "step" : undefined}
            >
              {index + 1}
            </button>
          )
        })}
      </div>

      <div className="navigation-legend">
        <h4>Legend</h4>
        <div>
          <span className="legend-dot current-dot" />
          Current Question
        </div>
        <div>
          <span className="legend-dot answered-dot" />
          Answered
        </div>
        <div>
          <span className="legend-dot unanswered-dot" />
          Not Answered
        </div>
      </div>
    </aside>
  )
}

export default QuizNavigation
