import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from '../App.jsx';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';

describe('SkillSwap Campus Frontend Tests', () => {
  it('renders landing page with headline and hero badges', () => {
    render(<App />);
    expect(screen.getByText(/Swap skills\.|Learn skills\./i)).toBeInTheDocument();
    expect(screen.getByText(/Share knowledge./i)).toBeInTheDocument();
    expect(screen.getByText(/Grow together./i)).toBeInTheDocument();
    expect(screen.getByText(/Learn. Share. Grow./i)).toBeInTheDocument();
  });

  it('renders primary Call-to-Action buttons', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: /Find Your Skill Partner/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Explore Skills/i }).length).toBeGreaterThan(0);
  });

  it('Button component renders variants and loading states', () => {
    const { rerender } = render(<Button variant="primary">Click Me</Button>);
    expect(screen.getByText('Click Me')).toBeInTheDocument();

    rerender(<Button loading>Processing</Button>);
    expect(screen.getByText('Processing')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('Badge component renders with correct styling variant', () => {
    render(<Badge variant="emerald">Verified Student</Badge>);
    expect(screen.getByText('Verified Student')).toBeInTheDocument();
  });
});
