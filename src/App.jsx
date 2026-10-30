import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Features from "./pages/Features.jsx";
import Pricing from "./pages/Pricing.jsx";
import Contact from "./pages/Contact.jsx";
import ThankYou from "./pages/ThankYou.jsx";
import Privacy from "./pages/Privacy.jsx";
import Debug from "./pages/Debug.jsx";

export default function App() {
  const [resetSignal, setResetSignal] = useState(0);

  return (
    <Layout onChangeCookieChoice={() => setResetSignal((n) => n + 1)} resetSignal={resetSignal}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/features" element={<Features />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/thank-you" element={<ThankYou />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/debug" element={<Debug />} />
      </Routes>
    </Layout>
  );
}
