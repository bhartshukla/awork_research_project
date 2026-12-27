import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GapFindingCard } from '../features/research/GapFindingCard';
import { ResearchQuestionCard } from '../features/research/ResearchQuestionCard';
import { makeEvidence, makeGap, makeQuestion } from './fixtures';

describe('research evidence quality labels', () => {
  it('shows the exact AI suggestion label and why-it-matters rationale on AI-assisted questions', () => {
    const gap = makeGap({ id: 'gap-ai', ai_assisted: true });
    const question = makeQuestion({
      id: 'q-ai',
      gap_id: gap.id,
      gap_title: gap.title,
      ai_assisted: true,
      label: 'AI suggestion - not evidence (AI-assisted research question; verify against cited evidence)',
      rationale: 'AI suggestion - not evidence. Grounded in the cited limitation excerpt.',
      why_it_matters:
        'This direction addresses the cited limitation, but it is not evidence and requires human verification against the cited excerpt.',
      evidence: [makeEvidence()],
    });

    render(
      <ResearchQuestionCard
        question={question}
        gap={gap}
        onOpenEvidence={vi.fn()}
      />
    );

    const article = screen.getByTestId('research-question');
    expect(within(article).getAllByText('AI suggestion - not evidence').length).toBeGreaterThan(0);
    expect(within(article).getByText('Why it matters')).toBeInTheDocument();
    expect(
      within(article).getByText(/not evidence and requires human verification/i)
    ).toBeInTheDocument();
    expect(within(article).getByText(/Linked potential gap/)).toBeInTheDocument();
  });

  it('marks an AI-assisted gap finding as not evidence without changing its corpus-scoped label', () => {
    const gap = makeGap({
      id: 'gap-ai-card',
      ai_assisted: true,
      ai_label: 'AI suggestion - not evidence',
      label: 'Potential gap in the retrieved literature',
    });

    render(<GapFindingCard finding={gap} index={0} papersById={{}} />);

    const article = screen.getByTestId('gap-finding');
    expect(within(article).getByText('Potential gap in the retrieved literature')).toBeInTheDocument();
    expect(within(article).getByText('AI suggestion - not evidence')).toBeInTheDocument();
  });

  it('does not display AI suggestion badges for deterministic findings and questions', () => {
    const question = makeQuestion();
    const gap = makeGap();

    const { rerender } = render(
      <ResearchQuestionCard question={question} gap={gap} onOpenEvidence={vi.fn()} />
    );
    expect(screen.queryByText('AI suggestion - not evidence')).not.toBeInTheDocument();

    rerender(<GapFindingCard finding={gap} index={0} papersById={{}} />);
    expect(screen.queryByText('AI suggestion - not evidence')).not.toBeInTheDocument();
  });
});
