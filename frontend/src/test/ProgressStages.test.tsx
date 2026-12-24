import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProgressStages } from '../features/research/ProgressStages';

describe('ProgressStages', () => {
  it('shows only real analysis stage labels without fabricated percentages', () => {
    render(
      <ProgressStages
        running
        stages={[
          { key: 'retrieval_started', label: 'Querying selected academic sources' },
          { key: 'evidence_extracted', label: 'Extracting verbatim evidence excerpts' },
        ]}
      />
    );

    expect(screen.getByText('Research intelligence analysis in progress')).toBeInTheDocument();
    expect(screen.getByTestId('progress-stages')).toHaveTextContent(
      'Querying selected academic sources'
    );
    expect(screen.getByTestId('progress-stages')).toHaveTextContent(
      'Extracting verbatim evidence excerpts'
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByText(/No estimated percentages/i)).toBeInTheDocument();
  });

  it('shows the starting state before any stage arrives', () => {
    render(<ProgressStages running stages={[]} />);
    expect(
      screen.getByText(/Preparing your analysis and searching academic sources/i)
    ).toBeInTheDocument();
  });
});
