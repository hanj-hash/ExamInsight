import { useAuth } from '../context/AuthContext';
import { ArrowRight, TrendingUp, Upload, Brain, Target, FileText, Sparkles, Repeat, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useEffect } from 'react';

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

function Landing() {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();

  const { scrollY } = useScroll();
  const backgroundY = useTransform(scrollY, [0, 1000], [0, 180]);
  const backgroundY2 = useTransform(scrollY, [0, 1000], [0, -120]);

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [loading, user]);

  if (loading) return null;

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-white transition-colors relative overflow-hidden">
      {/* Parallax Background Ambient Mesh */}
      <div className="absolute inset-0 max-w-7xl mx-auto pointer-events-none overflow-hidden z-0">
        <motion.div
          style={{ y: backgroundY }}
          animate={{
            scale: [1, 1.15, 1],
            opacity: [0.35, 0.55, 0.35],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-24 left-1/4 w-[450px] h-[450px] bg-accent/25 rounded-full blur-3xl"
        />
        <motion.div
          style={{ y: backgroundY2 }}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.25, 0.45, 0.25],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute top-40 right-1/4 w-[500px] h-[500px] bg-blue-600/20 dark:bg-blue-500/25 rounded-full blur-3xl"
        />
      </div>

      {/* Fixed Persistent Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl transition-all shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-navy dark:bg-white flex items-center justify-center shadow-sm">
            <TrendingUp className="w-5 h-5 text-white dark:text-navy" />
          </div>
          <span className="text-xl font-black text-navy dark:text-white tracking-tight">
            Exam<span className="text-accent">Insight</span>
          </span>
        </div>

        <div className="flex items-center gap-8">
          <a href="#how-it-works" className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-accent transition">
            How it works
          </a>
          <a href="#features" className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-accent transition">
            Features
          </a>
          {user ? (
            <>
              <Link to="/dashboard" className="text-sm font-semibold text-navy dark:text-white hover:text-accent transition">
                Dashboard
              </Link>
              <button onClick={logout} className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-accent transition">
                Log out
              </button>
            </>
          ) : (
            <Link to="/login" className="text-sm font-semibold text-navy dark:text-white hover:text-accent transition">
              Sign in
            </Link>
          )}
          <Link to="/upload">
            <motion.span
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="inline-block text-sm font-bold bg-accent text-white px-5 py-2.5 rounded-xl shadow-md hover:shadow-lg transition"
            >
              Analyze My Papers
            </motion.span>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 max-w-5xl mx-auto text-center px-6 pt-36 pb-20">
        <motion.div
          initial="hidden"
          animate="show"
          variants={stagger}
          className="flex flex-col items-center"
        >

          <motion.h1
            variants={fadeUp}
            className="text-5xl md:text-6xl font-black text-navy dark:text-white leading-[1.15] tracking-tight mb-6 max-w-4xl"
          >
            Turn past question papers into
            <br />
            your <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-rose-500 to-amber-500">smartest study plan</span>.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed font-normal"
          >
            Upload previous question papers and let ExamInsight detect recurring topics, score difficulty patterns, rank priority chapters, and build predicted practice papers.
          </motion.p>

          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md">
            <Link to="/upload" className="w-full sm:w-auto">
              <motion.span
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center justify-center gap-2.5 bg-accent hover:bg-red-600 text-white px-8 py-4 rounded-xl font-bold text-base shadow-lg hover:shadow-accent/30 transition w-full"
              >
                Upload & Analyze Papers
                <ArrowRight className="w-5 h-5" />
              </motion.span>
            </Link>
            <a href="#how-it-works" className="w-full sm:w-auto">
              <span className="flex items-center justify-center text-slate-600 dark:text-slate-300 px-6 py-4 font-semibold text-base hover:text-navy dark:hover:text-white transition">
                See How It Works
              </span>
            </a>
          </motion.div>
        </motion.div>

        {/* Hero Interactive Floating Motion Cards */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-16 relative max-w-4xl mx-auto"
        >
          <div className="bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden">
            <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-accent/10 rounded-full blur-2xl pointer-events-none" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              <motion.div whileHover={{ y: -4 }} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-400 uppercase">Top Exam Topic</span>
                  <span className="text-xs font-bold text-red-500 bg-red-100 dark:bg-red-950/60 px-2 py-0.5 rounded-md">High Priority</span>
                </div>
                <p className="font-extrabold text-navy dark:text-white text-base">Digital Logic Gates & K-Maps</p>
                <p className="text-xs text-slate-500 mt-1">Appeared in 4 of 4 past papers (28 marks total)</p>
              </motion.div>

              <motion.div whileHover={{ y: -4 }} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-400 uppercase">Question Similarity</span>
                  <span className="text-xs font-bold text-emerald-500 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">94% Match</span>
                </div>
                <p className="font-extrabold text-navy dark:text-white text-base">Repeated 8-Mark Question</p>
                <p className="text-xs text-slate-500 mt-1">Found across 2022, 2023, and 2024 exams</p>
              </motion.div>

              <motion.div whileHover={{ y: -4 }} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-400 uppercase">Predicted Paper</span>
                  <span className="text-xs font-bold text-amber-500 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded-md">AI Generated</span>
                </div>
                <p className="font-extrabold text-navy dark:text-white text-base">Full Practice Model</p>
                <p className="text-xs text-slate-500 mt-1">Part A (2-Mark) & Part B (13-Mark OR) layout</p>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="relative z-10 max-w-5xl mx-auto px-6 py-24 border-t border-slate-100 dark:border-slate-800/80">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-navy dark:text-white mb-3">
            How ExamInsight Works
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-base max-w-lg mx-auto">
            From raw PDF question papers to a structured study roadmap in three quick steps.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={stagger}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {[
            { icon: Upload, step: 'Step 01', title: 'Upload Past Papers', desc: 'Drop your university or school question papers as PDFs. No complex setup needed.' },
            { icon: Brain, step: 'Step 02', title: 'Pattern Recognition', desc: 'TF-IDF NLP & clustering automatically groups questions, extracts topics, and scores repeated frequency.' },
            { icon: Target, step: 'Step 03', title: 'Smart Study Outputs', desc: 'Download PDF/Word priority reports, predicted mock papers, and customized study schedules.' },
          ].map((step, i) => (
            <motion.div
              key={i}
              variants={fadeUp}
              whileHover={{ y: -6 }}
              className="p-8 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 relative transition-all"
            >
              <span className="text-xs font-black uppercase text-accent tracking-widest block mb-4">{step.step}</span>
              <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 shadow-md flex items-center justify-center mb-6">
                <step.icon className="w-7 h-7 text-accent" />
              </div>
              <h3 className="font-extrabold text-xl text-navy dark:text-white mb-2">{step.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features Grid */}
      <section id="features" className="relative z-10 max-w-5xl mx-auto px-6 py-24 border-t border-slate-100 dark:border-slate-800/80">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-navy dark:text-white mb-3">
            Everything You Need To Ace Your Exams
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-base max-w-lg mx-auto">
            Comprehensive tools designed to optimize revision efficiency.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={stagger}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {[
            { icon: Target, title: 'Priority Report Ranking', desc: 'Identify high-yield topics ranked by appearance frequency across all uploaded papers.' },
            { icon: Repeat, title: 'Repeated Question Detection', desc: 'Find exact and near-identical questions that repeat across multiple exam years.' },
            { icon: Sparkles, title: 'AI Predicted Question Paper', desc: 'Generate realistic mock exam papers following official mark distribution rules.' },
            { icon: FileText, title: 'Export PDF & Word Reports', desc: 'Download fully formatted PDF and Word documents ready for offline study.' },
          ].map((f, i) => (
            <motion.div
              key={i}
              variants={fadeUp}
              whileHover={{ y: -4 }}
              className="p-8 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 hover:border-accent/40 shadow-sm hover:shadow-md transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/40 text-accent flex items-center justify-center mb-5">
                <f.icon className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-lg text-navy dark:text-white mb-2">{f.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Final CTA Section */}
      <section className="relative z-10 text-center px-6 py-24 border-t border-slate-100 dark:border-slate-800">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto bg-gradient-to-r from-navy via-slate-900 to-navy dark:from-slate-900 dark:to-slate-950 text-white p-12 rounded-3xl shadow-2xl border border-slate-800 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 rounded-full blur-3xl pointer-events-none" />

          <h2 className="text-3xl md:text-4xl font-black mb-4 tracking-tight">
            Ready to transform how you study?
          </h2>
          <p className="text-slate-300 text-base max-w-lg mx-auto mb-8">
            Upload your question papers now and generate your first priority report in seconds.
          </p>

          <Link to="/upload">
            <motion.span
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="inline-flex items-center gap-2.5 bg-accent hover:bg-red-600 text-white px-8 py-4 rounded-xl font-bold text-base shadow-lg transition"
            >
              Get Started For Free
              <ArrowRight className="w-5 h-5" />
            </motion.span>
          </Link>
        </motion.div>
      </section>
    </div>
  );
}

export default Landing;

