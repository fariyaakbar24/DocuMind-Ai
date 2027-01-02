
import { useState } from "react";
import { motion } from "framer-motion";

import {
  ClipboardList,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Trophy,
  BookOpen,
  LoaderCircle
} from "lucide-react";

import { apiFetch } from "../api";

import "./Quiz.css";


export default function Quiz({ pdfData }) {

  const [topic, setTopic] = useState("Important concepts");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("Beginner");
  const [language, setLanguage] = useState("English");

  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


  const current = questions[index];

  const selected = answers[index];

  const answered = selected !== undefined;


  const score = questions.reduce(

    (total, question, i) =>

      total + (
        answers[i] === question.correct_index ? 1 : 0
      ),

    0

  );


  const percentage = questions.length

    ? Math.round((score / questions.length) * 100)

    : 0;


  // Generate quiz with authentication

  async function generateQuiz() {

    if (!pdfData?.document_id || loading) return;

    setLoading(true);

    setError("");


    try {

      const response = await apiFetch("/quiz", {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({

          document_id: pdfData.document_id,

          topic: topic.trim() || "Important concepts",

          count: Number(count),

          difficulty,

          language

        })

      });


      const data = await response.json();


      if (!response.ok) {

        throw new Error(

          typeof data.detail === "string"

            ? data.detail

            : "Quiz generation failed"

        );

      }


      if (!data.questions?.length) {

        throw new Error("No quiz questions generated.");

      }


      setQuestions(data.questions);

      setIndex(0);

      setAnswers({});

      setFinished(false);


    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }

  }


  // Select an answer

  function selectAnswer(optionIndex) {

    if (answered || finished || loading) return;


    setAnswers(previous => {

      if (previous[index] !== undefined) {

        return previous;

      }


      return {

        ...previous,

        [index]: optionIndex

      };

    });

  }


  // Move to next question

  function nextQuestion() {

    if (!answered) return;


    if (index === questions.length - 1) {

      setFinished(true);

    } else {

      setIndex(previous => previous + 1);

    }

  }


  // Restart quiz

  function retakeQuiz() {

    setIndex(0);

    setAnswers({});

    setFinished(false);

  }


  return (

    <div className="quiz-page">


      <div className="quiz-heading">

        <span className="quiz-eyebrow">

          <Sparkles size={15} />

          AI POWERED ASSESSMENT

        </span>


        <h1>Knowledge Quiz</h1>


        <p>

          Test your understanding and strengthen your knowledge.

        </p>

      </div>


      <div className="quiz-panel">


        <div className="quiz-panel-title">

          <ClipboardList size={22} />

          <h2>Customize your quiz</h2>

        </div>


        <div className="quiz-document">

          <BookOpen size={20} />


          <span>

            {pdfData

              ? pdfData.filename

              : "Upload a PDF from your Library first"}

          </span>

        </div>


        <div className="quiz-settings">


          <label>

            Topic

            <input

              value={topic}

              disabled={loading}

              onChange={e => setTopic(e.target.value)}

              placeholder="Enter a topic"

            />

          </label>


          <label>

            Number of questions

            <select

              value={count}

              disabled={loading}

              onChange={e => setCount(Number(e.target.value))}

            >

              {[5, 10, 15, 20, 30].map(number => (

                <option key={number} value={number}>

                  {number} Questions

                </option>

              ))}

            </select>

          </label>


          <label>

            Difficulty

            <select

              value={difficulty}

              disabled={loading}

              onChange={e => setDifficulty(e.target.value)}

            >

              <option>Beginner</option>

              <option>Intermediate</option>

              <option>Advanced</option>

            </select>

          </label>


          <label>

            Language

            <select

              value={language}

              disabled={loading}

              onChange={e => setLanguage(e.target.value)}

            >

              <option>English</option>

              <option>Hindi</option>

              <option>Hinglish</option>

            </select>

          </label>


        </div>


        <button

          className="quiz-primary"

          onClick={generateQuiz}

          disabled={!pdfData?.document_id || loading}

        >

          {loading ? (

            <>

              <LoaderCircle
                className="quiz-spin"
                size={19}
              />

              Generating Quiz...

            </>

          ) : (

            <>

              <Sparkles size={19} />

              Generate Quiz

            </>

          )}

        </button>


        {error && (

          <div className="quiz-error">

            {error}

          </div>

        )}


      </div>


      {current && !finished && !loading && (

        <motion.div

          key={index}

          className="quiz-panel quiz-question-panel"

          initial={{ opacity: 0, y: 10 }}

          animate={{ opacity: 1, y: 0 }}

          transition={{ duration: 0.25 }}

        >


          <div className="quiz-progress-header">

            <span>

              Question {index + 1} of {questions.length}

            </span>


            <span>

              Score: {score}

            </span>

          </div>


          <div className="quiz-progress-track">

            <div

              className="quiz-progress-fill"

              style={{

                width: `${

                  (Object.keys(answers).length /

                    questions.length) * 100

                }%`

              }}

            />

          </div>


          <h2 className="quiz-question">

            {current.question}

          </h2>


          <div className="quiz-options">


            {current.options.map((option, optionIndex) => {

              let status = "";


              if (answered) {

                if (optionIndex === current.correct_index) {

                  status = "correct";

                } else if (selected === optionIndex) {

                  status = "incorrect";

                }

              }


              return (

                <button

                  key={optionIndex}

                  className={`quiz-option ${status}`}

                  disabled={answered}

                  onClick={() => selectAnswer(optionIndex)}

                >


                  <span className="quiz-option-letter">

                    {String.fromCharCode(65 + optionIndex)}

                  </span>


                  <span>{option}</span>


                  {status === "correct" && (

                    <CheckCircle2 size={21} />

                  )}


                  {status === "incorrect" && (

                    <XCircle size={21} />

                  )}


                </button>

              );

            })}


          </div>


          {answered && (

            <motion.div

              className={`quiz-feedback ${

                selected === current.correct_index

                  ? "correct"

                  : "incorrect"

              }`}

              initial={{ opacity: 0 }}

              animate={{ opacity: 1 }}

            >


              <h3>

                {selected === current.correct_index

                  ? "Correct answer!"

                  : "Incorrect answer"}

              </h3>


              <p>

                <strong>Correct answer: </strong>

                {current.options[current.correct_index]}

              </p>


              <p>{current.explanation}</p>


              <span className="quiz-source">

                <BookOpen size={15} />

                Source: Page {current.page}

              </span>


            </motion.div>

          )}


          <div className="quiz-actions">

            <button

              className="quiz-primary"

              disabled={!answered}

              onClick={nextQuestion}

            >

              {index === questions.length - 1

                ? "View Results"

                : "Next Question"}

              <ArrowRight size={18} />

            </button>

          </div>


        </motion.div>

      )}


      {finished && !loading && (

        <motion.div

          className="quiz-panel quiz-results"

          initial={{ opacity: 0, scale: 0.97 }}

          animate={{ opacity: 1, scale: 1 }}

        >


          <div className="quiz-trophy">

            <Trophy size={48} />

          </div>


          <h1>Quiz Completed!</h1>


          <p>

            {percentage >= 80

              ? "Strong performance!"

              : percentage >= 50

                ? "Keep practicing!"

                : "Review the concepts and try again."}

          </p>


          <div

            className="quiz-score-ring"

            style={{

              background: `conic-gradient(

                #a78bfa ${percentage}%,

                #30303c ${percentage}%

              )`

            }}

          >


            <div className="quiz-score-inner">

              <h1>{percentage}%</h1>

              <span>Final Score</span>

            </div>


          </div>


          <div className="quiz-stats">


            <div>

              <h2>{questions.length}</h2>

              <p>Total Questions</p>

            </div>


            <div>

              <h2 className="quiz-green">

                {score}

              </h2>

              <p>Correct</p>

            </div>


            <div>

              <h2 className="quiz-red">

                {questions.length - score}

              </h2>

              <p>Incorrect</p>

            </div>


          </div>


          <button

            className="quiz-primary"

            onClick={retakeQuiz}

          >

            <RotateCcw size={18} />

            Retake Quiz

          </button>


          <div className="quiz-review">


            <h2>Review Your Mistakes</h2>


            {score === questions.length && (

              <p>

                You answered every question correctly.

              </p>

            )}


            {questions.map((question, i) => {

              if (answers[i] === question.correct_index) {

                return null;

              }


              return (

                <div className="quiz-review-card" key={i}>


                  <h3>

                    {i + 1}. {question.question}

                  </h3>


                  <p className="quiz-red">

                    Your answer: {question.options[answers[i]]}

                  </p>


                  <p className="quiz-green">

                    Correct answer: {

                      question.options[question.correct_index]

                    }

                  </p>


                  <p>{question.explanation}</p>


                  <span className="quiz-source">

                    <BookOpen size={15} />

                    Page {question.page}

                  </span>


                </div>

              );

            })}


          </div>


        </motion.div>

      )}



    </div>

  );

}
