import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { startSmoothScroll } from './lib/scroll';
import Sky from './components/Sky';
import Nav from './components/Nav';
import Hero from './components/Hero';
import Explore from './components/Explore';
import Missions from './components/Missions';
import OnDuty from './components/OnDuty';
import Journey from './components/Journey';
import Skills from './components/Skills';
import FlightLog from './components/FlightLog';
import Footer from './components/Footer';

export default function App() {
  useEffect(startSmoothScroll, []);
  return (
    <MotionConfig reducedMotion="user">
      <a href="#missions" className="skip-link">Skip to projects</a>
      <Sky />
      <Nav />
      <main>
        <Hero />
        <Explore />
        <Missions />
        <OnDuty />
        <Journey />
        <Skills />
        <FlightLog />
      </main>
      <Footer />
      <div className="grain" aria-hidden="true" />
    </MotionConfig>
  );
}
