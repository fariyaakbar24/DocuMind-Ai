
import { useState } from "react";

import { motion } from "framer-motion";

import {

  BrainCircuit,
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  BookOpen,
  Layers,
  ShieldCheck,
  LoaderCircle

} from "lucide-react";

import { API, saveToken } from "../api";

import "./Auth.css";


function Auth({ onLogin }) {

  const [isSignup, setIsSignup] = useState(false);

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");


  function switchMode() {

    if (loading) return;

    setIsSignup(prev => !prev);

    setError("");

    setSuccess("");

    setPassword("");

    setConfirmPassword("");

    setShowPassword(false);

  }


  function getError(data) {

    if (typeof data.detail === "string") {

      return data.detail;

    }

    if (Array.isArray(data.detail)) {

      return data.detail
        .map(item => item.msg)
        .join(". ");

    }

    return "Something went wrong. Please try again.";

  }


  async function handleSubmit(e) {

    e.preventDefault();

    if (loading) return;

    setError("");

    setSuccess("");


    if (isSignup) {

      if (name.trim().length < 2) {

        setError("Please enter your full name.");

        return;

      }


      if (password.length < 8) {

        setError(
          "Password must contain at least 8 characters."
        );

        return;

      }


      if (password !== confirmPassword) {

        setError("Passwords do not match.");

        return;

      }

    }


    setLoading(true);


    try {

      if (isSignup) {

        const response = await fetch(

          `${API}/auth/signup`,

          {

            method: "POST",

            headers: {

              "Content-Type": "application/json"

            },

            body: JSON.stringify({

              name: name.trim(),

              email: email.trim(),

              password,

              confirm_password: confirmPassword

            })

          }

        );


        const data = await response.json();


        if (!response.ok) {

          throw new Error(getError(data));

        }


        setSuccess(

          "Account created successfully. Please sign in."

        );

        setIsSignup(false);

        setPassword("");

        setConfirmPassword("");

        setShowPassword(false);

      } else {

        const formData = new URLSearchParams();

        formData.append("username", email.trim());

        formData.append("password", password);


        const response = await fetch(

          `${API}/auth/login`,

          {

            method: "POST",

            headers: {

              "Content-Type":

                "application/x-www-form-urlencoded"

            },

            body: formData

          }

        );


        const data = await response.json();


        if (!response.ok) {

          throw new Error(getError(data));

        }


        saveToken(data.access_token);

        onLogin(data.user);

      }

    } catch (err) {

      setError(

        err.message === "Failed to fetch"

          ? "Unable to connect to server. Start your backend."

          : err.message

      );

    } finally {

      setLoading(false);

    }

  }


  return (

    <div className="auth-shell">


      {/* Left branding section */}

      <div className="auth-brand-panel">

        <div className="auth-brand">

          <div className="auth-logo">

            <BrainCircuit size={29} />

          </div>

          <div>

            <h2>documind<span>.</span></h2>

            <p>AI Learning Workspace</p>

          </div>

        </div>


        <motion.div

          className="auth-brand-content"

          initial={{ opacity: 0, y: 20 }}

          animate={{ opacity: 1, y: 0 }}

          transition={{ duration: 0.6 }}

        >

          <div className="auth-tag">

            <Sparkles size={15} />

            YOUR PERSONAL AI TEACHER

          </div>


          <h1>

            Learn smarter.

            <br />

            <span>Understand deeper.</span>

          </h1>


          <p>

            Turn your PDFs into an intelligent learning

            workspace with personalized AI explanations,

            flashcards, quizzes and mind maps.

          </p>


          <div className="auth-features">

            <div>

              <BookOpen size={21} />

              <span>Personal document library</span>

            </div>

            <div>

              <Sparkles size={21} />

              <span>AI-powered learning assistant</span>

            </div>

            <div>

              <Layers size={21} />

              <span>Interactive study tools</span>

            </div>

            <div>

              <ShieldCheck size={21} />

              <span>Account-based document access</span>

            </div>

          </div>


          <div className="auth-decoration">

            <div className="auth-orbit auth-orbit-one" />

            <div className="auth-orbit auth-orbit-two" />

            <div className="auth-brain">

              <BrainCircuit size={80} />

            </div>

          </div>

        </motion.div>


        <p className="auth-footer">

          © {new Date().getFullYear()} DocuMind AI

        </p>

      </div>


      {/* Right authentication section */}

      <div className="auth-form-panel">

        <motion.div

          key={isSignup ? "signup" : "login"}

          className="auth-card"

          initial={{ opacity: 0, y: 15 }}

          animate={{ opacity: 1, y: 0 }}

          transition={{ duration: 0.3 }}

        >

          <div className="auth-card-icon">

            <BrainCircuit size={32} />

          </div>


          <h2>

            {isSignup

              ? "Create your account"

              : "Welcome back"}

          </h2>


          <p className="auth-subtitle">

            {isSignup

              ? "Start your personalized learning journey."

              : "Sign in to continue your learning journey."}

          </p>


          {error && (

            <div className="auth-error" role="alert">

              {error}

            </div>

          )}


          {success && (

            <div className="auth-success" role="status">

              {success}

            </div>

          )}


          <form onSubmit={handleSubmit}>


            {isSignup && (

              <label>

                Full name

                <div className="auth-input">

                  <UserRound size={19} />

                  <input

                    type="text"

                    placeholder="Enter your name"

                    value={name}

                    onChange={e => setName(e.target.value)}

                    autoComplete="name"

                    maxLength={80}

                    required

                  />

                </div>

              </label>

            )}


            <label>

              Email address

              <div className="auth-input">

                <Mail size={19} />

                <input

                  type="email"

                  placeholder="you@example.com"

                  value={email}

                  onChange={e => setEmail(e.target.value)}

                  autoComplete="email"

                  required

                />

              </div>

            </label>


            <label>

              Password

              <div className="auth-input">

                <LockKeyhole size={19} />

                <input

                  type={showPassword ? "text" : "password"}

                  placeholder="Enter your password"

                  value={password}

                  onChange={e => setPassword(e.target.value)}

                  autoComplete={

                    isSignup

                      ? "new-password"

                      : "current-password"

                  }

                  maxLength={128}

                  required

                />

                <button

                  type="button"

                  className="auth-eye"

                  aria-label={

                    showPassword

                      ? "Hide password"

                      : "Show password"

                  }

                  onClick={() => setShowPassword(prev => !prev)}

                >

                  {showPassword

                    ? <EyeOff size={18} />

                    : <Eye size={18} />}

                </button>

              </div>

            </label>


            {isSignup && (

              <label>

                Confirm password

                <div className="auth-input">

                  <LockKeyhole size={19} />

                  <input

                    type={showPassword ? "text" : "password"}

                    placeholder="Repeat your password"

                    value={confirmPassword}

                    onChange={e =>

                      setConfirmPassword(e.target.value)

                    }

                    autoComplete="new-password"

                    maxLength={128}

                    required

                  />

                </div>

                <small className="auth-password-hint">

                  Use at least 8 characters.

                </small>

              </label>

            )}


            <button

              type="submit"

              className="auth-submit"

              disabled={loading}

            >

              {loading ? (

                <>

                  <LoaderCircle

                    size={20}

                    className="auth-spin"

                  />

                  Please wait...

                </>

              ) : (

                <>

                  {isSignup

                    ? "Create account"

                    : "Sign in"}

                  <ArrowRight size={19} />

                </>

              )}

            </button>

          </form>


          <div className="auth-switch">

            {isSignup

              ? "Already have an account?"

              : "Don't have an account?"}

            <button

              type="button"

              onClick={switchMode}

              disabled={loading}

            >

              {isSignup ? "Sign in" : "Sign up"}

            </button>

          </div>


          <div className="auth-security">

            <ShieldCheck size={16} />

            Passwords are securely hashed.

          </div>

        </motion.div>

      </div>

    </div>

  );

}

export default Auth;
