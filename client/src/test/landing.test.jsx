import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Landing } from '../pages/public/Landing.jsx';
import { HorizontalSkillShowcase } from '../components/landing/HorizontalSkillShowcase.jsx';

describe('Landing Page Redesign, Interactive Hero & Skill Showcase Tests', () => {
  it('renders exact required headline and supporting copy for recreated hero section', () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );

    // Headline checks
    expect(screen.getByText(/Swap skills\.|Learn skills\./i)).toBeInTheDocument();
    expect(screen.getByText(/Share knowledge\./i)).toBeInTheDocument();
    expect(screen.getByText(/Grow together\./i)).toBeInTheDocument();

    // Supporting copy check
    const paragraph = screen.getByText(/Discover talented students in your college/i);
    expect(paragraph).toBeInTheDocument();
    expect(paragraph.textContent).toContain('Discover talented students in your college, exchange skills for free, and learn something new together.');

    // Badge check
    expect(screen.getByText('Learn. Share. Grow.')).toBeInTheDocument();

    // Action CTAs check
    const primaryCta = screen.getByRole('link', { name: /Find Your Skill Partner/i });
    expect(primaryCta).toBeInTheDocument();
    expect(primaryCta.getAttribute('href')).toMatch(/(\/register|#get-started|\/student)/);

    const secondaryCta = screen.getAllByRole('link', { name: /Explore Skills/i })[0];
    expect(secondaryCta).toBeInTheDocument();
    expect(secondaryCta.getAttribute('href')).toMatch(/(\/discover|#discover)/);
  });

  it('renders top navigation and bottom-right statistic cards in hero section', () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );

    // Navigation checks
    expect(screen.getAllByText('skillswap').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /^Get Started$/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /^Discover$/i }).length).toBeGreaterThan(0);

    // Statistic cards checks
    expect(screen.getAllByText('100%').length).toBeGreaterThan(0);
    expect(screen.getByText('Free skill sharing')).toBeInTheDocument();
    expect(screen.getByText('1 Community')).toBeInTheDocument();
    expect(screen.getByText('Your college, your skills')).toBeInTheDocument();
  });

  it('HorizontalSkillShowcase displays horizontal student peer listings and category filters with CircularCarousel panorama', () => {
    render(
      <MemoryRouter>
        <HorizontalSkillShowcase />
      </MemoryRouter>
    );

    // Verified Peer Exchanges header and subtitle
    expect(screen.getByText('Active Student Peer Exchanges')).toBeInTheDocument();
    expect(screen.getByText(/Direct barter exchanges from verified peers ready to swap skills one-on-one/i)).toBeInTheDocument();

    // Integrated CircularCarousel 3D panorama
    expect(screen.getByRole('region', { name: /Image carousel/i })).toBeInTheDocument();
    expect(screen.getByText(/Drag to rotate 3D skill cylinder/i)).toBeInTheDocument();

    // Category pills present
    expect(screen.getByText('All Skill Categories')).toBeInTheDocument();
    expect(screen.getByText('Cloud & DevOps')).toBeInTheDocument();
    expect(screen.getByText('Design & Creative')).toBeInTheDocument();

    // Offers & wants present
    expect(screen.getAllByText('Offers Mastery').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Seeking Peer In').length).toBeGreaterThan(0);

    // Old duplicate separate header removed
    expect(screen.queryByText(/Explore Campus Skills in Dynamic 3D/i)).not.toBeInTheDocument();
  });

  it('filters out automated test artifacts from listings', () => {
    const mockRealItems = [
      { id: 't1', skill: { name: 'Test Skill 1792578964971' } },
      { id: 't2', skill: { name: 'Test Skill 1792577597898' } },
    ];
    render(
      <MemoryRouter>
        <HorizontalSkillShowcase realItems={mockRealItems} />
      </MemoryRouter>
    );

    expect(screen.queryByText('Test Skill 1792578964971')).not.toBeInTheDocument();
    expect(screen.queryByText('Test Skill 1792577597898')).not.toBeInTheDocument();
    // Falls back cleanly to authentic profiles
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
    expect(screen.getByText('Priya Patel')).toBeInTheDocument();
  });
});
