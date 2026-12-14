import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  useLocation
} from "react-router-dom";

import "./App.css";

const meetings = [
  {
    title: "Project Planning Meeting",
    date: "Today, 10:30 AM",
    duration: "45 min",
    tasks: 4,
    status: "Completed"
  },
  {
    title: "UI Design Discussion",
    date: "Yesterday, 2:00 PM",
    duration: "32 min",
    tasks: 3,
    status: "Completed"
  },
  {
    title: "Development Sprint Review",
    date: "Dec 10, 11:00 AM",
    duration: "50 min",
    tasks: 6,
    status: "Completed"
  }
];

const initialTasks = [
  { id: 1, title: "Fix login authentication bug", owner: "Alex", due: "Today", done: false },
  { id: 2, title: "Update dashboard UI", owner: "Sarah", due: "Tomorrow", done: false },
  { id: 3, title: "Prepare project documentation", owner: "John", due: "Dec 15", done: true },
  { id: 4, title: "Review database schema", owner: "Alex", due: "Dec 16", done: false }
];

function Sidebar() {
  const links = [
    { to: "/", icon: "⌂", label: "Dashboard", end: true },
    { to: "/meetings", icon: "▤", label: "Meetings" },
    { to: "/upload", icon: "↑", label: "Upload Meeting" },
    { to: "/tasks", icon: "☑", label: "My Tasks" },
    { to: "/analytics", icon: "▥", label: "Analytics" }
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">M</div>
        <div>
          <h2>MeetMind<span> AI</span></h2>
          <small>Meeting intelligence</small>
        </div>
      </div>

      <p className="nav-heading">WORKSPACE</p>

      <nav>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <span className="nav-icon">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <NavLink to="/settings" className="nav-link">
          <span className="nav-icon">⚙</span>
          Settings
        </NavLink>

        <div className="profile">
          <div className="avatar">A</div>
          <div>
            <strong>My Workspace</strong>
            <small>Personal account</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

function Header() {
  const location = useLocation();

  const titles = {
    "/": "Dashboard",
    "/meetings": "Meetings",
    "/upload": "Upload Meeting",
    "/tasks": "My Tasks",
    "/analytics": "Analytics",
    "/settings": "Settings"
  };

  return (
    <header className="topbar">
      <div>
        <p className="breadcrumb">WORKSPACE / {titles[location.pathname]}</p>
        <h2>{titles[location.pathname] || "MeetMind AI"}</h2>
      </div>

      <div className="header-right">
        <div className="notification">♧</div>
        <div className="avatar">A</div>
      </div>
    </header>
  );
}

function StatCard({ icon, label, value, note }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <h2>{value}</h2>
      <p>{note}</p>
    </div>
  );
}

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) {
    return "Good morning";
  } else if (hour >= 12 && hour < 17) {
    return "Good afternoon";
  } else if (hour >= 17 && hour < 21) {
    return "Good evening";
  } else {
    return "Good night";
  }
};

function Dashboard() {
  const [greeting, setGreeting] = useState(getGreeting());

  useEffect(() => {
    const interval = setInterval(() => {
      setGreeting(getGreeting());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <section className="welcome">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h1>{greeting}! 👋</h1>
          <p>Turn your conversations into meaningful actions.</p>
        </div>
        <NavLink to="/upload" className="primary-btn">
          + Upload meeting
        </NavLink>
      </section>

      <section className="stats-grid">
        <StatCard
          icon="▤"
          label="Total Meetings"
          value="12"
          note="Meetings in your workspace"
        />
        <StatCard
          icon="◷"
          label="Hours Recorded"
          value="8.5"
          note="Total meeting duration"
        />
        <StatCard
          icon="☑"
          label="Action Items"
          value="24"
          note="Tasks extracted"
        />
        <StatCard
          icon="✓"
          label="Completed Tasks"
          value="18"
          note="75% completion rate"
        />
      </section>

      <section className="content-grid">
        <div className="panel meetings-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Meetings</h3>
              <p>Your latest meeting activity</p>
            </div>
            <NavLink to="/meetings" className="text-link">
              View all →
            </NavLink>
          </div>

          {meetings.map((meeting, index) => (
            <div className="meeting-row" key={meeting.title}>
              <div className="meeting-icon">▤</div>
              <div className="meeting-info">
                <strong>{meeting.title}</strong>
                <small>{meeting.date} · {meeting.duration}</small>
              </div>
              <span className="status">{meeting.status}</span>
            </div>
          ))}
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Task Overview</h3>
              <p>Current progress</p>
            </div>
          </div>

          <div className="progress-circle">
            <div className="circle-inner">
              <strong>75%</strong>
              <small>Completed</small>
            </div>
          </div>

          <div className="legend">
            <span><i className="dot purple"></i> Completed</span>
            <span><i className="dot grey"></i> Pending</span>
          </div>
        </div>
      </section>

      <section className="panel activity-panel">
        <div className="panel-heading">
          <div>
            <h3>Quick Actions</h3>
            <p>What would you like to do today?</p>
          </div>
        </div>

        <div className="quick-grid">
          <NavLink to="/upload" className="quick-card">
            <span>↑</span>
            <strong>Upload a meeting</strong>
            <small>Process a new recording</small>
          </NavLink>

          <NavLink to="/meetings" className="quick-card">
            <span>▤</span>
            <strong>View meetings</strong>
            <small>Explore your history</small>
          </NavLink>

          <NavLink to="/tasks" className="quick-card">
            <span>☑</span>
            <strong>Manage tasks</strong>
            <small>Track your action items</small>
          </NavLink>
        </div>
      </section>
    </>
  );
}

function Meetings() {
  return (
    <section className="panel page-panel">
      <div className="panel-heading">
        <div>
          <h3>All Meetings</h3>
          <p>Your recorded meeting history</p>
        </div>
        <NavLink to="/upload" className="primary-btn">+ New Meeting</NavLink>
      </div>

      {meetings.map((meeting) => (
        <div className="meeting-row" key={meeting.title}>
          <div className="meeting-icon">▤</div>
          <div className="meeting-info">
            <strong>{meeting.title}</strong>
            <small>{meeting.date} · {meeting.duration}</small>
          </div>
          <span className="status">{meeting.tasks} action items</span>
        </div>
      ))}
    </section>
  );
}

function UploadMeeting() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [language, setLanguage] = useState("");

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setMessage("");
    setError("");
    setTranscript("");
    setLanguage("");

    try {
      // STEP 1: Upload audio/video
      const formData = new FormData();
      formData.append("file", file);

      const uploadResponse = await fetch(
        "http://localhost:8000/api/meetings/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadData = await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(
          uploadData.detail || "Upload failed."
        );
      }

      setMessage("Upload successful! Starting transcription...");

      // STEP 2: Transcribe uploaded recording
      setUploading(false);
      setProcessing(true);

      const storedFilename = uploadData.stored_filename;

      const transcriptResponse = await fetch(
        `http://localhost:8000/api/meetings/transcribe/${encodeURIComponent(storedFilename)}`,
        {
          method: "POST",
        }
      );

      const transcriptData = await transcriptResponse.json();

      if (!transcriptResponse.ok) {
        throw new Error(
          transcriptData.detail || "Transcription failed."
        );
      }

      // STEP 3: Display transcript
      setTranscript(transcriptData.transcript);
      setLanguage(transcriptData.language);

      setMessage("Meeting transcription completed successfully!");
      setFile(null);

    } catch (err) {
      setError(err.message || "Something went wrong.");

    } finally {
      setUploading(false);
      setProcessing(false);
    }
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    setMessage("");
    setError("");
    setTranscript("");
    setLanguage("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const allowedExtensions = [
      ".mp3", ".wav", ".m4a", ".webm",
      ".mp4", ".mov", ".mkv"
    ];

    const extension = selectedFile.name
      .substring(selectedFile.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setFile(null);
      setError("Please select a supported audio or video file.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 100 * 1024 * 1024) {
      setFile(null);
      setError("File size must be less than 100 MB.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  };

  return (
    <section className="panel upload-panel">

      <div className="panel-heading">
        <div>
          <h3>Upload a Meeting</h3>
          <p>Start turning your conversations into actions.</p>
        </div>
      </div>

      <label className="upload-zone">
        <input
          type="file"
          accept="audio/*,video/mp4,video/quicktime,video/x-matroska,.mp3,.wav,.m4a,.webm,.mp4,.mov,.mkv"
          onChange={handleFileChange}
          disabled={uploading || processing}
        />

        <div className="upload-icon">↑</div>

        <h3>
          {file ? file.name : "Drop your audio or video file here"}
        </h3>

        <p>Or click to browse your device</p>

        <span className="file-types">
          MP3 · WAV · M4A · WEBM · MP4 · MOV · MKV
        </span>
      </label>

      <p className="upload-note">
        Your recording will be processed to generate transcripts,
        summaries and actionable tasks.
      </p>

      {uploading && (
        <p className="upload-note">
          Uploading your meeting...
        </p>
      )}

      {processing && (
        <p className="upload-note">
          AI is transcribing your meeting. Please wait...
        </p>
      )}

      {message && (
        <p className="success-message">
          ✓ {message}
        </p>
      )}

      {error && (
        <p className="error-message">
          ✕ {error}
        </p>
      )}

      <button
        className="primary-btn"
        disabled={!file || uploading || processing}
        onClick={handleUpload}
      >
        {uploading
          ? "Uploading..."
          : processing
          ? "Transcribing..."
          : "Upload & Transcribe"}
      </button>

      {transcript && (
        <div className="transcript-section">

          <div className="panel-heading">
            <div>
              <h3>Meeting Transcript</h3>
              <p>Generated using Whisper AI</p>
            </div>
          </div>

          <p>
            <strong>Detected Language:</strong> {language}
          </p>

          <div className="transcript-content">
            {transcript}
          </div>

        </div>
      )}

    </section>
  );
}

function Tasks() {
  const [tasks, setTasks] = useState(initialTasks);

  function toggleTask(id) {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    );
  }

  return (
    <section className="panel page-panel">
      <div className="panel-heading">
        <div>
          <h3>Action Items</h3>
          <p>Track tasks extracted from your meetings</p>
        </div>
        <span className="status">
          {tasks.filter((task) => task.done).length}/{tasks.length} completed
        </span>
      </div>

      {tasks.map((task) => (
        <label className="task-row" key={task.id}>
          <input
            type="checkbox"
            checked={task.done}
            onChange={() => toggleTask(task.id)}
          />
          <span className={task.done ? "task-done" : ""}>
            <strong>{task.title}</strong>
            <small>{task.owner} · Due {task.due}</small>
          </span>
          <span className="task-state">
            {task.done ? "Completed" : "Pending"}
          </span>
        </label>
      ))}
    </section>
  );
}

function Analytics() {
  const bars = [
    { day: "Mon", height: 40 },
    { day: "Tue", height: 70 },
    { day: "Wed", height: 55 },
    { day: "Thu", height: 90 },
    { day: "Fri", height: 65 },
    { day: "Sat", height: 35 },
    { day: "Sun", height: 50 }
  ];

  return (
    <>
      <section className="stats-grid">
        <StatCard icon="▤" label="Meetings" value="12" note="Total recorded" />
        <StatCard icon="◷" label="Meeting Hours" value="8.5" note="Hours recorded" />
        <StatCard icon="☑" label="Tasks Created" value="24" note="Action items" />
        <StatCard icon="✓" label="Completion" value="75%" note="Task completion rate" />
      </section>

      <section className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Weekly Meeting Activity</h3>
            <p>Illustrative sample statistics</p>
          </div>
        </div>

        <div className="bar-chart">
          {bars.map((bar) => (
            <div className="bar-column" key={bar.day}>
              <div className="bar" style={{ height: `${bar.height}%` }}></div>
              <small>{bar.day}</small>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Settings() {
  return (
    <section className="panel page-panel">
      <h3>Workspace Settings</h3>
      <p className="muted">Manage your MeetMind AI preferences.</p>

      <div className="setting-row">
        <div>
          <strong>Workspace name</strong>
          <small>Personal workspace</small>
        </div>
        <span className="status">My Workspace</span>
      </div>

      <div className="setting-row">
        <div>
          <strong>Application version</strong>
          <small>Current development version</small>
        </div>
        <span>1.0.0</span>
      </div>
    </section>
  );
}

function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-area">
        <Header />
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/meetings" element={<Meetings />} />
            <Route path="/upload" element={<UploadMeeting />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
