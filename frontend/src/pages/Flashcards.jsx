
import { useState } from "react";
import { motion } from "framer-motion";

import {
  Layers,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Check,
  X,
  BookOpen,
  LoaderCircle
} from "lucide-react";

import { apiFetch } from "../api";

import "./Flashcards.css";


export default function Flashcards({ pdfData }) {

  const [topic, setTopic] = useState("Important concepts");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("Beginner");
  const [language, setLanguage] = useState("English");

  const [cards, setCards] = useState([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


  const known = Object.values(ratings).filter(

    value => value === "known"

  ).length;


  const learning = Object.values(ratings).filter(

    value => value === "learning"

  ).length;


  // Generate flashcards with authentication

  async function generateCards() {

    if (loading) return;


    if (!pdfData?.document_id) {

      setError("Please upload a PDF first.");

      return;

    }


    setLoading(true);

    setError("");


    try {

      const response = await apiFetch(

        "/flashcards",

        {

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

        }

      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(

          typeof data.detail === "string"

            ? data.detail

            : "Flashcard generation failed"

        );

      }


      if (!data.flashcards?.length) {

        throw new Error("No flashcards generated.");

      }


      setCards(data.flashcards);

      setIndex(0);

      setFlipped(false);

      setRatings({});


    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }

  }


  // Move between flashcards

  function moveCard(direction) {

    setIndex(previous =>

      Math.max(

        0,

        Math.min(

          cards.length - 1,

          previous + direction

        )

      )

    );

    setFlipped(false);

  }


  // Track learning progress

  function rateCard(value) {

    setRatings(previous => ({

      ...previous,

      [index]: value

    }));


    if (index < cards.length - 1) {

      moveCard(1);

    }

  }


  // Restart study session

  function resetProgress() {

    setIndex(0);

    setFlipped(false);

    setRatings({});

  }


  const current = cards[index];


  return (

    <section className="fc-page">


      <div className="fc-heading">

        <div className="fc-icon">

          <Layers size={26} />

        </div>


        <div>

          <h1>AI Flashcards</h1>

          <p>Learn. Recall. Remember.</p>

        </div>

      </div>


      <div className="fc-panel">


        <h2>Create your study deck</h2>


        <p className="fc-muted">

          Generate flashcards from your uploaded document.

        </p>


        <div className="fc-document">

          <BookOpen size={18} />

          {pdfData?.filename || "No PDF uploaded"}

        </div>


        <label>Topic</label>


        <input

          value={topic}

          onChange={e => setTopic(e.target.value)}

          placeholder="Enter a topic"

        />


        <div className="fc-grid">


          <div>

            <label>Flashcards</label>

            <select

              value={count}

              onChange={e => setCount(e.target.value)}

            >

              <option value={5}>5 cards</option>

              <option value={10}>10 cards</option>

              <option value={15}>15 cards</option>

              <option value={20}>20 cards</option>

              <option value={30}>30 cards</option>

            </select>

          </div>


          <div>

            <label>Difficulty</label>

            <select

              value={difficulty}

              onChange={e => setDifficulty(e.target.value)}

            >

              <option>Beginner</option>

              <option>Intermediate</option>

              <option>Advanced</option>

            </select>

          </div>


          <div>

            <label>Language</label>

            <select

              value={language}

              onChange={e => setLanguage(e.target.value)}

            >

              <option>English</option>

              <option>Hindi</option>

              <option>Hinglish</option>

            </select>

          </div>


        </div>


        <button

          className="fc-primary"

          onClick={generateCards}

          disabled={loading || !pdfData?.document_id}

        >

          {loading ? (

            <LoaderCircle

              className="fc-spin"

              size={19}

            />

          ) : (

            <Sparkles size={19} />

          )}


          {loading

            ? "Generating flashcards..."

            : "Generate Flashcards"}

        </button>


        {error && (

          <p className="fc-error">

            {error}

          </p>

        )}


      </div>


      {current && (

        <div className="fc-panel">


          <div className="fc-stats">


            <div>

              <span>Total cards</span>

              <strong>{cards.length}</strong>

            </div>


            <div>

              <span>Mastered</span>

              <strong className="fc-green">

                {known}

              </strong>

            </div>


            <div>

              <span>Learning</span>

              <strong className="fc-orange">

                {learning}

              </strong>

            </div>


          </div>


          <div className="fc-progress">

            <div

              style={{

                width: `${

                  ((known + learning) / cards.length) * 100

                }%`

              }}

            />

          </div>


          <div className="fc-counter">

            Card {index + 1} of {cards.length}

          </div>


          <motion.button

            type="button"

            key={`${index}-${flipped}`}

            initial={{ rotateY: -70, opacity: 0 }}

            animate={{ rotateY: 0, opacity: 1 }}

            transition={{ duration: 0.3 }}

            className={`fc-card ${flipped ? "fc-answer" : ""}`}

            onClick={() => setFlipped(!flipped)}

          >

            <span className="fc-card-label">

              {flipped ? "ANSWER" : "QUESTION"}

            </span>


            <h2>

              {flipped

                ? current.answer

                : current.question}

            </h2>


            <span className="fc-muted">

              Click to flip

            </span>


          </motion.button>


          <p className="fc-source">

            Source: Page {current.page}

          </p>


          <div className="fc-navigation">


            <button

              onClick={() => moveCard(-1)}

              disabled={index === 0}

            >

              <ChevronLeft size={18} />

              Previous

            </button>


            <button

              onClick={() => setFlipped(!flipped)}

            >

              <RotateCcw size={18} />

              Flip

            </button>


            <button

              onClick={() => moveCard(1)}

              disabled={index === cards.length - 1}

            >

              Next

              <ChevronRight size={18} />

            </button>


          </div>


          {flipped && (

            <div className="fc-rating">


              <button

                className="fc-again"

                onClick={() => rateCard("learning")}

              >

                <X size={18} />

                Still Learning

              </button>


              <button

                className="fc-known"

                onClick={() => rateCard("known")}

              >

                <Check size={18} />

                Got It

              </button>


            </div>

          )}


          {known + learning === cards.length && (

            <p className="fc-complete">

              Study session completed!

            </p>

          )}


          <button

            className="fc-reset"

            onClick={resetProgress}

          >

            <RotateCcw size={16} />

            Restart Session

          </button>


        </div>

      )}


    </section>

  );

}
