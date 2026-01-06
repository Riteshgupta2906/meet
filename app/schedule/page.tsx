'use client';

import { createInterview } from '../actions';
import styles from '../../styles/Home.module.css';

export default function SchedulePage() {
  return (
    <main className={styles.main} data-lk-theme="default">
      <div className="header">
        <h2>Schedule an Interview</h2>
      </div>
      <form
        action={createInterview}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          width: '100%',
          maxWidth: '400px',
        }}
      >
        <input
          name="userEmail"
          type="email"
          placeholder="Candidate Email"
          required
          className="lk-button"
          style={{
            background: 'var(--lk-bg2)',
            border: '1px solid var(--lk-border-color)',
            cursor: 'text',
          }}
        />
        <textarea
          name="jobDescription"
          placeholder="Job Description"
          required
          rows={4}
          className="lk-button"
          style={{
            background: 'var(--lk-bg2)',
            border: '1px solid var(--lk-border-color)',
            height: 'auto',
            cursor: 'text',
          }}
        />
        <textarea
          name="aiQuestionnaire"
          placeholder="AI Questionnaire (JSON)"
          required
          rows={6}
          className="lk-button"
          style={{
            background: 'var(--lk-bg2)',
            border: '1px solid var(--lk-border-color)',
            height: 'auto',
            cursor: 'text',
          }}
          defaultValue={JSON.stringify([{ question: 'Tell me about yourself' }], null, 2)}
        />
        <button
          type="submit"
          className="lk-button"
          style={{ marginTop: '1rem', backgroundColor: 'var(--lk-accent-bg)' }}
        >
          Generate Interview Link
        </button>
      </form>
    </main>
  );
}
