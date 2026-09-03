import { useAuth } from '../context/AuthContext';
import { ArrowRight, TrendingUp, Upload, Brain, Target, FileText, Sparkles, Repeat } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

function Landing() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-white dark:bg-navy transition-colors">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-5 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-navy/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-navy dark:bg-white flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-white dark:text-navy" />
          </div>
          <span className="text-lg font-bold text-navy dark:text-white">
            Exam<span className="text-accent">Insight</span>
          </span>
        </div>

        <div className="flex items-center gap-6">
          <a href="#how-it-works" className="text-sm text-slate-600 dark:text-slate-300 hover:text-navy dark:hover:text-white transition">
            How it works
          </a>
          <a href="#features" className="text-sm text-slate-600 dark:text-slate-300 hover:text-navy dark:hover:text-white transition">
            Features
          </a>
          {user ? (
            <>
              <Link to="/dashboard" className="text-sm font-medium text-navy dark:text-white hover:text-accent transition">
                Dashboard
              </Link>
              <button onClick={logout} className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-accent transition">
                Log out
              </button>
            </>
          ) : (
            <Link to="/login" className="text-sm font-medium text-navy dark:text-white hover:text-accent transition">
              Sign in
            </Link>
          )}
          <Link to="/upload">
            <motion.span
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="inline-block text-sm font-medium bg-navy dark:bg-white text-white dark:text-navy px-4 py-2 rounded-lg hover:opacity-90 transition"
            >
              Try it free
            </motion.span>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={stagger}
        className="max-w-4xl mx-auto text-center px-6 pt-28 pb-20"
      >
        <motion.h1 variants={fadeUp} className="text-5xl font-extrabold text-navy dark:text-white leading-tight mb-6">
          Turn past question papers into
          <br />
          your <span className="text-accent">study strategy</span>.
        </motion.h1>
        <motion.p variants={fadeUp} className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-10">
          Upload previous exam papers and let ExamInsight identify repeated questions,
          important topics, difficulty patterns, and what you should prioritize.
        </motion.p>

        <motion.div variants={fadeUp} className="flex items-center justify-center gap-4">
          <Link to="/upload">
            <motion.span
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 bg-accent text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition"
            >
              Analyze My Papers
              <ArrowRight className="w-4 h-4" />
            </motion.span>
          </Link>
          <a href="#how-it-works" className="text-slate-600 dark:text-slate-300 px-6 py-3 font-medium hover:text-navy dark:hover:text-white transition">
            See how it works
          </a>
        </motion.div>
      </motion.div>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-5xl mx-auto px-6 py-20 border-t border-slate-100 dark:border-slate-800">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl font-extrabold text-navy dark:text-white text-center mb-14"
        >
          How it works
        </motion.h2>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={stagger}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {[
            { icon: Upload, title: 'Upload your papers', desc: 'Drop past question papers as PDFs — no login required to get started.' },
            { icon: Brain, title: 'We analyze the patterns', desc: 'Machine learning groups similar questions and finds what repeats across years.' },
            { icon: Target, title: 'Get your study plan', desc: 'See exactly what to prioritize, backed by evidence from real past papers.' },
          ].map((step, i) => (
            <motion.div key={i} variants={fadeUp} className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center mx-auto mb-5">
                <step.icon className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-semibold text-navy dark:text-white mb-2">{step.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{step.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-5xl mx-auto px-6 py-20 border-t border-slate-100 dark:border-slate-800">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl font-extrabold text-navy dark:text-white text-center mb-14"
        >
          Everything you need to study smarter
        </motion.h2>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={stagger}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {[
            { icon: Target, title: 'Priority Report', desc: 'See which topics matter most, with clear evidence for every ranking.' },
            { icon: Repeat, title: 'Repeated Questions', desc: "Spot questions that keep appearing — the strongest sign they'll show up again." },
            { icon: Sparkles, title: 'Predicted Paper', desc: 'A full practice paper generated from real historical patterns.' },
            { icon: FileText, title: 'Study Planner', desc: 'A prioritized study order combining topic frequency and difficulty.' },
          ].map((f, i) => (
            <motion.div
              key={i}
              variants={fadeUp}
              whileHover={{ y: -4 }}
              className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-accent/40 transition-colors"
            >
              <f.icon className="w-6 h-6 text-accent mb-4" />
              <h3 className="font-semibold text-navy dark:text-white mb-2">{f.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Final CTA */}
      <section className="text-center px-6 py-24 border-t border-slate-100 dark:border-slate-800">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl font-extrabold text-navy dark:text-white mb-6">
            Ready to study smarter?
          </h2>
          <Link to="/upload">
            <motion.span
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 bg-accent text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition"
            >
              Analyze My Papers
              <ArrowRight className="w-4 h-4" />
            </motion.span>
          </Link>
        </motion.div>
      </section>
    </div>
  );
}

export default Landing;
