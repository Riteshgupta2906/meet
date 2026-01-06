'use server';

import prisma from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { randomBytes } from 'crypto';

export async function createInterview(formData: FormData) {
  const userEmail = formData.get('userEmail') as string;
  const jobDescription = formData.get('jobDescription') as string;
  const aiQuestionnaireStr = formData.get('aiQuestionnaire') as string;

  if (!userEmail || !jobDescription || !aiQuestionnaireStr) {
    throw new Error('Missing required fields');
  }

  let aiQuestionnaire;
  try {
    aiQuestionnaire = JSON.parse(aiQuestionnaireStr);
  } catch (e) {
    throw new Error('Invalid JSON for AI Questionnaire');
  }

  const sessionId = randomBytes(16).toString('hex');

  const interview = await prisma.interview.create({
    data: {
      userEmail,
      jobDescription,
      aiQuestionnaire,
      sessionId,
    },
  });

  redirect(`/interview/${interview.id}`);
}
