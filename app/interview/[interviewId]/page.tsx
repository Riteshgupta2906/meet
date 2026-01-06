import prisma from '@/lib/prisma';
import styles from '../../../styles/Home.module.css';
import Link from 'next/link';

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ interviewId: string }>;
}) {
  const { interviewId } = await params;

  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
  });

  if (!interview) {
    return <div className={styles.main}>Interview not found</div>;
  }

  return (
    <main className={styles.main} data-lk-theme="default">
      <div className="header">
        <h2>Interview Details</h2>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          width: '100%',
          maxWidth: '600px',
          background: 'var(--lk-bg2)',
          padding: '2rem',
          borderRadius: '8px',
          border: '1px solid var(--lk-border-color)',
        }}
      >
        <p>
          <strong>Candidate:</strong> {interview.userEmail}
        </p>
        <p>
          <strong>Job:</strong> {interview.jobDescription}
        </p>
        <p>
          <strong>Session ID:</strong> {interview.sessionId}
        </p>

        <Link
          href={`/rooms/${interview.sessionId}`}
          className="lk-button"
          style={{ textAlign: 'center', marginTop: '1rem', backgroundColor: 'var(--lk-accent-bg)' }}
        >
          Start Interview
        </Link>
      </div>
    </main>
  );
}
