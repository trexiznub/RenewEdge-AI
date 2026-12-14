import Hero from '../components/landing/Hero'
import { Cta, Features, Footer, HowItWorks, Impact, LandingNav, Problem, Roadmap, Stack } from '../components/landing/Sections'

export default function Landing() {
  return (
    <>
      <LandingNav />
      <main>
        <Hero />
        <Problem />
        <HowItWorks />
        <Features />
        <Impact />
        <Stack />
        <Roadmap />
        <Cta />
      </main>
      <Footer />
    </>
  )
}
