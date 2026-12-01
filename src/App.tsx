import { HashRouter, NavLink, Route, Routes, useLocation, Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import Home from "./pages/Home";
import Exercises from "./pages/Exercises";
import ExerciseDetail from "./pages/ExerciseDetail";
import { ProgramDetail, Programs, RoutineEditor } from "./pages/Programs";
import Logger from "./pages/Logger";
import WorkoutDetail from "./pages/WorkoutDetail";
import Progress from "./pages/Progress";
import Settings from "./pages/Settings";

const Icon = {
  home: <path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  dumbbell: <path d="M2 12h2m16 0h2M6 7v10M18 7v10M4 9v6m16-6v6M6 12h12" />,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  folder: <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />,
  chart: <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />,
};

function Svg({ d }: { d: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}

function Shell() {
  const loc = useLocation();
  const active = useLiveQuery(() => db.active.get("active").then((a) => a ?? null), []);
  const picking = loc.search.includes("pick=");
  const showLive = active && loc.pathname !== "/log" && !picking;
  return (
    <>
      <main className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/exercises" element={<Exercises />} />
          <Route path="/exercise/:id" element={<ExerciseDetail />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/program/:id" element={<ProgramDetail />} />
          <Route path="/routine/:id" element={<RoutineEditor />} />
          <Route path="/log" element={<Logger />} />
          <Route path="/workout/:id" element={<WorkoutDetail />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      {showLive && (
        <div className="live-bar">
          <Link to="/log">
            <span>●</span>
            <span className="grow bidi ellipsis" dir="auto">
              {active.title}
            </span>
            <span>Resume ›</span>
          </Link>
        </div>
      )}
      <nav className="nav" aria-label="Main">
        <div className="nav-inner">
          <NavLink to="/" end>
            <Svg d={Icon.home} />
            Home
          </NavLink>
          <NavLink to="/exercises">
            <Svg d={Icon.dumbbell} />
            Exercises
          </NavLink>
          <NavLink to="/log">
            <Svg d={Icon.play} />
            Workout
          </NavLink>
          <NavLink to="/programs">
            <Svg d={Icon.folder} />
            Programs
          </NavLink>
          <NavLink to="/progress">
            <Svg d={Icon.chart} />
            Progress
          </NavLink>
        </div>
      </nav>
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
